# AR-I-M02 인수: Roster·Growth·Loadout

기준 main `e0b960e4b3d069eb905bf0068b2a8cc4d0e3c262` (M04 #286 머지, K01 #282, C01 #284/#285 인수). 분석 기준 #276 `852774c98665797137cc8087a9433403dfa4b3c1`. 실행 oracle `c8e037a9b3da520f09ee154a573154ffab7cd5df`. 제품 경로 `squad/`, ESM·무빌드. 서사·아트·밸런스 변경 없음.

## 데이터 / 상태 / 공개 API

- `catalog/roster-data.js`: C01 컴파일러에 `rosterSchemas / rosterDefinitions()` 제공. 현행 동료 9명과 대장/지원 숫자, 탄종 7종, 출격 총 3종, 조합 12개, 기존 상한 및 확률의 승인 데이터. 지원 발동 확률, 성장 보간, 해금 순서·호출 순서는 의미가 있어서 보존했다. 숫자/형태 출처는 `roster.MATES/HEROES/PETS/AMMO/GUNS/COMBOS/CALL/FIN/RES`, `core.upgCap/UNLOCK/START_N` 및 `store/town` 진행식. `lead-kit:*`과 special/effect 역할은 B05와 연결할 전달 키이고 해당 모듈의 전투 규칙·스킬 ID 레지스트리를 확정하지 않는다.
- `domain/roster.js`: `createRoster/validateRoster/rosterFacts/growthQuery`, `prepareSummon/reduceRoster`, 상한/슬롯/확률/해금 조회. `members:{id->{level,star,resonance}}`, 기본·최종 강화, 덱/슬롯, 탄·총 선택, 천장/꾸러미 횟수, 첫 신호 fact만 소유한다. 코인·부품·선택 신호·동료별 신호는 오직 Wallet. 체력, 스킬 쿨다운, 부상, 인연/알림은 소유하지 않는다.
- A01은 읽기 전용 진행 facts `{maxLevel,cycle2MaxLevel,endedCycles,stars,perfectCycle,day,radioDecor,away}`와 현재 M04 snapshot에 대한 `balance(id)/plan(changes)` port를 전달한다. `reduceRoster` 성공 시 `{roster,wallet,changes,events,outcome}`가 후보일 뿐이며 둘을 함께 commit하기 전 내보내지 않는다. 실패 시 둘 다 반환·수정하지 않는다. M04는 순서대로 검증하고 가격/천장/성 상한은 M02. 지원/대장 중복·파견은 기존 선택 규칙만.
- 호출의 독립 K01 seed는 A01이 영구 entropy 경로에서 확보하고 최초 반환된 cmdId/seed/draws를 revision과 함께 보관한다. 실패 재시도는 같은 명령(다시 prepare하지 않음), 다른 writer/진행으로 비용 가능 횟수가 달라지면 stale로 실패한다. 소환 가능한 부품만큼만 소비하는 현행 batch 규칙 유지. P01/A01은 재시도/영구 정산을 담당한다.
- `domain/loadout.js`: `projectLoadout`에서 대장/지원 ID, 성장 스탯, active/passive kit 참조, charge/cooldown 스케일, 지원 확률, 탄종/총, 시작·화력·코인·최종 강화, 원정 공명을 snapshot한다. `ammoSlotDecision/previewAmmoSwap`는 읽기 전용 판정, B05/G02가 판 내 실행과 이벤트 순서를 소유. 고정 방어는 G03에 리더 참조/roster 사실만 전달하고 Lv3 고정·수비대 계산을 변경하지 않는다.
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
| F17-08 | main.heroForRun/petsForRun/mates.resForRun → projectLoadout | 대장9×레벨4×성3 = 108 조합 옵션/초기/60tick 해시 일치. B01/B05/G03 실제 연결·A01 승인 통합 이관 |

- `node --test squad/tests/ar-m02/unit.mjs squad/tests/ar-m04/unit.mjs squad/tests/ar-k01/unit.mjs squad/tests/ar-c01/unit.mjs`: 43 PASS. 신규 ID fixture, A01/P01 두 후보의 원자 commit/실패 fixture 포함.
- `node squad/tests/ar-m02/parity.mjs <clean oracle checkout>`: 위 실행 수치. 기존 oracle 및 기대값 미변경.
- `node --test --test-name-pattern="값·상한|강화 비용|동료 호출|공명|편성|탄종|시너지" squad/tests/run.mjs squad/tests/endgame.mjs`: 선택 회귀 27 PASS, 0 FAIL. 고정 기대값을 변경하지 않았다.
- A01 승인 ID 레지스트리/실제 P01 write 및 모드별 제품 배선은 미검증, 출시 게이트에 남음. 독립 검토 전 HOLD. 버전 3곳은 저장소 규칙대로 머지 직전에 통합 담당이 처리한다.
