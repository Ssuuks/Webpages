# DIP-05 — 무한모드·구간 성장·카드/유물/시너지

요구: BT01(무한 공통 전투), BT05, GR05(유물 수집), SV02 · 단계: V3(C2 엔딩 뒤 개방) · 코드 계약: `battle.ts`(EndlessConfig/Input/Result), `catalog.ts`(EndlessRules/Card/Relic/Synergy/Mutator, Encounter generated `segment-v1`)

## 1. 모듈

| 파일 | 책임 |
|---|---|
| `battle/endless/session.ts` | `EndlessSession`: 상태, tick, 제시/선택, 종료 |
| `battle/endless/segment.ts` | `generateSegment(k, rules, pool, mutators, rng) → SegmentPlan` 순수 |
| `battle/endless/offer.ts` | 카드/유물 제시·리롤·스택·시너지 판정 |
| `battle/common/*` | 이동·사격·적·보스·키트·게이트(DIP-04 그대로) |
| `domain/collection.ts` | 정산 시 유물 기록·최고 구간 |

## 2. 시작 (start-endless)

```
!feature(endless) → locked; NEEDS_CLEAR_FLOW 검사(app)
runSeq += 1; seed = deriveSeed(saveSeed, "run", runSeq)
cardIds = cards.filter(eligible(unlock)) ; relicIds = relics.filter(eligible(unlock))   // 시작 시점 고정
launch EndlessConfig{mode:"endless", runId, catalogId, seed, encounterId: rules.encounterId,
       troopCap: rules.troopCap, maxTicks: rules.maxTicks, cardIds, relicIds, loadout: buildLoadoutSnapshot(game)}
```

## 3. 상태와 tick

상태: runner 공통 필드(DIP-04 §4) + `segment k(1부터), segZ, plan(SegmentPlan), stacks{cardId:n}, relics[], offer{options[], rerollsLeft}|null, runTicks, bossesDefeated, segmentsCleared, mods(누적 수정자)`.

```
step(input):
  phase offer:
     input.offer pick i → apply(option i), offer=null, phase run, 다음 구간 생성
     input.offer reroll ∧ rerollsLeft>0 → options = draw(rng), rerollsLeft-1
     그 외 → 아무것도 하지 않음(시뮬 정지, tick만 증가)
     return
  phase run: DIP-04 §4의 1~13 순서 그대로(코스 = 현재 plan)
  runTicks += 1
  구간 끝(segZ ≥ plan.length): segmentsCleared += 1
     plan.boss ∧ 보스 처치 → bossesDefeated += 1, 보급 count = min(troopCap, count + floor(count × rules.bossSupplyFrac)) → phase offer(options = draw, rerollsLeft = rules.rerollsPerOffer)
     보스 구간 아님 → 다음 구간 생성(제시 없음) — 제시 주기는 보스 처치 후(레거시 BUILD 동작)
  count == 0 ∨ runTicks ≥ maxTicks → lost(무한모드는 항상 loss 또는 aborted로 끝난다)
```

## 4. 구간 생성 `segment-v1` (결정론: rng = createRng(hash32([seed,"seg",k])))

```
budget(k) = rules.budgetBase + rules.budgetPerSegment * k   × Π mutator(fromSegment ≤ k).enemyHpMul (적 hp에 적용)
boss = (k % rules.bossEvery == 0)
rows: params.rowGap 간격으로 length/rowGap 행, 각 행 2~3칸:
      좋은 칸 add = round(params.gainFrac * B(k)), 나쁜 칸 add = -round(params.lossFrac * B(k)) 또는 div 2
      B(k) = params.baseTroops * (1 + params.troopGrowth)^(k-1)          // 구간 기준 병력
spawns: 예산이 남는 동안 enemyPool에서 rng 균등 선택, cost = enemy.hp * count, maxEntities 상한
mutators: fromSegment ≤ k → 적 hp/속도 배수, extraBehavior 추가
boss 구간: encounter.bossId, hp × budget 비율(params.bossHpPerBudget)
```
- `params` 키(데이터): rowGap, gainFrac, lossFrac, baseTroops, troopGrowth, bossHpPerBudget, spawnAhead. 레거시 core.js L1930 buildSegment/segParams·BUILD(roster.js L533)의 수치는 A04(P/R) provisional 초기값.
- 생성은 현재 분대 수(n)를 입력으로 쓰지 않는다(레거시 behind 보정 제외 → 재현·공정성 단순화; 필요 시 계약 변경).

## 5. 제시·선택·시너지 (BT05)

```
draw(rng): 후보 = config.cardIds 중 stacks[id] < maxStacks
  rarityRoll → rarity(가중치 = card.weight, 희귀도별 base는 데이터 card.weight에 포함)
  offerSize개 비복원 추출(pickWeighted, u = nextRandom(rng))
  보스 제시이고 미획득 relic 후보(config.relicIds − relics)가 있으면 마지막 칸을 relic 1개로 교체(가중치 relic.weight)
apply(card): stacks+1, effect 적용(mods):
  troops: count += add (cap) | stat: mods[stat] *= mul | special: 특수병 합류/레벨+ | ammo: 런 내 탄종 교체
  gun-level: 런 내 총기 레벨 + | relic: relics.push
apply(relic): relics.push, effects 적용
synergy: 모든 requires 카드 stacks ≥1 이 되는 순간 effects 1회 적용(시너지별 1회)
```
리롤은 제시당 `rules.rerollsPerOffer` 회. 선택 대기 중 시뮬 정지(V22: maxTicks는 runTicks만 계산).

## 6. 정산 (DIP-02 §4.1 확장)

outcome loss/aborted 모두 종료 시점에 정산한다(2026-12-11 사용자 결정). 두 outcome 모두 `collection.endlessRuns+1`, `endlessBest=max(기존 기록, segmentsCleared)`, 실제 수집 유물 `collection.relics[id] = {firstDay ?? newDay, count+1}`을 기록한다. 동일 runId 재정산 시 무변경(DIP-02 §4.1). 보상 재화 `wallet += Σ rewardPerSegment.amount × segmentsCleared` 및 day +1은 loss만; aborted는 보상·day 증가 없음. 일반 출격 및 방어전의 포기 정책은 변경하지 않는다.
“엔딩 전 후보와 실제 수집 구별”: 도감은 `relic-collected` 또는 relic.reveal로만 표시. 후보 목록 미노출.

## 7. 레거시 이식

| 대상 | 판정 |
|---|---|
| core.js L1930 buildSegment, L2207 newEndless, segParams/segMul/segFloor | R(구조 참고, 위 params로 재표현) |
| roster.js BUILD(L533), RELICS(L464), COMBOS(L417) | P(수치·목록 → provisional 데이터, 승인 대상 선택은 HL01) |
| 각성/숙련/진화 등 복합 성장 | H(승인 목표 아님 — 필요 시 CardEffect 종류 추가 계약 변경) |

## 8. 테스트 명세

| ID | 검증 |
|---|---|
| BT05-a | 같은 seed·입력 → 같은 구간·제시·결과(finalHash) |
| BT05-b | 제시 중 입력 없음 → 상태 불변(tick만), reroll 횟수 제한 |
| BT05-c | maxStacks 도달 카드는 제시 안 됨, 시너지 1회 |
| BT05-d | 봇 3종(무입력/좌우 왕복/최적 선택)이 모두 유한 시간에 loss(V22) |
| GR05-a | 수집 유물만 collection에 기록, 미수집 후보는 query에 없음 |
| BT05-e | 공정성: 보스 패턴 warnSec ≥ fairWarn, 구간당 엔티티 ≤ maxEntities(메모리) |
