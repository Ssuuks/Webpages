# BR-C — 신규 엔진 인터페이스 계약 (C01/C02 선행 제안)

[요구사항](BR-C-REQUIREMENTS.md) / [목표 설계](BR-C-IMPLEMENTATION.md) / [자산 인벤토리](BR-C-ASSET-INVENTORY.md). 코드 모델이 실제 구현에 착수하기 전 검토할 최소 계약이다. 구 저장/ID/API/해시 호환 없음. 아래 명칭·타입은 예시이며 구현 언어·디렉터리 구조는 승인 전 미확정. 실제 코드 아님.

## 1. 배포·기술 방향

- 기본 제안: 기존 브라우저 JS ESM + Canvas 기술 자산 유지, 신규 프로젝트 분리. 정적 파일로 빌드/배포, 로컬 저장, DOM-free 테스트. 현행 제품을 읽기 전용 비교판으로 남긴다.
- 신규 경로 후보 A: 같은 repo의 별도 앱 경로(예: squad-next/). 독립 entry/build/test/save/PWA cache; 기존 코드 직접 import 금지, 채택 자산은 독립 복사 또는 명시적 공유 데이터 경로. 기존 lore/아트 SSOT는 복제하지 않고 compiler가 읽는다. 추천안.
- B: 별도 신규 repo. 제품 분리 강하지만 원고·아트 공급과 PR 연계 비용 증가. C: 기존 squad/를 즉시 대체. 현재 동시 집필/아트 PR 및 비교 테스트에 충돌 위험, 출시 시점 전 비추천.
- TypeScript 선택은 코딩 모델 제안: JS+JSDoc 또는 TS 둘 다 가능. schema 검증과 타입 계약 우선. React/게임 프레임워크/ECS/서버 도입은 실질 이득 증명 전 제외. 새 앱 URL, 경로, 저장 prefix, 배포 전환은 승인 사항.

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

type GameState = {
  campaign: { cleared: Record<StageId, {bestStars:number}>, milestones: string[] }
  roster: Record<ActorId, {level:number, rank:number}> // 존재=소유
  loadout: {leader:ActorId|null, support:ActorId[], gun:string, ammo:string}
  npc: Record<ActorId, {discovered:boolean, accompanying:boolean, settled:boolean, location:string|null}>
  village: {visualTier:string, population:number, facilities:Record<string, unknown>, alarm:unknown}
  economy: {balances:Record<string, number>, items:Record<string, number>}
  growth: unknown; relationship: unknown; research: unknown; dispatch: unknown
  content: { completed:SceneId[], viewed:SceneId[], skipped:SceneId[], choices:Record<string,string> }
  receipts: unknown // 구현 시 범위/보존 정책 정의
}
type SaveEnvelope = {
  schemaVersion:number; revision:number; game:GameState
  active: ActiveActivity | null
}
type StageDef = {
  id:StageId; cycle:number; world:string; localIndex:number
  encounterId:string; unlock:Condition; onWinMilestones:string[]
}
type BattleConfig = {
  runId:RunId; mode:'campaign'|'patrol'|'endless'|'defense'
  stageId:StageId|null; encounterId:string; rulesVersion:string; seed:number
  loadoutSnapshot:unknown; initialStats:unknown
}
type BattleResult = {
  runId:RunId; mode:BattleConfig['mode']; stageId:StageId|null
  outcome:'win'|'loss'|'aborted'; stars:number
  participants:ActorId[]; metrics:unknown; actualRescues:number
}
type ActiveActivity =
  | {kind:'battle', config:BattleConfig, snapshot:unknown}
  | {kind:'scene', sceneId:SceneId, variantId:string|null, cursor:number, context:unknown}
  | {kind:'settlement', result:BattleResult}
```

unknown은 이 단계의 미정 상세이며 코드에서 validation 없이 무제한 확장하는 뜻 아님. active activity는 하나, pending scene/raid 등 대기는 별도 상태/파생 query. 전투 중 연출용 cut-in은 active scene으로 변경하지 않음. scene→battle 등의 전이는 명시적 application command. npc의 복합 상태는 실제 승인 플로우에 맞춰 상태 전이 제약을 둔다; settled와 소유/현장은 독립.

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

실행 순서: (1) 최신 저장 읽기/이미 처리된 command 또는 run 확인 → (2) 자격·revision·자원 검증 → (3) 복제된 상태에서 순수 도메인 계산 → (4) 정산/receipt/다음 activity를 함께 저장 → (5) commit 성공 후 표시/음향. 실패 시 영구 상태 변동 및 성공 화면 금지. 중복 run 정산은 원래 receipt 반환; 오래된 명령은 거부 또는 최신 상태에 명시적으로 재검증. 저장 adapter 후보 IndexedDB 단일 transaction 또는 검증된 신규 저장 구현; 기존 localStorage 방식을 무조건 계승하지 않는다. 웹 저장 한도·오프라인·브라우저 종료·동시 탭 검증 후 결정. 새 게임에 구 저장 키 접근 없음.

난수: 시드 생성(시스템 entropy)과 결정론적 RNG 분리. 전투 시드와 경제 transaction 시드 독립. 같은 command 재시도 시 결과가 바뀌지 않도록 seed를 command/저장 revision과 함께 고정하며 보상 확률을 UI 재시도로 재추첨하지 않음. wall clock은 파견 등 시간 정책에만 명시 입력. 전투 snapshot은 새 rulesVersion/seed/RNG/state/input 위치만 저장, 구 snapshot restore 분기 없음.

## 5. 일반/방어 전투 공유 계약

```ts
createBattle(config:BattleConfig, catalog:Catalog): BattleState
tick(state:BattleState, input:BattleInput): BattleState // 내부 가변 최적화는 허용, 세션 소유
project(state:BattleState): BattleProjection // 읽기 전용
result(state:BattleState): BattleResult | null
snapshot(state:BattleState): BattleSnapshot
restore(snapshot:BattleSnapshot, catalog:Catalog): BattleState
```

60Hz fixed step은 기존 asset에 맞춘 기본 후보. 입력은 tick별 좌우/스킬/선택; 렌더 시간과 독립. terminal state/카드 대기는 tick 정책 명시. 공통 kernel: 이동/충돌/피해/회복/투사체/상태효과/seeded RNG. Mode rule: spawn schedule, 목표, 보스 전환, gate/카드/시설, 승패/시간. defense는 고정 방어선과 facility runtime, 일반은 전진·게이트·장애물·구간, endless는 세그먼트 및 판 내 성장. 공통화는 실제 동일 계산에 한정. 별도 모드가 서로의 state를 읽거나 legacy mode 조건으로 우회하지 않음.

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

조건 fact는 registry에서 타입/값/출처를 검증한 것만 허용. unknown/미확정은 build error 또는 HOLD, JS eval 금지. scene context는 실제 승패/참가/공개/현장 facts 및 확정된 variant; 종료 후 장면을 다시 열면 기존 기록을 읽기만 하고 현재 조건을 재평가해 다른 보상/서사를 만들지 않는다.

SceneStep 최소: say(speaker,portrait,expression,text), narrate(text), background(asset), cg(asset), fade, sound, center, choice(options), emphasis. 장면 완주/skip/실제 열람·선택 확정은 공통 실행기 소유. replay는 별도 읽기 전용 세션. 경제/소유/필수 해금은 본문 명령이나 CG 클릭이 아니라 별도 gameplay command의 결과. 선택 응답은 최초 정식 scene에서만 validation/commit. 메인 사건 도중 optional scene interrupt 금지, 미열람 optional 보류/회상 정책 유지.

## 7. 첫 구현 검증 순서 및 중지 조건

1. 신규 빈 앱과 clean GameState, 신규 catalog 최소 fixture(프롤로그/P01 첫 판), command/revision/save adapter, 테스트 진입점.
2. 최소 전투 kernel + 게이트·이동·자동 사격 + 결과, 실제 플레이 입력 및 renderer projection. A/B 독립 sim, 고정 seed 검증.
3. 출격 전 장면→전투→정산→후속 장면→마을 최소 수직 통합. C09 전체(P02 첫 방어 포함) 전 조기 확인.
4. 방어 모드/시설, 모닥불·인연·경제·성장·무한모드 등을 공통 계약 위에서 병렬 확장, 승인 본편 데이터는 각 단계 채택.
5. C09 전체 통합 후 실제 아트/콘텐츠 전량 및 C10 신규 기준 검증.

각 단계에서 불필요한 신규 framework, 기존 전체 main/core/store 의존, 마이그레이션 코드가 보이면 인수 중지 및 설계 수정. 구조 테스트: import 경계, 단일 상태 소유권, 렌더 read-only, seed 재현, 저장/정산 1회, 구 저장 격리. 30→80, P0/P1 중심. 현재 문서는 선행 설계로 실제 구현/테스트 없음. 구체 코드 위치/기술 스택·저장 adapter·정확 수치는 코딩 총괄 및 사용자 승인 사항.
