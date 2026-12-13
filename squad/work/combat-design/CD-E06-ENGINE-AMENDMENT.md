# CD-E06 공통 엔진 보완 인계 — B1 / B2 / B4

- PR [#337](https://github.com/Ssuuks/Webpages/pull/337), branch `chat/engine-cd-e06-completion`, Draft/HOLD 유지.
- 사용자 결정 정본: [CD-E06-T-RESULT.md](CD-E06-T-RESULT.md)의 2026-12-13 절.
- 착수 HEAD: `be0c6c6f7b72cbd95055412e04c6de3870751d15` (착수 당시 main 대비 ahead 10, behind 0).
- 최종 엔진·시험 코드 HEAD: `73ee77729c8d251d348a41b468c6b9b901a2f5d6`. [CI #90](https://github.com/Ssuuks/Webpages/actions/runs/49046742039) 403/403 PASS. 이 문서는 그 코드에 대한 인계이며, 자기 자신의 커밋 SHA는 기재할 수 없으므로 문서 포함 최종 HEAD와 별도 검증은 PR 본문에서 추적한다.
- E06 콘텐츠 재등록/통합/독립 검증은 별도 담당. 이번 작업에서 유물·강화·시너지의 production 능력 정의나 수치는 바꾸지 않았다. 제품 버전/기존 실행 경로 및 공격 상성 5×4 유지.

## 1. B1 — 소유권과 전투 대상 분류 분리

`bfoe.data.targetLabel` (optional, enum `foe | prop`)를 L2 spawn의 `label`로 사용한다. 생략하면 기존 fixture 호환을 위해 `foe`. Production bfoe 기본값은 명시적 `foe`, `bfoe:rolling-drum`만 `prop`.

| 항목 | 일반 적/수레/자폭 좀비 | 보스 소환 드럼통 | 정적/이동 bprop | 보스 |
|---|---|---|---|---|
| Runtime registry.kind | foe | foe | prop | boss |
| L2 label | foe | prop | prop | boss |
| definitionId | bfoe:* | bfoe:rolling-drum | bprop:* | bboss:* |
| 방어 유형 | 기존 정의 | building | 기존 정의 | 기존 정의/phase |
| 이동·소환·사망 소유자 | foes | foes | field | foes |

기존 `targetLabels`는 L2 label을 사용한다. 장교·적 의무병의 friendly foe-only, 충격탄 넉백/소멸탄 즉사의 foe-only 판정이 이동 드럼통을 제외한다. 일반 공격 및 폭발의 기존 label 목록은 유지한다. 수레·드럼통의 폭발/오폭과 자폭 좀비 별도 사망 규칙 유지. 도메인 kind나 UI 표시명으로 대상 분류를 유추하지 않는다.

최소 데이터 공급 예:
```js
// 기존 bfoe:rolling-drum의 나머지 필드 유지
{ targetLabel: 'prop', defense: 'building' }
// 기존 bfoe:cart, bfoe:bomb 등
{ targetLabel: 'foe' }
```
실제 production의 city 보스 소환 경로, registry, 이동, 피격, 파괴, 폭발, 장교/의무병/넉백/즉사 및 checkpoint 회귀를 시험했다.

## 2. B2 — 피격/처치 대상 필터

기존 source modifier와 별개로 `l2effect.data.hitTarget`를 추가했다. `trigger: 'hit' | 'kill'`에서만 허용. `to: 'self'`여도 hitTarget은 실제 피격/처치 객체다. 기존 effect의 `targetLabels` 및 `when`은 효과 수신자 기준으로 유지한다. 기존 ability의 targetLabels는 공격 대상 선정 계약이다.

| hitTarget 속성 | 의미 |
|---|---|
| labels | L2 전투 대상 분류 |
| defenses | 실제 피격 시의 human/shield/large/building 중 일치 |
| definitionIds | 카탈로그 정의 ID 문자열, runtime entity ID 아님 |
| tags | 대상 태그 중 하나 이상 일치 |
| tiers | 정수 1..5 중 하나 이상 일치 |
| any | 위 다섯 속성으로 된 nonempty selector 1..8개의 OR (한 단계만, 중첩 불가) |

필드 간 AND, 각 배열 내 OR. root의 필드와 any는 AND; any 분기가 중복 일치해도 effect는 한 번 실행. 빈 selector/빈 배열은 거부한다. labels/definitionIds/tags 최대 32개, defenses 최대 4개, tiers 최대 5개. 메타데이터가 없는 객체는 해당 metadata 조건에 일치하지 않는다. 조건을 생략하면 기존 동작. 대상 조건에 불일치하는 경우 RNG/쿨타임/발동 횟수를 소비하지 않는다. 방어 유형은 phase/burrow 등이 바꾸는 현재 값을 읽는다.

L2 spawn의 optional `targetMeta: {definitionId, tags?, tier?}`가 정적 메타데이터를 전달하며 spawn/restore에 검증·복사된다. foe/boss/prop restore는 registry의 원본 정의와 label/metadata 일치도 검증한다. 기존 targetPriority 선정은 registry/catalog 소유권을 유지한다. 본대·특수병·영웅·지원·시설·지형 zone도 정의 ID를 공급하고 익명 gate/event는 메타데이터가 없을 수 있다. bprop의 선택적 tags/tier가 추가되었고 production bprop은 reward/obstacle 태그를 공급한다. 임의의 prop 티어는 부여하지 않았다.

### 실행 검증된 fixture (C 패키지)

```js
const rider = {
  namespace: 'l2effect', id: 'l2effect:c-test-hit-rider',
  source: 'tests/ar-cd-e06-c/unit.mjs',
  data: {
    trigger: 'hit', to: 'target',
    hitTarget: {
      labels: ['foe'], defenses: ['shield'],
      definitionIds: ['bfoe:shield'], tags: ['tank'], tiers: [3]
    },
    op: { kind: 'hp', mode: 'damage', basis: 'unit', factor: 0.5 }
  }
};
// bmod.data.effects의 한 항목 (maxLv: 1)
{
  kind: 'attack.rider', src: ['body'],
  targetIds: ['bweapon:c-test-gun'], ids: [rider.id]
}
```

실측: 방패 대상에 일치하는 본대 무기만 기본 피해의 1.5배, 다른 무기·일반 적은 기본 피해 유지. 같은 rider ID의 여러 grant는 기존 S3 중복 제거 계약대로 1회. distinct rider는 기존 정렬/순서를 유지. L2 fixture에서 각 필드 불일치, restrict, hit→cast, kill→cast, any 분기 중복, 복원/재생을 검증했다. self 수신자 조합은 기존 수신자 계약에 따라 지원하지만 별도 신규 실행 시험은 추가하지 않았다. kill에서는 죽은 객체의 label/defense/metadata를 cleanup 전에 참조한다.

### 후속 콘텐츠 등록 예제 (아래 ID·수치는 설명용, 등록되지 않음)

공통 양식: 위 fixture의 l2effect와 bmod wrapper를 사용. 다음 hitTarget/op와 source modifier 설정만 조합하면 된다. 실제 ID와 강화 레벨별 계수는 후속 담당이 원본 binding/잠정값 문서에 맞춰 정한다.

| 콘텐츠 | l2effect.data.hitTarget | source modifier 예 |
|---|---|---|
| 철갑탄 | `{defenses:['shield']}` (필요시 label/definition 추가) | `{kind:'attack.rider',src:['body'],ids:['l2effect:fixture-ap']}` |
| 저격수 거물 사냥 | `{labels:['foe','boss'],any:[{labels:['boss']},{defenses:['large']},{tiers:[3,4,5]}]}` | `{kind:'attack.rider',src:['special'],targetIds:['bspecial:sniper'],ids:['l2effect:fixture-big-hunt']}` |
| 소총 집중 사격 | `{labels:['foe','boss'],any:[{labels:['boss']},{defenses:['large']}]}` | `{kind:'attack.rider',src:['body'],targetIds:['bweapon:rifle'],ids:['l2effect:fixture-focus']}` |

위 셋의 공통 예: `trigger:'hit', to:'target', op:{kind:'hp',mode:'damage',basis:'unit',factor:0.5}`. 계수 0.5는 예시일 뿐. 철갑탄은 별도 방어 무시가 아니라 기존 공격 종류의 상성을 적용한 추가 피해이다. 거물 사냥의 실제 정예 티어 범위 및 철갑탄의 적용 원천은 후속 데이터 설계에서 정한다.

화약 전문가 예:
```js
// l2effect.data; rider로 부여
{
  trigger:'kill', to:'target',
  hitTarget:{labels:['prop'],definitionIds:['bprop:wall','bprop:door']},
  op:{kind:'cast',ability:'l2ability:fixture-blast'}
}
// l2ability:fixture-blast.data
{
  attackType:'l2attack:heavy', coefficient:0.5,
  period:{value:1,unit:'Sec'}, range:{value:2,unit:'M'},
  targeting:{mode:'self'}, filter:'hostile',
  shape:{kind:'circle',radius:{value:2,unit:'M'},maxTargets:8},
  delivery:{kind:'instant'}, volley:{count:1,spreadDeg:0},
  burst:{count:1,interval:{value:0,unit:'Sec'}},
  effects:['l2effect:direct']
}
```
기존 kill→cast가 사망 위치에서 공격력 비례 광역 피해를 계산한다. 상자, 드럼통, 생물은 정의 ID로 제외. 기존 B2 fixture의 kill→cast 및 광역 공격 경로를 사용하지만 위 화약 전문가 예제 자체를 production 등록하거나 별도 실행하지 않았다. 기존 depth 1, 비재귀, instant 단일 burst/volley 제약 및 직접 파이프라인의 kill만 적용하는 계약을 유지한다 (DoT tick kill의 신규 후속 발동 없음). 별도의 상성표, 무시 기능, 피해 계산기, 누적 피격 추적, 특수병 프로파일은 추가하지 않았다.

## 3. B4 — 차선 가속 발판 및 지형 조건

```js
// StageSpec.pads 예시: 왼쪽 차선, 양 끝 포함
pads: [{x0:-5,x1:0,z0:10,z1:20,mul:1.5}]
// 기존 전폭 발판 (x0, x1 둘 다 생략)
pads: [{z0:10,z1:20,mul:1.5}]
```
x는 두 경계를 모두 제공하거나 생략한다. finite, 물리적 도로 [-5,5], x0<=x1; z는 finite, z0<=z1, 목록은 z0 오름차순; mul은 finite [0,10]. 분대 중심 x/z를 기준으로 tick 시작 시 판정하므로 이동 중 경계 통과는 다음 tick에 반영. 중첩 발판의 전진 배율은 기존대로 곱한다. `padsAt(ctx)`, `onPad(ctx)`, `forwardMul(ctx)`가 공통 판정을 사용한다.

강행군 장화와 동일 구조의 실행 검증된 fixture (`bmod:c-test-boots`):
```js
{
  label:'fixture boots', maxLv:1,
  effects:[
    {kind:'move.mul',value:[1.25],terrain:'offPad'},
    {kind:'move.mul',value:[1.50],terrain:'pad'}
  ]
}
```
두 배율은 상호 배타. 다른 unconditional move.mul 원천은 기존대로 곱한다. 실제 VMAX 대비 1.25 및 1.50, 진입/이탈, 차선 안/밖, 경계, 잘못된 범위, 전폭 호환, checkpoint replay를 검증. 제품 스테이지 투영·표시와 실제 장화 등록은 후속 담당.

## 4. 규칙/스키마 및 파일 지도

| 계약 | 이전 → 현재 |
|---|---|
| L2_RULES_VERSION | 9 → 10 |
| L2_SCHEMA_VERSION | 6 → 7 |
| L2_STATE_VERSION | 6 → 7 |
| BATTLE_RULES_VERSION | 6 → 7 |
| BATTLE_SCHEMA_VERSION | 4 → 5 |
| BATTLE_STATE_VERSION | 4 유지 (상위 layout 변화 없음, rules/contentIdentity 및 nested L2 v7로 구 버전 거부) |

- `squad/assets/battle/content.js`: battleContracts, bfoe/bprop/Modifier 정의 및 버전.
- `squad/assets/battle/foes.js`: spawnFoe/보스 spawn, 이동·소환 소유권.
- `squad/assets/battle/field.js`: padsAt/onPad/forwardMul, prop/zone spawn.
- `squad/assets/battle/runtime.js`: StageSpec admission, contributions, registry checkpoint 일치 검증.
- `squad/assets/battle/l2/contracts.js`: hitTargetFields, l2effect schema/semantic, 버전.
- `squad/assets/battle/l2/engine.js`: admitTargetMeta, hitTargetMatches, applyEffect, hitTarget, kill, spawn/restore/entity/snapshot.
- `squad/assets/battle/forces.js`, `facilities.js`, `targeting.js`: source 정의 ID 공급, 기존 타깃 우선순위 소유 유지.
- `squad/assets/catalog/battle-foes.js`, `battle-field.js`: 최소 production 분류 및 태그 공급.
- `squad/tests/ar-cd-e01/unit.mjs`, `ar-cd-e06-c/unit.mjs`, `ar-cd-e06-t/unit.mjs`: 신규 9개 시험 (기존 테스트 삭제/완화 없음).

## 5. 실제 검증 및 후속

| 검증 | 결과 |
|---|---|
| 시작 전 394/394 (이전 증거) | 비교 기준 |
| 엔진 첫 커밋 674cd9d | 394/394, run 49046065819 |
| 8a5599e | 398/398, run 49046218284 |
| 7d16074 | 401/403, run 49046466132 (fixture rider 누락 및 self 호출에 불필요한 aim 전달) |
| 73ee777 | 403/403 PASS, 실패 0, run 49046742039 / job 150865874347 |
| CI syntax / core import / AR unit | squad-ar-light 성공 |
| git diff --check | 로컬 clone/network 불가로 명령 자체는 미실행. GitHub compare raw patch의 추가 행·trailing whitespace·conflict marker 검사로 대체; 7d16074까지 14개 파일 누락/위반 0. 문서 포함 최종 compare 결과는 PR 본문에 기록. |

CI AR 명령: `node --test squad/tests/ar-*/unit.mjs` (workflow 실행 결과 기준). B1/B2/B4 전용 시험과 production catalog compile/실행, 5×4 affinity 및 기존 단위 회귀, 동일 입력 replay/checkpoint digest가 포함된다. 별도 브라우저/제품 cutover 테스트는 범위 밖.

**다음 담당**: 기존 CD-E06 콘텐츠 담당이 사용자 결정 B2/C/B3 임시 대안을 production catalog에 재등록하고 binding/공급/표시/provisional 문서를 정합화한다. 장화 데이터 및 실제 제품 StageSpec 투영은 해당 인수 범위에서 적용. B3 비례 부활, B5 특수병 프로파일, 공명기 원천 증폭 등 제외 기능은 신규 개발하지 않음. 독립 검증 이전 Draft/HOLD 유지, 사용자만 머지. 이번 CI는 엔진 보완 증거이지 E06 전체 완료 증거가 아니다.
