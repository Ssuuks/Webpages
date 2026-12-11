# AR-I-M04 — Wallet extraction and handoff

Base main 0d2b1a136f823cd34d0abd27f4ac7c6398ef9927 (#285 C01 comparator correction merged; #282/#284 inherited). #279 AR-02/03/04 and F19-06; #280/#281. Analysis only #276 852774c98665797137cc8087a9433403dfa4b3c1; independent execution oracle c8e037a9b3da520f09ee154a573154ffab7cd5df. Source anchors below are oracle symbols/lines; #276 guard pay/bpCount/winRaid also checked. No story/art analysis. No legacy call-site replacement or migration. No balance/price formula edits. Product SW SHELL entries only; version synchronization by integrator immediately before merge per AGENTS §4.

## Contract and numeric inventory

WalletState = frozen plain {balances: Record<StableId, nonnegative safe integer>} with all catalog wallet IDs explicitly present. Catalog slice owns unit and bounds, source not quantity state; 37 definitions (13 currencies, 12 knowledge, 12 stock). Initial balance is zero; catalog compiled by C01 and read-only. IDs are opaque and distinct. Wallet is generic and does not import legacy modules or hard-code content dispatch.

| Existing field | Wallet ID / quantity | Owner responsibility |
|---|---|---|
| store.defaults coins, parts | currency:coins (Coin), currency:parts (Count), 0 | M04 balance; M01/M02/M03/M05 calculate reward/cost |
| call.pick | currency:pick-signal, 0 | M02 pity, allowed recipient, givePick clamps to available before command |
| mates[id].sig | currency:signal:<legacy MATE_IDS>, 0 per 9 ids | M02 joins/first notices, star/resonance eligibility/price; no second sig state |
| endless.rtix | currency:relic-ticket, 0 | M01 first milestone grants; A01 start admission and G02 free-relic selection; no ticket if not selected |
| guard.bp[id] | blueprint:<12 BLUEPRINTS ids>, 0/1 | F19-06: M03 reward RNG/eligibility; M04 unique ownership/count. Knowledge prerequisite, never debit; repeated reward selects missing ID or no change |
| guard.kits[id] | item:guard-kit:<6 KITS ids>, 0 | M03 craft price and equip/unequip; inventory of unequipped kit only, equipped kit is owner reference |
| town.buy[id] | item:decor:<6 shop item ids>, 0 | M05 price/shop max 3, placement slots; no second purchased-count field. Derived progress/found decorations stay M05 (see integration gate) |

Legacy normalization floors/clamps and some paths use signed 32-bit coercion (parts, signals, rtix, send/deco coin checks). New strict safe-integer domain refuses negative, fractions, NaN, infinities, signed zero in stored balances or cost magnitudes, unsafe overflow; no coercion/wrap/implicit rounding. Max safe integer is implementation bound, not a new gameplay economy cap. Legacy 32-bit wrap/out-of-domain malformed inputs are not meaningful transactions; M02/M03/M05/A01 must not carry old bitwise truncation into new reducers. Valid-range price/reward rounding stays at source. Stars, quest notes, XP, resonance/level, pity count, day/count limits, kills, population, relic unlocks and derived decorations are owner progress/facts, not spendable balances. Legacy pet eggs/shards (roster.openEggs/petCost; store migration; CALL.egg converts old eggs) are not active economy (parts replaced eggs; signals replace shards); legacy helpers remain untouched for oracle and later owner review. No new pet currency or migration. Run-local collected coins/cards/rerolls are B/G ledger until settlement, not Wallet.

## Public API

assets/catalog/wallet-data.js exports walletSchemas, walletDefinitions(), WALLET_IDS, signalId/blueprintId/kitId/shopItemId. Source-backed slice only, not approved production Catalog assembly. A01/C01 composition merges distinct owner schema namespaces. Wallet exclusively owns currency/blueprint/item balance definitions; other owners define decor/kit/guardClass/etc. in their own namespaces with ref('item'|'currency'|'blueprint') links, not extra fields in Wallet schemas; no import of sample catalog into runtime. assets/domain/wallet.js exports createWallet(catalog), validateWallet(catalog,state) (strict copy on restore), walletBalance, blueprintCount, planWalletChange(catalog,state,changes), reduceWallet(catalog,state,{type:'wallet.change',changes}), canPay(catalog,state,costs). changes = ordered [{id,delta}], costs = [{id,amount>=0}]. Prefix semantics: no spending future reward; same ID repeated checks each prefix. Zero delta (including negated zero cost, -0) is canonicalized to 0 and produces no change/event. Stored balance and cost magnitude -0 remain invalid. Unknown ID or malformed value/overflow/insufficient/not-spendable rejects whole plan; no state/events returned on rejection. Success {ok:true,state,changes:[{id,delta,before,after}],events:[{type:'CurrencyChanged',...}]} is provisional, immutable; input never changed. No global mutable state/RNG/clock/DOM/persistence. Query validates known IDs and state. Blueprint duplicate +1 rejects (M03 selects only missing; retry original input deterministic, actual duplicate settlement controlled by receipt). A01 must use current revision, not replay a successful draft on updated state.

## Price and legacy call inventory

| Oracle source / functions | Responsibility | Wallet link / preservation |
|---|---|---|
| main.finishNow (~3650), core.coinsFor/starsFor, mates.campaignEgg; main first ending (~971), deco.decoCoins | M01 with M05 | paid, win, first-time, cycle, joy rounding and order explicit; coin/part deltas |
| main.settleEndless (~2046), mates.runSig/lapPick/grantBoss, main handleEvents (~3446), lab.labMeta | M01/G02/M02/M05 | approved end-settlement-only boss grant timing; same total, per-boss RNG result and pending ledger; coin/parts/signals/pick/tickets, milestone once, research bonus |
| main.supplyNow (~1684), begin (~2701) | A01/G02 | owner calculates combined coin cost/free ticket; atomic debit before play; no Wallet pricing or run state |
| store.upgCost, roster.finCost/heroCost, main upgrade (~1104/1129), matesview hero/support slot (~130/178) | M02 | owner rounded costs, cap, progression/equipment unchanged; debit coin |
| roster.CALL, mates.buyPack/callOnce/callMany/givePick/stepUp/addSig | M02 | 600 coin→10 parts, 10 parts→3 signal, pity +5 pick, per-day pack limit; star/res costs owner. Batch calls repeat until insufficient, not an all-or-nothing batch of calls; each call atomic. Signal join and first notice separately |
| guard.recruitCost/gearCost/unitCost/promoteCost/pay/buyRecruit/buyGear/hireUnit/promoteUnit | M03 | owner computes B, ceil/round, caps, prerequisite bpCount; coin+parts debit together |
| guard.raidReward/winRaid/bpCount | M03/M01 | first blueprint unique, later 30% and missing selection RNG; direct coin+parts+blueprint grant; F19-06 count/ownership |
| defense.autoDefend/hireDefend/payCons/consCost/sideReward | M03/M01 | fee/consumables paid before outcome, preserve fail costs and reward order; no stored stock for selected one-run consumables |
| defense.facCost/buildFac/repairCost/repair/trainCost/craftKit/kitCost/equipKit | M03 | coins/parts, blueprint prerequisite (not spent), inventory increments/transfers; equipped item owner reference |
| deco.buy/DECO/shopMax/decoOwned, deco day/festival, send return | M05 | shop debit+stock increment; owner cap/placement; festival/dispatch coin/parts grant, dispatch signal via M02 join, found decoration owner flag |
| playlog.partsEvent (guard/defense/mates/main/deco/send) | P02 | A01 publishes committed ordered CurrencyChanged plus owner reason/meta; no storage/log writes from wallet |
| store.defaults/normalize, roster.openEgg/openEggs | P01/M02 | old save-only eggs/shards conversion excluded by new-save decision; preserve oracle source; active field coverage at AR-EQ |

## Requirements-first trace

User M04-A/B/C/D and verification 1–10; AR-02 ownership, AR-03 state/commands/settlement, AR-04 M04 parity, F19-06. These are local trace labels, not new legacy IDs.

| Requirement | Implementation and evidence target | Status |
|---|---|---|
| W1 M04-A, AR-03 initial/unit/IDs | walletDefinitions, create/validateWallet; unit catalog IDs/initial/units; owner inventory above | implemented; initial head unit PASS (see below) |
| W2 M04-B reads and positive/negative deltas | walletBalance, canPay, reduceWallet; single/multi exact, readonly tests | implemented; initial head unit PASS (see below) |
| W3 M04-B invalid/overflow/atomic failure | planWalletChange, count/checkedBalances; invalid and partial debit tests | implemented; initial head unit PASS (see below) |
| W4 AR-03 determinism, M04-D no partial/persistent duplicate | pure plan, ordered result; M01/A01/P01 fixture includes commit failure and repeat behavior | implemented fixture; real integration assigned A01/P01 |
| W5 M04-C owner prices | inventory + parity-cases native buyPack/call/givePick/stepUp/gear/build/craft/equip/shop | implemented; initial head unit PASS (see below) |
| W6 F19-06 blueprint | catalog knowledge, blueprintCount, no spend, cap 1; native raid rewards including repeated chance, facility prerequisite, equipment craft | implemented; initial head unit PASS (see below); M03 owns runtime wiring, AR-EQ integrated closure |
| W7 legacy economic parity | unit native legacy functions current tree; parity.mjs exact clean oracle checkout | current-source parity PASS; pinned execution required |
| W8 AR-02 dependency, SW | unit imports and SHELL; no storage, no core edits | implemented; initial head unit PASS (see below) |
| W9 M01/A01/P01 | M01 ordered plan; A01 validates revision/executes reducers; P01 atomic envelope+receipt+active clear | normal assignment, fixture only; integration gate |
| W10 M02/M03/M05/P02 legacy call sites and broader regression | source inventory; owner replacement and reason/meta; AR-EQ | normal assignment; focused existing regression required |

Commands: node --experimental-default-type=module --test squad/tests/ar-m04/unit.mjs; git worktree add --detach /tmp/ar-m04-legacy c8e037a9b3da520f09ee154a573154ffab7cd5df; node --experimental-default-type=module squad/tests/ar-m04/parity.mjs /tmp/ar-m04-legacy. Related existing regression: node --test --test-name-pattern='저장: 저장소가 없어도|강화 값' squad/tests/run.mjs squad/tests/endgame.mjs (plus relevant defense/town tests at owner integration). No existing expected values changed. Full integrated regression at AR-EQ; required current package execution not waived. Local checkout unavailable (GitHub DNS blocked in container); GitHub light-CI exact head is primary evidence; report pending or actual result separately. No P0/P1 completion assertion before execution and independent review.

## Execution evidence
Initial head e1a87a6eed24c371739b53d939a25bfc9fdb433f: GitHub Actions run 48817708045 / job 150097792440, Node 22.23.5, 30 PASS (M04 8, K01 9, C01 13), zero failures/skips. Current-source legacy comparison passed. Follow-up rejects state/command accessors and runs pinned worktree parity plus two selected existing tests inside the existing light workflow only when M04 source/tests change. Exact final-head result is recorded in PR #286; no new workflow. Full integrated regression and independent review remain separate gates.

## Handoff
M02: preserve signal spend/first join, pity/pack counters, stage/level/price rules and batch short circuit. M03: move blueprint ownership and unequipped kits to Wallet; read bpCount and named blueprint, preserve choice draws and facility aliases (mg_tower/mortar). M05: move purchased count only; keep found/derived decor inventory ownership separate and refer to Wallet stock IDs without duplicating quantities, preserve placement and cap. M01: emit ordered resolved deltas including per-mode distinct settlement and approved endless timing. A01: execution/ordered fact and revision/transaction admission, provisional events after commit; map error codes to UI. P01: validate wallet against compiled admitted catalog and persist entire owner state, receipt, active marker atomically, no legacy import. P02: preserve source/reason, parts log and no RNG changes. Independent review must check requirement omissions, not only CI. M04 does not wire product shell or mutate B01/P01; F19-06 closes at AR-EQ only after owner integration.

## #286 independent review dispositions

Independent review of a4ef4ed6d1675528eda3d37790cebff337281b63: P0 0 / P1 0 / P2 7, requirements R1–R13 satisfied, 37 IDs complete, independent local 30/30, fixed oracle 17 transactions, existing regression 2/2, 27 additional boundary trials and 3 additional oracle scenarios. Review: https://github.com/Ssuuks/Webpages/pull/286#issuecomment-7626544832. Follow-up changes require fresh CI; original review evidence is not evidence of the new head.

| Review | Disposition / owner gate |
|---|---|
| P2-1 | Normalize signed zero delta only; keep stored counts and costs canonical. Direct canPay/plan regression, remove parity helper workaround. |
| P2-2 | Wallet namespaces are reserved for balance definitions; other owners reference them from distinct schemas. A01/C01 composition verifies no overrides. Remove redundant stock filter and validate item kind. |
| P2-3 | DEFERRED to P01/C01 contentHash policy. Strict same-catalog restore stays unchanged; do not silently initialize unknown/missing IDs. If additive evolution is approved, M04 supplies explicit validated restore operation; P01 must not construct balances directly. No old save migration. |
| P2-4 | A01/P02 retain ordered owner reason/meta beside the plan, matching emitted records to the nonzero input subsequence (not raw indexes); do not drop invalid zero entries before validation. Publish only after commit. No new event shape without actual integration need. |
| P2-5 | M03 owns ordered blueprint reward/ref lists, including matrix k mapping and missing-blueprint RNG draws. Never infer reward order from Catalog.list (ID-sorted). Preserve oracle order and draw count. |
| P2-6 | A01/C01 product assembly gate: move source-backed ID lists to owner content data or generate Wallet definitions from it, with one canonical list and no runtime legacy imports; keep drift checks until migration. |
| P2-7 | Reject sparse/accessor array entries without evaluating getters in plans and costs; test zero cost and relic-ticket boundaries. Additional full owner oracle samples (rtix admission/settlement, hireDefend, promoteUnit, callMany, dispatch/research/festival) belong to M01/M02/M03/M05/A01 parity and AR-EQ. |
