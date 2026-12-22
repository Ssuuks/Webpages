# AR-I-M02 인수: Roster·Growth·Loadout

최초 기준 main `e0b960e4b3d069eb905bf0068b2a8cc4d0e3c262` (M04 #286 머지, K01 #282, C01 #284/#285 인수). 리뷰 후속 기준 main `34b9e06e357cff1d7ac72ed2686a03e3307a0848` (#287 B01 및 #288 P01 머지 포함). 분석 기준 #276 `852774c98665797137cc8087a9433403dfa4b3c1`. 실행 oracle `c8e037a9b3da520f09ee154a573154ffab7cd5df`. 제품 경로 `squad/`, ESM·무빌드. 서사·아트·밸런스 변경 없음.

## 데이터 / 상태 / 공개 API

- v2.118.7 훈련소·출격 정비에서 지원 칸을 지정할 때 M02 `set-support`에 `slot`(0부터), `previous`(기존 동료 ID 또는 null), `id`(새 동료 ID 또는 해제 시 null)를 보낸다. 한 번에 저장하며 칸 해금·기존 값 일치·파견·자격·중복을 검사한다.
- `deck.support`는 전투와 정산에서 쓰는 동료 ID 배열을 유지한다. 중간에 빈자리가 생기면 같은 길이의 `deck.positions`에 실제 칸 번호를 오름차순으로 저장한다. 예를 들어 지원 2가 비면 [0, 2]다. 번호가 연속해 0부터 시작하면 필드를 생략한다. 기존 저장도 0부터 읽는다. 이전 버전은 이 선택 필드가 있는 새 저장을 검증할 수 없다.


- `catalog/roster-data.js`: C01 컴파일러에 `rosterSchemas / rosterDefinitions()` 제공. 현행 동료 9명과 대장/지원 숫자, 탄종 7종, 출격 총 3종, 조합 12개, 기존 상한 및 확률의 승인 데이터. 지원 발동 확률, 성장 보간, 해금 순서·호출 순서는 의미가 있어서 보존했다. 숫자/형태 출처는 `roster.MATES/HEROES/PETS/AMMO/GUNS/COMBOS/CALL/FIN/RES`, `core.upgCap/UNLOCK/START_N` 및 `store/town` 진행식. `lead-kit:*`과 special/effect 역할은 B05와 연결할 전달 키이고 해당 모듈의 전투 규칙·스킬 ID 레지스트리를 확정하지 않는다.
- `domain/roster.js`: `createRoster/validateRoster/rosterFacts/growthQuery`, `prepareSummon/reduceRoster`, 상한/슬롯/확률/해금 조회. `members:{id->{level,star,resonance}}`, 기본·최종 강화, 덱/슬롯, 탄·총 선택, 천장/꾸러미 횟수, 첫 신호 fact만 소유한다. 코인·부품·선택 신호·동료별 신호는 오직 Wallet. 체력, 스킬 쿨다운, 부상, 인연/알림은 소유하지 않는다.
- A01은 읽기 전용 진행 facts `{maxLevel,cycle2MaxLevel,endedCycles,stars,perfectCycle,day,radioDecor,away}`와 현재 M04 snapshot에 대한 `balance(id)/plan(changes)` port를 전달한다. `reduceRoster` 성공 시 `{roster,wallet,changes,events,outcome}`가 후보일 뿐이며 둘을 함께 commit하기 전 내보내지 않는다. 실패 시 둘 다 반환·수정하지 않는다. M04는 순서대로 검증하고 가격/천장/성 상한은 M02. 지원/대장 중복·파견은 기존 선택 규칙만.
- A01 호출 경로: `prepareSummon(catalog, roster, facts, walletPort, {cmdId,count,seed,revision})`가 K01 seed와 draw tape, 부품 잔액·천장 상태·유효 천장·revision을 고정한다. `reduceRoster(catalog, roster, facts, command, walletPort, {revision})`에 현재 P01 revision을 전달해야 한다(비호출 명령에서는 선택). 커밋 실패 시 같은 명령을 다시 적용하고, 잔액·천장 상태가 우연히 다시 일치해도 revision이 달라지면 거부한다. A01은 최초 승인한 전체 P01 token(revision/epoch/lineage/writer)으로 두 상태를 CAS 커밋하고, 이미 성공한 cmdId에는 기존 결과를 재전달하는 애플리케이션 계약을 소유한다. 본 PR은 P01 repository CAS를 메모리 adapter로 연결한 검증까지만 제공하며, 일반 소환을 전투 정산 receipt로 위장하지 않는다. 소환 가능한 부품만큼만 소비하는 현행 batch 규칙 유지.
- `domain/loadout.js`([보관](../../../archive/assets/domain/loadout.js), 제품 미연결 — 계약 시험은 `tests/ar-m02`에서 유지): `projectLoadout`에서 대장/지원 ID, 성장 스탯, active/passive kit 참조, `startingChargeFloor`(기본/모드 charge와 max를 취하는 입력)/cooldown 스케일, 지원 확률, 탄종/총, 시작·화력·코인·최종 강화, 원정 공명을 snapshot한다. `ammoSlotDecision/previewAmmoSwap`는 읽기 전용 판정, B05/G02가 판 내 실행과 이벤트 순서를 소유. 고정 방어는 G03에 리더 참조/roster 사실만 전달하고 Lv3 고정·수비대 계산을 변경하지 않는다.
- 실제 레거시 연결은 `store.upgCost`를 M02 순수 계산으로 위임한 한 곳뿐. 다른 legacy 호출부/dual-state는 A01 연결 전까지 유지한다. 신규 모듈은 동등성 시험에서 직접 호출했다. 원정 보스 보상은 G02/M01이 산출한 확정 결과만 `grant-resolved`에 넘긴다. 기존 알 개봉/조각과 구 저장 전환은 현재 호출 경제가 아니므로 부활시키지 않았다(#286 M04 인수). 별도 XP·등급/장비 슬롯, 새 캐릭터 기획, 픽셀/서사 미포함.

## 14개 배정 기능과 검증

| ID | 기존 동작 → 신규 심벌 | 실행 증거 / 남은 연결 |
|---|---|---|
| F07-06 | core.fxCan/fxFull/swapCombos → ammoSlotDecision/previewAmmoSwap | oracle 56 판정 + 스왑 결과·원본 불변. B05/G02 실제 이벤트·효과·분기 연결 |
| F07-12 | store.ammoOpenOf/roster.GUNS/main.gunForRun → ammoUnlocked/gunUnlocked/projectLoadout | oracle 별/장/탄 및 총 문턱, 출격 snapshot |
| F16-01 | store.upgCost/addUpg, town.upgState → upgradePrice/raise-upgrade | oracle 0~30 가격, 81 진행 입력, 실제 legacy 가격 연결·M04 불충분 |
| F16-02 | store.capStage/upgMaxAt/heroMaxAt → growthLimit | oracle 81 입력: 1~61, 2회차 장/올별3/엔딩 |
| F16-03 | store.finOpenFor/roster.finCost/FIN → raise-final/projectLoadout | oracle 비용 31개와 투입 최종 화력·방호·보급; 판 효과 소비 B |
| F16-04 | addHeroLv/heroCost/heroCapC → raise-lead/growthQuery | oracle 비용·상한, 단위 Wallet 비용 차감/부족; 신규 상태 Lv만 |
| F17-01 | joinByProgress/matesEarned → join-progress/rosterFacts | oracle 81 진행 입력, 순서·자동 리더·재합류 방지; N01/N03 facts/events |
| F17-02 | callOnce/callMany → prepareSummon/summon | oracle 고정 난수 42 조합, 단위 모든 선택 경계·부분 batch·재시도 |
| F17-03 | pityOf/givePick → pityLimit/give-pick | oracle radio/천장 직전·도달·초기화 및 pick clamp |
| F17-04 | nextStep/stepUp/leadStar/supLv → raise-star/projectLoadout | oracle 63 승급, 5성→공명·신호 차감·지속 효과 참조 |
| F17-05 | packLeft/buyPack → packLeft/buy-pack | oracle 일별 제한/리셋, M04 overflow 일괄 거부 |
| F17-06 | setLead/toggleSup/isAway → set-lead/toggle-support | oracle 덱 일치 / 단위 파견·중복·풀 슬롯·장착해제 |
| F17-07 | slotFloor/matesview slots → supportSlotCount/buy-slot | oracle 장별 해금, 코인 구매/중복 방지 단위 |
| F17-08 | main.heroForRun/petsForRun/mates.resForRun → projectLoadout | 원정 입력 108조합, 캠페인 입력 324조합(L1 1회차/대장 시작판/2회차 L1). 신규 projection의 전투 효과 소비 및 해시 증거는 B05/G03/A01 이관 |

## 독립 리뷰 P2 후속

| 지적 | 반영 / 남은 계약 |
|---|---|
| P2-1 낡은 소환 재적용 | 계획 승인 revision, 부품 잔액, 천장·유효 천장이 맞아야 적용. 실제 P01 repository fixture에서 저장 실패 → 동일 draw 재사용 → 성공 → 부품과 천장 동일 상태 재현 후 이전 계획 거부. A01 durable cmdId 결과 기록/재전달은 실제 통합 때 검증. |
| P2-2 동일 레거시 해시 중복 | 108건은 원정 **입력 동등**으로 정정하고, 대장 열림 경계를 포함한 캠페인 입력 324건 추가. `startingChargeFloor`로 의미 정정. 영구 projection의 스탯·스킬·효과 실제 소비/해시, 방어 Lv3 및 수비대 정책은 B05/G03로 인계. |
| P2-3 첫 대장 자동 선택 | 첫 보유 후보가 파견 중이면 대장 비움 유지. 선발 시 지원 목록에서도 제거(기존 setLead). 둘 다 회귀 추가. |
| P2-4 획득 출처 및 provenance | `grant-resolved` 입력의 소유 경계는 그대로, 이벤트의 legacy 출처 `boss`/`signal` 복구. 진행 합류의 선택적 `runId`·`cycle`·`L` 전달. M01이 정산 문맥을 주입, N03가 영수증/읽음 표시 소유. |
| P2-5 규칙 상수 | 기본 강화식 데이터 공용화, 대장 비용·공명 비용·무전탑 천장·기본 출격 보정을 Catalog에 배치. 기존 literal과 평가 순서 유지. |
| P2-6 무전탑 잠금 | 호출·꾸러미와 동일하게 성 올리기·선택 신호도 1회차 클리어 후. 선택 신호의 UI 도달 가능 조건(합류한 대상) 적용. 과거 디버그 URL 우회는 정본 진행이 아님. |
| P2-7 오류 은폐 | 명령 값/난수 tape는 경계에서 검증하여 명시 코드 반환. Wallet/구현의 예기치 않은 TypeError는 숨기지 않음. |

- `node --experimental-default-type=module --test squad/tests/ar-*/unit.mjs` (해당 PR의 경량 검증 명령), 기존 선택 전투/경제 회귀 및 M02 고정 oracle 별도 실행.
- `node squad/tests/ar-m02/parity.mjs <clean oracle checkout>`: 진행/상한 81, K01 호출 42, 성/공명 63, 원정 입력 108, 캠페인 입력 324, 탄 슬롯 56. 기존 oracle 및 기대값 미변경.
- A01 영구 호출 승인/cmdId, B05/G03 실제 전투 연결 및 제품의 나머지 레거시 교체는 별도 게이트. 버전 3곳은 AGENTS §4에 따라 머지 직전에 동기화한다.
