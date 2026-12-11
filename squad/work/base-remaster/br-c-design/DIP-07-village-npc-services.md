# DIP-07 — 마을·NPC·서비스·외형

요구: TW01, TW02, TW03, ST01, GR03(서비스 접근), GR04(서비스 경유 거래) · 단계: V1(P01 L15 최초 개방, 보리 정착/의료) → V2(촌장·경보 표시·수비대 서비스) → V3(쪽지·짤랑·으뜸·딸깍 서비스, 장식) · 코드 계약: `catalog.ts`(Location/VisualTier/Building/Service/Decor/TownRules, ActorDef.npc), `state.ts`(npc, village, dispatch), `query.ts`(HubView, TownView, ServiceView)

## 1. 모듈

| 파일 | 책임 |
|---|---|
| `domain/roster.ts` | npc 생애주기 전이(grants 경유), `isPresent` |
| `domain/village.ts` | 서비스 자격, 명령-서비스 게이트, 장식 명령, 외형 단계 계산, 마을 view 데이터 |
| `app/query.ts` | `HubView`·`TownView` 조립(공개 규칙 적용, ServiceView.state open/locked/absent) |
| `ui/town/*`, `render/town/*` | 지도·동선·NPC 배치 표시(DIP-09) |

## 2. NPC 생애주기와 전투 소유의 분리 (ST01)

```
npc stage:  (없음=모름) → discovered → accompanying → settled        // grants(npc-stage)로만, 역행 무시
roster:     (없음) → 소유                                             // grants(actor)로만
present(a) = npc[a].stage == settled ∧ a ∉ dispatch[].actorId
```
- 예: 보리 P01 L10 동행(npc accompanying) → L15 정착(npc settled) → 별 50 grant rule로 전투 소유. 별 49에서도 의료 서비스 가능(TW02, I05).
- 쪽지(L5 NPC, L10 소유), 짤랑(C1 NPC, C2 소유 후보 HOLD), 으뜸(C1 NPC, C2 엔딩 소유), 딸깍(C2 NPC, 올3성 소유): 모두 데이터의 stage firstWinGrants / grantRules로 표현. 엔진은 이름을 모른다.
- 인연/모닥불은 **전투 소유**가 기준(GR01: 소유 전 인연 금지).

## 3. 서비스 자격과 명령 게이트 (TW02/GR03)

```
serviceAvailable(svc) = eligible(svc.available)
   ∧ (svc.providerActorId == null ∨ !svc.requiresPresence ∨ present(svc.providerActorId))
   ∧ (svc.buildingId == null ∨ eligible(building.unlock))
kindAvailable(kind) = ∃ svc of kind: serviceAvailable(svc)
```
| 명령 | 필요한 서비스 kind | 추가 feature |
|---|---|---|
| service-action(heal-injuries) | medical(그 serviceId) | — |
| buy(shopId, offerId) | shop.serviceId의 서비스 | shop |
| upgrade-track | upgrade | upgrades |
| hero-level / hero-rank | hero | hero-growth |
| set-loadout | (없음) | leader-select(리더 변경 시), loadout-gun/ammo(해당 변경 시) |
| guard-class-up, equipment-up | guard | guard |
| facility-buy/upgrade/place | facility | facilities |
| research | research | research |
| develop | development(그 dev.providerActorId가 제공자인 서비스) | (feature 불필요 — 보장 서비스) |
| dispatch | dispatch | dispatch |
| call | call | call |
| decor-buy/place | decor | decor |
- “필수 서비스는 선택 열람 비의존”(TW03): 서비스 `available` 조건에 `scene-read`(선택 장면)를 쓰면 compiler 경고, release 실패(필수 서비스 목록은 데이터 `tag` 대신 서비스 kind development/medical을 필수로 간주).
- 서비스 문구·버튼 배치는 UX. 엔진은 가능/불가와 이유 코드만 제공(`ActionView.reason`: `locked|absent|injured|insufficient|limit`).

## 4. 외형 단계·장식 (TW01)

- `visualTier = 최대 order whose eligible(when)`. 순수 계산, 저장하지 않음. 외형은 상한/경제와 무관(compiler: VisualTier.when에 cap 관련 metric 사용 허용, 반대로 CapRule에서 visual tier 참조 불가 — 참조 수단이 없음으로 보장).
- 건물 sprite = `building.spriteByTier`에서 현재 tier 이하 최대 order의 항목(없으면 건물 미표시 대신 기본 대체).
- 장식: `decor-buy`(pay, 미보유) → `village.decor[id]={spotId:null}`; `decor-place(id, spotId|null)` spot ∈ decor.spots, spot 점유 시 limit.
- 안전/경보 상태(TW01): open 경보가 있으면 HubView.alarms 표시 + 마을 경보 연출(UX). 파손 표시는 방어 판 내 상태라 마을에 남지 않음(DF03).

## 5. 마을 최초 개방과 공개 규칙

- `feature town` latch 전: HubView는 stage 목록·편성 최소·설정만(V20: 마을/미공개 기능 차단). 마을 화면 진입 명령 자체가 없으므로 UI는 features로만 판단.
- 공개(reveal): actor는 roster ∪ npc(discovered 이상)만 표시, 건물은 unlock true만, 서비스 버튼은 kindAvailable 또는 “부재” 표시(제공자가 정착했으나 파견 중), 상점 offer는 unlock true만, 탄종은 reveal true만(치료탄 공개 가드 — GR03).

## 6. 레거시 이식

| 대상 | 판정 |
|---|---|
| town.js, townworld.js L360 graphOf/L370 route/L443 bakeGround/L616 layoutTownDecor/L662 createTownWorld | P/R → render/town(그래프·동선·지형·캐시), 잠금/등장 판단은 제거하고 TownView 사용 |
| townscene.js, townart.js, settlementart.js | P(표시 자산) |
| village.js, brstate.js | X/R(사례만) |

## 7. 테스트 명세

| ID | 검증 |
|---|---|
| ST01-a | npc settled ∧ 미소유: 의료 서비스 가능, 편성 불가, 인연 점수 무시 |
| ST01-b | npc 역행 grant 무시, 키는 기록 |
| TW02-a | 제공자 파견 중 → requiresPresence 서비스 불가(reason absent), 복귀 후 가능 |
| TW02-b | develop: 제공자 NPC 정착만으로 가능(소유·쪽지·인연 0) — I08 |
| TW01-a | 외형 단계 변화가 cap/가격에 영향 없음(같은 상태에서 cap 동일) |
| TW03-a | 필수 서비스 available 조건에 선택 장면 read 사용 시 release compile 실패 |
| V20 | town latch 전 `town()` = null, HubView에 서비스/미공개 actor 없음 |
