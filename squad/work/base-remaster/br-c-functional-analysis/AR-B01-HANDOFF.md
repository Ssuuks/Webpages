# AR-I-B01 — battle execution extraction / handoff (HOLD)
Base main 0d2b1a136f823cd34d0abd27f4ac7c6398ef9927; fixed oracle c8e037a9b3da520f09ee154a573154ffab7cd5df; analysis-only #276 852774c98665797137cc8087a9433403dfa4b3c1. #279/#280/#281/#282/#284/#285 inherited. JS ESM, no build, SIM 11 unchanged. This is a partial implementation PR, not an approved B01 acceptance.

## Implementation and exact boundary
- assets/battle/geometry.js: ROAD, EDGE, hitHalf, touches, movement/warning calculations and radiusWithCap(n,cap). K01 DT/clamp reused in motion/terrain/coordinator. core.radius(n)/radiusCap() ambient API retained for unextracted generation/display callers; tick and explicit-state radius reads use session cap. NCAP and other generation globals are not solved here.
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
Named-but-unwired slots are reservations, not completed semantics. Registration types/defaults/call-site IDs for all 43 T01 inventory locations require collaborator review; no claim of closure. Legacy adapter currently uses internal raw context for existing predicates. New provider adapters must supply owner/fact/command views, not copy ID branches.

## ID evidence (primary owner; no changes to T01 literal baseline)
V8 connector isolate executed original source via import/export adapter and plain-object structuredClone shim, not Node ESM/TAP. Source core oracle blob and all five unchanged dependency blobs checked against T01. On runtime commit afa2772ccec645bd2cbba09ca95ebb7bfcf62ba0, campaign L1, endless seed21, fixed raid, legacy raid, repair raid each 361 initial/tick states (1805 total), state JSON including events and rs plus stateHash identical, first divergent tick none. This is sampled execution evidence, not all feature-ID closure. Later commits add owner adapter, tests, SW and docs; exact-head native tests still needed.
| ID | mapping | evidence / remaining |
|---|---|---|
| F01-01 | moveLateral / step 02 | sample parity; direct boundary fixture pending native |
| F01-02 | advanceMotion / step 03 | sample parity; fixed front branch sampled |
| F01-03 | geometry/motion constraints | sample parity; edge/slam targeted fixtures pending |
| F02-01 | createBattleState / snapshot | initial/sample parity; restore/interleave native pending |
| F02-02 | addMen/removeMen + legacy gain/lose | sampled; caps/loss fixture and remaining effects pending |
| F02-03 | radiusWithCap/touches | sample parity; boundary fixture pending native |
| F04-09 | padsUpdate | native fixture pending; no coverage claim from tape |
| F04-10 | RUSH/layout + motion | constants extracted; procedural selection legacy, targeted parity HOLD |
| F04-11 | divAt/divPad/constrainTerrain | targeted fork/lane fixture and parity HOLD |
| F04-12 | laneBounds/constrainTerrain | native fixture pending; crossing scenarios HOLD |
| F04-13 | LANES layout | constants extracted; generation remains legacy, HOLD |
| F04-14 | TERRAIN/layout | legacy generation, HOLD |
| F04-15 | TERRAIN/layout | separate ID retained; legacy generation, HOLD |
| F04-21 | applyWinds | extracted; targeted foe/wind fixture HOLD |
| F04-23 | physics/collision and blastWorld | shared primitives extracted; B02–04 effects remain legacy, HOLD |
No ID marked VERIFIED in this PR merely because of sampled parity.

## Native verification commands / gates
From candidate repo (Node ESM), create separate clean detached worktree at oracle SHA.
- node --test squad/tests/ar-b01/unit.mjs
- node squad/tests/ar-b01/parity.mjs /path/to/detached-oracle
- node squad/tests/ar-k01/parity.mjs /path/to/detached-oracle (campaign 40 fixed hashes + 4 mode scenarios, restore/interleave)
- Relevant existing tests/run, endgame, raidfront, bots and seed/hash suites; consult T01 protocol and preserve expected values.
New parity script checks oracle worktree SHA, clean tracked tree, source blobs, candidate actual step and mutation reachability, 5x361 states/events/cursor, restore, same-mode cap interleave. First divergent tick prints ordered candidate trace. Current environment: GitHub connector source reads/writes work, local git DNS blocked; regular Node checkout/ESM tests unavailable. Native CI status must be checked independently at exact final HEAD. V8 sample not a substitute. P0/P1 unresolved validation and owner contract gaps are HOLD; no independent review yet.

## B02–B05 parallel preparation / serialized acceptance
Each owner creates its own branch/files/tests; no parallel edits to core.js, battle/step.js, battle/state.js, battle/slots.js. Handoff artifacts: owner-specific manifest (legacy SHA/symbol, inputs/outputs, state fields, events, RNG draws, rounding, ownership and cross-calls), independent module + oracle fixture + substitution adapter. B01 integrates one adapter at a time and reruns cumulative full-step suite.
| package | step ports | contracts / readiness |
|---|---|---|
| B02 | fire(s,R), bullets(s) | own projectiles/tier, typed damage/ammo effects and foe/boss hit commands; preparation possible; acceptance HOLD |
| B03 | rows(s),zones(s),marks(s),props(s,R),saws(s,R),fog(s),spits/pools as ownership clarified | gate order, obstacle commands gain/lose/damage; confirm B04 projectile/pool boundary; preparation possible; acceptance HOLD |
| B04 | foes(s,R,trace),boss(s,R),bonus(s),enterArena(s) | foes/boss, contact resolver, warning and phase, projectile hit/breach; preparation possible; acceptance HOLD |
| B05 | hero(s,input),specials(s,R),fx(s) by ownership review | kit/skill/specials, effects and pre/post contact/facility contracts; preparation possible; acceptance HOLD |
Integration order B02→B03→B04→B05; if a dependency is missing, keep exact legacy port or explicitly defer acceptance (no cycle). G01/G02/G03 follow accepted B contracts. Final G/B replacement deletes legacy shell from product, leaves frozen oracle under verification only. A01 owns production composition/admission. B01 not complete until required parity and collaborator slot review are proven.
