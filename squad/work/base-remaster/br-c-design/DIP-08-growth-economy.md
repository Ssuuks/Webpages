# DIP-08 — 성장·편성·경제·연구/개발·호출·파견·도감

요구: GR01~GR05, BT03, BT05(유물 도감), ST04 · 단계: V0(뭉치 지급·편성 snapshot 최소) → V1(영구 강화·영웅 성장·리더/지원·보리 별50) → V2(호출·파견·병과 경제) → V3(연구·보장 개발·딸깍·도감) · 코드 계약: `catalog.ts`(Growth/UpgradeTrack/Currency/Item/RewardTable/GrantRule/Shop/CallPool/Research/Development/Dispatch/Destination/Gun/Ammo/Special/Kit), `state.ts`, `battle.ts`(LoadoutSnapshot)

## 1. 모듈

| 파일 | 책임 |
|---|---|
| `domain/economy.ts` | `pay(game, cost, actorId?)`, `credit`, 상점, 호출, 파견(발송·귀환) |
| `domain/growth.ts` | 영구 강화, 영웅 레벨/성급, 총기 레벨, 연구, 보장 개발 |
| `domain/roster.ts` | 편성 검증, `buildLoadoutSnapshot` |
| `domain/grants.ts` | 지급 단일 경로(DIP-02 §3) |
| `domain/collection.ts` | 도감 공개 판정(조회 전용) |

## 2. 비용·한도 공통

```
capOf(rules: CapRule[]) = max(r.value for r in rules if eligible(r.when)), 없으면 0
costAt(table, level) = table.steps[level-1] (없으면 "max" → limit)
pay(game, cost, actorId):
  모든 price: currency → wallet[id] ≥ amount; item → items[id] ≥ amount; shards → roster[actorId].shards ≥ amount
  하나라도 부족 → insufficient(무변경); 전부 차감(같은 game 복사본에서)
```

## 3. 편성과 출격 snapshot (GR02/BT03)

```
set-loadout(leader, supports, gunId, ammoId):
  leader: null 또는 roster 소유; 기존과 다르면 feature leader-select 필요
  supports: 중복 없음, leader 제외, 모두 소유, len ≤ capOf(growth.supportSlots)
  gunId: gunLevels에 존재(보유); 기본 외 변경은 feature loadout-gun
  ammoId: fact ammo-unlocked ∧ eligible(ammo.reveal); 기본 외 변경은 feature loadout-ammo
buildLoadoutSnapshot(game, catalog):          // 출격 시점 고정(DIP-04 §3)
  leader/supports: 현재 소유·미파견 아닌 항목 제거(상태 불일치 방어), kit 효과 scalar를 scalarAt(s, level, kit.maxLevel)로 해석
     leader: passive = kit.passive, active = kit.active(cooldownSec/durationSec 포함)
     support: passive = kit.supportPassive (support는 kit.passive/active를 쓰지 않는다)
  gun: catalog gun + level(gunLevels) → damage = gun.damage × (1 + gun.damagePerLevel × (level−1)) (레벨 반영 완료값),
       intervalSec, rangeM, pierce 그대로
  ammo: effectMul = 1 × Π(ammo-effect-mul kit passive)
  startTroops = growth.baseTroops + Σ track(stat start-troops).perLevel × level + Σ research(start-troops).perLevel × level
  fireMul = (1 + Σ track(fire).perLevel × level) × (1 + Σ research(fire).perLevel × level)
  coinGainPct = Σ research(coin-gain).perLevel × level
  specials = specials.filter(eligible(unlock)) → maxLevel + Σ research(special-level)
```
  supplyMul = 1 + Σ track(supply).perLevel × level        // runner: crate troops·spawn-supply 보급 × supplyMul
  guns 보유: reconcile이 eligible(gun.unlock)인 총기를 gunLevels[id]=1로 생성(무료, 획득 = 해금)

## 4. 성장 명령

| 명령 | 조건 | 효과 |
|---|---|---|
| upgrade-track(trackId) | feature upgrades, service upgrade, level < capOf(track.caps), cost 존재 | upgrades[id]+1 |
| hero-level(actorId) | growth.heroLevel ≠ null(아니면 locked), 소유, feature hero-growth, service hero, level < min(capOf(heroLevel.caps), rankCap[min(rank, len)−1], kit.maxLevel), pay(cost.steps[level−1]) | level+1 |
| hero-rank(actorId) | growth.heroRank ≠ null(아니면 locked), 소유, rank < capOf(heroRank.caps), pay(cost.steps[rank−1], shards는 actorId의 조각) | rank+1 |
| gun-level(gunId) | 보유, feature loadout-gun, service upgrade, level < gun.maxLevel, pay(levelCost.steps[level-1]) | gunLevels[id]+1 |
| research(nodeId) | feature research, service research, eligible(unlock ∧ reveal), level < maxLevel, pay | research[id]+1 |
| develop(devId) | service development(제공자=dev.providerActorId), eligible(unlock ∧ reveal), 미완료, pay(cost: 쪽지 금지) | developments[id] = {day}; grant key `dev:<id>`; 탄종 해금(fact ammo-unlocked) |
- 영웅 성급과 스테이지 별은 독립(GR01/ST04): 성급 비용은 조각/재화, 별은 결과만.
- 성급의 효과는 **레벨 상한 상승만**(`heroLevel.rankCap`). 전투 수치는 레벨 scalar로만 바뀐다. 성급 문턱 값은 HL01 데이터이며, 성급 자체의 전투 효과가 승인되면 KitEffect 해석에 rank 축을 더하는 계약 변경으로 처리한다.
- 연구(반복)와 보장 개발 분리(GR03): research는 feature/서비스/비용 경제, develop은 진행 보장 — 개발 비용 표·조건은 데이터, 노트·인연·소유 조건 사용 금지(`parseCatalog`: note 아이템 비용, unlock/reveal의 actor-owned·bond-level 거부).

## 5. 상점·호출 (GR04)

```
buy(shopId, offerId): service 가능, eligible(offer.unlock), limit:
     total: purchases[`${shop}:${offer}`] < n ; per-day: purchases[`${shop}:${offer}@${day}`] < n
  pay(price) → applyGrant(offer.grant, key null) → purchases 증가
call(poolId): feature call, service call
  candidates = pool.weights.filter(w => roster[w.actorId])      // 미소유는 절대 후보 아님
  candidates 비면 invalid(비용 차감 없음)
  pay(pool.cost); callSeq += 1
  u = unitRoll(saveSeed, "call", poolId, callSeq); pick = pickWeighted(candidates, w.weight, u)
  roster[pick].shards += shardsPerHit + (callSeq % pityEvery == 0 ? pityShards : 0)
```
호출은 소유권을 주지 않는다(compiler: CallPool은 actor grant 필드가 없음). 히든 캐릭터 우회 0.

## 6. 파견 (GR04)

```
dispatch(actorId, destinationId): feature dispatch, service dispatch, 소유, 파견 중 아님,
  len(dispatch) < capOf(dispatchRules.slots), eligible(dest.unlock)
  dispatchSeq += 1; dispatch.push({id:`dsp-${seq}`, actorId, destinationId, startDay: day, returnDay: day + durationDays})
귀환(settlement 하루 경과 5a, id 순): returnDay ≤ newDay
  for (i, r) in dest.rewards: unitRoll(saveSeed, "dispatch", id, i) < r.chance × (1 + Σ research(dispatch-reward)) → applyGrant(r.grant, null)
  roster[actorId].shards += dispatchRules.shards; notice dispatch-return; 항목 삭제
```
파견 중인 캐릭터: 편성 snapshot에서 제외, present=false(서비스·장면 가드).

## 7. 조건형 지급 (ST04)

grant rule 예(데이터): 보리 `when: total-stars(null) ≥ 50 ∧ actor-settled(bori)` → actor bori; 딸깍 `when: stage-set-complete(set_c1_c2, minStars 3)` → actor click. stage-set이 `complete=false`면 unknown → 지급 0(I09). 다른 올3성 보상 정책과 독립(규칙별 키).

## 8. 도감 (GR05/VN05) — 조회 전용

| 항목 | 표시 조건 |
|---|---|
| 캐릭터 | roster 또는 npc discovered 이상 |
| CG | asset.reveal ∧ (unlocksCgIds를 가진 장면 중 read=true인 것이 하나 이상) |
| 지난 이야기 | history.read 또는 skipped(스킵은 “열람 안 함” 표시, 다시보기는 read만 또는 allowFormalReread) |
| 유물 | collection.relics 또는 relic.reveal |
미공개 신규 후보·딸깍 전투 힌트는 reveal 조건 거짓이면 id조차 query에 없음.

## 9. 레거시 이식

| 대상 | 판정 |
|---|---|
| roster.js L12 UNITS, L82 HEROES, L215 heroVal, L355 AMMO, L394 fxVal, L785 GUNS, L979 CALL | P/H → 데이터(provisional) |
| mates.js L56 callOnce/L68 callMany/L81 givePick/L92 buyPack, L138 resPct, L161 grantBoss | R(§5, 확률은 unitRoll) |
| lab.js/send.js/quest.js/deco.js | P/R(비용·보상 규칙만) |
| 펫/알(openEgg) | X(목표 아님) |

## 10. 테스트 명세

| ID | 검증 |
|---|---|
| GR02-a | 미소유 leader/support 편성 invalid; 슬롯 cap 초과 limit |
| GR02-b | snapshot은 출격 시점 고정: 출격 후 강화해도 진행 중 전투 불변 |
| GR04-a | pay 원자성: 두 가격 중 하나 부족 → 무변경 |
| GR04-b | call: 미소유 가중치만 있으면 invalid·무비용; 같은 callSeq 롤 재현 |
| GR04-c | 파견 귀환 1회, 재정산 시 중복 없음, 파견 중 present false |
| GR03-a | develop 비용에 note 불가(compiler), 연구와 독립 |
| ST04-a | 별50/올3성 규칙(DIP-02 테스트와 공유) |
| GR05-a | 도감 query에 reveal false 항목 0 |
