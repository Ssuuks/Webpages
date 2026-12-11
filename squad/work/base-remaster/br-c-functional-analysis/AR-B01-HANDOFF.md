# AR-I-B01 — battle execution extraction / handoff (conditional PASS)
Base main 0d2b1a136f823cd34d0abd27f4ac7c6398ef9927; fixed oracle c8e037a9b3da520f09ee154a573154ffab7cd5df; analysis-only #276 852774c98665797137cc8087a9433403dfa4b3c1. #279/#280/#281/#282/#284/#285 inherited. JS ESM, no build, SIM 11 unchanged. Independent review of runtime HEAD b4a35a403b210fd7d1925000ea9a464d11999ea8: conditional PASS, P0=0/P1=0/P2=6. B01 implementation acceptance is supported; user merge approval and merge-prep version synchronization remain required. Successor integration gates remain separate.

## Implementation and exact boundary
- assets/battle/geometry.js: ROAD, EDGE, hitHalf, touches, movement/warning calculations and radiusWithCap(n,cap). K01 DT/clamp reused in motion/terrain/coordinator. core.radius(n)/radiusCap() ambient API retained for unextracted generation/display callers; tick and explicit-state radius reads use session cap. NCAP and other generation globals are not solved here. Non-step explicit-state queries (bossEta, hitShapes, heroWants, botTarget) now use radiusFor(s) rather than ambient RCAP: single-session behavior is unchanged, multi-session ambient leakage is deliberately reduced (review P2-6).
- terrain.js: laneBounds/laneAt/laneCell/divAt/divPad, runV/padsUpdate, applyWinds, terrain constants; procedural selection/CHUNK layout remains G01/G02 legacy. motion.js: moveLateral(q,input,R,boss,scale), constrainTerrain(view,xPrev,R,{forkPeek,crossing,emit}), advanceMotion(view,{front,enterArena,emit}). R is captured before movement and gains. Input dir/tx coercion and acceleration/clamp/reversal formulas preserved.
- state.js: createBattleState(lv,opt,start,createHero), snapshot(s), addMen/removeMen and markWiped. Mode/hero initialization, restore normalization, gain/lose effects/events, stateHash remain legacy in core. No persistence schema or migration changes. Sessions maintain separate mutable battle arrays. lv.params is legacy shared configuration, not a new writable owner field.
- step.js: createBattleStep(ports,slots) -> (state,input,observe?) -> same state. STEP_STAGES 00–07 follow AR-P1-01 exactly. Terminal tick increments and offer freeze return before motion. Mid-tick wipe exits before facility/hero/attack. Legacy ports preserve synchronous reentry, RNG and event order. createLegacyBattleShell(overrides) replaces named ports only; default core.step uses this actual candidate. observe(name,tick,detail) traces executed stages/calls and slot scalar intermediate values; no observer stored in state.
- slots.js: createModifierSlots([{slot,ordinal,owner,apply}]); registry per composition, insertion order strictly increasing per slot, duplicate/out-of-order rejected, no implicit priority sort; scalar/query/decision feed result to next provider, action result ignored. Unregistered returns supplied input (scalar identity, null query, false decision, undefined action). resolveContact preserves counter/bite/base/bomb/cart, each rounding, pre-loss medic fact, facility absorption/breach, loss, late shatter, heal. Legacy provider predicates remain in core temporary adapter, not new ID branching inside battle modules. No B->G imports or event bus.
- Actual product integration: core imports/reexports moved functions, live newGame/step/gain/lose/wiped/foesUpdate/windsUpdate use extracted functions. SW precaches six modules. Patch-version synchronization must be done at merge preparation against latest main (parallel M04/P01), not silently assume deployment-ready.

## Owner port / Catalog contract
New owner entrypoints use createOwnerPort(owner,handler,{catalog,commands,readers}) in state.js. Handler receives {own:{state,squad},facts,catalog,commands,read}, then explicit input args. own is a sealed write view with enumerated owner fields, facts is a detached frozen projection, read returns detached frozen foreign data, commands are named synchronous callbacks bound at composition root. No full battle object handed to new owner code; own nested arrays are mutable by that owner. Never pass raw foreign state as a command result/argument; owner boundary manifest enumerates approved inputs/outputs before extraction. Existing full-root legacy ports are exception, not final ownership enforcement. No new module may import core. Expanded slice fields/readers must be reviewed by B01 if required; current slice coverage is provisional for unextracted modules.
- B01 owns motion, common squad count and lifecycle, event/RNG/ID commands, terrain runtime. B02 owns bullets/ammo and tier/fireAcc/volley; B03 rows/props/saws/marks/zones/pools/rocks/mines; B04 foes/boss/spits; B05 hero/pet/pets/rockets/flames, sp/pool/healAcc. G01 L/cyc/learn; G02 endless; G03 raid; P02 stats. Cross-slice writes (damage, gain/loss, boss HP, log/event, RNG, ID allocation) go through explicit command ports; exact signatures for each extracted owner verified with boundary I/O fixture. Legacy applyWinds still changes enemy coordinates through temporary adapter; future B04 owns that command.
- C01 compileCatalog({schemaVersion,rulesVersion,profile,definitions},{schemas,rules,variables}); owners register strict data schemas and tagged rule families, lookup via catalog.require(namespace,id). Runtime interprets behavior kind and parameters, never arbitrary content callback or content-ID condition. C01 immutable catalog admitted by composition root/A01; do not use fixture as product content. Unit includes arbitrary new effect ID used by movement slot. Product data migration and final provider assembly remain successor scope.
- K01 rand/hash/DT/math; RNG cursor belongs to session, do not call Math.random for gameplay or add/reorder draws, preserve integer/coercion semantics. Legacy global generation contexts remain explicitly tracked.

## Slot contract ledger
| slot | owner / ordinal | inputs and output | phase / status |
|---|---|---|---|
| move.lateralScale | G02/0 | vx already updated; boost/relic facts -> multiplier (1 default) | 02 before x update, wired legacy |
| terrain.forkPeek | G02/0 | divider -> reward projection or null | 02 announcement before constrain, wired |
| terrain.crossing | G02/0 | push boolean -> crossing decision | 02 per divider then lane evaluation, wired |
| advance.front | G03/0 | raid facts -> handled boolean; synchronous front advance | 03 before standard run, wired |
| arena.entry | B04/G02 | arena command and stage facts; ordered effects | 03 enterArena legacy port, named only; HOLD |
| gate.gainBonus | B03/G02/B05 | raw gain -> adjusted gain | 04 owner extraction; HOLD |
| enemy.contactCounter | B05/0 | foe, R, breach -> handled boolean | 05 before bite; wired |
| enemy.contactCost | B05/0; G02/1,2,3 | cost -> guard, frost, frost legend (early shatter), flame legend; each Math.round/max independently | 05 after bomb/cart; wired |
| enemy.contactPreLoss.medic | G02/0 | slow/kit facts -> captured truth value | 05 before facility and loss; wired |
| enemy.contactPreLoss.facility | G03/0 | cost/foe/breach -> absorbed cost; breach damage inline | 05 before lose; wired |
| enemy.contactPostLoss.shatter | G02/0 | post-loss facts -> ordered blast/event | 05 after lose; wired |
| enemy.contactPostLoss.medic | G02/0 | captured medic fact, absorbed cost -> heal/gain if alive | 05 after shatter; wired |
| facility.step | G03/0 | raid facility facts; hit/bossHit/gain callbacks | 06 after wipe before hero; wired |
| damage.hit / projectile.impact / hazard.hit | B02/B03/B04 + G02/B05 | damage/effect inputs, ordered damage/event commands | owner extraction; HOLD |
| skill.cast / special.update | B05/G02 | skill/kit/target state + commands | 06/07 owner extraction; HOLD |
| boss.bonusCap / boss.pattern / boss.entryCharge | B04/G02/B05 | cap/pattern/charge facts and commands | 03/07 existing legacy port; HOLD |
Named-but-unwired slots are reservations, not completed semantics. The independent review accepts the wired 11 slots/14 providers. The remaining 43 T01 call-site contracts are normal successor manifest work, not B01-wide merge blockers; no claim of full closure. Legacy adapter currently uses internal raw context for existing predicates. New provider adapters must supply owner/fact/command views, not copy ID branches.

## Independent review and native verification (P2-5)
Source: [independent Claude Code review](https://github.com/Ssuuks/Webpages/pull/287#issuecomment-7627079132), exact runtime HEAD b4a35a403b210fd7d1925000ea9a464d11999ea8, base 0d2b1a1, Node 22.23.5, separate clean oracle worktree c8e037a9… with five shared dependency blobs verified. Results below are reviewer-executed, not a fresh execution by the implementation author. Earlier V8 supplemental evidence is retained in [PR comment](https://github.com/Ssuuks/Webpages/pull/287#issuecomment-7626327878).

| verification | actual independent evidence |
|---|---|
| node --test squad/tests/ar-b01/unit.mjs | 5/5 pass |
| node squad/tests/ar-b01/parity.mjs <oracle> | five modes 361 states each; tick180 restore, same-mode cap interleave, mutation tick1 detected; PASS |
| node squad/tests/ar-k01/parity.mjs <oracle> | campaign 40/40, aggregate 4115398684 (SIM11), four modes and interleave PASS |
| squad-ar-light run 48818832051 / job 150101792016 | exact HEAD 27/27 pass |
| reviewer harness/diff.mjs | 79 runs, 612,368 ticks / 612,644 comparisons, no divergence; campaign L1/5/12/20/33/47/60 × cyc1/2/3, reference/human bots; endless heroes/ammo/seeds, raid variants |
| reviewer harness/targeted.mjs | 24 runs, 199,114 ticks identical; boots/compass/ladder, frost/flame/medic, facility combinations; lateralScale 189,673, forkPeek 22, crossing 11, counter 58, cost #0/#1/#2 92/53/67, preLoss medic 45/facility 11, shatter 154, heal 1,614 changed values |
| existing regression | all 30 files fail 0; existing TODOs retained; Chromium dr-mobile 17 pass |
| performance | main 49.0–52.0 vs candidate 48.7–49.7 µs/tick (20,121 ticks), no degradation |

The review also compared execution order, rounding, event/RNG sequence, owner boundary, imports, actual substitution, oracle independence and shell removal path. Native full-step, restore/interleave, mutant, relevant regression and wired-slot evidence HOLDs are resolved. Reviewer supplemental harness results are reported in the linked comment; those harness files are not part of this PR. No oracle/expected-value changes.

## ID evidence (15 primary IDs; T01 literal baseline unchanged)
| ID | mapping | evidence / disposition |
|---|---|---|
| F01-01 | moveLateral / step 02 | fulfilled: unit boundary, A+B boots scale |
| F01-02 | advanceMotion / step 03 | fulfilled: raid front 16,943 ticks, arena 119k, enterArena |
| F01-03 | geometry/motion constraints | fulfilled: EDGE/slam 25.6k, dividers 25.8k, lanes 1.8k |
| F02-01 | createBattleState / snapshot | fulfilled: initial snapshots, per-tick restore hashes |
| F02-02 | addMen/removeMen + legacy gain/lose | fulfilled: cap unit, wipe runs identical |
| F02-03 | radiusWithCap/touches | fulfilled: cyc1/2/3 cap and interleave |
| F04-09 | padsUpdate/runV | fulfilled: 135k pad ticks, boost/boostEnd |
| F04-10 | RUSH/layout + motion | runtime/constants fulfilled; generation normally transferred G01/G02, campaign goldens/endgame fingerprints |
| F04-11 | divAt/divPad/constrainTerrain | fulfilled: fork, compass 22, ladder; generation G01/G02 |
| F04-12 | laneBounds/constrainTerrain | fulfilled: lane 1.8k ticks, crossing; generation G01/G02 |
| F04-13 | LANES layout | runtime/constants fulfilled; generation G01/G02, goldens/fingerprints |
| F04-14 | TERRAIN/layout | runtime/constants fulfilled; generation G01/G02, goldens/fingerprints |
| F04-15 | TERRAIN/layout | runtime/constants fulfilled; generation G01/G02, goldens/fingerprints |
| F04-21 | applyWinds | fulfilled: 8,020 wind ticks |
| F04-23 | collision primitives / PHYS/blastWorld | partial, primitive evidence accepted; effects normally transferred B02–B04 |

Full 247-ID AR-EQ remains unchanged. B01 conditional PASS is not a claim that all successor functionality is extracted.

## Deferred P2 gates (B01 contract owner)
| finding | required at | action |
|---|---|---|
| P2-1 raw root provider context | before G02/G03 provider extraction | replace lateral/fork/crossing/front and contact context with readonly facts + named commands/readers; no raw foreign root |
| P2-2 side effects in scalar providers | B05/G02/G03 extraction | split frost legend emit and facility breach damage into ordered scalar/action pairs at original call locations; preserve rounding and pre/post-loss timing |
| P2-3 contact slots not injectable | before B04 integration | threat port receives slots or bound resolveContact; demonstrate override with legacy G02/B05/G03 providers and cumulative parity |
| P2-4 provisional owner field gaps | B02/B04/G02 manifests | assign fireLv, params, bossHp, bossRef, refFire, refMul, blastNow, mode; check writer ownership, use commands for cross-owner writes |
| P2-5 stale evidence | before B01 merge | updated by this handoff, PLAN row and PR body |
| P2-6 non-step explicit radius | before B01 merge | documented in implementation boundary above |

## B02–B05 parallel preparation / serialized acceptance
Each owner creates its own branch/files/tests; no parallel edits to core.js, battle/step.js, battle/state.js, battle/slots.js. Handoff artifacts: owner-specific manifest (legacy SHA/symbol, inputs/outputs, state fields, events, RNG draws, rounding, ownership and cross-calls), independent module + oracle fixture + substitution adapter. B01 integrates one adapter at a time and reruns cumulative full-step suite.
| package | step ports | contracts / readiness |
|---|---|---|
| B02 | fire(s,R), bullets(s) | own projectiles/tier, typed damage/ammo effects and foe/boss hit commands; preparation possible; integration requires damage.hit/projectile.impact contracts, hit/bossHit/dmgLog/emit/rand commands and P2-4 fireLv/refFire/blastNow |
| B03 | rows(s),zones(s),marks(s),props(s,R),saws(s,R),fog(s),spits/pools as ownership clarified | gate order, obstacle commands gain/lose/damage; confirm B04 projectile/pool boundary; preparation possible; integration requires gate.gainBonus (with B05), gain/lose/damage commands |
| B04 | foes(s,R,trace),boss(s,R),bonus(s),enterArena(s) | foes/boss, contact resolver, warning and phase, projectile hit/breach; preparation possible; integration requires P2-3, arena.entry/boss.* slots, applyWinds foe command and P2-4 bossHp/bossRef |
| B05 | hero(s,input),specials(s,R),fx(s) by ownership review | kit/skill/specials, effects and pre/post contact/facility contracts; preparation possible; integration requires skill.cast/special.update, hero/pet ports and P2-2 ordered scalar/action pairs |
Integration order B02→B03→B04→B05; if a dependency is missing, keep exact legacy port or explicitly defer acceptance (no cycle). G01/G02/G03 follow accepted B contracts. Final G/B replacement deletes legacy shell from product, leaves frozen oracle under verification only. A01 owns production composition/admission. B01 independent review conditional PASS; successor gates above must be satisfied at the named integration points. Re-run cumulative full-step oracle difference tests at each integration. Merge-prep against latest main and user approval still required.
