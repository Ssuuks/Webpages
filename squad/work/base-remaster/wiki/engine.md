# 숫자부대 · 엔진과 제품 연결 지도

[위키 홈](index.md) · [개발·진척·검수](development.md) · [엔진 관련 원본 전체](directory/engine.md)

**결정 → 데이터·연결 → 실행 → 화면 → 검수.** 수정할 때는 먼저 어느 단계의 문제인지 찾는다. 아래는 `9583bb9` 본편 호출 경로를 바탕으로 한 탐색 구조다. 세 기능이 독립 앱이라는 뜻은 아니다. [제품 진입점](../../../index.html) → [앱 흐름 `main.js`](../../../assets/main.js)가 공통 베이스와 전투·마을·서사를 연결한다.

- [공통 베이스](#공통-베이스): 진입·진행·저장·로딩
- [전투](#전투): 스테이지·피해·스킬·HD3·HUD · [V3 영웅의 정의와 역할](#v3-영웅의-정의와-역할)
- [마을](#마을): 시설·경제·방어전·메뉴 · [기능·해금표](#마을-기능해금현재-분류) · [인물·건물 담당표](#캐릭터건물마을에서-맡는-일) · [마을·성장·정산 추적표](#마을성장정산-추적표)
- [서사](#서사): 원고·발동 조건·재생·복귀 · [본편 VN 실행 추적](#본편-vn-원고--실행-가능한-장면--저장--화면)
- [변경을 따라가는 예시](#변경을-따라가는-예시): 연결 누락과 화면 문제를 구별하는 법

## 공통 베이스

| 단계 | 어디서 확인하나 |
| --- | --- |
| 결정 | [PLAN](../../../PLAN.md)으로 제품 범위, [RULES](../../../RULES.md)와 [성장·해금 계약](../BR4-CONTENT-PROGRESSION.md)으로 진행·해금 규칙 확인. |
| 연결·실행 | [제품 앱 서비스](../../../assets/app/product.js)의 `bootProductApp`이 부팅·저장을 연결한다. UI는 앱 상태를 읽고 [명령 계약](../../../assets/app/commands.js)에 따라 요청한다. 영구 저장은 앱 서비스가 맡는다. [store.js](../../../assets/store.js)는 진행 기본값·읽기 계산, [save.js](../../../assets/save.js)는 방어전 결과 재시도 등 보조 경로로 구분한다. |
| 화면 | 버튼의 다음 화면·서사 복귀는 [main.js](../../../assets/main.js). [서비스 워커](../../../sw.js)는 배포 캐시, [패치 정보](../../../assets/patch.js)는 버전/변경 안내다. 코드와 CSS는 서버 우선이고, 같은 패치 버전임을 확인한 화면의 정지 그림과 모션은 검증된 버전별 캐시를 우선한다. 그림 내용이 같으면 새 버전에도 서버 요청 없이 이관하고, 필수 그림 해시가 다르면 새 캐시를 활성화하지 않는다. 캐시 문제와 진행 상태 문제를 혼동하지 않는다. |
| 검수 | 타이틀 → 출격 → 정산 → 다음 레벨, 그리고 재접속·중복 지급을 확인. 로딩은 [성능 검증 기록](../../ENGINE-PERF.md)의 기기·망·SHA 기준으로 비교한다. |

## 전투

### 대장 스킬과 자동 발동

- [입력](../../../assets/main.js)의 수동 버튼과 자동 설정은 독립이다. 충전 후 [11인별 조건](../../../assets/battle/hero-auto.js)을 [전투 엔진](../../../assets/battle/forces.js)이 실행 직전 다시 확인한다. 뭉치는 근접전·보스 교전 또는 전방 25m 이내 강화 가능한 게이트·방해물에 반응한다. 방울은 부대 앞에 포격의 실제 유효 표적이 있을 때 발동한다. 기본 포격·자동 스킬은 후방 표적만 있으면 발동하지 않는다.
- [공격전 카탈로그](../../../assets/catalog/battle-allies.js)에서 모루는 기절 없이 2m 밀치고 충돌 손실을 Lv.1 45%~Lv.10 70% 줄인다. 영차는 특수병과 자신의 공격력·공격 속도를 올린다.
- 이슬은 16초 충전, 사거리 20m, 반경 3.3m 안 최대 12대상을 한 번 공격한다. 일반 적은 2초간 이동만 제한된다. 보스는 피해만 받고 뒤늦게 들어온 적은 맞지 않는다. 방어전 서리 장판은 유지한다.
- [CD-HR2 결정 기록](../../combat-design/CD-HR2-HERO-REWORK.md)에서 기존 2,448행 비교표는 이슬 변경 전 자료다. 방어전 시간 성장과 포화 상한은 설계 단계다.

[HD3 제품 연결 지도: C01 115판 보스, 병력·적·필드·상태 전환](hd3-product-links.md)

[전투 객체별 조회: 무기·탄종·특수병·성장](guide/armory.md) · [영웅·적·보스](guide/characters.md) · [HD3 제품 연결: 실제 배치와 화면](hd3-product-links.md) · [맵 특성·출격 브리핑](guide/map-briefing.md)

| 단계 | 어디서 확인하나 |
| --- | --- |
| 결정·배치 | [전투 제품 설계](../../product-design/BT-COMBAT-PRODUCT-PLAN.md), [HD3 리마스터 계획](../../product-design/BG3-HD3-REMASTER-PLAN.md). 실제 C01 스테이지·보스 배치는 [c1.js](../../../assets/c1.js), 전투 정의 조립은 [battle/product.js](../../../assets/battle/product.js). [적·보스 조회표](combat-index.md)의 등록이 특정 판 출현을 보증하지는 않는다. |
| 실행 | [캠페인 세션](../../../assets/battle/campaign-session.js) → [BR 런타임](../../../assets/battle/runtime.js) → [L2 엔진](../../../assets/battle/l2/engine.js). 피해·사거리·[표적](../../../assets/battle/targeting.js)·스킬 판정과 화면상의 체감은 따로 본다. |
| 화면 | [캠페인 화면 변환](../../../assets/battle/campaign-view.js)과 [전투 투영](../../../assets/battle/projection.js)이 결과를 표시 데이터로 전달한다. 기본 전투 표시는 [HD3 진입점](../../../assets/pix/bg3-source.js) → [도트 등록](../../../assets/pix/bg3-native-roster.js)·[그리기/VFX](../../../assets/render.js), 상태 표시는 [전투 HUD](../../../assets/battle/hud-status.js). HD3는 전투 계산 엔진과 같은 것이 아니다. |
| 검수 | 수치와 판정은 단위·시뮬레이션, 도트와 효과는 본편에서 이동·공격·피격·기술·죽음까지 확인. [아트 지도](art.md)의 납품 상태와 기본 렌더 등록 상태도 따로 본다. |

### 본대 총기와 특수병 출현

| 구분 | 실제로 바뀌는 것 | 확인할 원본 |
| --- | --- | --- |
| **본대 총기** | 캠페인·무한 출격 전에 본대가 쏠 총 하나를 선택한다(두 모드가 같은 선택을 쓴다). <!--fact:gun.unlock-->기관단총 기본, 산탄총 누적 ★50, 소총 누적 ★90<!--/fact-->. 별을 소비하지 않고 C01 엔딩 전에도 별만 모으면 고른다. 이 별 문턱을 캠페인 월드 보상으로 보지 않는다. | [총기 데이터 · `GUNS`](../../../assets/roster.js) · [선택 화면 · `renderLoad`](../../../assets/main.js) · [승인 무기 계약](../../combat-design/CD-BODY-WEAPON-RESTORE.md) |
| **특수병 출현 해금** | 해당 병과를 **전투 맵 보상으로 배치할 수 있게 연다**. 해금 자체가 입대/영구 소유/총기 장착이 아니며, 모든 맵에 반드시 나오는 것도 아니다. 실제 맵에서 철창을 부수거나 해당 보상을 얻어야 그 판에 병과가 들어온다. | [현행 출현 기준 · `UNLOCK`](../../../assets/core.js) · [병과 데이터](../../../assets/roster.js) · [철창·병과 연결 지도](hd3-product-links.md#특수병과-철창보급-상자) |
| **영웅 전용 무장** | 영웅/병과의 공격 수단. 예: 나비·저격수의 저격총은 본대 총기 선택지에 넣지 않는다. 장비 외형·영웅 전투 소유·특수병 맵 출현은 따로 확인한다. | [아군 전투 카탈로그](../../../assets/catalog/battle-allies.js) · [나비 원고](../cast/nabi.md) · [영웅 조회표](heroes-index.md) |

[챕터 지도](canon.md#c01c02-챕터-지도)의 P01 의무병, P02 저격수·로켓병은 **서사에서 병과가 맵에 등장하는 흐름**이며 1회차 캠페인 출현 문턱과 같다: <!--fact:special.c01-->의무병 L10·저격수 L26·로켓병 L31<!--/fact--> (보리 발견, 나비·방울 합류 다음 판에 맞춘 순서). 2회차·무한모드는 이미 배운 병과라 예전 문턱(<!--fact:special.learned-->의무병 L5·저격수 L9·로켓병 L13<!--/fact-->)을 쓴다. 화염병은 현행 무한 4단계(2회차 엔딩) 보상 경로. 과거 표의 ‘P03 산탄총’은 현재 캠페인 본대 해금으로 확정하지 않는다.

### 소멸탄·치료탄: 전투 카탈로그와 해금 상태

| 범위 | 확인된 내용 | 정본 |
| --- | --- | --- |
| L2 전투 카탈로그 | [#336](https://github.com/Ssuuks/Webpages/pull/336)이 일반 탄종 `ammo:cure`를 **소멸탄** `ammo:execute`로 교체했다. `ammo-execute`는 피격 뒤 HP 비율이 10% 이하인 처치 가능한 일반 적에만 적용한다. 보스·시설·장애물·게이트 제외. 10%는 전투 설계상 잠정값이다. | [아군·탄종 카탈로그](../../../assets/catalog/battle-allies.js) · [실행 판정](../../../assets/battle/l2/engine.js) · [원결정](../../combat-design/CD-HR-COMMON.md#follow-up-user-request-complete-common-foundation-and-ammo-prerequisites-in-335) |
| 제품 경로 | 치료탄은 제품에서 없앤 탄이다. [roster](../../../assets/roster.js)의 `cure`는 저장된 권리 id로만 남고, 이름·설명은 소멸탄이며 전투에서는 `ammo:execute`가 나간다. 별 190·무한 전용(`b2`)이고 캠페인에는 나오지 않는다. | [이름](../../../assets/roster.js) · [전투 연결](../../../assets/battle/endless-loadout.js) |
| C02 서사·해금 | 치료탄 개발 장면은 신규 C02에서 제외. 옛 마지막 탄종 자리의 대체는 소멸탄 하나이며, P06 정비는 **소개 후보**, 게임 지급 트리거·공급처·기존 저장 이행은 미연결. | [C02 메인 원고](../../../lore/SCENARIO.md) · [으뜸 원고](../cast/eutteum.md#br_eutteum_progress_c2_06--소멸탄-검수) |
| 으뜸 전용 | **충격탄**은 넉백을 주는 으뜸 키트 전용이고, 일반 소멸탄 및 연쇄 **전격탄**과 별개다. 전투 카탈로그 등록을 마을 정착·제품 소유·출격 해금으로 해석하지 않는다. | [카탈로그](../../../assets/catalog/battle-allies.js) · [으뜸 원고](../cast/eutteum.md) |

### V3 핵심 변경

새 본편 출격(<!--fact:v3.scope-->1장 L1–115·2장 L1–90<!--/fact-->, 총 <!--fact:story.levels-->205판<!--/fact-->)과 새 무한 출격은 V3가 기본이다. 학습·순찰·마을 방어는 기존 규칙이다. 같은 전투 데이터의 이어하기는 저장된 규칙을 유지하고, 전투 데이터가 바뀌기 전에 하던 판은 처음부터 다시 한다. 적용 범위는 [`growthV3Stage`](../../../assets/c1.js)가 정한다.

| 무엇이 달라졌나 | 실제 적용과 한계 |
| --- | --- |
| 아군 기본 화력 | 본대는 기존의 제곱근에 가까운 성장 대신 현재 병력 N에 비례한다. 공격 특수병은 구간 최고 병력 P와 병과 레벨, 대장은 아래의 영웅 유형을 따른다. 대장 스킬·지원 동료·의무병 회복은 새 기본 공격 예산으로 바꾸지 않았다. |
| 영웅과 무한 빌드 | 영웅마다 병력 유지·유효 처치·전진이라는 다른 성장 축을 가진다. V3 무한의 일반 카드 제안에서는 직접 병력 카드 대신 본대 화력, 특수병 획득·강화, 유형이 정해진 대장 화력 등이 나온다. 기존 유물 전용 보상은 유지한다. [무한 카드 원본](../../../assets/mode/endless.js) |
| 전투 난이도 | 1·2장 새 본편은 판의 별 기준 병력 `par`를 150으로 제한한 뒤 ×0.7(반올림, 최소 1)한 값으로 적 체력을 환산하되 작성 체력을 넘기지 않는다. 사격으로 올리는 게이트와 파괴형 장애물에도 해당 환산을 적용한다. V3 무한은 첫 보스만 기존 0.85 대신 0.70 계수, 적 추적 0.7→1, 2구간부터 적 공격력이 기준 병력에 따라 증가한다. 정예·대왕 구간의 높은 물량과 체력에 공격 성장까지 과하게 겹치지 않도록 감쇠한다. [밸런스 근거](../../combat-design/CD-BAL-DESIGN.md#36-609-독립검증-보완과-v3-제품-전환프리셋-밸런스-2026-12-20-v21170-헤드리스) · [수치·범위 시험](../../../tests/ar-cd-bal/unit.mjs) |
| 맵과 저장 | 1장 115판은 모두 [생성기 배치](../../../assets/mode/c01-campaign.js)이고 기준 병력은 <!--fact:c01.troops-->40명 → 800명<!--/fact-->이다. 예전에 승인한 길( <!--fact:routes.levels-->C01 L10·14·15·18·39·63·69·79·81<!--/fact-->)은 1장 본편이 더 이상 읽지 않는다. C02 판별 보정은 <!--fact:c02.balance-->C02-P02:5 · C02-P03:13 · C02-P04:1 · C02-P04:2 · C02-P04:4 · C02-P04:5 · C02-P06:15 · C02-P06:20<!--/fact-->다. 진행 중인 판의 이어하기는 동일 데이터에서 시작 당시 규칙을 유지한다(이전 전투 데이터는 재출격); 시험 편성은 격리 Test Lab에서만 쓴다. |

### V3 영웅의 정의와 역할

[전투 성장 계약](../../../ENGINE.md#전투-성장-v3-cg-0102-집계-기반) · [#609 제품 전환](https://github.com/Ssuuks/Webpages/pull/609) · [영웅별 조회표](heroes-index.md) · [역할·예산 코드](../../../assets/battle/growth.js)

**영웅**은 마을에서 소유·편성하는 동료다. 출격에서는 **대장 1명**과 **지원 동료**를 구분한다. V3의 운영·공격·방어 유형은 대장으로 편성됐을 때 **기본 공격 화력이 무엇을 따라 커지는지**를 정의한다. 이 유형은 전열·후열, 사거리, 스킬·지원 효과, 서사나 마을에서 맡는 일과 다른 축이다. 영웅 합류·소유·해금은 [편성·지급 규칙](../../../assets/domain/roster.js)이 맡는다.

N은 현재 병력, P는 해당 구간의 최고 병력이다. 아래 식은 기본 공격의 초당 피해 예산이며 실제 한 발 피해·기여도·표시 숫자와 같지 않다. 역할·계수의 소유 원본은 [growth.js](../../../assets/battle/growth.js), 실제 공격 조립은 [forces.js](../../../assets/battle/forces.js)다.

| 대장 성장 유형 | 영웅 | 역할 기준 기본 공격 예산과 판 안 성장 | 성장 기준 |
| --- | --- | --- | --- |
| 운영형 | [뭉치](heroes/hero-mungchi.md) · [쪽지](heroes/hero-cat.md) · [짤랑](heroes/hero-puppy.md) · [딸깍](heroes/hero-click.md) | `0.20N`. 딸깍은 기준 병력의 4배에서 최대 +50%(`bhero.crowd`). 별도 누적 성장 문턱 없음. 병력이 늘거나 줄면 기본 공격 예산도 따라 변한다. | 현재 병력 |
| 공격형 | [모루](heroes/hero-fox.md) · [나비](heroes/hero-nabi.md) · [방울](heroes/hero-penguin.md) | `0.09N + 0.09P`. 대장 개인 킬이 아닌 전투의 **유효 아군 처치** 집계. <!--fact:growth.kills-->캠페인 5회마다 +10%p, 무한 100회마다 +5%p<!--/fact-->. 둘 다 최대 <!--fact:growth.max-->+100%<!--/fact-->. | 유효 처치 |
| 방어형 | [보리](heroes/hero-bori.md) · [이슬](heroes/hero-sprite.md) · [영차](heroes/hero-newt.md) · [으뜸](heroes/hero-eutteum.md) | `0.04N + 0.12P`. 전진 최고점 기준 순전진 거리. <!--fact:growth.distance-->캠페인 100m마다 +10%p, 무한 10m마다 +5%p<!--/fact-->. 둘 다 최대 <!--fact:growth.max-->+100%<!--/fact-->. 후퇴했다 같은 자리를 다시 지나도 중복 집계하지 않는다. | 진군 거리 |

- **영구 강화와 판 안 성장:** 출격 전 레벨·성급·강화는 저장되는 편성 능력치다. V3의 처치·거리 문턱이나 상한을 올리는 지수로 쓰지 않는다. 기본 공격은 현재·최고 병력 각각 100명, Lv1, 카드 없음의 역할 기준값(운영 20, 공격 18, 방어 16 DPS)에 영웅의 명시 기본값 <!--fact:hero.coefs-->영차 32 DPS/100명, 나비 27 DPS/100명, 짤랑 8 DPS/100명<!--/fact-->을 사용한다. 별도 보정 없이 기존 실효 화력·카드 가치·스킬·지원은 유지한다.
- **본대·특수병은 다른 성장 단위:** 본대는 현재 병력 N, 공격 특수병은 구간 최고 병력 P와 해당 병과의 판 안 레벨로 기본 공격 예산을 잡는다. 의무병 회복은 이 피해 예산의 대상이 아니다. 새 캠페인 판은 판 안 성장 초기화. 무한 구간 전환에서 P는 생존 병력으로 리셋하고 유효 처치·누적 진군 거리는 이어 간다.
- **어디에 적용되나:** 범위는 [V3 핵심 변경](#v3-핵심-변경) 첫 문단. `?v3=1`의 시험 편성은 격리 Test Lab 전용이며 제품 저장과 분리한다. [출격 선택](../../../assets/mode/campaign.js) · [제품 연결과 복원](../../../assets/main.js) · [수치·격리 시험](../../../tests/ar-cd-bal/unit.mjs).
- **맵과 연결할 때:** 이른 증원·교전 밀도·거리 순서는 서로 다른 영웅의 성장 시점과 보스 진입 상태를 바꾼다. 1장 전체와 2장 일부는 맵 유형 생성기로 만들며 [맵 유형·출격 브리핑](objects/systems/map-briefing.md)에서 본다.

전투 성장 V3의 계약은 [엔진 설계서](../../../ENGINE.md#전투-성장-v3-cg-0102-집계-기반)를 따른다. CG-01·02는 집계·복원, CG-03·04는 본편의 공격·적 수치 동시 전환이다. CG-05·06은 V3 무한 카드·성장 HUD와 캠페인 성장 HUD를 연결한다. 동일 전투 데이터의 이어하기는 저장 규칙을 유지하고 학습·순찰·마을 방어전은 기존 경로다([CD-BAL §3.7](../../combat-design/CD-BAL-DESIGN.md#37-캠페인-성장-기준과-p02-v3-적용-2026-12-20-v21180-헤드리스)). CG-07의 [후보 맵 검수 도구](../../../tools/combat-growth-sim.mjs)는 기존 제품 전투 세션에서만 비교하며 본편 레시피를 바꾸지 않는다. 검수 출력은 아군 처치 크레딧과 접촉 소모·통과·전환 퇴장을 나누고, `--require-clear`는 후보 승리만 검사한다. [스테이지 제작기](../../../ENGINE.md#스테이지-제작기)는 레시피로 후보를 만들어 표준 세 편성으로 비교하고, 승인한 후보만 [본편 경로 데이터](../../../assets/battle/stage-routes.js)로 내보낸다. 본편은 같은 `mainStoryLevel`로 읽으며 자동으로 덮어쓰지 않는다.

### 스테이지 레시피와 전투 성장: 데이터에서 실제 실행까지

**본편 연결**은 기본 출격 호출자가 읽는 경로, **검수 전용**은 호출자가 명시적으로 켜야 하는 경로, **후보**는 내보내기 또는 본편 반영 확인 전이다. 아래는 코드 대조이며 전수 플레이 검수가 아니다.

| 무엇을 찾나 | 원본 → 소비처 | 적용 경계 / 먼저 확인할 시험 |
| --- | --- | --- |
| **C01 기본 판, 보스와 화면에 넘기는 길** | [`core.prepareLevel` · `prepareLevel`](../../../assets/core.js) → [`createCampaignGenerator`](../../../assets/mode/campaign.js): 레벨·회차의 보정표 행의 `attempt`·`bare`로 판을 재구성하고 보정 필드를 복사한다. [`campaignScreen`](../../../assets/main.js)이 `mainStoryLevel` 결과를 표시용 판과 `createCampaignSession`에 전달한다. 세션은 [`projectCampaignStage`와 아레나 설정](../../../assets/battle/campaign-session.js)으로 넘긴다. 보스 ID는 [`c1BossDef`](../../../assets/c1.js)가 회차·월드의 조우/종료점으로 정한다. | 본편 연결. 길 데이터는 보스 ID·종료·서사·권리의 원본이 아니다. 학습·순찰·시연은 [`campaignLaunchOptions`](../../../assets/mode/campaign.js)의 별도 `kind`이며 승인 길의 캠페인 적용과 구분한다. |
| **레시피 입력, 시드와 변경할 수 있는 범위** | [`p01.json`](../../../tools/stage-plans/p01.json) · [`p02.json`](../../../tools/stage-plans/p02.json)(v2.118.0, P01 → P02 순서로 내보냄) → [`buildStageRecipes`](../../../tools/combat-stage-recipes.mjs) → `prepareLevel(stageId,1)`, [`makeCandidate`](../../../tools/combat-growth-sim.mjs)·[`applyRoute`](../../../tools/combat-stage-recipes.mjs) → `patchOf`가 [`STAGE_ROUTE_KEYS`](../../../assets/battle/campaign-session.js) 중 변경한 길 필드만 뽑는다. 입력 `seed`는 생성용, 세션 `level.seed`는 제품 기준값으로 되돌린다. | 검수 전용. 제작기 범위는 1장 L1–115(`C1_LEVELS`; [`combat-growth-sim` CLI](../../../tools/combat-growth-sim.mjs)도 같음). 보호판(L1·2·3, 이름 있는 보스 판, 지역 마지막 판)은 T0/original에서 경로 레버 `opening`·`firstSupply`·`moveSupply {from,z}`(작성된 양수 증원 줄을 값 그대로 앞으로)만 변경 가능. 별도 적/보스 HP 프로필은 미리보기용이고 내보낼 수 없다. [입력·시드·보호판·P02·moveSupply 테스트](../../../tests/ar-combat-growth/recipe-input.mjs). |
| **같은 편성에서 원본·후보 비교** | [`standardFormations` → `checkStageRecipes`](../../../tools/combat-stage-recipes.mjs). 유리/평범/불리는 각각 상한/기대/무강화 편성, 공통 greedy 입력. 원본은 이미 승인된 `STAGE_ROUTES`를 포함할 수 있는 **현재 본편 기준 길**이다. 후보는 바꾼 임시 테이블을 같은 `mainStoryLevel`로 읽으며, 내보낼 수 없는 HP 프로필은 준비한 판 객체로만 실행한다. | 검수 전용. 같은 길이 이미 본편 표에 있으면 원본과 후보가 같을 수 있다. 실제 fingerprint가 다르면 `applied:false`/후보 미적용; 패배가 아니다. 제품 내 사용자 조작·밸런스 승인과 별도. [`runTrial`/관측](../../../tools/combat-growth-sim.mjs)와 [CLI의 `--require-clear`](../../../tools/combat-growth-sim.mjs)는 후보 승리 판정과 그 밖의 비교 지표를 분리한다. |
| **어떤 후보가 런타임 등록되나** | [`exportRoutes`](../../../tools/combat-stage-recipes.mjs)의 재생성·승인 ID 검사 → [생성 파일 `STAGE_ROUTES`](../../../assets/battle/stage-routes.js). 각 항목은 `{scope,base,routed,candidate,patch,recipe}`; 키는 `cycle:L`. [`mainStoryLevel`](../../../assets/battle/campaign-session.js)은 `kind`, 범위, 원본 fingerprint, 승인 ID와 길 필드, 적용 후 fingerprint를 확인하고 불일치 시 원본 사용. | 현재 <!--fact:routes.count-->9판<!--/fact--> 등록: <!--fact:routes.levels-->C01 L10·14·15·18·39·63·69·79·81<!--/fact-->. **1장 본편이 생성기 길로 바뀌어(v2.133.0) 현재 제품 출격이 읽는 등록 길은 없다.** 판별 후보와 바꾼 길 필드는 생성 파일에서 읽는다. V3 새 출격에만 적용하고 이어하기의 기존 규칙 판·학습·순찰에는 적용하지 않는다. 계획은 [P01](../../../tools/stage-plans/p01.json)·[P02](../../../tools/stage-plans/p02.json)·[1장 나머지](../../../tools/stage-plans/c01-v3.json), 2장은 [별도 밸런스 데이터](../../../assets/mode/c02-balance.js)다. 범위 `all`은 지원하지만 현재 없음. 승인 ID에 범위도 포함되고 변경 시 재승인, 기존 후보 교체는 `replace:true`, 같은 판의 폐기+승인 동시 거절. [내보내기·미적용 회귀](../../../tests/ar-combat-growth/recipe-input.mjs). |

| 성장의 어느 단계인가 | 실제 원본·호출과 소비처 | 범위 |
| --- | --- | --- |
| **활성화·수치 전환 (CG-03·04)** | 본편 [`campaignScreen`/ `endlessScreen`](../../../assets/main.js)은 새 출격에 [`campaignLaunchOptions`/`campaignGrowthV3`](../../../assets/mode/campaign.js)([`growthV3Stage`](../../../assets/c1.js): <!--fact:v3.scope-->1장 L1–115·2장 L1–90<!--/fact-->)와 무한 `growthV3:true`를 넘기고, 이어하기는 저장 값을 쓴다. [`createCampaignSession`](../../../assets/battle/campaign-session.js)은 `growthV3:true`를 세션 설정의 고정 참조값 [`campaignGrowthReference`](../../../assets/battle/campaign-session.js)(= min(`par`,150) × 0.7)로 바꾸고, [`c1GrowthPilotOpening`](../../../assets/c1.js)의 L8·9·11은 `growthV3 && kind===campaign`인 1회차 캠페인 세션에도 적용한다. 승인 경로 표와는 다른 입력이다. 적 HP와 저지 환산은 [BR 런타임](../../../assets/battle/runtime.js) 및 [`growthEncounterScale`](../../../assets/battle/forces.js); 본대·특수병·대장 기본 공격은 [`forces.js`](../../../assets/battle/forces.js)가 DPS 예산을 1회 적용 피해로 변환한다. | 본편 연결(1장·2장 새 출격). 보스 체력은 같은 환산에 판별 배수 표(1장 `C1_BOSS_HP`, 2장 `C02_BOSS_HP`) 하나만 곱한다. 고정 참조 B와 현재 병력 N, 구간 최고 병력 P는 서로 다르다. L8·9·11의 V3 오프닝 코드는 L10·14 승인 길 데이터와 소유처가 다르다. [수치 전환 회귀](../../../tests/ar-combat-growth/cutover.mjs). |
| **집계·저장·복원 (CG-01·02)** | [`runtime.js`의 kill 경로](../../../assets/battle/runtime.js)에서 적의 성장 자격과 아군 역할/이벤트를 확인해 K(`eligibleKills`) 집계. D(`distanceMm`)는 [전진 최고점 갱신](../../../assets/battle/runtime.js)과 [`growth.js` · `createGrowth`](../../../assets/battle/growth.js)의 구간 누적·정수 mm 계산, P는 `squad.segmentPeak`. [체크포인트](../../../assets/battle/runtime.js)에는 K와 좌표·누적 원본 및 분대 상태만 보존하고 배율·역할·성장 단계는 재계산한다. [v5 판 복원 분기 · `restoreBattle`](../../../assets/battle/runtime.js)는 그 시점에서 시작해 이전 처치/이동을 소급하지 않는다. | 집계의 존재와 피해·성장 HUD 적용은 별개다. 실제 세션이 V3로 시작했는지 확인한다. `runTrial`의 원인별 처치/접촉 소모/통과/전환 퇴장/보스 관측은 [검수 시험](../../../tests/ar-combat-growth/stage-sim.mjs)에서 대조. 획득·보상·영구 성장 저장과는 다른 판 안 상태다. |
| **무한 카드와 HUD (CG-05·06)** | [`makeEndlessProduct`](../../../assets/battle/endless-product.js)의 명시적 V3는 고정 B=100을 사용. [`mode/endless.js` · `growthOfferCard`](../../../assets/mode/endless.js)가 V3 제안의 본대/대장 카드와 구형 병력 카드 노출을 구분하고, [선택 처리 · `makeEndlessProduct`](../../../assets/battle/endless-product.js)가 BR 명령으로 위임한다. HUD의 성장 상태는 [`runtime.view`](../../../assets/battle/runtime.js) → [`buildView`](../../../assets/battle/projection.js)의 V3 전용 `growth` → [`syncCampaignView`](../../../assets/battle/campaign-view.js)·[단계 진입 cue · `syncCampaignView`](../../../assets/battle/campaign-view.js) → [`growthStatusModel`](../../../assets/battle/hud-status.js): 운영형 병력, 공격형 처치, 방어형 진군, 구간 최고 표시. | 새 무한 출격(v2.117.0)과 V3 캠페인 출격은 이 경로, 이어하기의 기존 규칙 판은 기존 경로. 성장 문턱은 [`GROWTH_PACE`](../../../assets/battle/growth.js)가 정하며 값은 [영웅의 정의와 역할](#v3-영웅의-정의와-역할)에 있다. 성장 표시와 별개인 일반 HUD(회복, 보스, 스킬), 다른 모드의 표시·실기기는 후속 대조. |

재현: 저장소 루트에서 <code>node squad/tools/combat-stage-recipes.mjs squad/tools/stage-plans/p01.json --matrix</code>(표준 편성) 및 <code>node squad/tools/combat-stage-recipes.mjs squad/tools/stage-plans/p01.json --export-dry</code>(승인 출력만, 디스크 불변). 캠페인 성장 밸런스 판정 표(영웅 9명 × 유리·평범 × 두 봇 × 기존/V3, L2~35)는 <code>node squad/tools/combat-balance-matrix.mjs run --jobs 4</code> → <code>summary</code>로 다시 만들며, 커밋된 결과는 [CD-BAL §3.7 재현](../../combat-design/CD-BAL-DESIGN.md#37-캠페인-성장-기준과-p02-v3-적용-2026-12-20-v21180-헤드리스)과 [`cd-bal-v2.118.0/`](../../combat-design/cd-bal-v2.118.0/summary.md)에 있다. 생성 파일 수동 수정 대신 계획 입력과 범위를 먼저 확인한다. 전체 실행 검수는 [위키 갱신과 검증](contribute.md)을 따른다.


### 실제 전투 HUD: 엔진 값과 표시 위치

기준: [main `de8759c`](https://github.com/Ssuuks/Webpages/commit/de8759c2a3121390b9c20934fc268f303e722fc4). 제품의 [HUD DOM](../../../index.html)과 [프레임 갱신 · `hudCache`](../../../assets/main.js), HD3의 Canvas를 분리한다. 공통 전투 화면을 쓴다고 모든 모드에 같은 상태가 있다는 뜻은 아니다.

| 화면에서 읽는 것 | 실제 런타임 → 표시 | 언제 보이나 / 검증 |
| --- | --- | --- |
| **현재 병력** · Canvas 숫자판 | [투영의 `n`](../../../assets/battle/projection.js) → [`syncCampaignView`](../../../assets/battle/campaign-view.js)의 `squad.n` → [숫자판 배치](../../../assets/render.js). 같은 값에 부대 그림의 실제 좌우·앞·뒤 경계를 붙인다. | 전투 화면에서 선두 근처의 한 고정 높이(하단 HUD 위 높이의 공격전 78%·직접 방어 63% 안팎(논리 화면 높이 보정))에 두고 기존 가로 위치를 유지한다. 해당 쪽이 화면 끝에 닿고 반대편에 공간이 있을 때만 좌우를 바꾼다. 양쪽 모두 좁으면 기존 위치·화면 가장자리를 유지하며 스킬 DOM은 피한다. 게이트 근처에는 숫자를 지우지 않고 희미하게 표시한다. [숫자판 배치 단위](../../../tests/ar-bg3/squad-count-badge.mjs). |
| **되살릴 병력·자동 회복 속도** · 부대 숫자 밑 DOM | [`runtime.view`](../../../assets/battle/runtime.js)의 주기 회복 계산 + 분대 `pool` → [보기 투영 · `buildView`](../../../assets/battle/projection.js) → [`recoveryHudModel`](../../../assets/battle/hud-status.js). 자리는 렌더러가 그 프레임에 그린 숫자판 앵커(`countHudAnchor`)를 따른다. | `run/arena/offer`에서 사용. 자동 회복률은 엔진이 `run/arena`에 넘기고, 잔여 풀이 없으면 줄 전체를 숨긴다. 실제 자동 회복률이 양수일 때만 초당 회복 속도를 표시한다. 제품은 [`setLiveHud(true)`](../../../assets/main.js)로 구형 Canvas 잔여 회복 뱃지를 중복 표시하지 않는다. |
| **일시 강화·남은 시간** · 왼쪽 위 DOM | [`timedMods`](../../../assets/battle/projection.js) → [대상 이름·시간 모델 · `hudStatusModel`](../../../assets/battle/hud-status.js). 모드 ID·대상 및 초를 읽되 영구 효과, 만료 효과나 등록되지 않은 효과는 표시하지 않는다. | 실제 스킬 컷인 동안 좌우 위 칸과 무기·특수병 줄만 가리고 최신 값은 계속 갱신한다. 진행 바와 보스 체력은 별도다. [회복·효과·컷인 회귀](../../../tests/ar-bg3/unit.mjs). |
| **진행률·보스 체력** · 상단 DOM / **예고·발동·저지** · 보스 옆 DOM | [진행률·HP · `updateHud`](../../../assets/main.js)는 진행 계산/보스 `hp/max`를 읽는다. 보스 옆은 [전투 보기에서 보스 상태 · `syncCampaignView`](../../../assets/battle/campaign-view.js) → [Canvas에서 산출한 CSS 앵커](../../../assets/render.js) → [보스 패턴 DOM · `bossHudModel`](../../../assets/battle/hud-status.js). | 예고·발동·경직·저지는 HP 자체가 아니라 패턴 상태와 실제 저지 누적치를 읽는다. 보스 옆은 살아 있는 아레나 보스·유효한 앵커·상태가 있어야 표시하며 등장 컷인 때 숨긴다. 상단 패턴은 [별도 DOM · `bossPatternUiKey`](../../../assets/main.js). [보스 표시 시험](../../../tests/ar-bg3-boss/unit.mjs)과 [실시간 패턴 시험](../../../tests/ar-bg3/unit.mjs). |
| **영웅 스킬 준비** · 터치 HUD 버튼 | [세션 `facts().hero.ready` · `skillState`](../../../assets/main.js)를 우선 사용하고, 읽기 자료가 없으면 충전·재사용·발동 시간으로 판단한다. | 제품 전투에서 터치와 영웅이 있어야 [이 버튼](../../../assets/main.js)이 보인다. ‘준비!’/‘발동 중’/‘재사용 대기’는 버튼 표시 상태이며, PC 입력·원본 수치와 별개다. |
| **전투 성장** · 왼쪽(구간 최고)·오른쪽(영웅 성장) 위 DOM | [V3의 `growth`만 투영](../../../assets/battle/projection.js) → [역할별 표시·문턱의 강조](../../../assets/battle/hud-status.js). | V3로 진행하는 1·2장 전체 및 새 무한에서 조건에 따라 표시한다. 기존 규칙의 이어하기와 방어전은 제외. [성장 HUD 시험](../../../tests/ar-combat-growth/cards-hud.mjs). |

동작 줄이기와 저사양은 연출 설정이다. 위 수치를 새로 계산하는 경로로 해석하지 않는다. 컷인 때문에 숨기는 동작의 기준은 설정 명칭이 아니라 렌더러가 실제로 보고하는 컷인 상태다. 툴·소스·단위 시험 점검이며 모바일 화면 배치 전체를 새로 실측한 것은 아니다.


## 마을

| 단계 | 어디서 확인하나 |
| --- | --- |
| 결정·해금 | [PLAN](../../../PLAN.md), [마을 리마스터 계획](../../village-design/VD-REMASTER-PLAN.md). 주민·시설·마을 단계/진입 규칙은 [town.js](../../../assets/town.js)와 [성장·해금 계약](../BR4-CONTENT-PROGRESSION.md)을 대조한다. |
| 실행 | [village.js](../../../assets/village.js)는 마을 이벤트·일과 연계, [defense.js](../../../assets/defense.js)와 [facilities.js](../../../assets/facilities.js)는 시설·배치·방어 규칙. 실제 방어전 실행은 [raid-session.js](../../../assets/battle/raid-session.js)에서 전투 런타임으로 넘어간다. 보스 입장 시 [runtime.js](../../../assets/battle/runtime.js)는 방어전의 살아 있는 적을 유지하여 함께 싸우게 한다. 다른 모드의 입장 및 새 구간의 기존 정리는 유지한다. |
| 화면 | [townview.js](../../../assets/townview.js)는 **정적 마을 그림과 해금된 메뉴**를 조립한다. 별도 이동형 맵 엔진이 아니다. 배경·마을 원화는 [settlementart.js](../../../assets/settlementart.js), 방어 화면은 [raidview.js](../../../assets/raidview.js). |
| 검수 | 첫 정착 전후 메뉴 차이, 인연 접근, 시설 구매 후 표시·저장, 직접 방어 → 정산 → 마을 복귀를 확인한다. |

### 출시 범위 검토: 동료 성급·신호·공명 보류

**2026-12-20 디렉터 논의 · 상세 기능 설계에서 검토할 보류안.** 이 항목은 출시 범위를 좁히기 위한 메모다. 아래 표의 현행 동작·해금은 이 문서로 변경되지 않는다.

- **원래 목적:** 영웅이 세 종류뿐이던 시기의 남는 코인에 쓸 곳을 주기 위한 가벼운 뽑기였다. 동료별 신호, 성급, 5성 이후 공명 및 원정 파밍까지 갖춘 별도 성장 루프가 출시 필수인 것은 아니다.
- **이번 출시 검토안:** 새 신호 획득·배분, 동료 성급 상승 및 공명 성장 경로를 출시판에서 닫는 안을 우선 검토한다. 무전탑의 호출·부품 구매·원정 정산·훈련소 상세에서 어떤 진입, 안내와 지급을 함께 닫아야 하는지는 상세 설계에서 확인한다. **기존 저장의 신호·성급·공명과 이미 얻은 효과는 삭제·초기화하지 않는다.** 대장 레벨, V3 전투 중 성장, 캠페인 클리어 별은 대상이 아니다.
- **UX 인계:** [#617 첫 화면](https://github.com/Ssuuks/Webpages/pull/617)과 [#618 마을 홈](https://github.com/Ssuuks/Webpages/pull/618)은 현행 화면 재설계로 계속하고, 이 보류안은 후속 훈련소·영웅 상세·무전탑 설계에서 먼저 확인한다. 출시 후 코인 잉여가 실제로 확인되면 가벼운 뽑기부터 다시 검토한다. 성급·공명을 자동으로 복원하는 결정은 아니다.

### 첫 출시에서 덜어낼 기능: 상세 UX 검토안

**2026-12-20 Astra 독립 검토 · 변경 미실행.** 이미 만들어졌는지가 아니라, 일반 플레이에서 열고 끝낼 수 있는지를 기준으로 판단한다.

- **과거 SSD7 검토 시점 기록(현재 C02 연결 전): 의뢰 탭.** C1 엔딩 뒤 탭이 보여도 과제는 일반 신규 진행에서 열리지 않는 2회차를 요구한다. 실제로 마칠 수 없으면 탭 진입을 닫는다. 파견·연구·시험용 원정 지도는 이미 제한된 경로를 유지하고 SSD7 상세 UX에서 새로 노출하지 않는다.
- **무전탑:** 성급·신호·공명을 보류할 때 신호만 나오는 호출과 그 전용 구매·안내도 함께 검토한다. 쓸 수 없는 보상을 얻으려고 코인이나 부품이 빠지는 상태를 남기지 않는다. 기존 저장·획득 효과는 보존한다.
- **방어전:** 직접 방어와 감시탑 자동 방어는 유지한다. 위임 방어는 엔딩 후 정상 동작한다면 1차 정리에서 굳이 제거하지 않는다. 현행 확인 없이 대체 경로를 줄이지 않는다.
- **출시 범위 동결 기준:** 새 저장에서 출격 → 정착 → 첫 방어 → 안전 귀환·재접속이 이어지고, C1 엔딩 뒤 열린 메뉴에 마칠 수 없는 행동이나 쓸 수 없는 보상이 없으면 기능을 더 벌리지 않는다.

### 마을 기능·해금·현재 분류

**신규 C1 1회차 기준.** ‘정착’은 C1 L15 승리만이 아니라, 첫 정착 장면 `dawn1_1`을 정상 열람하거나 건너뛴 기록까지 저장된 상태다. 정착 전에는 지역 선택과 이미 합류한 영웅의 편성만 별도 경로에서 이용한다. [정착 조건](../../../assets/c1.js) · [메뉴·탭 인벤토리](../../../assets/townview.js) · [기능·저장 분리](../../../assets/app/commands.js). 아래서 **탭 노출**과 **탭 안에서 실제로 할 수 있는 행동**을 구분한다.

**분류 기준:** 현행 main의 실동작을 기준으로 설명하되, 마을 메뉴 소속과 제거 범위는 #607 적용안을 표시한다. **시험 전용·탭만 노출·자동 처리**는 플레이어가 지금 실행할 수 있는 메뉴가 아니다.

| 이름 | 구체적인 설명 | 해금 시점·조건 | 현재 분류 |
| --- | --- | --- | --- |
| 출격 | 플레이어가 마을 하단에서 다음 판에 출격해 캠페인을 진행한다. | 정착 전부터 출격 가능. 마을 하단 버튼은 정착 후. | 공통 |
| 이어하기 | 플레이어가 저장된 진행 중 전투를 골라 같은 판을 이어서 한다. | 재개 가능한 전투 저장이 있을 때. | 공통 |
| 설정·세이브 관리 | 플레이어가 타이틀이나 인게임 메뉴에서 조작·표시 설정을 바꾸거나 세이브를 관리한다. | 첫 정착 전부터. 메뉴 경로에 따라 노출 항목이 다름. | 공통 |
| 지역 선택 | 플레이어가 지역 지도에서 열린 판을 골라 출격 준비 화면으로 들어간다. | 정착 전부터. 판은 진행도에 따라 개방. | 작전본부 |
| 지난 이야기 | 플레이어가 목록에서 지난 장면을 골라 다시 본다. | 정착 후 홈의 기록 버튼. 다시 볼 수 있는 장면은 이력에 따름. | 홈 → 마을 기록 |
| 전투 기록 | 플레이어가 기록에서 캠페인 승패나 무한모드 도달 기록을 확인한다. | 정착 후 홈의 기록 버튼. 설정 진입은 별도. | 홈 → 마을 기록 |
| 의뢰 | 플레이어가 게시판의 의뢰와 목표를 보고, 대상 캠페인 판에서 조건을 채워 보상을 얻는다. | C02 엔딩 뒤 마을에서 `c2_unlock_quests`를 보면 열린다(`questsOpen`). 그 전에는 탭·출격 카드·판정이 모두 없다. 경보 때는 판정을 멈춘다. | 작전본부 |
| 침식 수색(무한모드) | 플레이어가 지역별 새벽 기록을 확인하고 끝없이 이어지는 구간으로 출격한다. | C02 엔딩 뒤 마을에서 `c2_unlock_endless`를 보면 열린다(`endlessEntered`). C1 엔딩만으로 열리지 않음. | 작전본부 |
| 경보·직접 방어 | 플레이어가 경보에서 습격 브리핑을 열고 수비대를 직접 조작해 행렬을 막는다. | <!--fact:c01.raid-->L20<!--/fact--> 승리 뒤 첫 행렬(C1). 처리할 행렬이 있을 때 경보 노출. | 마을 경보·습격 브리핑 |
| 수비대 | 플레이어가 막사에서 병력을 모집하고 분대(코드 이름: 병과 조)·장비를 훈련하거나 강화해 방어 전력을 높인다. | 첫 행렬로 수비대가 결성되면 탭 개방. 모집·훈련·승급은 각각 병력·진행·재화 조건. | 작전본부 · #607 이전 행정부 |
| 방어 시설·복구 | 플레이어가 시설을 건설·강화해 방어전에 활용하고, 침식 피해가 생기면 복구한다. 화면에서는 고장·수리로 적는다. | 수비대 결성 후 탭. 시설별 자원·설계도·설치 칸 및 복구 대상 조건. | 작전본부 · #607 이전 행정부 |
| 저격조 | 마을 수비대의 저격조를 고용해 방어전에 투입한다. | 나비(C1 L25) 합류 → 저격수 철창(L26) 이후 L28 승리 뒤 두 번째 밤 행렬 방어 성공(실패하면 다음 경보). 기존 보유자는 유지. 출격 저격수의 해금과 별개. | 작전본부 → 수비대 |
| 중화기조 | 마을 수비대의 중화기조를 고용해 방어전에 투입한다. | 방울(L30) 합류 → 로켓병 철창(L31) 이후 네 번째 밤 행렬(L43 승리 뒤) 방어 성공(실패하면 다음 경보). 기존 보유자는 유지. | 작전본부 → 수비대 |
| 자동 방어 | 플레이어가 습격 브리핑에서 자동 방어를 골라 직접 조작 없이 방어 결과를 정산한다. | 미처리 행렬과 가동 중인 감시탑 필요. 기본 감시탑 지급은 C1 L24 승리 뒤. 고급 공격 시설은 C02 L15·L70 승리 뒤. | 습격 브리핑 |
| 위임 방어 | 플레이어가 습격 브리핑에서 비용을 내고 방어를 맡긴 뒤 결과를 받는다. | 미처리 행렬이 있고 1회차 엔딩 이후. | 습격 브리핑 |
| 동료 호출 | 플레이어가 무전탑에서 부품을 써 동료 한 명의 신호를 무작위로 받는다. | 침식 수색 첫 보스 승리. 부품 필요. | 작전본부 → 호출·파견 · #607 이전 행정부 |
| 신호 배분·성장 | 플레이어가 고르는 신호를 원하는 동료에게 주고, 모인 신호를 써 성급 또는 공명을 올린다. | 무전탑 개방 후. 배분할 신호 보유, 성장별 비용 충족. 공명은 5성부터. | 작전본부 → 무전탑 |
| 부품 꾸러미 | 플레이어가 무전탑에서 코인을 내고 동료 호출에 쓰는 부품을 산다. | 무전탑 개방 후. 코인과 출격일별 구매 횟수 조건. | 작전본부 → 무전탑 |
| 파견 | 플레이어가 편성하지 않은 동료를 침식 수색에서 이긴 지역에 보내고, 출격 3번 뒤 돌아오면 보상을 받는다. | <!--fact:unlock.dispatch-->침식 수색 첫 보스<!--/fact-->를 이기면 열린다(`sendOpen`). 그 전에는 탭 이름도 ‘호출’이다. | 무전탑 · 호출과 별도 잠금 |
| 동료 편성 | 플레이어가 합류한 동료를 대장이나 지원 칸에 넣어 다음 출격 조합을 바꾼다. | 대장은 합류 후. 훈련소 탭은 정착 후. 지원은 C02 첫 출발 장면 `prologue2` 뒤(`supportOpen`)와 칸·역할 조건. | 훈련소 · 정착 전 별도 편성 |
| 대장 강화 | 플레이어가 동료 상세에서 코인을 써 대장 레벨과 전투 능력을 높인다. | 정착 후. 동료 보유·코인·진행별 상한 필요. | 훈련소 → 영웅·편성 |
| 시작 병력 강화 | 플레이어가 코인을 써 다음 전투를 시작할 때 받는 병력 수를 늘린다. | 정착 후. 코인·진행별 상한 적용. | 훈련소 → 부대 강화 · 출격 준비 → 강화(동일 SSD 목록) |
| 화력 강화 | 플레이어가 코인을 써 출격할 부대의 기본 화력을 높인다. | 정착 후. 코인·진행별 상한 적용. | 훈련소 → 부대 강화 · 출격 준비 → 강화(동일 SSD 목록) |
| 코인 보급 강화 | 플레이어가 코인을 써 캠페인 전투 정산에서 받는 코인 보너스를 높인다. | 정착 후. 코인·진행별 상한 적용. | 훈련소 → 부대 강화 · 출격 준비 → 강화(동일 SSD 목록) |
| 탄종 선택 | 플레이어가 얻은 탄종 하나를 골라 다음 캠페인 출격의 사격 효과를 바꾼다. | 정착 후 탭. 1장 엔딩 뒤 관통탄, 부식탄은 <!--fact:ammo.acid-->C02 L45<!--/fact-->. <!--fact:ammo.event-->속사탄 ★350+C02 L20·빙결탄 ★400+C02 L30·작렬탄 ★450+C02 L60·전격탄 ★500+C02 L75<!--/fact-->는 별과 해당 판 승리를 모두 채운 뒤 다음 출격 준비에서 소개 장면과 함께 열린다. 모두 출격 준비에서 팝업으로 알린다. 1장에는 탭이 없다. | 훈련소 → 탄종 |
| 연구 | 플레이어가 현장 노트로 열린 연구 선택지를 골라 이후 원정의 효과를 조정한다. | <!--fact:unlock.research-->C02 엔딩 뒤 첫 의뢰<!--/fact-->부터. 각 쌍은 현장 노트 수 조건. 원정 효과 전용. | 훈련소 · 원정 전용 |
| 인연 | 플레이어가 합류한 동료의 인연을 쌓고 조건을 채워 열린 장면을 읽는다. | 정착 후. 동료 합류·인연 점수·선행 장면 조건. 11명 × 5편 모두 연결. 딸깍은 마을 정착(`br_click_settle`)을 본 뒤 전투 합류 전에도 대화와 특별 대화로 쌓는다. | 모닥불 |
| 일상 | 플레이어가 그날 찾아온 동료에게 말을 걸어 짧은 일상 대화를 보고 인연을 얻는다. 한 번에 새 이야기 한 편이고, 새 이야기가 없으면 들었던 일상을 다시 들려준다. | 정착 후 탭. 방문자별 출격 기준 하루 한 번. | 모닥불 |
| 특별 대화 | 플레이어가 모닥불의 질문에 답하고 동료의 반응을 보며 인연을 얻는다. | 탭 기준 L10 승리 또는 엔딩. 실제 질문은 최초 정착/직전 답변 뒤 출격 5일과 해당 대본·선행 조건. | 모닥불 |
| 주민 명부 | 플레이어가 지역 선택이나 행정부에서 구조·합류한 주민의 목록을 확인한다. | 현 main 정착 후. #607은 진입점 제거, 다시 열리지 않음. | #607 제품 UI 제외 |
| 생활 시설·꾸미기 | 게임이 진행에 따라 생활 시설을 키우고 수집 보상을 쌓는다. | 화면 없음. 여는 메뉴가 없어 화면 코드는 삭제했고 저장·보상 계산만 남아 있다. | 자동 처리 · 메뉴 아님 |
| 만족도 자동 효과 | 게임이 꾸미기 보유량과 생활 시설 단계로 만족도를 계산해 전투 정산 코인과 이주민 보너스에 반영한다. | 점수 25·55 기준. 기존 저장·효과는 #607에서도 유지. | 자동 처리 · 메뉴 아님 |
| 주민 수·마을 날짜 | 게임이 구조·이주 등으로 얻은 주민을 합산하고 출격을 마을의 하루로 세어 HOME에 표시한다. | 마을 표시 정착 후. 계산은 해당 진행·출격에 따름. | 마을 HOME 표시 · 조작 없음 |

**코드 확인 위치:** [의뢰 · `boardShut`](../../../assets/quest.js) · [원정·무전탑 플래그 · `testUnl`](../../../assets/main.js) · [편성·강화](../../../assets/domain/roster.js) · [훈련소 상한 · `ROSTER_RULES`](../../../assets/catalog/roster-legacy-data.js) · [탄종 지역 조건 · `PIERCE_AMMO`](../../../assets/c1.js) · [연구 · `labOpen`](../../../assets/lab.js) · [인연·일상·특별 대화 · `BOND`](../../../assets/bond.js) · [수비대](../../../assets/guard.js) · [건설과 방어](../../../assets/defense.js) · [호출·신호](../../../assets/mates.js) · [파견 · `SEND`](../../../assets/send.js) · [마을 집계 · `townPopInfo`](../../../assets/town.js) · [만족도 계산과 적용 · `lifeInfo`](../../../assets/deco.js).

**훈련소 세부 잠금.** [실제 합류 지급 · `reduceRoster`](../../../assets/domain/roster.js)과 [현재 지급표 · `MATES_DATA`](../../../assets/catalog/roster-legacy-data.js) 기준으로, C1 <!--fact:join.c01-->뭉치 L1·모루 L5·나비 L25·방울 L30·쪽지 L45·이슬 L65·영차 L80<!--/fact-->·<!--fact:join.stars-->보리 누적 ★50<!--/fact-->, C2 <!--fact:join.c02-->짤랑 L63<!--/fact-->. 정착 직후 대장 상한은 Lv3, C1 L35/L55 승리 뒤 Lv4/Lv5. 엔딩 후 성장 단계와 지원 칸은 별도 조건이며, 옛 캐릭터 설정표의 합류 수치를 가져다 쓰지 않는다.

**세부 해금.** 첫 정착 직후 병력·화력·보급 강화 상한은 Lv6, C1 L21/L28/L37/L48 승리 후 각각 Lv7/8/9/10, 그 뒤로 L60부터 열 판마다 한 단계씩 올라 L110 승리 후 Lv16이다. 인연 단계 1–5의 점수 문턱은 0/40/120/240/400이다. 선행 장면 조건은 본편이 나중에 밝히는 사실을 먼저 말하는 단계에만 점수와 함께(AND) 건다: 뭉치 4 고백(`confession`) · 이슬 4 2장 L40(`c02p03_memorial`) · 쪽지 3 2장 L55(`c02p04_evidence`) · 영차 4 2장 L55(`c02p04_evidence`) · 나비 4 2장(`dawn2_2`) · 짤랑 4 2장 L70(`deulkkak`). 단계는 차례로 열리므로 그 뒤 단계도 함께 기다린다. 쪽지·나비·짤랑의 셋째 모닥불도 같은 장면 뒤. 대장 출격 +2, 지원 출격 +1(1장 엔딩 뒤), 대화 +2, 특별 대화 +4/+8. 이미 열린 단계는 닫히지 않는다. 연구는 현장 노트로 열리는 옵션 6쌍을 고르는 방식이다.

**쪽지의 마을 역할.** [인물 원고](../cast/cat.md#br4-쪽지cat--독립-시나리오-원고-사용자-승인-리워크)에서 쪽지는 피난민 배급·명부·대피 계획을 맡다가, [C1 L40 발견 · `br_cat_discover`](../../../assets/catalog/narrative-product.js)과 C1 L45 전투 동료 지급을 거쳐 [C1 L50 승리 후 `c1p03_ep3`](../../../assets/catalog/narrative-product.js)에서 겹치는 저녁 식사와 수비대 교대 시간을 주민들과 조정한다. [L50 승인 원고](../../../lore/SCENARIO.md#ep3--l15-마을-행정부)의 ‘행정부’는 주민 운영 모임을 말한다. 건물 배정·직책 슬롯·코인 보너스를 주는 쪽지 전용 기능은 아니다. [쪽지 위키](heroes/hero-cat.md) · [서사 지도](narrative-links.md#쪽지와-마을-행정부).

### 캐릭터·건물·마을에서 맡는 일

**현재 HOME은 기능별 탭이다.** [건물 코드의 `BUILDINGS.who` · `BUILDINGS`](../../../assets/town.js)는 예전 건물 화면의 담당/안내 메타데이터다. 실제로 이 사람이 있어야 버튼이 열리는 조건이 아니다. [설정상 역할의 우선 출처](../../../lore/SYSTEMS.md#4-마을--기존-제품의-건물과-담당-이행-비교)·개별 원고·제품 장면을 서로 구분한다.

| 캐릭터 | 건물·장소 / 맡는 일 | 제품 연결 상태 |
| --- | --- | --- |
| [뭉치](heroes/hero-mungchi.md) | 경비대 출신. 주민을 정리하고 현장 지휘. 본부·훈련소·무기고에 뭉치 이름이 남아 있다. | 건물 이름표는 레거시. 작전·훈련·탄종 메뉴의 잠금은 뭉치 소유와 별개. [원고](../cast/mungchi.md#a-인물의-목소리-및-공개-잠금) |
| [모루](heroes/hero-fox.md) | 휴게소 국밥집·마을 식사. 주민을 챙기고 음식을 마련한다. | 이야기에 실제 등장. 식당 운영 버튼이나 별도 식사 경제를 뜻하지 않음. [첫 마을과 식당](../../../lore/SCENARIO.md#메인-사건-순서-및-실제-원고) |
| [보리](heroes/hero-bori.md) | 고개 보건소 간호, 주민 돌봄과 연구. 동료 숙소의 레거시 안내 이름. | 방어전 의무실이나 훈련소 연구 탭을 보리가 해금시키지는 않음. [원고](../cast/bori.md#br4-보리bori-독립-시나리오-원고--사용자-승인-리디자인) |
| [나비](heroes/hero-nabi.md) | 눈보라 기지에서 경계·저격. | 마을의 수비대 인사 담당으로 확정된 것은 아님. [원고](../cast/nabi.md#br3-나비--숫자부대-돌격) |
| [방울](heroes/hero-penguin.md) | 대외 무전·연락, 주민 소식 전달. 무전탑의 레거시 안내 이름. | 무전탑 호출/파견 해금은 엔딩·진행 조건. 딸깍의 마을 방송과 구분. [원고](../cast/penguin.md#br3-방울penguin-독립-시나리오-원고) |
| [쪽지](heroes/hero-cat.md) | 피난민 배급·명부·대피·수송 계획. C1 L50 광장에서 배식·교대·경보를 조정하고 주민 운영 모임 이름을 제안. | 실제 서사 역할. 행정부를 없앴다는 뜻이 아니며, 명부/생활 시설/만족도 UI 제거와 별개. [장면·시점](narrative-links.md#쪽지와-마을-행정부) |
| [이슬](heroes/hero-sprite.md) | 숲길 탐색·채집·사냥·추모 장소. 약초 찻집은 이전 생활 시설 표에 나온다. | 현행 클릭 메뉴나 마을 정찰 책임자로 두지 않음. [원고](../cast/sprite.md) |
| [영차](heroes/hero-newt.md) | 발전 시설 작업반장, 설비·현장 안전과 기술 교육. | 방어 시설 코드의 ‘안전모’와 동일 인물이라고 보지 않으며 자동 수리 보너스도 없음. [원고](../cast/newt.md#br3-영차newt--일할-땐-반장-쉴-땐-영차) |
| [짤랑](heroes/hero-puppy.md) | 표·기념품·장사. 마을 장식 상점은 후보. | 현행 마을 상점 담당으로 연결되지 않음. [원고](../cast/puppy.md#br3-짤랑puppy--새로운-취미) |
| [으뜸](heroes/hero-eutteum.md) · [딸깍](heroes/hero-click.md) | 으뜸: 무기·탄종 연구. 딸깍: 마을 방송·음향·행사(후속 서사). | 현행 연구·무전탑을 운영하는 역할로 구현되지 않음. 예전 표의 ‘연구소=딸깍’은 이행 비교값. [현행 역할 구분](../../../lore/SYSTEMS.md#4-마을--기존-제품의-건물과-담당-이행-비교) |
| 촌장(할머니) | 첫 정착을 제안하고 지붕·숙소·주민 일을 조정. 첫 행렬을 안전하게 해결한 뒤 주민이 촌장으로 세운다. L50에 쪽지의 제안을 받아들인다. | [촌장 승인 원고](../key-characters/chief.md#인물-정본--br-n4b-사용자-승인-방향-2026-12-11) · [실제 취임 장면 · `c1p02_ep0`](../../../assets/catalog/narrative-product.js). 보급창 이름표와 별개. |
| 대장장이 · 꼬마 도깨비 · 안전모 | 옛 데이터의 안내 이름. 마을 방어 화면의 분대는 뭉치, 시설은 쪽지(합류 전 주민)가 말한다. | 현재 탭의 실제 종사자·해금 조건으로 확인되지 않음. [건물 코드 · `BUILDINGS`](../../../assets/town.js) |

## 서사

[본편·합류 장면 인덱스](narrative-links.md) · [인연·모닥불](narrative-optional.md) · [일상](narrative-daily.md)

| 단계 | 어디서 확인하나 |
| --- | --- |
| 결정 | [설정·공개 순서 지도](canon.md) → [메인 원고](../../../lore/SCENARIO.md)·[캐릭터 원고 목록](directory/canon.md). 등장·퇴장 및 정체 공개는 승인 원고를, 미결 건은 [#562 검토 보드](https://github.com/Ssuuks/Webpages/pull/562)를 본다. C02 초안은 런타임 연결의 증거가 아니다. |
| 제품 연결 | [서사 연결 대장](../narrative-intake.json) → [생성 도구](../../../tools/build-narrative.mjs) → [제품 장면 카탈로그](../../../assets/catalog/narrative-product.js). 대사·조건은 생성 파일이 아니라 승인 원고와 연결 대장에서 수정한다. |
| 실행·재개 | [장면 조건](../../../assets/domain/narrative-condition.js)과 [장면 큐](../../../assets/domain/scene.js)가 노출 후보를 선택한다. [main.js](../../../assets/main.js)의 `continueSceneRoute`와 앱 서비스가 활성 장면·복귀 경로를 잇는다. |
| 화면 | [storyview.js](../../../assets/storyview.js) → [VN 플레이어](../../../assets/vn-player.js). 표정·배우 그림은 [vn-pose.js](../../../assets/vn-pose.js), 배경 키는 [settlementart.js](../../../assets/settlementart.js), 합류 카드 아트는 [join-art.js](../../../assets/join-art.js). 카드 전 영상 재생과 카드 자체는 구분한다. |
| 검수 | 서사 연결 검사, [Test Lab](../../../testlab/README.md)에서 장면별 표시, 새 저장 본편의 실제 장면 순서·새로고침·복귀를 각각 확인한다. |

### 첫 출시 VN 연출: 정지 삽화 우선

**2026-12-24 사용자 결정.** VN과 합류에는 애니메이션 WebP를 쓰지 않는다(모닥불 전신과 [영웅 상반신](art.md#영웅-상반신)은 예외). VN·합류·편성 상세는 승인된 정지 원화를 사용하고 기존 모션 파일들은 제작 이력으로 보존한다. 정지 WebP 삽화·컷 효과·전투 도트 모션은 대상이 아니다.

### 본편 VN: 원고 → 실행 가능한 장면 → 저장 → 화면

기준 [main `de8759c`](https://github.com/Ssuuks/Webpages/commit/de8759c2a3121390b9c20934fc268f303e722fc4)에서 호출·데이터를 대조했다. 앞의 장면 인덱스는 별도 시점의 조회 자료이고, 장면의 최신 조건·프레임은 아래 제품 카탈로그가 기준이다.

| 확인할 것 | 실제 연결·진단 |
| --- | --- |
| 승인 원고가 제품에 들어가는가 | [시나리오](../../../lore/SCENARIO.md)·[인물 원고](../BR4-NARRATIVE-INDEX.md) → [공개 연결 대장](../narrative-intake.json)의 `publish`, `source.fingerprint`, `runtime`, `visuals`, 컷별 `cues` → [생성기 `makeDefinitions`](../../../tools/build-narrative.mjs) → [생성 제품 카탈로그](../../../assets/catalog/narrative-product.js). 승인된 원고 블록·장면 ID·컷 수·대응 그림 및 실행 조건을 함께 검사한다. 파일에 원고가 있다고 활성 장면은 아니다. 생성 JS는 직접 고치지 않는다. |
| 언제 큐에 들어가고 무엇을 읽는가 | [앱 N01 포트](../../../assets/main.js) → [`scene.enqueue`](../../../assets/app/commands.js) → [`pending`·`reconcile`](../../../assets/domain/scene.js). `first/card/after/ending/event` 컨텍스트, 우선순위와 재생 조건을 대조한다. [`narrativeFacts`](../../../assets/domain/narrative-condition.js)의 `max-cleared-level`은 다음 단계 번호 `maxL`에서 1을 뺀 값이며, `trigger-level`은 출격 카드를 여는 레벨이다. |
| 읽음·건너뜀·새로고침 | [storyview `playWhere/resume` · `createStoryView`](../../../assets/storyview.js)는 남은 장면이 있다면 이미 저장된 세션을 우선한다. [`scene.advance/finish` · `createCommands`](../../../assets/app/commands.js)는 세션 ID·커서를 맞춰 저장하고 N01은 `read`, `skipped`, `omitted`를 분리한다. [`continueSceneRoute`](../../../assets/main.js)는 저장된 후속 화면을 확인하고 `scene.route.ack`를 보낸다. 지난 이야기 다시보기는 본편 진행을 다시 지급하거나 확정하지 않는다. |
| 출격·합류·정착은 서로 다른 기록 | L5 출격 카드에는 [`p01_ep2`](../../../assets/catalog/narrative-product.js)와 [`br_fox_discover`](../../../assets/catalog/narrative-product.js)가 1회차 L4 클리어 상태에서 걸린다. [`join_fox`](../../../assets/catalog/narrative-product.js)는 소유된 `mate:fox`와 `join:fox` 이벤트에 기대는 별도 컷이다. [우락이 L5 · `boss_p01_l05`](../../../assets/catalog/narrative-product.js)·[L10 · `boss_p01_l10`](../../../assets/catalog/narrative-product.js)은 각각 승리 뒤. L15의 [`dawn1_1`](../../../assets/catalog/narrative-product.js)과 [`p01_settlement`](../../../assets/catalog/narrative-product.js)은 별도 장면이다. [첫 마을 조건](../../../assets/c1.js)은 L15 승리와 `dawn1_1`의 정상 열람/스킵 기록을 사용한다. |
| 컷의 그림·화자·화면 효과 | [`storyview.syncPilot` · `createStoryView`](../../../assets/storyview.js)가 현재 줄·화자·연출 필드를 [`mountVN`](../../../assets/vn-player.js)으로 보낸다. [`selectVNVisual`](../../../assets/vn-player.js)의 배경·포즈/대화 무대와 [공통 CSS](../../../assets/vn-player.css)의 캐릭터 크기, 현재 화자 강조, 상단 AUTO·로그·건너뛰기는 표시 계층이다. 컷별 연출과 동작 줄이기는 저장 커서와 별개다. 참고 게임의 별도 원격 통신창·UI 숨기기·카메라 프리셋을 현재 제품에 있다고 간주하지 않는다. |
| Test Lab 변경부터 배포까지 | [편집기 모델 · `replaceVNContent`](../../../testlab/vn-editor-model.js)의 장면 JSON/배치와 [공개 카탈로그 · `createAppCatalog`](../../../assets/app/catalog.js)는 별개다. [`localVNProduct`](../../../assets/app/catalog.js)는 같은 카탈로그를 기준으로 한 브라우저 내 표시 변경만 적용하고, 영구 저장 식별자·진행 조건·보상은 바꾸지 않는다. GitHub 기록은 [명시 저장 · `commitVN`](../../../testlab/vn-github.js)으로 별도 `vn-editor-history` 브랜치에 스냅샷을 남기는 경로다. main 공개 콘텐츠는 여전히 승인 원고/연결 대장 → 생성기 → 리뷰로 올린다. |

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
| [뭉치 합류](../cast/mungchi.md) | `join_mungchi`: `join:mungchi` 이벤트와 동료 보유 조건 | `p01-pass`, 기본 뭉치. VN 9프레임. 카드 표시 조건은 [합류 아트 연결](../../../assets/join-art.js)·[VN 플레이어](../../../assets/vn-player.js)에서 별도 확인. |
| [우락이 초반 출현](urak.md) | `boss_p01_l05` / `boss_p01_l10`: C01 각 레벨 승리 뒤 | 휴게소 / 보건소 배경, 일반형 초상. 각각 3프레임. |
| [우락이 진보스·퇴장](urak.md) | `p01_boss`: 첫 L15 진입, L14까지 클리어. `dawn1_1`: 첫 L15 승리 뒤 | 왕 형태 키의 초상과 셔틀/새벽 배경. 퇴장 지문 이후는 해당 프레임에서 배우가 제거되는지 확인하며, 전투용 도트는 별도 경로다. |
| [첫 정착 에필로그](../../../lore/SCENARIO.md) | `p01_settlement`: C01 L15 승리 뒤. `dawn1_1` 우선순위 0 → 에필로그 1로 큐의 순서를 정하며 별도 열람 조건은 없다 | `town-first-site`(밤은 `town-first-night`)에서 주민·할머니·모루·뭉치가 나오는 23프레임. 정착 후 메뉴 해금은 위 마을 경로에서 별도 검수. |

## 마을·성장·정산 추적표

기준 제품 커밋 [`9583bb9`](https://github.com/Ssuuks/Webpages/commit/9583bb9fc999b4e50e64fbbf9150de449225cbd0). 아래는 **코드·데이터 대조**다. 기능이 보인다는 사실과 이 커밋에서 해당 경로를 실제로 재생한 증거를 분리한다.

| 플레이어가 따라가는 길 | 결정 → 실제 상태 → 표시 | 재검수 기준 |
| --- | --- | --- |
| 첫 정착과 인연 | [성장·해금 계약](../BR4-CONTENT-PROGRESSION.md) → [`c1.js`의 `firstSettlementComplete`](../../../assets/c1.js)는 L15 승리 후 진행과 `dawn1_1`의 저장된 열람/스킵 기록을 함께 확인한다. 별도 `p01_settlement` 장면의 조건은 [서사 지도](narrative-links.md)에서 본다. [승리 직후 서사 · `storyBeforeResult`](../../../assets/main.js) → 결과 화면 → [첫 마을 진입 · `enterFirstTown`](../../../assets/main.js) → [마을의 모닥불 그룹 · `villageGroups`](../../../assets/townview.js)에 인연·일상, 조건 충족 시 특별 대화. 출격 편성과 별 경로다. | 새 저장에서 L15 승리 → 서사 → 결과 → 마을. 그 전후 인연 메뉴 노출과 새로고침 복귀를 각각 기록. 첫 정착까지 이 커밋에서 다시 플레이한 증거는 이 표에 없음. |
| 시설 잠금·건설·구매 후 잔액 | [마을 계약](../../village-design/VD-REMASTER-PLAN.md) → [시설 정의/배치](../../../assets/facilities.js)·[시설 비용과 해금](../../../assets/defense.js) → [마을 방어 화면 · `createRaidView`](../../../assets/raidview.js)의 단계와 가격 → [M03 build-facility · `purchaseFacility`](../../../assets/main.js) → [방어 및 지갑 상태 확정](../../../assets/app/owners.js). UI는 마지막으로 본 단계를 전송하며, 확정된 상태로 다시 그린다. 보이는 시설·소유·전투 활성은 같은 상태가 아니다. | 자원이 충분한 구매 한 번, 비용 부족·낡은 단계·연타, 새로고침 후 단계와 잔액. [UI 계약 시험](../../../tests/ux-e/service-ui.mjs)은 대기·실패 후 버튼 동작을 보는 시험이지 본편 구매 영상이 아니다. |
| 일반 출격 결과 → 다음 레벨/마을 | [캠페인 종료 사실과 결과 화면 · `finishNow`](../../../assets/main.js) → [캠페인 정산 계획 · `planCampaignSettlement`](../../../assets/domain/settlement.js)이 별·최고 기록·코인·합류 등 변경을 모은다 → [앱 서비스 · `createApp`](../../../assets/app/app.js)가 진행 중인 판을 `pending-settlement`로 보관하고 같은 명령으로 확정/재시도 → [승리 직후 서사와 합류 · `storyBeforeResult`](../../../assets/main.js) → 결과 화면 → 다음 레벨 또는 마을. 졌을 때는 서사 없이 결과 화면을 연다. 이긴 결과는 정산과 함께 저장했다가 화면을 보여 준 뒤 지운다. 그 사이 새로고침하면 [`resumeResult`](../../../assets/main.js)가 남은 서사와 결과 화면을 잇고 보상은 다시 주지 않는다. 정산과 보상 화면은 구분한다. | 이 SHA의 별도 본편 모바일 Chromium QA는 새 저장 L1 승리·정산(★★★, +87코인), 다음 레벨 직행 및 별도 출격 카드 경로까지만 보았다. 정산 중 저장 실패·재시도와 L15 귀환은 그 실행에서 미검증. |
| 방어 → 결과 → 마을 | [방어 화면](../../../assets/raidview.js) → [방어 세션](../../../assets/battle/raid-session.js) → [종료 결과 보관 · `finishRaid`](../../../assets/main.js) → [`defense.terminal`](../../../assets/app/commands.js) → [영수증·명령 중복 방지와 확정 · `createApp`](../../../assets/app/app.js). [로컬 보관함 · `RAID_OUTBOX_KEY`](../../../assets/save.js)은 **종료 결과 재전달용**이지 정본이나 전투 중 이어하기가 아니다. 자동 방어는 [별도 M03 요청 · `settleAutoRaid`](../../../assets/main.js)이다. | 직접 방어와 자동 방어를 별개로 확인. 주민·수비대·시설 단계·자원을 전후 비교하고, 종료 정산 재시도 및 복귀를 기록. 이 단계에서는 제품 화면을 실행하지 않았다. |

정산이 멈추면 [두 재시도 화면 · `pendingRaidResult`](../../../assets/main.js)부터 구분한다. 같은 판을 다시 치르라고 안내하기 전에 저장된 종료 결과가 있는지 확인한다. 진행 중인 결정과 후속 검수는 [개발 지도](development.md)에서 PLAN·상시 백로그·검토 PR을 따라간다.

### 현행 마을 메뉴가 읽는 해금 상태

기준 main [`de8759c`](https://github.com/Ssuuks/Webpages/commit/de8759c2a3121390b9c20934fc268f303e722fc4). 아래는 제품 코드 확인이며, 후반 해금을 실기에서 모두 재생한 기록은 아니다.

| 시점 또는 조건 | 저장 상태 → 본편 노출 |
| --- | --- |
| P01 L15 승리 + 첫 정착 장면 처리 | [첫 마을 판정 · `firstSettlementComplete`](../../../assets/c1.js)은 `maxL`과 `dawn1_1` 열람·건너뛰기 이력을 함께 읽는다. [승리 직후 서사 · `storyBeforeResult`](../../../assets/main.js)가 정착 서사를 끝낸 뒤 결과 화면을 열고, 결과의 ‘마을로’가 [첫 귀환 · `enterFirstTown`](../../../assets/main.js)을 띄운다. [마을 그룹 표시 · `villageGroups`](../../../assets/townview.js)는 정착 플래그를 별도로 사용한다. |
| P02 L5 (= C01 L20) 첫 승리 | [경보 배열](../../../assets/c1.js) → [`raidReached` / `raidDue`](../../../assets/guard.js) → [`syncRaid` 수비대 결성](../../../assets/guard.js). [화면 플래그 · `townFlags`](../../../assets/main.js)는 저장의 `guard` 존재를 보고 [수비대·방어 시설 메뉴 · `villageGroups`](../../../assets/townview.js)를 노출한다. 첫 마을 진입과 첫 수비대 결성은 같은 해금이 아니다. 직접 방어/복구와 [자동·위임 M03 요청 · `settleSideRaid`](../../../assets/main.js)도 별도 경로다. |
| C01 완주 + 엔딩 확인 | [제품의 `endlessOpen` / `endlessMapOpen`](../../../assets/main.js)은 이름이 비슷해도 다르다. 일반 진입의 `endlessOpen`은 완료 회차와 `endSeen`을 함께 보며 [호출·파견 탭 · `villageGroups`](../../../assets/townview.js)에 연결된다. **침식 수색(무한모드) 출격은 C02 엔딩 뒤 `c2_unlock_endless`를 본 다음**(`endlessEntered`) 열린다. 시험 주소(`?endless=1` 또는 `?unl=`의 유효값)는 그 전에도 연다. 호출과 [파견 실행 · `createMatesView`](../../../assets/matesview.js)은 출격/방어의 위임 버튼이 아니다. |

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

## 현재 시스템 객체 조회

[시스템 인덱스](objects/systems/index.md) · [전투 실행](objects/systems/battle-runtime.md) · [보스 경고/회피](objects/systems/boss-duel.md) · [병력 등장](objects/systems/troop-promotion.md) · [HUD](objects/systems/battle-hud.md) · [VN](objects/systems/vn-engine.md) · [마을/편성](objects/systems/village-home.md). 기준 커밋이 적힌 검수 기록은 그때의 증거이며, 지금 값은 시스템 객체와 코드에서 읽는다.
