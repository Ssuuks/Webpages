# DIP-01 — 콘텐츠 컴파일러와 런타임 데이터

요구: DT01, EV01, EV02, SV03, AS01(링크), HL01(경계) · 단계: V0(프롤로그·join_mungchi·L1/L2) → V1~V3 데이터 확장 · 코드 계약: `catalog.ts`, `condition.ts`, `schema.ts`

## 1. 책임과 소유

| 산출물 | 경로 | 소유 |
|---|---|---|
| 컴파일러(Node 전용) | `squad-next/tools/content/compile.mjs`(+ `lib/*.mjs`) | 엔진(콘텐츠 엔진) |
| 게임플레이 데이터 원본 | `squad-next/content/data/*.json`(stages/encounters/enemies/bosses/kits/economy/defense/endless/village) | 엔진 데이터 담당. 수치는 HL01: provisional(dev) → 사용자 승인 후 approved |
| 원본 목록·고정 해시 | `squad-next/content/sources.json`, `content/catalog.lock.json` | 엔진(자동 생성 lock) |
| 장면 runtime 블록 | 서사 소유 원본(`squad/lore/cast/*.md`, `SCENARIO.md` 등) 안의 `runtime:` | **서사 총괄/전담**(엔진은 읽기만) |
| 채택 에셋 행 | 아트 총괄 runtime adoption manifest(경로는 아트 총괄 지정) | **아트 총괄** |
| 결과 | `squad-next/public/catalog.json`(canonical JSON) | 생성물(직접 편집 금지) |
| 런타임 적재 | `squad-next/src/content/load.ts`, `src/content/assets.ts` | 엔진 |

컴파일러는 브라우저 번들에 포함되지 않는다. 브라우저는 `catalog.json`만 읽고 `parseCatalog`로 다시 검증한다(같은 validator 사용).

## 2. 서사 runtime 블록 형식 (DD06, 서사 총괄에 요청)

장면 블록(YAML)의 기존 필드(sceneID, placement, lines, cue, variants(산문) …)는 그대로 두고, **승인된 장면에 한해** 서사 소유자가 구조화 블록을 추가한다. 컴파일러는 자연어 `condition`/`variants`/`event`를 해석하지 않는다.

```yaml
runtime:
  system: scenario            # scenario|daily|camp|bond
  tag: lifecycle              # main|lifecycle|reaction|daily|pair|bond|camp|progress|clue|service|other
  trigger: {kind: after-win, stageId: p01.l01}
  condition: {kind: fact, fact: {kind: context-outcome, value: win}}
  startGuard: {kind: always}
  required: true
  repeat: once
  latePolicy: defer           # defer|recall|omit
  stale: null                 # 조건 AST 또는 null
  priority: 100
  skipPolicy: finish          # finish|dismiss|forbid
  allowFormalReread: true
  speakers: {cmd: cmd, folk: folk}   # lines.who → speakerId 매핑(생략 시 who 그대로)
  variants:                   # 생략 시 [{id: main, when: always, body: lines}]
    - {id: main, when: {kind: always}, body: lines}
  steps:                      # 선택: lines 앞뒤/사이 연출 명령. at = lines 인덱스(0=첫 줄 앞, -1=끝)
    - {at: 0, step: {kind: background, assetId: null, fallbackId: null}}
  recallVariantId: null
  unlocksCgIds: []
  approvalRef: "<승인 기록: PR 번호·날짜>"
```

- `placement.state != approved`(draft/reference_only/hold/retired/candidate)인 블록은 runtime이 있어도 **컴파일하지 않는다**(DT01, V17).
- approved인데 runtime이 없으면 `approved-without-runtime` 보고(dev 경고, release에서 그 장면이 필수 진행 장면이면 HOLD).
- `lines[].who` 변환: `narr`→`narrate`, `center`/`emphasis`/`countdown` 접두는 runtime `steps`로 표현, 그 외 who→`say{speakerId}`; 초상은 speaker의 `portraitId`(actor def) 기본, 줄 단위 표정은 `lines[].expr`(선택 필드, 서사 원본에 추가 시)만 사용.
- 대사 문자열은 원문 그대로 복사(정규화: 앞뒤 공백 제거만). 길이 제한 4000자. 잘림 금지(VN02).
- 이후 서사 원본 구조가 바뀌어도 runtime 블록 형식은 이 문서와 `SceneDefSchema`가 정본이다.

## 3. 게임플레이 데이터 파일

`content/data/<section>.json` = `{ "records": [ <catalog record> ... ] }`. 각 record는 catalog schema 그대로이며 `source`를 가진다:
- 승인 수치: `{path:"squad/work/...md", anchor:"<표/절>", approvalRef:"<사용자 승인 기록>", status:"approved"}`
- 레거시 유래 임시값(UD-01 승인 시): `{path:"squad/assets/core.js", anchor:"L7443 starsFor @750602fb", approvalRef:"legacy-provisional", status:"provisional"}` → dev profile에서만 허용.

## 4. 컴파일 알고리즘

```
compile(profile: "dev"|"release", mode: "write"|"check"):
 1 sources = read content/sources.json         // {narrative:[{path}], data:[{path}], art:{manifest}}
    - 목록에 없는 파일은 읽지 않는다(디렉터리 순회 금지). 경로는 repo 상대, '..' 금지
 2 for each narrative file (읽기 순서 = 목록 순서):
      blocks = 펜스된 ```yaml 블록 중 sceneID 키가 있는 것
      for b in blocks: placement = JSON.parse(b.placement); if placement.state != "approved": skip(사유 기록)
                       if !b.runtime: report approved-without-runtime; continue
                       scene = toSceneDef(b, file)                  // §2 규칙
 3 data records = 각 data 파일 records 연결(파일 순서 유지)
 4 assets = artManifest.rows.filter(r => r.adoption.status == "adopted").map(toAssetDef)
      - 파일 존재·바이트·sha256·디코딩은 tools/content/asset-audit.mjs가 검사(결과 텍스트만)
      - 이미지 내용 열람 금지. 크기/프레임/앵커는 manifest 값 사용
 5 draft = {schemaVersion:1, profile, catalogId:"pending", rulesId:"pending", sourceDigest, ...sections}
 6 catalog = parseCatalog(draft)                 // 실패 = 컴파일 실패(첫 문제 + 원본 path/anchor)
 7 추가 검증(컴파일러 전용, 런타임 parse에 없는 것):
      a. sceneID 전역 유일(원본 경로 간), 각 scene.source.anchor = sceneID
      b. 모든 stage에 대해 before-stage/after-win 트리거 장면의 stage 참조가 같은 world 진행 순서와 모순되지 않음(정보성 경고)
      c. release: provisional 0건, approved-without-runtime 중 required 진행 장면 0건, 필수 에셋 사용처 미해결 0건
      d. 조건이 참조하는 stage-set이 complete=false면 그 조건을 쓰는 grant rule 목록 경고(I09: 미완료 집합 지급 불가 확인)
 8 rulesId = "r-" + stateHash(canonicalJson({engine: ENGINE_RULES_VERSION, rules: RULE_SECTIONS}))   // 엔진 물리 상수 버전 + 전투·경제 규칙 섹션(DD14)
   catalogId = "c-" + stateHash(canonicalJson(catalog with ids blanked))
   sourceDigest = stateHash(canonicalJson(sources의 각 파일 sha256 목록))
 9 mode write: public/catalog.json, content/catalog.lock.json(catalogId, rulesId, sourceDigest, 파일별 sha256, 보고서 요약)
   mode check: 재계산 결과와 lock/catalog.json 비교, 다르면 exit 1 + 차이 요약(Q07 stale build)
```

`RULE_SECTIONS` = stages(트리거 무관 필드), encounters, enemies, bosses, guns, ammo, specials, kits, growth, starRules, rewardTables, endless, cards, relics, synergies, mutators, defenseEncounters, defenseRules, guardClasses, facilities, slots, equipment. `ENGINE_RULES_VERSION`은 `battle/common/constants.ts`의 정수(컴파일러가 import 없이 읽도록 `content/engine-rules-version.json`에도 같은 값을 두고 `--check`가 둘의 일치를 검사). 대사/장면/에셋/힌트만 바뀌면 rulesId는 그대로(진행 중 전투 유지 가능).

## 5. 런타임 적재

```
content/load.ts
  loadCatalog(json: unknown, expect?: {catalogId}): Catalog
    c = parseCatalog(json)                  // 실패 시 TypeError → main이 치명 오류 화면
    if c.profile == "dev" and build is release → throw    // 빌드 플래그는 main이 주입
    return c
content/assets.ts (순수)
  resolveAsset(catalog, id|null, fallbackId|null, required): ResolvedAsset 결정
    순서: id가 catalog에 있으면 ready → 없으면 fallbackId → 그 fallbackId 사슬 → 없으면 absent{required}
    reveal 조건은 갤러리/도감 표시에만 적용(장면 재생 중에는 미적용)
```

## 6. 오류·복구

- 컴파일 실패는 출력 파일을 쓰지 않는다(이전 산출물 유지). 실패 메시지 형식: `<section>.<index>.<field>: <message> (source <path>#<anchor>)`.
- 런타임 catalog 손상(파싱 실패)은 저장에 접근하지 않고 오류 화면. 자동 복구 없음.

## 7. 레거시 자산

| 자산 | 판정 | 사용법 |
|---|---|---|
| `squad/work/base-remaster/*` 생성 색인 도구 | 참고(R) | 원고 추적 방식만 참고. 새 컴파일러는 runtime 블록만 소비 |
| story.js/chronicle.js의 SCENES·BOND_LINES 등 | X(대사 출처 아님) | 대사는 owner MD에서만. 비교 감사용 읽기만 |
| caltable/cyctable/raidtable 수치 | H→provisional | UD-01 승인 시 dev 데이터 초기값으로 이식(출처 주석 + status provisional) |

## 8. 테스트 명세

| ID | 검증 | 형태 |
|---|---|---|
| DT01-a | draft/reference_only/hold/retired 블록은 runtime이 있어도 catalog 미포함 | 컴파일러 fixture(MD 합성) |
| DT01-b | release profile에서 provisional 1건 → 실패 | 〃(+ `catalog.test.mjs` 기존) |
| DT01-c | 같은 sceneID 두 파일 → 실패, 메시지에 두 경로 | 〃 |
| DT01-d | `--check`: 원본 1바이트 변경 → exit 1 | 〃 |
| DT01-e | 대사 텍스트 원문 동일(공백 외) | 〃 |
| EV02-a | runtime 조건 파싱 실패/unknown fact kind → 실패 | `condition.test.mjs` 기존 + 컴파일러 |
| AS01-a | 채택되지 않은 manifest 행은 assets에 없음; 필수 사용처 미해결 → release 실패 | 컴파일러 fixture |
| Q07 | lock 불일치 감지, rulesId는 대사 변경에 불변 | 컴파일러 fixture |

## 9. 데이터 공급 대기(HOLD 아님, 공급되면 코드 변경 없이 반영)

P01 프롤로그/join_mungchi 및 이후 장면의 runtime 블록과 승인 기록, 스테이지/전투 수치 파일, 채택 에셋 manifest. V0 착수 시점에 공급이 없으면 V0-03 산출물은 합성 fixture 검증까지만 PASS이고 V01/V18은 HOLD로 남는다.
