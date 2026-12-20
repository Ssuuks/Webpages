# 숫자부대 · 엔진과 제품 연결 지도

[위키 홈](index.md) · [개발·진척·검수](development.md) · [엔진 관련 원본 전체](directory/engine.md)

**결정 → 데이터·연결 → 실행 → 화면 → 검수.** 수정할 때는 먼저 어느 단계의 문제인지 찾는다. 아래는 `9583bb9` 본편 호출 경로를 바탕으로 한 탐색 구조다. 세 기능이 독립 앱이라는 뜻은 아니다. [제품 진입점](../../../index.html) → [앱 흐름 `main.js`](../../../assets/main.js)가 공통 베이스와 전투·마을·서사를 연결한다.

- [공통 베이스](#공통-베이스): 진입·진행·저장·로딩
- [전투](#전투): 스테이지·피해·스킬·HD3·HUD
- [마을](#마을): 시설·경제·방어전·메뉴 · [기능·해금표](#마을-기능해금현재-분류) · [인물·건물 담당표](#캐릭터건물마을에서-맡는-일) · [마을·성장·정산 추적표](#마을성장정산-추적표)
- [서사](#서사): 원고·발동 조건·재생·복귀 · [본편 VN 실행 추적](#본편-vn-원고--실행-가능한-장면--저장--화면)
- [변경을 따라가는 예시](#변경을-따라가는-예시): 연결 누락과 화면 문제를 구별하는 법

## 공통 베이스

| 단계 | 어디서 확인하나 |
| --- | --- |
| 결정 | [PLAN](../../../PLAN.md)으로 제품 범위, [RULES](../../../RULES.md)와 [성장·해금 계약](../BR4-CONTENT-PROGRESSION.md)으로 진행·해금 규칙 확인. |
| 연결·실행 | [제품 앱 서비스](../../../assets/app/product.js)의 `bootProductApp`이 부팅·저장을 연결한다. UI는 앱 상태를 읽고 [명령 계약](../../../assets/app/commands.js)에 따라 요청한다. 영구 저장은 앱 서비스가 맡는다. [store.js](../../../assets/store.js)는 진행 기본값·읽기 계산, [save.js](../../../assets/save.js)는 방어전 결과 재시도 등 보조 경로로 구분한다. |
| 화면 | 버튼의 다음 화면·서사 복귀는 [main.js](../../../assets/main.js). [서비스 워커](../../../sw.js)는 배포 캐시, [패치 정보](../../../assets/patch.js)는 버전/변경 안내다. 캐시 문제와 진행 상태 문제를 혼동하지 않는다. |
| 검수 | 타이틀 → 출격 → 정산 → 다음 레벨, 그리고 재접속·중복 지급을 확인. 로딩은 [성능 검증 기록](../../ENGINE-PERF.md)의 기기·망·SHA 기준으로 비교한다. |

## 전투

[HD3 제품 연결 지도: C01 115판 보스, 병력·적·필드·상태 전환](hd3-product-links.md)

| 단계 | 어디서 확인하나 |
| --- | --- |
| 결정·배치 | [전투 제품 설계](../../product-design/BT-COMBAT-PRODUCT-PLAN.md), [HD3 리마스터 계획](../../product-design/BG3-HD3-REMASTER-PLAN.md). 실제 C01 스테이지·보스 배치는 [c1.js](../../../assets/c1.js), 전투 정의 조립은 [battle/product.js](../../../assets/battle/product.js). [적·보스 조회표](combat-index.md)의 등록이 특정 판 출현을 보증하지는 않는다. |
| 실행 | [캠페인 세션](../../../assets/battle/campaign-session.js) → [BR 런타임](../../../assets/battle/runtime.js) → [L2 엔진](../../../assets/battle/l2/engine.js). 피해·사거리·[표적](../../../assets/battle/targeting.js)·스킬 판정과 화면상의 체감은 따로 본다. |
| 화면 | [캠페인 화면 변환](../../../assets/battle/campaign-view.js)과 [전투 투영](../../../assets/battle/projection.js)이 결과를 표시 데이터로 전달한다. 기본 전투 표시는 [HD3 진입점](../../../assets/pix/bg3-source.js) → [도트 등록](../../../assets/pix/bg3-native-roster.js)·[그리기/VFX](../../../assets/render.js), 상태 표시는 [전투 HUD](../../../assets/battle/hud-status.js). HD3는 전투 계산 엔진과 같은 것이 아니다. |
| 검수 | 수치와 판정은 단위·시뮬레이션, 도트와 효과는 본편에서 이동·공격·피격·기술·죽음까지 확인. [아트 지도](art.md)의 납품 상태와 기본 렌더 등록 상태도 따로 본다. |

전투 성장 V3의 계약은 [엔진 설계서](../../../ENGINE.md#전투-성장-v3-cg-0102-집계-기반)를 따른다. CG-01·02는 집계·복원, CG-03·04는 1회차 캠페인(P01 v2.117.0, P02 v2.118.0부터 L1~35 새 출격 기본)의 공격·적 수치 동시 전환이다. CG-05·06은 V3 무한 카드·성장 HUD(v2.117.0부터 새 무한 출격 기본)와 캠페인 성장 HUD를 연결한다. 이어하기·2회차 이후·L36 이후·마을 방어전은 기존 경로다([CD-BAL §3.7](../../combat-design/CD-BAL-DESIGN.md#37-캠페인-성장-기준과-p02-v3-적용-2026-12-20-v21180-헤드리스)). CG-07의 [후보 맵 검수 도구](../../../tools/combat-growth-sim.mjs)는 기존 제품 전투 세션에서만 비교하며 본편 레시피를 바꾸지 않는다. 검수 출력은 아군 처치 크레딧과 접촉 소모·통과·전환 퇴장을 나누고, `--require-clear`는 후보 승리만 검사한다. [스테이지 제작기](../../../ENGINE.md#스테이지-제작기)는 레시피로 후보를 만들어 표준 세 편성으로 비교하고, 승인한 후보만 [본편 경로 데이터](../../../assets/battle/stage-routes.js)로 내보낸다. 본편은 같은 `mainStoryLevel`로 읽으며 자동으로 덮어쓰지 않는다.

### 스테이지 레시피와 전투 성장: 데이터에서 실제 실행까지

코드·데이터 대조 기준 [main `6e4e5ed`](https://github.com/Ssuuks/Webpages/commit/6e4e5ed211f842951d990fa8d9d2f98765935d4b), 레시피·등록 경로·V3 진입 행은 v2.118.0(CD-BAL 6)으로 갱신. **본편 연결**은 기본 출격 호출자가 읽는 경로, **검수 전용**은 호출자가 명시적으로 켜야 하는 경로, **후보**는 내보내기 또는 본편 반영 확인 전이다. 여기서 센 분모는 현재 제작기 입력 5행(P01 4·P02 1), 생성된 출격 길 4키, 캠페인과 무한모드의 기본 V3 진입 각 1경로다. C01 115판 전수 또는 전체 Test Lab·HUD 동작 검수는 아니다. 무한 밸런스 방향 [#575](https://github.com/Ssuuks/Webpages/pull/575)과 철창 머리 표식 [#579](https://github.com/Ssuuks/Webpages/pull/579)는 이 기준 본편 구현이 아니다.

| 무엇을 찾나 | 원본 → 소비처 | 적용 경계 / 먼저 확인할 시험 |
| --- | --- | --- |
| **C01 기본 판, 보스와 화면에 넘기는 길** | [`core.prepareLevel`](../../../assets/core.js#L3299-L3305) → [`createCampaignGenerator`](../../../assets/mode/campaign.js#L3-L41): 레벨·회차의 보정표 행의 `attempt`·`bare`로 판을 재구성하고 보정 필드를 복사한다. [`campaignScreen`](../../../assets/main.js#L77-L96)이 `mainStoryLevel` 결과를 표시용 판과 `createCampaignSession`에 전달한다. 세션은 [`projectCampaignStage`와 아레나 설정](../../../assets/battle/campaign-session.js#L175-L201)으로 넘긴다. 보스 ID는 [`c1BossDef`](../../../assets/c1.js#L51-L61)가 회차·월드의 조우/종료점으로 정한다. | 본편 연결. 길 데이터는 보스 ID·종료·서사·권리의 원본이 아니다. 학습·순찰·시연은 [`campaignLaunchOptions`](../../../assets/mode/campaign.js#L63-L71)의 별도 `kind`이며 승인 길의 캠페인 적용과 구분한다. |
| **레시피 입력, 시드와 변경할 수 있는 범위** | [`p01.json`](../../../tools/stage-plans/p01.json) · [`p02.json`](../../../tools/stage-plans/p02.json)(v2.118.0, P01 → P02 순서로 내보냄) → [`buildStageRecipes`](../../../tools/combat-stage-recipes.mjs#L133-L190) → `prepareLevel(stageId,1)`, [`makeCandidate`](../../../tools/combat-growth-sim.mjs#L113-L161)·[`applyRoute`](../../../tools/combat-stage-recipes.mjs#L75-L118) → `patchOf`가 [`STAGE_ROUTE_KEYS`](../../../assets/battle/campaign-session.js#L20) 중 변경한 길 필드만 뽑는다. 입력 `seed`는 생성용, 세션 `level.seed`는 제품 기준값으로 되돌린다. | 검수 전용. 제작기 범위는 V3 캠페인 L1–35(`GROWTH_V3_CAMPAIGN_END`; [`combat-growth-sim` CLI](../../../tools/combat-growth-sim.mjs#L272-L299)도 같음). 보호판 P01 1·2·3·5·10·15, P02 20·25·30·35는 T0/original에서 경로 레버 `opening`·`firstSupply`·`moveSupply {from,z}`(작성된 양수 증원 줄을 값 그대로 앞으로)만 변경 가능. 별도 적/보스 HP 프로필은 미리보기용이고 내보낼 수 없다. [입력·시드·보호판·P02·moveSupply 테스트](../../../tests/ar-combat-growth/recipe-input.mjs). |
| **같은 편성에서 원본·후보 비교** | [`standardFormations` → `checkStageRecipes`](../../../tools/combat-stage-recipes.mjs#L199-L240). 유리/평범/불리는 각각 상한/기대/무강화 편성, 공통 greedy 입력. 원본은 이미 승인된 `STAGE_ROUTES`를 포함할 수 있는 **현재 본편 기준 길**이다. 후보는 바꾼 임시 테이블을 같은 `mainStoryLevel`로 읽으며, 내보낼 수 없는 HP 프로필은 준비한 판 객체로만 실행한다. | 검수 전용. 같은 길이 이미 본편 표에 있으면 원본과 후보가 같을 수 있다. 실제 fingerprint가 다르면 `applied:false`/후보 미적용; 패배가 아니다. 제품 내 사용자 조작·밸런스 승인과 별도. [`runTrial`/관측](../../../tools/combat-growth-sim.mjs#L210-L262)와 [CLI의 `--require-clear`](../../../tools/combat-growth-sim.mjs#L272-L299)는 후보 승리 판정과 그 밖의 비교 지표를 분리한다. |
| **어떤 후보가 런타임 등록되나** | [`exportRoutes`](../../../tools/combat-stage-recipes.mjs#L278-L299)의 재생성·승인 ID 검사 → [생성 파일 `STAGE_ROUTES`](../../../assets/battle/stage-routes.js). 각 항목은 `{scope,base,routed,candidate,patch,recipe}`; 키는 `cycle:L`. [`mainStoryLevel`](../../../assets/battle/campaign-session.js#L33-L51)은 `kind`, 범위, 원본 fingerprint, 승인 ID와 길 필드, 적용 후 fingerprint를 확인하고 불일치 시 원본 사용. | 현재 등록 4키 모두 `growthV3`: `1:10` `L10-opening-5m`(`foes`), `1:14` `L14-supply-24`(`rows`), `1:15` `L15-supply-230m`(`rows`, v2.118.0), `1:18` `L18-supply-312m`(`rows`, [P02 계획](../../../tools/stage-plans/p02.json), v2.118.0). **새 1회차 V3 출격에 적용**, 이어하기의 기존 규칙 판·학습·순찰에는 미적용. 등록 표는 P01 → P02 계획을 빈 표에서 차례로 내보낸 결과와 같아야 한다. 계획의 `L14-opening-8m`은 승인·등록 없음. 범위 `all`은 지원하지만 현재 없음. 승인 ID에 범위도 포함되고 변경 시 재승인, 기존 후보 교체는 `replace:true`, 같은 판의 폐기+승인 동시 거절. [내보내기·미적용 회귀](../../../tests/ar-combat-growth/recipe-input.mjs). |

| 성장의 어느 단계인가 | 실제 원본·호출과 소비처 | 범위 |
| --- | --- | --- |
| **활성화·수치 전환 (CG-03·04)** | 본편 [`campaignScreen`/ `endlessScreen`](../../../assets/main.js#L81-L100)은 새 출격에 [`campaignLaunchOptions`/`campaignGrowthV3`](../../../assets/mode/campaign.js#L66-L69)(1회차·L1~[`GROWTH_V3_CAMPAIGN_END`](../../../assets/c1.js#L71) = 35)와 무한 `growthV3:true`를 넘기고, 이어하기는 저장 값을 쓴다. [`createCampaignSession`](../../../assets/battle/campaign-session.js#L184-L210)은 `growthV3:true`를 세션 설정의 고정 참조값 [`campaignGrowthReference`](../../../assets/battle/campaign-session.js#L183)(= min(`par`,150) × 0.7)로 바꾸고, [`c1GrowthPilotOpening`](../../../assets/c1.js#L79-L87)의 L8·9·11을 검수에서만 적용한다. 적 HP와 저지 환산은 [BR 런타임](../../../assets/battle/runtime.js#L311-L313) 및 [`growthEncounterScale`](../../../assets/battle/forces.js#L22-L27); 본대·특수병·대장 기본 공격은 [`forces.js`](../../../assets/battle/forces.js#L110-L136)가 DPS 예산을 1회 적용 피해로 변환한다. | 본편 연결(새 1회차 L1~35). 고정 참조 B와 현재 병력 N, 구간 최고 병력 P는 서로 다르다. L8·9·11의 V3 오프닝 코드는 L10·14 승인 길 데이터와 소유처가 다르다. [수치 전환 회귀](../../../tests/ar-combat-growth/cutover.mjs). |
| **집계·저장·복원 (CG-01·02)** | [`runtime.js`의 kill 경로](../../../assets/battle/runtime.js#L528-L543)에서 적의 성장 자격과 아군 역할/이벤트를 확인해 K(`eligibleKills`) 집계. D(`distanceMm`)는 [전진 최고점 갱신](../../../assets/battle/runtime.js#L612-L630)과 [`growth.js`](../../../assets/battle/growth.js#L40-L63)의 구간 누적·정수 mm 계산, P는 `squad.segmentPeak`. [체크포인트](../../../assets/battle/runtime.js#L1001-L1006)에는 K와 좌표·누적 원본 및 분대 상태만 보존하고 배율·역할·성장 단계는 재계산한다. [v5 판 복원 분기](../../../assets/battle/runtime.js#L280-L299)는 그 시점에서 시작해 이전 처치/이동을 소급하지 않는다. | 런타임에는 집계가 있어도 일반판 피해·성장 HUD에 자동으로 연결되지는 않는다. `runTrial`의 원인별 처치/접촉 소모/통과/전환 퇴장/보스 관측은 [검수 시험](../../../tests/ar-combat-growth/stage-sim.mjs)에서 대조. 획득·보상·영구 성장 저장과는 다른 판 안 상태다. |
| **무한 카드와 HUD (CG-05·06)** | [`makeEndlessProduct`](../../../assets/battle/endless-product.js#L81-L106)의 명시적 V3는 고정 B=100을 사용. [`mode/endless.js`](../../../assets/mode/endless.js#L9-L36)가 V3 제안의 본대/대장 카드와 구형 병력 카드 노출을 구분하고, [선택 처리](../../../assets/battle/endless-product.js#L123-L132)가 BR 명령으로 위임한다. HUD의 성장 상태는 [`runtime.view`](../../../assets/battle/runtime.js#L978-L999) → [`buildView`](../../../assets/battle/projection.js#L39-L68)의 V3 전용 `growth` → [`syncCampaignView`](../../../assets/battle/campaign-view.js#L74-L84)·[단계 진입 cue](../../../assets/battle/campaign-view.js#L143-L152) → [`growthStatusModel`](../../../assets/battle/hud-status.js#L27-L36): 운영형 병력, 공격형 처치, 방어형 진군, 구간 최고 표시. | 새 무한 출격(v2.117.0)과 V3 캠페인 출격은 이 경로, 이어하기의 기존 규칙 판은 기존 경로. 캠페인 성장 문턱은 [`GROWTH_PACE.campaign`](../../../assets/battle/growth.js)(5처치 또는 100m마다 +10%), 무한은 CG-01(100처치·10m마다 +5%). 성장 표시와 별개인 일반 HUD(회복, 보스, 스킬), 다른 모드의 표시·실기기는 후속 대조. |

재현: 저장소 루트에서 <code>node squad/tools/combat-stage-recipes.mjs squad/tools/stage-plans/p01.json --matrix</code>(표준 편성) 및 <code>node squad/tools/combat-stage-recipes.mjs squad/tools/stage-plans/p01.json --export-dry</code>(승인 출력만, 디스크 불변). 캠페인 성장 밸런스 판정 표(영웅 9명 × 유리·평범 × 두 봇 × 기존/V3, L2~35)는 <code>node squad/tools/combat-balance-matrix.mjs run --jobs 4</code> → <code>summary</code>로 다시 만들며, 커밋된 결과는 [CD-BAL §3.7 재현](../../combat-design/CD-BAL-DESIGN.md#37-캠페인-성장-기준과-p02-v3-적용-2026-12-20-v21180-헤드리스)과 [`cd-bal-v2.118.0/`](../../combat-design/cd-bal-v2.118.0/summary.md)에 있다. 생성 파일 수동 수정 대신 계획 입력과 범위를 먼저 확인한다. 전체 실행 검수는 [위키 갱신과 검증](contribute.md)을 따른다.


### 실제 전투 HUD: 엔진 값과 표시 위치

기준: [main `de8759c`](https://github.com/Ssuuks/Webpages/commit/de8759c2a3121390b9c20934fc268f303e722fc4). 제품의 [HUD DOM](../../../index.html#L854-L863)과 [프레임 갱신](../../../assets/main.js#L4803-L4821), HD3의 Canvas를 분리한다. 공통 전투 화면을 쓴다고 모든 모드에 같은 상태가 있다는 뜻은 아니다.

| 화면에서 읽는 것 | 실제 런타임 → 표시 | 언제 보이나 / 검증 |
| --- | --- | --- |
| **현재 병력** · Canvas 숫자판 | [투영의 `n`](../../../assets/battle/projection.js#L63-L70) → [`syncCampaignView`](../../../assets/battle/campaign-view.js#L73-L89)의 `squad.n` → [숫자판 배치](../../../assets/render.js#L4437-L4470). 같은 값에 부대 그림의 실제 좌우·앞·뒤 경계를 붙인다. | 본대 옆 우선, 여유 없으면 아래 또는 기존 자리. 스킬 DOM과 게이트 숫자를 피한다. 게이트에 가까우면 희미해질 수 있다. [숫자판 배치 단위](../../../tests/ar-bg3/squad-count-badge.mjs). |
| **회복 가능 병력·자동 회복 속도** · 상단 DOM | [`runtime.view`](../../../assets/battle/runtime.js#L990-L999)의 주기 회복 계산 + 분대 `pool` → [보기 투영](../../../assets/battle/projection.js#L63-L70) → [`hudStatusModel`](../../../assets/battle/hud-status.js#L38-L72). | `run/arena/offer`에서 줄 사용. 자동 회복률은 엔진이 `run/arena`에 넘기고, 잔여 풀이 없으면 HUD는 대시. 의무병 수가 아니라 실제 초당 회복량이다. 제품은 [`setLiveHud(true)`](../../../assets/main.js#L103-L105)로 구형 Canvas 잔여 회복 뱃지를 중복 표시하지 않는다. |
| **일시 강화·남은 시간** · 상단 DOM | [`timedMods`](../../../assets/battle/projection.js#L85-L89) → [대상 이름·시간 모델](../../../assets/battle/hud-status.js#L38-L51). 모드 ID·대상 및 초를 읽되 영구 효과, 만료 효과나 등록되지 않은 효과는 표시하지 않는다. | 실제 스킬 컷인 동안 상단 회복·강화 행만 가리고 최신 값은 계속 갱신한다. 진행 바와 보스 체력은 별도다. [회복·효과·컷인 회귀](../../../tests/ar-bg3/unit.mjs). |
| **진행률·보스 체력** · 상단 DOM / **예고·발동·저지** · 보스 옆 DOM | [진행률·HP](../../../assets/main.js#L4810-L4817)는 진행 계산/보스 `hp/max`를 읽는다. 보스 옆은 [전투 보기에서 보스 상태](../../../assets/battle/campaign-view.js#L113-L122) → [Canvas에서 산출한 CSS 앵커](../../../assets/render.js#L3860-L3867) → [보스 패턴 DOM](../../../assets/battle/hud-status.js#L88-L117). | 예고·발동·경직·저지는 HP 자체가 아니라 패턴 상태와 실제 저지 누적치를 읽는다. 보스 옆은 살아 있는 아레나 보스·유효한 앵커·상태가 있어야 표시하며 등장 컷인 때 숨긴다. 상단 패턴은 [별도 DOM](../../../assets/main.js#L2138-L2149). [보스 표시 시험](../../../tests/ar-bg3-boss/unit.mjs)과 [실시간 패턴 시험](../../../tests/ar-bg3/unit.mjs). |
| **영웅 스킬 준비** · 터치 HUD 버튼 | [세션 `facts().hero.ready`](../../../assets/main.js#L4542-L4555)를 우선 사용하고, 읽기 자료가 없으면 충전·재사용·발동 시간으로 판단한다. | 제품 전투에서 터치와 영웅이 있어야 [이 버튼](../../../assets/main.js#L510-L522)이 보인다. ‘준비!’/‘발동 중’/‘재사용 대기’는 버튼 표시 상태이며, PC 입력·원본 수치와 별개다. |
| **전투 성장** · 상단 DOM | [V3의 `growth`만 투영](../../../assets/battle/projection.js#L63-L67) → [역할별 표시·문턱의 강조](../../../assets/battle/hud-status.js#L27-L36). | 일반 본편 표시가 아니다. 명시적 V3로 실행한 캔페인/무한 검수에서만 본다. [성장 HUD 시험](../../../tests/ar-combat-growth/cards-hud.mjs). |

동작 줄이기와 저사양은 연출 설정이다. 위 수치를 새로 계산하는 경로로 해석하지 않는다. 컷인 때문에 숨기는 동작의 기준은 설정 명칭이 아니라 렌더러가 실제로 보고하는 컷인 상태다. 툴·소스·단위 시험 점검이며 모바일 화면 배치 전체를 새로 실측한 것은 아니다.


## 마을

| 단계 | 어디서 확인하나 |
| --- | --- |
| 결정·해금 | [PLAN](../../../PLAN.md), [마을 리마스터 계획](../../village-design/VD-REMASTER-PLAN.md). 주민·시설·마을 단계/진입 규칙은 [town.js](../../../assets/town.js)와 [성장·해금 계약](../BR4-CONTENT-PROGRESSION.md)을 대조한다. |
| 실행 | [village.js](../../../assets/village.js)는 마을 이벤트·일과 연계, [defense.js](../../../assets/defense.js)와 [facilities.js](../../../assets/facilities.js)는 시설·배치·방어 규칙. 실제 방어전 실행은 [raid-session.js](../../../assets/battle/raid-session.js)에서 전투 런타임으로 넘어간다. |
| 화면 | [townview.js](../../../assets/townview.js)는 **정적 마을 그림과 해금된 메뉴**를 조립한다. 별도 이동형 맵 엔진이 아니다. 배경·마을 원화는 [settlementart.js](../../../assets/settlementart.js), 방어 화면은 [raidview.js](../../../assets/raidview.js). |
| 검수 | 첫 정착 전후 메뉴 차이, 인연 접근, 시설 구매 후 표시·저장, 직접 방어 → 정산 → 마을 복귀를 확인한다. |

### 마을 기능·해금·현재 분류

**신규 C1 1회차 기준.** ‘정착’은 C1 L15 승리만이 아니라, 첫 정착 장면 `dawn1_1`을 정상 열람하거나 건너뛴 기록까지 저장된 상태다. 정착 전에는 지역 선택과 이미 합류한 영웅의 편성만 별도 경로에서 이용한다. [정착 조건](../../../assets/c1.js#L67-L77) · [메뉴·탭 인벤토리](../../../assets/townview.js) · [기능·저장 분리](../../../assets/app/commands.js). 아래서 **탭 노출**과 **탭 안에서 실제로 할 수 있는 행동**을 구분한다.

**분류 기준:** 현행 main의 실동작을 기준으로 설명하되, 마을 메뉴 소속과 제거 범위는 #607 적용안을 표시한다. **시험 전용·탭만 노출·자동 처리**는 플레이어가 지금 실행할 수 있는 메뉴가 아니다.

| 이름 | 구체적인 설명 | 해금 시점·조건 | 현재 분류 |
| --- | --- | --- | --- |
| 출격 | 플레이어가 마을 하단에서 다음 판에 출격해 캠페인을 진행한다. | 정착 전부터 출격 가능. 마을 하단 버튼은 정착 후. | 공통 |
| 이어하기 | 플레이어가 저장된 진행 중 전투를 골라 같은 판을 이어서 한다. | 재개 가능한 전투 저장이 있을 때. | 공통 |
| 설정·세이브 관리 | 플레이어가 타이틀이나 인게임 메뉴에서 조작·표시 설정을 바꾸거나 세이브를 관리한다. | 첫 정착 전부터. 메뉴 경로에 따라 노출 항목이 다름. | 공통 |
| 지역 선택 | 플레이어가 지역 지도에서 열린 판을 골라 출격 준비 화면으로 들어간다. | 정착 전부터. 판은 진행도에 따라 개방. | 작전본부 |
| 지난 이야기 | 플레이어가 목록에서 지난 장면을 골라 다시 본다. | 정착 후 마을 탭. 다시 볼 수 있는 장면은 이력에 따름. | 작전본부 |
| 전투 기록 | 플레이어가 기록에서 캠페인 승패나 무한모드 도달 기록을 확인한다. | 정착 후 마을 탭. 설정 진입은 별도. | 작전본부 |
| 의뢰 | 플레이어가 게시판의 의뢰와 목표를 보고, 대상 캠페인 판에서 조건을 채워 보상을 얻는다. | C1 L115 승리 후 탭. 과제는 2회차 출격이 필요하며 경보·침식 시 제한. 현행 일반 진행은 2회차 출격 불가. | 작전본부 · 탭만 노출 |
| 원정 지도 | 플레이어가 지도에서 원정 지역과 진행 기록을 확인하고 원정에 들어간다. | 개발용 시험 주소에서만 노출. C1 엔딩만으로 열리지 않음. | 작전본부 · 시험 전용 |
| 경보·직접 방어 | 플레이어가 경보에서 습격 브리핑을 열고 수비대를 직접 조작해 행렬을 막는다. | C1 L20 승리 뒤 첫 행렬. 처리할 행렬이 있을 때 경보 노출. | 마을 경보·습격 브리핑 |
| 수비대 | 플레이어가 막사에서 병력을 모집하고 병과 조·장비를 훈련하거나 강화해 방어 전력을 높인다. | 첫 행렬로 수비대가 결성되면 탭 개방. 모집·훈련·승급은 각각 병력·진행·재화 조건. | 작전본부 · #607 이전 행정부 |
| 방어 시설·복구 | 플레이어가 시설을 건설·강화해 방어전에 활용하고, 침식 피해가 생기면 복구한다. | 수비대 결성 후 탭. 시설별 자원·설계도·설치 칸 및 복구 대상 조건. | 작전본부 · #607 이전 행정부 |
| 자동 방어 | 플레이어가 습격 브리핑에서 자동 방어를 골라 직접 조작 없이 방어 결과를 정산한다. | 미처리 행렬과 가동 중인 감시탑 필요. 기본 감시탑 지급은 C1 L30 승리 뒤. | 습격 브리핑 |
| 위임 방어 | 플레이어가 습격 브리핑에서 비용을 내고 방어를 맡긴 뒤 결과를 받는다. | 미처리 행렬이 있고 1회차 엔딩 이후. | 습격 브리핑 |
| 동료 호출 | 플레이어가 무전탑에서 부품을 써 동료 한 명의 신호를 무작위로 받는다. | C1 L115 승리 후 첫 엔딩 확인. 부품 필요. | 작전본부 → 무전탑 · #607 이전 행정부 |
| 신호 배분·성장 | 플레이어가 고르는 신호를 원하는 동료에게 주고, 모인 신호를 써 성급 또는 공명을 올린다. | 무전탑 개방 후. 배분할 신호 보유, 성장별 비용 충족. 공명은 5성부터. | 작전본부 → 무전탑 |
| 부품 꾸러미 | 플레이어가 무전탑에서 코인을 내고 동료 호출에 쓰는 부품을 산다. | 무전탑 개방 후. 코인과 출격일별 구매 횟수 조건. | 작전본부 → 무전탑 |
| 파견 | 플레이어가 편성하지 않은 동료를 밝혀 놓은 원정 지역에 보내고, 출격 3번 뒤 돌아오면 보상을 받는다. | 2회차 L20 승리와 밝힌 원정 지역 필요. 현행 일반 신규 진행에서는 실행 불가. | 무전탑 · 호출과 별도 잠금 |
| 영웅 편성 | 플레이어가 합류한 동료를 대장이나 지원 칸에 넣어 다음 출격 조합을 바꾼다. | 대장은 합류 후. 훈련소 탭은 정착 후. 지원은 C1 엔딩 확인과 칸·역할 조건. | 훈련소 · 정착 전 별도 편성 |
| 대장 강화 | 플레이어가 동료 상세에서 코인을 써 대장 레벨과 전투 능력을 높인다. | 정착 후. 동료 보유·코인·진행별 상한 필요. | 훈련소 → 영웅·편성 |
| 시작 병력 강화 | 플레이어가 코인을 써 다음 전투를 시작할 때 받는 병력 수를 늘린다. | 정착 후. 코인·진행별 상한 적용. | 훈련소 → 병력·화력·보급 |
| 화력 강화 | 플레이어가 코인을 써 출격할 부대의 기본 화력을 높인다. | 정착 후. 코인·진행별 상한 적용. | 훈련소 → 병력·화력·보급 |
| 코인 보급 강화 | 플레이어가 코인을 써 캠페인 전투 정산에서 받는 코인 보너스를 높인다. | 정착 후. 코인·진행별 상한 적용. | 훈련소 → 병력·화력·보급 |
| 탄종 선택 | 플레이어가 얻은 탄종 하나를 골라 다음 캠페인 출격의 사격 효과를 바꾼다. | 정착 후 탭. 작렬탄 ★40·속사탄 ★70·빙결탄 ★100, 관통탄 C2-P01 진입. 별 소비 없음. | 훈련소 → 탄종 |
| 연구 | 플레이어가 현장 노트로 열린 연구 선택지를 골라 이후 원정의 효과를 조정한다. | 2회차 L30 승리부터. 각 쌍은 현장 노트 수 조건. 현행 일반 신규 진행에서는 불가. | 훈련소 · 원정 전용 |
| 인연 | 플레이어가 합류한 동료의 인연을 쌓고 조건을 채워 열린 장면을 읽는다. | 정착 후. 동료 합류·인연 점수·선행 장면 조건. 제품 원고 미연결 장면 제외. | 모닥불 |
| 일상 | 플레이어가 그날 찾아온 동료에게 말을 걸어 짧은 일상 대화를 보고 인연을 얻는다. | 정착 후 탭. 방문자별 출격 기준 하루 한 번. | 모닥불 |
| 특별 대화 | 플레이어가 모닥불의 질문에 답하고 동료의 반응을 보며 인연을 얻는다. | 탭 기준 L10 승리 또는 엔딩. 실제 질문은 최초 정착/직전 답변 뒤 출격 5일과 해당 대본·선행 조건. | 모닥불 |
| 주민 명부 | 플레이어가 지역 선택이나 행정부에서 구조·합류한 주민의 목록을 확인한다. | 현 main 정착 후. #607은 진입점 제거, 다시 열리지 않음. | #607 제품 UI 제외 |
| 생활 시설·꾸미기 | 플레이어가 행정부에서 장소별 생활 시설 상태와 꾸미기를 확인하고, 소유한 꾸미기를 배치한다. | 현 main 정착 후; 구매·배치는 개별 조건. #607은 진입점 제거. | #607 제품 UI 제외 |
| 만족도 화면 | 플레이어가 생활 시설 화면에서 마을의 만족도 점수·단계와 보너스를 확인한다. | 현 main 정착 후 생활 시설에서 표시. #607은 화면 제거. | #607 제품 UI 제외 |
| 만족도 자동 효과 | 게임이 꾸미기 보유량과 생활 시설 단계로 만족도를 계산해 전투 정산 코인과 이주민 보너스에 반영한다. | 점수 25·55 기준. 기존 저장·효과는 #607에서도 유지. | 자동 처리 · 메뉴 아님 |
| 주민 수·마을 날짜 | 게임이 구조·이주 등으로 얻은 주민을 합산하고 출격을 마을의 하루로 세어 HOME에 표시한다. | 마을 표시 정착 후. 계산은 해당 진행·출격에 따름. | 마을 HOME 표시 · 조작 없음 |

**코드 확인 위치:** [의뢰](../../../assets/quest.js#L99-L109) · [원정·무전탑 플래그](../../../assets/main.js#L2442-L2463) · [편성·강화](../../../assets/domain/roster.js) · [훈련소 상한](../../../assets/catalog/roster-legacy-data.js#L87-L149) · [탄종 지역 조건](../../../assets/c1.js#L7-L18) · [연구](../../../assets/lab.js#L8-L41) · [인연·일상·특별 대화](../../../assets/bond.js#L14-L159) · [수비대](../../../assets/guard.js) · [건설과 방어](../../../assets/defense.js) · [호출·신호](../../../assets/mates.js) · [파견](../../../assets/send.js#L11-L42) · [마을 집계](../../../assets/town.js#L49-L62) · [만족도 계산과 적용](../../../assets/deco.js#L169-L188).

**훈련소 세부 잠금.** [실제 합류 지급](../../../assets/domain/roster.js#L201-L215)과 [현재 지급표](../../../assets/catalog/roster-legacy-data.js#L2-L11) 기준으로, C1 뭉치 L1·모루 L5·보리 누적 ★50·나비 L25·방울 L30·쪽지 L45·이슬 L65·영차 L80·짤랑 L115. 정착 직후 대장 상한은 Lv3, C1 L35/L55 승리 뒤 Lv4/Lv5. 엔딩 후 성장 단계와 지원 칸은 별도 조건이며, 옛 캐릭터 설정표의 합류 수치를 가져다 쓰지 않는다.

**세부 해금.** 첫 정착 직후 병력·화력·보급 강화 상한은 Lv6, C1 L21/L28/L37/L48 승리 후 각각 Lv7/8/9/10. 인연 단계 1–5의 점수 문턱은 0/10/30/60/100이며 선행 장면 조건은 별도. 연구는 현장 노트로 열리는 옵션 6쌍을 고르는 방식이다.

**쪽지의 마을 역할.** [인물 원고](../cast/cat.md#L7-L15)에서 쪽지는 피난민 배급·명부·대피 계획을 맡다가, [C1 L40 발견](../../../assets/catalog/narrative-product.js#L26797)과 C1 L45 전투 동료 지급을 거쳐 [C1 L50 승리 후 `c1p03_ep3`](../../../assets/catalog/narrative-product.js#L4761)에서 배식 시간·수비대 교대·경보 문제를 주민들과 조정한다. [L50 승인 원고](../../../lore/SCENARIO.md#L501-L529)의 ‘행정부’는 주민 운영 모임을 말한다. 건물 배정·직책 슬롯·코인 보너스를 주는 쪽지 전용 기능은 아니다. [쪽지 위키](heroes/hero-cat.md) · [서사 지도](narrative-links.md#쪽지와-마을-행정부).

### 캐릭터·건물·마을에서 맡는 일

**현재 HOME은 기능별 탭이다.** [건물 코드의 `BUILDINGS.who`](../../../assets/town.js#L153-L164)는 예전 건물 화면의 담당/안내 메타데이터다. 실제로 이 사람이 있어야 버튼이 열리는 조건이 아니다. [설정상 역할의 우선 출처](../../../lore/SYSTEMS.md#L83-L113)·개별 원고·제품 장면을 서로 구분한다.

| 캐릭터 | 건물·장소 / 맡는 일 | 제품 연결 상태 |
| --- | --- | --- |
| [뭉치](heroes/hero-mungchi.md) | 경비대 출신. 주민을 정리하고 현장 지휘. 본부·훈련소·무기고에 뭉치 이름이 남아 있다. | 건물 이름표는 레거시. 작전·훈련·탄종 메뉴의 잠금은 뭉치 소유와 별개. [원고](../cast/mungchi.md#L18-L24) |
| [모루](heroes/hero-fox.md) | 휴게소 국밥집·마을 식사. 주민을 챙기고 음식을 마련한다. | 이야기에 실제 등장. 식당 운영 버튼이나 별도 식사 경제를 뜻하지 않음. [첫 마을과 식당](../../../lore/SCENARIO.md#L151-L181) |
| [보리](heroes/hero-bori.md) | 고개 보건소 간호, 주민 돌봄과 연구. 동료 숙소의 레거시 안내 이름. | 방어전 의무실이나 훈련소 연구 탭을 보리가 해금시키지는 않음. [원고](../cast/bori.md#L9-L15) |
| [나비](heroes/hero-nabi.md) | 눈보라 기지에서 경계·저격. | 마을의 수비대 인사 담당으로 확정된 것은 아님. [원고](../cast/nabi.md#L8-L20) |
| [방울](heroes/hero-penguin.md) | 대외 무전·연락, 주민 소식 전달. 무전탑의 레거시 안내 이름. | 무전탑 호출/파견 해금은 엔딩·진행 조건. 딸깍의 마을 방송과 구분. [원고](../cast/penguin.md#L5-L16) |
| [쪽지](heroes/hero-cat.md) | 피난민 배급·명부·대피·수송 계획. C1 L50 광장에서 배식·교대·경보를 조정하고 주민 운영 모임 이름을 제안. | 실제 서사 역할. 행정부를 없앴다는 뜻이 아니며, 명부/생활 시설/만족도 UI 제거와 별개. [장면·시점](narrative-links.md#쪽지와-마을-행정부) |
| [이슬](heroes/hero-sprite.md) | 숲길 탐색·채집·사냥·추모 장소. 약초 찻집은 이전 생활 시설 표에 나온다. | 현행 클릭 메뉴나 마을 정찰 책임자로 두지 않음. [원고](../cast/sprite.md) |
| [영차](heroes/hero-newt.md) | 발전 시설 작업반장, 설비·현장 안전과 기술 교육. | 방어 시설 코드의 ‘안전모’와 동일 인물이라고 보지 않으며 자동 수리 보너스도 없음. [원고](../cast/newt.md#L5-L12) |
| [짤랑](heroes/hero-puppy.md) | 표·기념품·장사. 마을 장식 상점은 후보. | 현행 마을 상점 담당으로 연결되지 않음. [원고](../cast/puppy.md#L5-L10) |
| [으뜸](heroes/hero-eutteum.md) · [딸깍](heroes/hero-click.md) | 으뜸: 무기·탄종 연구. 딸깍: 마을 방송·음향·행사(후속 서사). | 현행 연구·무전탑을 운영하는 역할로 구현되지 않음. 예전 표의 ‘연구소=딸깍’은 이행 비교값. [현행 역할 구분](../../../lore/SYSTEMS.md#L83-L85) |
| 촌장(할머니) | 첫 정착을 제안하고 지붕·숙소·주민 일을 조정. 첫 행렬을 안전하게 해결한 뒤 주민이 촌장으로 세운다. L50에 쪽지의 제안을 받아들인다. | [촌장 승인 원고](../key-characters/chief.md#L3-L20) · [실제 취임 장면](../../../assets/catalog/narrative-product.js#L2558-L2573). 보급창 이름표와 별개. |
| 대장장이 · 꼬마 도깨비 · 안전모 | 옛 데이터에서 각각 대장간 · 수비대 막사 · 방어 시설 안내 이름. | 현재 탭의 실제 종사자·해금 조건으로 확인되지 않음. [건물 코드](../../../assets/town.js#L153-L164) |

## 서사

[본편·합류 장면 인덱스](narrative-links.md) · [인연·모닥불](narrative-optional.md) · [일상](narrative-daily.md)

| 단계 | 어디서 확인하나 |
| --- | --- |
| 결정 | [설정·공개 순서 지도](canon.md) → [메인 원고](../../../lore/SCENARIO.md)·[캐릭터 원고 목록](directory/canon.md). 등장·퇴장 및 정체 공개는 승인 원고를, 미결 건은 [#562 검토 보드](https://github.com/Ssuuks/Webpages/pull/562)를 본다. C02 초안은 런타임 연결의 증거가 아니다. |
| 제품 연결 | [서사 연결 대장](../narrative-intake.json) → [생성 도구](../../../tools/build-narrative.mjs) → [제품 장면 카탈로그](../../../assets/catalog/narrative-product.js). 대사·조건은 생성 파일이 아니라 승인 원고와 연결 대장에서 수정한다. |
| 실행·재개 | [장면 조건](../../../assets/domain/narrative-condition.js)과 [장면 큐](../../../assets/domain/scene.js)가 노출 후보를 선택한다. [main.js](../../../assets/main.js)의 `continueSceneRoute`와 앱 서비스가 활성 장면·복귀 경로를 잇는다. |
| 화면 | [storyview.js](../../../assets/storyview.js) → [VN 플레이어](../../../assets/vn-player.js). 표정·배우 그림은 [vn-pose.js](../../../assets/vn-pose.js), 배경 키는 [settlementart.js](../../../assets/settlementart.js), 합류 카드 아트는 [join-art.js](../../../assets/join-art.js). 카드 전 영상 재생과 카드 자체는 구분한다. |
| 검수 | 서사 연결 검사, [Test Lab](../../../testlab/README.md)에서 장면별 표시, 새 저장 본편의 실제 장면 순서·새로고침·복귀를 각각 확인한다. |

### 본편 VN: 원고 → 실행 가능한 장면 → 저장 → 화면

기준 [main `de8759c`](https://github.com/Ssuuks/Webpages/commit/de8759c2a3121390b9c20934fc268f303e722fc4)에서 호출·데이터를 대조했다. 앞의 장면 인덱스는 별도 시점의 조회 자료이고, 장면의 최신 조건·프레임은 아래 제품 카탈로그가 기준이다.

| 확인할 것 | 실제 연결·진단 |
| --- | --- |
| 승인 원고가 제품에 들어가는가 | [시나리오](../../../lore/SCENARIO.md)·[인물 원고](../BR4-NARRATIVE-INDEX.md) → [공개 연결 대장](../narrative-intake.json)의 `publish`, `source.fingerprint`, `runtime`, `visuals`, 컷별 `cues` → [생성기 `makeDefinitions`](../../../tools/build-narrative.mjs#L108-L129) → [생성 제품 카탈로그](../../../assets/catalog/narrative-product.js). 승인된 원고 블록·장면 ID·컷 수·대응 그림 및 실행 조건을 함께 검사한다. 파일에 원고가 있다고 활성 장면은 아니다. 생성 JS는 직접 고치지 않는다. |
| 언제 큐에 들어가고 무엇을 읽는가 | [앱 N01 포트](../../../assets/main.js#L977-L992) → [`scene.enqueue`](../../../assets/app/commands.js#L128-L135) → [`pending`·`reconcile`](../../../assets/domain/scene.js#L30-L98). `first/card/after/ending/event` 컨텍스트, 우선순위와 재생 조건을 대조한다. [`narrativeFacts`](../../../assets/domain/narrative-condition.js#L31-L58)의 `max-cleared-level`은 다음 단계 번호 `maxL`에서 1을 뺀 값이며, `trigger-level`은 출격 카드를 여는 레벨이다. |
| 읽음·건너뜀·새로고침 | [storyview `playWhere/resume`](../../../assets/storyview.js#L449-L477)는 남은 장면이 있다면 이미 저장된 세션을 우선한다. [`scene.advance/finish`](../../../assets/app/commands.js#L137-L163)는 세션 ID·커서를 맞춰 저장하고 N01은 `read`, `skipped`, `omitted`를 분리한다. [`continueSceneRoute`](../../../assets/main.js#L1146-L1184)는 저장된 후속 화면을 확인하고 `scene.route.ack`를 보낸다. 지난 이야기 다시보기는 본편 진행을 다시 지급하거나 확정하지 않는다. |
| 출격·합류·정착은 서로 다른 기록 | L5 출격 카드에는 [`p01_ep2`](../../../assets/catalog/narrative-product.js#L1369)와 [`br_fox_discover`](../../../assets/catalog/narrative-product.js#L15973)가 1회차 L4 클리어 상태에서 걸린다. [`join_fox`](../../../assets/catalog/narrative-product.js#L16046)는 소유된 `mate:fox`와 `join:fox` 이벤트에 기대는 별도 컷이다. [우락이 L5](../../../assets/catalog/narrative-product.js#L8)·[L10](../../../assets/catalog/narrative-product.js#L86)은 각각 승리 뒤. L15의 [`dawn1_1`](../../../assets/catalog/narrative-product.js#L1802)과 [`p01_settlement`](../../../assets/catalog/narrative-product.js#L1910)은 별도 장면이다. [첫 마을 조건](../../../assets/c1.js#L67-L77)은 L15 승리와 `dawn1_1`의 정상 열람/스킵 기록을 사용한다. |
| 컷의 그림·화자·화면 효과 | [`storyview.syncPilot`](../../../assets/storyview.js#L85-L133)가 현재 줄·화자·연출 필드를 [`mountVN`](../../../assets/vn-player.js#L92)으로 보낸다. [`selectVNVisual`](../../../assets/vn-player.js#L59-L69)의 배경·포즈/대화 무대와 [공통 CSS](../../../assets/vn-player.css#L21-L49)의 캐릭터 크기, 현재 화자 강조, 상단 AUTO·로그·건너뛰기는 표시 계층이다. 컷별 연출과 동작 줄이기는 저장 커서와 별개다. 참고 게임의 별도 원격 통신창·UI 숨기기·카메라 프리셋을 현재 제품에 있다고 간주하지 않는다. |
| Test Lab 변경부터 배포까지 | [편집기 모델](../../../testlab/vn-editor-model.js#L99-L191)의 장면 JSON/배치와 [공개 카탈로그](../../../assets/app/catalog.js#L20-L29)는 별개다. [`localVNProduct`](../../../assets/app/catalog.js#L30-L70)는 같은 카탈로그를 기준으로 한 브라우저 내 표시 변경만 적용하고, 영구 저장 식별자·진행 조건·보상은 바꾸지 않는다. GitHub 기록은 [명시 저장](../../../testlab/vn-github.js#L12-L49)으로 별도 `vn-editor-history` 브랜치에 스냅샷을 남기는 경로다. main 공개 콘텐츠는 여전히 승인 원고/연결 대장 → 생성기 → 리뷰로 올린다. |

**재검수:** [서사 원본·제품 계약 시험](../../../tests/ar-vn-source/unit.mjs), [편집·JSON 계약 시험](../../../tests/ar-vn-editor/unit.mjs), [본편 VN→전투 스모크](../../../dev/vn/battle-handoff-smoke.py)를 연결했다. 이 절의 연결은 코드 정적 대조이며 1회차 전체나 실기기 재생 완료를 뜻하지 않는다. 1인칭/간소화 UI 및 편집기 자체는 [#599](https://github.com/Ssuuks/Webpages/pull/599)로 이 기준에 포함됐지만 SSD의 다른 게임 화면 적용은 여기서 판정하지 않는다.

## 변경을 따라가는 예시

- **우락이 퇴장 지문에서 초상이 남는다:** [우락이 교차 탐색](urak.md) → 해당 원고·장면 ID → 그 프레임의 배우 연결 → VN 플레이어의 실제 표시를 본다. VN 초상을 바꾸는 일이라면 전투 도트를 건드릴 이유가 없다.
- **보스 돌진이 워프처럼 보인다:** 돌진 발생·저지 여부는 BR/L2, 결과를 어떤 이동·착지 프레임으로 보여 주는지는 캠페인 화면 변환과 HD3다. 판정과 연출의 검수 증거를 따로 남긴다.
- **방어전 이후 마을 수치가 틀린다:** 마을 시설/배치 → 방어 세션 결과 → 앱 정산·저장 → 마을 화면 순으로 값이 처음 어긋나는 곳을 찾는다.

새 변경을 기록할 때도 **결정 링크 / 제품에 붙는 파일·ID / 화면 진입 경로 / 확인한 SHA·조건**만 남긴다. 승인 문구나 상태 숫자를 위키에 다시 쓰지 않는다.

## 1차 서사 연결 점검 · P01 대표 6장면

기준 `9583bb9`. [제품 장면 카탈로그](../../../assets/catalog/narrative-product.js)의 실제 조건과 화면에 넘기는 키를 검토했다. 이 표에서 ‘연결 확인’은 코드·데이터 확인이며 플레이 재현이 아니다.

| 결정·원고 | 제품 연결 ID와 조건 | 플레이어가 보게 되는 것 |
| --- | --- | --- |
| [뭉치 합류](../cast/mungchi.md) | `join_mungchi`: `join:mungchi` 이벤트와 동료 보유 조건 | `p01-pass`, 기본 뭉치. VN 9프레임. 카드와 영상 표시 조건은 [합류 아트 연결](../../../assets/join-art.js)·[VN 플레이어](../../../assets/vn-player.js)에서 별도 확인. |
| [우락이 초반 출현](urak.md) | `boss_p01_l05` / `boss_p01_l10`: C01 각 레벨 승리 뒤 | 휴게소 / 보건소 배경, 일반형 초상. 각각 3프레임. |
| [우락이 진보스·퇴장](urak.md) | `p01_boss`: 첫 L15 진입, L14까지 클리어. `dawn1_1`: 첫 L15 승리 뒤 | 왕 형태 키의 초상과 셔틀/새벽 배경. 퇴장 지문 이후는 해당 프레임에서 배우가 제거되는지 확인하며, 전투용 도트는 별도 경로다. |
| [첫 정착 에필로그](../../../lore/SCENARIO.md) | `p01_settlement`: C01 L15 승리 뒤. `dawn1_1` 우선순위 0 → 에필로그 1로 큐의 순서를 정하며 별도 열람 조건은 없다 | `town-plaza`에서 주민·할머니·모루·보리·뭉치가 나오는 17프레임. 정착 후 메뉴 해금은 위 마을 경로에서 별도 검수. |

## 마을·성장·정산 추적표

기준 제품 커밋 [`9583bb9`](https://github.com/Ssuuks/Webpages/commit/9583bb9fc999b4e50e64fbbf9150de449225cbd0). 아래는 **코드·데이터 대조**다. 기능이 보인다는 사실과 이 커밋에서 해당 경로를 실제로 재생한 증거를 분리한다.

| 플레이어가 따라가는 길 | 결정 → 실제 상태 → 표시 | 재검수 기준 |
| --- | --- | --- |
| 첫 정착과 인연 | [성장·해금 계약](../BR4-CONTENT-PROGRESSION.md) → [`c1.js`의 `firstSettlementComplete`](../../../assets/c1.js#L67-L77)는 L15 승리 후 진행과 `dawn1_1`의 저장된 열람/스킵 기록을 함께 확인한다. 별도 `p01_settlement` 장면의 조건은 [서사 지도](narrative-links.md)에서 본다. [결과 이후 서사/마을 진입](../../../assets/main.js#L4951-L4972) → [마을의 모닥불 그룹](../../../assets/townview.js#L29-L46)에 인연·일상, 조건 충족 시 특별 대화. 출격 편성과 별 경로다. | 새 저장에서 L15 결과 → 서사 → 마을. 그 전후 인연 메뉴 노출과 새로고침 복귀를 각각 기록. 첫 정착까지 이 커밋에서 다시 플레이한 증거는 이 표에 없음. |
| 시설 잠금·건설·구매 후 잔액 | [마을 계약](../../village-design/VD-REMASTER-PLAN.md) → [시설 정의/배치](../../../assets/facilities.js)·[시설 비용과 해금](../../../assets/defense.js) → [시설 시트](../../../assets/fortview.js#L57-L76)의 단계와 가격 → [M03 build-facility](../../../assets/main.js#L973-L982) → [방어 및 지갑 상태 확정](../../../assets/app/owners.js#L45-L56). UI는 마지막으로 본 단계를 전송하며, 확정된 상태로 다시 그린다. 보이는 시설·소유·전투 활성은 같은 상태가 아니다. | 자원이 충분한 구매 한 번, 비용 부족·낡은 단계·연타, 새로고침 후 단계와 잔액. [UI 계약 시험](../../../tests/ux-e/service-ui.mjs#L42-L54)은 대기·실패 후 버튼 동작을 보는 시험이지 본편 구매 영상이 아니다. |
| 일반 출격 결과 → 다음 레벨/마을 | [캠페인 종료 사실과 결과 화면](../../../assets/main.js#L4260-L4289) → [캠페인 정산 계획](../../../assets/domain/settlement.js#L48-L99)이 별·최고 기록·코인·합류 등 변경을 모은다 → [앱 서비스](../../../assets/app/app.js#L207-L224)가 진행 중인 판을 `pending-settlement`로 보관하고 같은 명령으로 확정/재시도 → [결과·서사 경로](../../../assets/main.js#L4951-L4979). 정산과 보상 화면은 구분한다. | 이 SHA의 별도 본편 모바일 Chromium QA는 새 저장 L1 승리·정산(★★★, +87코인), 다음 레벨 직행 및 별도 출격 카드 경로까지만 보았다. 정산 중 저장 실패·재시도와 L15 귀환은 그 실행에서 미검증. |
| 방어·복구 → 결과 → 마을 | [방어 화면](../../../assets/raidview.js) → [방어 세션](../../../assets/battle/raid-session.js) → [종료 결과 보관](../../../assets/main.js#L4227-L4250) → [`defense.terminal`](../../../assets/app/commands.js#L169-L174) → [영수증·명령 중복 방지와 확정](../../../assets/app/app.js#L120-L146). [로컬 보관함](../../../assets/save.js#L69-L92)은 **종료 결과 재전달용**이지 정본이나 전투 중 이어하기가 아니다. 자동·위임 방어는 [별도 M03 요청](../../../assets/main.js#L957-L964)이다. | 직접 방어/복구와 자동·위임을 별개로 확인. 가용 주민·시설 파손/복구·자원을 전후 비교하고, 종료 정산 재시도 및 복귀를 기록. 이 단계에서는 제품 화면을 실행하지 않았다. |

정산이 멈추면 [두 재시도 화면](../../../assets/main.js#L1843-L1885)부터 구분한다. 같은 판을 다시 치르라고 안내하기 전에 저장된 종료 결과가 있는지 확인한다. 진행 중인 결정과 후속 검수는 [개발 지도](development.md)에서 PLAN·상시 백로그·검토 PR을 따라간다.

### 현행 마을 메뉴가 읽는 해금 상태

기준 main [`de8759c`](https://github.com/Ssuuks/Webpages/commit/de8759c2a3121390b9c20934fc268f303e722fc4). 아래는 제품 코드 확인이며, 후반 해금을 실기에서 모두 재생한 기록은 아니다.

| 시점 또는 조건 | 저장 상태 → 본편 노출 |
| --- | --- |
| P01 L15 승리 + 첫 정착 장면 처리 | [첫 마을 판정](../../../assets/c1.js#L72-L77)은 `maxL`과 `dawn1_1` 열람·건너뛰기 이력을 함께 읽는다. [실제 결과 버튼의 연결](../../../assets/main.js#L5017-L5037)은 정착 서사를 끝낸 뒤 첫 귀환을 띄운다. [마을 그룹 표시](../../../assets/townview.js#L30-L46)는 정착 플래그를 별도로 사용한다. |
| P02 L5 (= C01 L20) 첫 승리 | [경보 배열](../../../assets/c1.js#L69-L71) → [`raidReached` / `raidDue`](../../../assets/guard.js#L64-L95) → [`syncRaid` 수비대 결성](../../../assets/guard.js#L337-L350). [화면 플래그](../../../assets/main.js#L706-L708)는 저장의 `guard` 존재를 보고 [수비대·방어 시설 메뉴](../../../assets/townview.js#L41-L46)를 노출한다. 첫 마을 진입과 첫 수비대 결성은 같은 해금이 아니다. 직접 방어/복구와 [자동·위임 M03 요청](../../../assets/main.js#L996-L1010)도 별도 경로다. |
| C01 완주 + 엔딩 확인 | [제품의 `endlessOpen` / `endlessMapOpen`](../../../assets/main.js#L2441-L2477)은 이름이 비슷해도 다르다. 일반 진입의 `endlessOpen`은 완료 회차와 `endSeen`을 함께 보며 [호출·파견 탭](../../../assets/townview.js#L41-L46)에 연결된다. **원정 지도는 별도 시험 주소 플래그(`?endless=1` 또는 `?unl=`의 유효값)가 있을 때만** 열린다. 호출과 [파견 실행](../../../assets/matesview.js#L419-L460)은 출격/방어의 위임 버튼이 아니다. |

이 표는 노출 여부와 코드 경로만 설명한다. 행정부의 기능 유지·삭제 결정이나 캐릭터별 담당 건물은 별도 마을 기능표에서 관리한다.

## 연결 작업 순서

진척은 파일 개수가 아니라 **결정→연결→화면→검수 근거까지 도달한 항목**으로 센다. 원본은 이동·복제하지 않고, 표에서 끊긴 구간은 `미연결`, 증거를 아직 확인하지 못한 항목은 `미확인`이다. 코드에서 연결을 확인한 것과 화면에서 본 것은 별도로 표시한다.

| 순서 | 범위 | 끝났다고 볼 기준 | 상태 |
| --- | --- | --- | --- |
| 1 | 공통 베이스·전투·마을·서사의 실구조 | 제품 진입점과 각 영역의 실제 파일·책임을 연결하고, 저장·정산 경계를 표시한다. | 구현 경로 대조 완료. 이 단계에서 화면을 재실행하지 않음. |
| 2 | 서사·인물·아트 연결 | C01 대표 장면(첫 정착·합류·우락이)에서 원고·트리거·배우/배경 키·표시 위치·검수 근거를 이어 본다. 패턴을 확인한 후 장면 ID 기준으로 전체 C01, 선택 이벤트 순으로 확장한다. | [C01 본편·합류](narrative-links.md) 및 [인연·모닥불](narrative-optional.md)·[일상](narrative-daily.md) 314장면 정적 대조 완료. 임의 경로 전체 재생·아트 실물 검수는 하지 않음. |
| 3 | HD3 전투·아트 연결 | 영웅·병사·적·보스·장애물에서 승인 자료 → 실제 스테이지/캐릭터 ID → 기본 렌더 키 → 공격·피격·죽음 등 상태별 검수 위치 연결. 목록에만 있는 것과 본편에서 뜨는 것을 구분한다. | [HD3 제품 연결 지도](hd3-product-links.md)에 보스 115판·18종 파일과 대표 표시 경로 대조 완료. 적·오브젝트 전수 판별 출현과 행동별 실화면은 미검증. |
| 4 | 마을·성장·정산·개발 상태 | 정착 → 메뉴·시설 해금 → 자원·정산 → 화면·재접속을 대표 흐름으로 연결하고, 열린 결정은 PLAN·백로그·PR에 붙인다. | [정착·메뉴·시설·출격·방어 정산 추적표](#마을성장정산-추적표) 대조 완료. 별도 실플레이 범위는 L1 정산·진행 경로까지.  |
| 5 | 교차 검증·인수 | 없는 경로·중복 ID·고아 문서를 검사하고, 실제 진입 경로의 검증 근거를 확인한다. GitHub에서 읽히는지와 Obsidian Bases 앱 검수를 분리한다. | [인수 체크](#인수-체크): 정적 교차 검증 완료. Windows Obsidian 기본 Bases 보기 12개 확인. |

각 단계는 **무엇을 연결했는지 / 어디가 끊겼는지 / 다음에 무엇을 확인할지** 세 항목으로 보고한다. 게임이나 설정 수정이 필요하면 근거와 함께 별도 이슈로 분리한다.

## 인수 체크

- **어디서 시작하나:** 저장소의 `AGENTS.md` → 위키 홈 → 담당 분야. 결정은 소유 원본에서 고치고 위키는 조회·연결만 갱신한다.
- **검증 기준:** 제품 `9583bb9`, 독립 재검토 위키 `cd1bfc6`. 위키의 상대 링크 1,839개(대상 679곳)를 커밋 트리와 대조했다. 없는 대상은 0개이며 홈에서 73개 파일 모두 접근 경로가 있다. 기존 Markdown 원본 494개는 트리에 각각 한 번씩 분류된다.
- **데이터 대조:** 위키 서사 314개 ID가 intake와 일치하고 중복이 없다. C01 보스 배치표는 L1–115를 중복 없이 덮는다. 영웅·전투·문서 생성기 `--check` 세 건과 위키 단위 테스트 4건 통과.
- **앱 화면 증거:** Windows Obsidian 1.15.1에서 `7a09bef`의 기본 Bases 3개·보기 12개를 확인했다. 홈 → 개발 상태 지도 이동을 확인했다. 이 후속 변경은 Base 파일을 바꾸지 않는다. 전체 행 클릭·모바일 Obsidian 및 본편 L15 이후 실플레이는 이 검증 범위에 없다.
- **독립검증 후속:** 상대 링크, C01 배치, 서사 ID 대조를 [위키 단위 검사](../../../tests/ar-obsidian-wiki/unit.mjs)에 추가했다. 데이터 불일치와 대사·설정 충돌은 별개다. [우락이의 구형 문구 잔존](urak.md)은 최신 C01 서사 반영과 분리해 기록했다.

- **전장 HUD · 철창 구조 표식:** [보상 병과 → 승인 정면 원화 → 체력 위 얼굴 표시](art.md#철창-구조-병과-표식-전장-hud). 일반 HUD 병과 아이콘·보급 상자는 그대로다.

### 동료 편성과 함께 출격
- 지역 선택에서 여는 **동료 편성**([상세·성장·대장·지원](../../../assets/matesview.js))과 출격 카드에서 여는 **함께 출격**([빠른 편성·탄종 등](../../../assets/main.js))은 서로 다른 화면이다. 대장과 지원은 같은 M02 저장 편성을 읽고 쓰며, 출격 카드는 그 값을 판 시작 시 반영한다. 이미 진행 중인 판의 편성을 즉시 바꾸는 기능은 아니다.
- 두 화면에 쓰는 초상과 하단 상세의 움직이는 초상은 [아트 연결](art.md#동료출격-편성-초상)에서 관리한다.
