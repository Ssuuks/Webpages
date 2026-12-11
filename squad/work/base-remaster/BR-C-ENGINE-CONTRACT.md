# BR-C — 신규 엔진 인터페이스 계약 (D01~D08 승인 / C01·C02 인수)

[요구사항](BR-C-REQUIREMENTS.md) / [목표 설계](BR-C-IMPLEMENTATION.md) / [자산 인벤토리](BR-C-ASSET-INVENTORY.md). 코드 모델이 실제 구현에 착수하기 전 검토할 최소 계약이다. 구 저장/ID/API/해시 호환 없음. 2026-12-11 독립 기술검토 후 D01~D08 사용자 승인. 아래 세부 명칭·타입은 구현 계약 예시이며 실제 코드는 아니다. [실행 계획 §0.1](BR-C-DELIVERY-PLAN.md#01-병렬-개발-및-승인-게이트)의 별도 사용자 착수 승인 전 제품 구현 금지. 승인 후 확정 기능의 계약/엔진은 콘텐츠 완결 전 병행 가능하며 S-DONE/A-DONE은 전체 콘텐츠 통합 완료·출시 게이트. **2026-12-11 상세설계**: §2~§7의 개념 계약은 [상세설계](br-c-design/README.md)와 실행 계약 `squad-next/src/contracts/`로 구체화되었다. §1(D01~D08)은 여기가 단일 원본으로 유지되며, 세부 타입·알고리즘이 이 문서의 개념 예시와 다르면 상세설계가 우선하고 변경은 [decisions](br-c-design/decisions.md) §3 절차를 따른다.

## 1. 확정 기술 결정 — 2026-12-11 사용자 승인 (D01~D08)

독립 기술검토 기준 main `010b951c74616e03b138901cc481873093b649c1` / #231 merge. 이 표가 기술 결정의 단일 원본이다. 추가 의견 없음. 기존 승인 서사·성장·아트 및 사용자 머지 규칙은 유지한다.

| ID | 승인 결정 |
|---|---|
| D01 | 동일 Repo의 `squad-next/` 신규 앱. 기존 `squad/` 제품 및 원본 보존 |
| D02 | TypeScript(strict) + Vite |
| D03 | Canvas 2D 전투 렌더 + HTML/CSS/DOM 대화·메뉴·마을 |
| D04 | IndexedDB + 원자적 정산 |
| D05 | 모드별 전투 루프 + 실제 동일한 공통 계산 함수 |
| D06 | V0: L1 실제 승리·뭉치 지급·L2 스킬 실제 사용 |
| D07 | V0부터 수직 통합 |
| D08 | 검증된 함수·데이터·그래픽·테스트 선별 이식 |

단일 브라우저 모듈러 모놀리스, 정적 빌드, Web Audio API, DOM-free 전투/도메인. 서버/계정/React/게임 프레임워크/ECS/범용 이벤트 버스/Event Sourcing/DI 컨테이너는 현재 요구로 입증되지 않아 제외. Zod 등 검증 라이브러리 1종, Vitest, Playwright는 검토 권고(라이브러리·버전·정확한 CI 명령은 착수 시 고정). 기존 Node 검증은 의미 있는 사례를 가져오되 구 API/해시/저장 구조는 강제하지 않는다.

신규 앱은 독립 entry/build/test/save. 런타임에서 기존 giant core/main/store 또는 구 제품 전체를 import하지 않는다. 기존 lore/cast/아트 SSOT는 컴파일러 입력으로 읽고 복제 원본을 만들지 않는다. 채택 자산은 명시적 데이터 경로 또는 독립 빌드 복사. 물리 경로 초안: src/app, domain, battle/{common,runner,endless,defense}, scene, ui, render, content, platform; tools, public, tests. 실제 필요한 모듈만 생성한다.

같은 origin의 경로 분리만으로 저장/CacheStorage가 격리되지 않는다. 기존 `squad/sw.js` activate가 `squad-` 접두사 캐시를 삭제하므로 신규 캐시 이름은 그 접두사를 절대 사용하지 않는다(예: nsnext-cache-). 신규 IndexedDB 이름, SW scope, manifest id/start_url 및 기존 root SW 영향을 검증한다. V0는 SW/PWA 등록 없이 진행. 실제 배포 URL/전환·기존 배포 종료는 별도 승인 사항. 기존 데이터 삭제 금지.

## 2. 책임과 의존 계약

| 모듈 | 소유 책임 | 입력/출력 | 금지 |
|---|---|---|---|
| Content build/catalog | 승인 stage/actor/kit/scene/service/asset 정의 | 원고→검증된 immutable catalog | 브라우저 MD 해석/구 실행 대사 유지 |
| Application | 앱 흐름·명령·정산·scene scheduler 조율 | command→receipt/query | 계산 수치·UI 직접 처리 |
| Campaign | stage 진행, 실제 별, milestone | result→progress delta | 렌더·캐릭터 소유 직접 변경 |
| Roster/Growth | 캐릭터 소유·성급·레벨, 편성, 장비/영구 강화 | validated commands, loadout snapshot | NPC 정착/구 heroes/pets 이중화 |
| Economy | 재화/아이템 및 거래 | debit/credit delta | 개별 화면의 재화 직접 수정 |
| Village/Defense policy | NPC/시설/현장/경보·자동/위임/복구 | alarm/defense request, service access, delta | 전투 상태 직접 조작 |
| Content/Relationship | 사건 실행/읽기·선택·인연 | eligible scenes, scene session, relationship delta | 화면 직접 표시, 경제 직접 commit |
| Combat simulation | 판 내 전투, mode rules, RNG | config/input→state/result/projection | 영구 저장/DOM/벽시계 |
| Persistence | 새 저장 envelope/snapshot/revision | atomic commit, read/recover | 제품 성장 정책 |
| UI/render/audio | 사용자 입력·읽기 전용 표시 | query/projection/visual event | 도메인 상태 직접 수정 |

Application이 하나의 작업 단위에서 도메인 delta를 조합한다. 도메인 간 순환 import 금지. 관련 도메인 데이터가 필요하면 명시적 immutable input 또는 query 전달. 이벤트 버스/범용 DI 프레임워크 없이 직접 함수 합성부터 시작.

## 3. 최소 데이터 타입 (개념)

```ts
type StageId = string
type SceneId = string
type ActorId = string
type RunId = string
type CommandId = string
type OccurrenceId = string // repeatable scene trigger identity, not just sceneId

type GameState = {
  campaign: { cleared: Record<StageId, {bestStars:number}>, milestones: string[] }
  roster: Record<ActorId, {level:number, rank:number}> // 존재=소유
  loadout: {leader:ActorId|null, support:ActorId[], gun:string, ammo:string}
  npc: Record<ActorId, {discovered:boolean, accompanying:boolean, settled:boolean, location:string|null}>
  village: {visualTier:string, population:number, facilities:Record<string, unknown>, alarm:unknown}
  economy: {balances:Record<string, number>, items:Record<string, number>}
  growth: unknown; relationship: unknown; research: unknown; dispatch: unknown
  guard: unknown // 수비대 병과/훈련/부상/장비, 영구 방어 상태
  content: {
    pending: Record<OccurrenceId, unknown> // 발생 근거/당시 facts/우선순위
    history: Record<OccurrenceId, unknown> // sceneId, variant, read/skip/choice
    acknowledgedGrants: string[] // 지급 receipt와 독립인 카드 확인
  }
  receipts: unknown // run/alarm/one-time grant key와 command 처리 기록
}
type SaveEnvelope = {
  schemaVersion:number; revision:number; catalogVersion:string; game:GameState
  active: ActiveActivity | null
}
type StageDef = {
  id:StageId; cycle:number; world:string; localIndex:number
  encounterId:string; unlock:Condition; onWinMilestones:string[]
}
type BattleConfig = {
  runId:RunId; mode:'campaign'|'patrol'|'endless'|'defense'
  stageId:StageId|null; encounterId:string; rulesVersion:string; catalogVersion:string; seed:number
  alarmId?:string // defense일 때 필수; 같은 경보에 여러 시도 가능
  loadoutSnapshot:unknown; initialStats:unknown
}
type BattleResult = {
  runId:RunId; mode:BattleConfig['mode']; stageId:StageId|null
  outcome:'win'|'loss'|'aborted'; stars:number
  participants:ActorId[]; metrics:unknown; actualRescues:number
  alarmId?:string; outcomeFacts:unknown // 판 내 실제 발생 사건/시설·병과 기여 등
}
type ActiveActivity =
  | {kind:'battle', config:BattleConfig, snapshot:unknown}
  | {kind:'scene', occurrenceId:OccurrenceId, sceneId:SceneId, variantId:string|null, cursor:number, context:unknown, continuation:unknown}
  | {kind:'settlement', result:BattleResult}
```

unknown 및 string kind는 문서 예시의 미정 상세이며 실제 TS에서는 구별 가능한 union과 구체 입력/결과/실패 타입으로 정의한다. validation 없는 임의 payload는 금지. 영구 GameState, 인스턴스 BattleState, 화면 PresentationState를 분리하며 화면은 직접 저장하지 않는다. active activity는 하나, pending scene/raid 등 대기는 별도 상태/파생 query. 전투 중 연출용 cut-in은 active scene으로 변경하지 않음. scene→battle 등의 전이는 명시적 application command. npc의 복합 상태는 실제 승인 플로우에 맞춰 상태 전이 제약을 둔다; settled와 소유/현장은 독립.

## 4. 명령·저장·정산

```ts
type Command = {id:CommandId, expectedRevision:number, kind:string, payload:unknown}
type CommandResult =
  | {ok:true, revision:number, receipt:unknown}
  | {ok:false, reason:string, revision:number}
execute(command:Command): Promise<CommandResult>
query(kind:string, args:unknown): unknown
commit(expectedRevision:number, next:SaveEnvelope): Promise<boolean>
```

실행 순서: (1) 최신 저장 읽기/이미 처리된 command 또는 run 확인 → (2) 자격·revision·자원 검증 → (3) 복제된 상태에서 순수 도메인 계산 → (4) 정산/receipt/다음 activity를 함께 저장 → (5) commit 성공 후 표시/음향. 실패 시 영구 상태 변동 및 성공 화면 금지. 중복 run 정산은 원래 receipt 반환; 오래된 명령은 거부 또는 최신 상태에 명시적으로 재검증. 저장 adapter는 IndexedDB 단일 readwrite transaction으로 확정(D04). 같은 transaction에서 revision·작성권·활성 ID를 검사하고 envelope/receipt를 함께 commit한다. transaction 완료 후에만 성공을 반환한다. 외부 비동기 작업은 transaction 밖에서 처리한다. 웹 저장 한도·오프라인·브라우저 종료·동시 탭을 실제 검증한다. 새 게임에 구 저장 키 접근 없음.

난수: 시드 생성(시스템 entropy)과 결정론적 RNG 분리. 전투 시드와 경제 transaction 시드 독립. 동일 시도의 commandId와 seed는 revision 충돌/재시도로 바꾸지 않는다. 신규 seed의 의도적 새 시도는 이전 시도 결과가 확정되거나 안전하게 취소된 뒤만 가능. 보상 확률을 UI 재시도로 재추첨하지 않음. wall clock은 파견 등 시간 정책에만 명시 입력. 전투 snapshot은 새 rulesVersion/seed/RNG/state/input 위치만 저장, 구 snapshot restore 분기 없음.

### 4.1 실행 흐름 및 정산 불변조건

- 앱의 title/menu/town 등 화면 상태는 표시 책임, active activity는 재개/정산 책임이다. P01 L15 이전에는 마을 진입 불가. 출격 전 필수 장면이 있으면 continuation에 출격 요청을 저장한다. 스킵 또는 완주 후 동일 요청으로 진행하며 메뉴 복귀/취소 시 명시적으로 폐기. 시작 승인 전 소비되지 않은 비용을 임의로 차감하지 않는다.
- 출격 명령은 해금·편성·자원을 검증하고 runId/고정 config/초기 snapshot 및 필요한 지출을 commit한 다음 전투를 시작한다. UI가 result/outcome/stars/reward를 임의로 만들어 제출하지 않는다. application이 소유한 simulation 또는 저장된 terminal snapshot에서 결과를 산출한다.
- 전투 종료는 동일 runId의 terminal snapshot 또는 pending settlement를 복구 가능한 상태로 기록한다. 정산 commit에는 결과의 campaign/성장/경제/소유/경보 변화, 지급 키, 당시 facts, pending 사건, 후속 activity를 함께 포함. commit 실패 시 결과를 유지하고 같은 run으로 재시도하며 화면에 지급 완료로 표시하지 않는다.
- checkpoint는 active runId와 진행 순번/tick이 일치할 때만 기록한다. 이전 탭/이전 run의 checkpoint가 새 activity나 정산을 덮어쓰지 못한다. active 전투는 한 탭만 작성하며 다른 탭은 읽기 전용 또는 명시적 이어받기만 가능하다. revision CAS와 작성권 epoch/token을 함께 검사하고 이어받기 시 epoch를 갱신해 이전 탭의 최신 revision 재조회 후 쓰기까지 차단한다. 구체 lease 만료/인계 정책은 구현 시 검증한다. 매 tick 영구 저장 금지; 주기/visibility change/terminal 등의 checkpoint와 허용 rollback 범위는 구현 실측 후 정의한다.
- 방어 alarmId는 발생 건, attempt runId는 직접/자동/위임 시도, commandId는 명령 재전송 식별자다. 방어 실패 뒤 허용된 새 시도는 가능하나 성공 처리된 경보의 이중 보상/부상/손실 반영은 불가. 동일 경보에 오래된 자동/위임/직접 결과가 경합해도 승인 정책에 따른 한 결과만 유효.
- receipt는 일회성 지급/정산/거래의 중복 방지를 위한 내구성 있는 키와 결과 요약으로 최소화한다. 단기 command 재전송 로그를 제한할 수는 있으나 삭제로 이미 완료된 run/일회 지급이 재실행될 수 없어야 한다. 조회 가능한 오래된 거래 이력 전체를 영구 저장하도록 강제하지 않는다.
- 신규 앱 버전과 content catalog/rules identity를 기록한다. 원고/밸런스 수정이 진행 중 장면의 cursor나 판을 바꾸지 않게 동일 실행 데이터로 재개하거나 승인된 안전 종료/롤백 정책을 사용한다. 기존 출시 제품으로부터의 migration은 없음. 신규 개발 중 schema 변경 처리 및 출시 후 버전 정책은 별도 결정(자동 삭제 금지). → 2026-12-11 결정(UD-03): 버전 간 호환·변환 없음, 같은 버전만 재개, 다른 버전의 진행 중 활동은 정산 없이 종료([상세설계 00 §5.5](br-c-design/00-architecture.md), DD31).

## 5. 일반/방어 전투 공유 계약

```ts
createBattle(config:BattleConfig, catalog:Catalog): BattleState
tick(state:BattleState, input:BattleInput): BattleState // 내부 가변 최적화는 허용, 세션 소유
project(state:BattleState): BattleProjection // 읽기 전용
result(state:BattleState): BattleResult | null
snapshot(state:BattleState): BattleSnapshot
restore(snapshot:BattleSnapshot, catalog:Catalog): BattleState
```

60Hz fixed step은 기존 asset에 맞춘 기본 후보. 입력은 tick별 좌우/스킬/선택; 렌더 시간과 독립. terminal state/카드 대기는 tick 정책 명시. D05: runner/endless/defense는 같은 외부 I/O 계약을 따르되 각자 전투 루프를 소유할 수 있다. 이동/충돌/피해/회복/투사체/상태효과/seeded RNG의 실제 동일 계산만 공유한다. spawn schedule, 목표, 보스 전환, gate/카드/시설, 승패/시간은 모드 소유. 범용 step 또는 통합 엔티티 프레임워크 강제 금지. defense는 고정 방어선과 facility runtime, 일반은 전진·게이트·장애물·구간, endless는 세그먼트 및 판 내 성장. 공통화는 실제 동일 계산에 한정. 별도 모드가 서로의 state를 읽거나 legacy mode 조건으로 우회하지 않음.

projection은 위치, 병력 표시, 적/시설/보스의 상태, HUD, 시각/오디오 cue. 새 sim의 상태 전체를 UI에 노출하지 않고 큰 배열의 매 tick deep clone 강제하지 않음. tick용 input log와 프레임 interpolation 분리, 시각 RNG가 game RNG를 소비하지 않음. 두 sim A/B를 교대로 실행해도 각각의 독립 실행 결과와 동일해야 한다.

## 6. 장면 엔진 공통 계약

```ts
type SceneDef = {
  id:SceneId; sourceRef:string
  system:'scenario'|'daily'|'camp'|'bond'
  trigger:string; condition:Condition; priority:number
  repeat:'once'|'repeat'; latePolicy:'defer'|'recall'|'omit'
  steps:SceneStep[]; variants?:unknown
}
type Condition =
  | {all:Condition[]} | {any:Condition[]} | {not:Condition}
  | {fact:string, op:'eq'|'gte'|'in', value:unknown}
eligible(scene:SceneDef, state:GameState, context:unknown): boolean
offer(trigger:string, state:GameState, context:unknown): SceneId[]
```

조건 fact는 registry에서 타입/값/출처를 검증한 것만 허용. unknown/미확정은 build error 또는 HOLD, JS eval 금지. 런타임에서 누락 fact는 false로 치환하여 NOT으로 뒤집지 않는다; 오류 상태를 전파하고 전체 조건을 fail closed. 실제 false와 데이터 불명/오류를 구분. all/any 빈 배열 등 의미 불명 입력은 validator 거부. scene context는 실제 승패/참가/공개/현장 facts 및 확정된 variant; 종료 후 장면을 다시 열면 기존 기록을 읽기만 하고 현재 조건을 재평가해 다른 보상/서사를 만들지 않는다.

### 6.1 사건·표시·읽기·선택의 분리

- 세계에서 발생한 사건/진행 milestone은 campaign/village 등 도메인 소유. 장면 occurrence는 이를 보여 주는 기록. 필수 메인 사건 진행은 장면 표시 완료 또는 skip 후 이어지는 continuation으로 처리할 수 있지만 optional 실제 열람/선택에 종속되지 않으며 보상을 지급하는 임의 대사 명령은 없다.
- occurrenceId는 단발 장면의 경우 고정 sceneId, 반복의 경우 승인된 trigger key(정산 run/방어 alarm/생활 순번 등)와 sceneId의 조합으로 생성. 반복 처리와 알림 이월에도 동일 trigger key 재사용. 장면 trigger 등록 시 당시 결과/참가자와 의미 앵커를 확정하고, 실제 시작 시에는 현재 현장/파견/경보/공개 자격을 별도로 재검사한다. 부적격이면 승인된 defer/recall/omit 적용.
- 표시 시작/중단은 실제 열람 아님. 완주(read)와 skip은 서로 다른 상태이며 skip 후에는 필수 읽기 가드가 열리지 않는다. 정식 미열람 장면의 재개 또는 재열람을 허용하는 경우만 read 상태 갱신 가능; 지난 이야기 replay는 선택/보상/해금/열람 상태를 변경하지 않는다. 이 정책의 세부 허용 여부는 원고 승인에 따름.
- 선택은 유효한 scene occurrence와 현재 step/option을 검증한 별도 command로 한 번만 확정. 해당 응답과 점수/보상/다음 cursor를 한 commit으로 저장. 선택하지 않은 상태에서 skip하면 임의 답변 또는 보상 생성 금지. 필수 선택에서 skip 허용 여부는 승인 정책으로 정의하고 fixture에서 검증.
- 합류 카드는 이미 commit된 지급 receipt를 표시/확인하는 UX이며 닫기/다시 열기/읽기 여부로 소유가 변경되지 않는다. 필수 메인 큐와 조건부 선택 추천 목록을 분리하되 저장된 pending occurrence를 중복 생성하지 않는다.

### 6.2 콘텐츠 빌드 및 SSOT 경계

- SCENARIO가 메인 순서/참조, cast 원본이 개별 대사/조건, 성장 정책이 보상/해금, 승인 asset manifest가 에셋의 소유자. 단일 원본을 연결해 실행 데이터로 생성한다. 기존 source index의 수동 편집이나 원고의 대사를 새 코드에 수기 복사하지 않는다.
- 기존 MD의 자연어 후보를 그대로 자동 번역하지 않는다. 현재 원고의 기계 판독 가능한 metadata를 사용하고, 불충분하면 소유 원본에 검수 가능한 구조화 필드/실행 명령을 추가한다(서사 총괄 승인). 원문과 구조화 필드가 동일 사실을 충돌되게 정의하지 않도록 validator 및 의미 검수. effectiveCondition 승인 가드를 인수하되 구 녹음 전용 조건은 현재 승인 공개 앵커 없이는 실행 금지. source index는 입력 추적 보조이며 채택 승인 자체가 아님.
- 생성 산출물은 source digest/승인 범위/schema version/catalog digest를 기록하고 재생성 --check, ID·참조·조건 타입·stage 집합/필수 자산·공개 경계·후보 제외 검증. 필수 공개 앵커 미결이면 해당 콘텐츠의 release build를 HOLD; 테스트 fixture는 release bundle에 포함하지 않는다. 원고 변경 시 사람이 승인한 구조화 입력을 갱신하고 자동 재생성한다.

SceneStep 최소: say(speaker,portrait,expression,text), narrate(text), background(asset), cg(asset), fade, sound, center, choice(options), emphasis. 장면 완주/skip/실제 열람·선택 확정은 공통 실행기 소유. replay는 별도 읽기 전용 세션. 경제/소유/필수 해금은 본문 명령이나 CG 클릭이 아니라 별도 gameplay command의 결과. 선택 응답은 최초 정식 scene에서만 validation/commit. 메인 사건 도중 optional scene interrupt 금지, 미열람 optional 보류/회상 정책 유지.

## 7. 첫 구현 검증 순서 및 중지 조건

1. 신규 빈 앱과 clean GameState, 신규 catalog 최소 fixture(프롤로그/P01 첫 판), command/revision/save adapter, 테스트 진입점.
2. 최소 전투 kernel + 게이트·이동·자동 사격 + 결과, 실제 플레이 입력 및 renderer projection. A/B 독립 sim, 고정 seed 검증.
3. 첫 수직 통합 V0: P01 프롤로그→L1 실제 이동·기본 +/− 게이트·자동사격·보스전→정산→뭉치 지급/합류→L2 출격 및 뭉치 스킬 실제 발동·효과(D06). 마을을 미리 열지 않는다. V1: P01 L15 실제 진행→마을 정착·보리 의료 및 성장. C09의 P02 첫 방어는 V1 이후 통합.
4. 방어 모드/시설, 모닥불·인연·경제·성장·무한모드 등을 공통 계약 위에서 병렬 확장, 승인 본편 데이터는 각 단계 채택.
5. C09는 V0부터 각 수직 슬라이스를 인수하며 V2 대표 방어 흐름까지 누적 검증한다. V3/C10에서 전체 승인 아트/콘텐츠 및 신규 기준 검증.

각 단계에서 불필요한 신규 framework, 기존 전체 main/core/store 의존, 마이그레이션 코드가 보이면 인수 중지 및 설계 수정. 구조 테스트: import 경계, 단일 상태 소유권, 렌더 read-only, seed 재현, 저장/정산 1회, 구 저장 격리. 30→80, P0/P1 중심. 현재 문서는 선행 설계로 실제 구현/테스트 없음. D01~D08은 확정이며 구체 라이브러리 버전·물리 모듈·수치·배포 전환은 필요 시 별도 확정. 구현 승인 게이트는 유지.
