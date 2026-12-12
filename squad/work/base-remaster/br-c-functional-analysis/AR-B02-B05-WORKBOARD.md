# AR-I-B02–B05 — serialized integration board

Base `34b9e06e357cff1d7ac72ed2686a03e3307a0848` (contains B01 #287 and P01 #288). Frozen analysis `852774c98665797137cc8087a9433403dfa4b3c1`, execution oracle `c8e037a9b3da520f09ee154a573154ffab7cd5df`. M02 #289 is not a prerequisite for fixture-backed composition. No merge authorized.

| Phase | Acceptance condition | State |
|---|---|---|
| 0 | Pin base/oracle; inventory owner fields, call-sites, order, and B01 review gates | baseline inputs pinned; manifests below |
| 1 B02 | Live weapon/projectile replacement, damage command boundary, ordered parity | live extracted; fast parity PASS; boundary closure open |
| 2 B03 | Gate/hazard replacement, boundary cases and accumulated parity | live extracted; fast parity PASS; boundary closure open |
| 3 B04 | Enemy/boss replacement, bound contact resolver, behavior and accumulated parity | live extracted; fast parity PASS; boundary closure open |
| 4 B05 | Kit/special replacement, ordered effects, projection fixture and accumulated parity | live extracted; M02 consumer tested; boundary closure open |
| 5 | Actual call/mutation evidence, independent-oracle replays, requirements trace and performance | in progress |
| 6 | Mode/application handoff and single unmerged PR; exact light CI | pending |

## Shared inputs and writes

- `fireLv`: B02 reads effective power; battle initialization and G02 permanent-growth modifier provide it. G02 still writes during legacy endless initialization; no progression code in B02.
- `params`: read-only stage configuration from mode generation; G02 replaces it on segment transition, not a shared mutable B-owned object.
- `bossHp`, `bossRef`: B04 arena initialization inputs; G01/G02/G03 and calibration provision them, B04 owns live `boss.hp`.
- `refFire`, `refMul`: inputs to enemy scaling; G module provisions, B04 consumes without changing. `mode` is selected by G mode at initialization, not by battle submodules.
- `blastNow`: synchronous damage context, not an independent progression or saved-state authority. B04 consumes it at mole protection boundary. Existing blast trace/hash must be preserved.
- K01 owns RNG math, session owns cursor. T01's `noFx/fxChainN/hornSafe` are synchronous transient guards to isolate per state; do not serialize executable providers or restart a draw. Telemetry remains P02.
- B01 main contract stays authoritative: 03 arena, 04 gates/environment, 05 enemies/effects, 06 facility then hero, 07 budget/fire/bullets/special/boss. Cross-boundary commands remain synchronous; preserve guard → frost rounds → early shatter → medic capture → absorption/breach → loss → late shatter/heal.
- P2-1 raw mode context stays a G02/G03 gate; P2-2 side effects must retain exact legacy order; P2-3 needs a bound injectable contact resolver before B04; P2-4 fields above plus T01 caller and write verification. T01 lexical inventory is not proof that a call executed.

## Integration checkpoint (not acceptance or merge approval)

The four replacements are live through core.step/BattleStep, not a parallel test-only engine. See [70 owned IDs and evidence](AR-B02-B05-REQUIREMENTS.md). B02 projectiles/weapon curves, B03 gate/hazard, B04 opponent/boss, B05 kit/special keep their original evaluation order. Numeric combat/weapon/foe data moved into combat-tuning plus validated profiles. B01 step owns ordering; direct imports from a battle owner into core, G/M packages, browser or test fixtures are prohibited. B01 now owns ID allocation; transient blast/penetration/horn recursion guards are per session outside snapshots. Ordinary save shapes and SIM11 are unchanged. Optional projected kit metadata is serialized by the BattleState snapshot and consumed on this composition path only.

### Evidence already executed

- Package staging: B02 fast native differential, then cumulative B03, B04 and B05 fast differential each gave 19 cases / 11,130 comparisons / 19 restorations, unchanged tick trace, with targeted units before continuing to the next checkpoint. Cumulative functional smoke passing is not owner-contract closure.
- Full native `node squad/tests/ar-combat/parity.mjs <clean oracle>`: 28 cases, 82,361 ticks, 28 restorations; hash/event/cursor every tick, snapshots at events and fixed intervals; normal/learning/patrol campaign, endless builds and fixed/legacy/repair raids. No-op firing substitution diverges. Full-step scenarios do not individually trigger every special branch.
- `boundaries.mjs <clean oracle>`: 26 fixtures, 8,765 exact snapshots and event/cursor comparisons. All nine hero activations, five gate cases, 12 boss starts, `slamWarn/slam`, charge, roll, fire and raid-independent boss behavior. An observed event is not proof of the complete modifier matrix.
- `projection.mjs <clean #289 checkout>` at `730ed885dc72755287b4af851e87dfb3c33385f0`: 18 actual BattleStep fixtures, 7,560 ticks. Campaign/endless projection consumed; event/snapshot/hash parity with the same legacy kit. Unit tests also mutate projected stat and duration and observe different live effects, and validate restore. No G03 or A01 product admission claim.
- Native K01: SIM11 campaign 40/40, aggregate 4115398684; B01 five-mode restore/interleave; active damage/contact/skill slot mutation evidence. Light local units 57/57 and kits/DR 26/26; source-location-only original assertions reviewed/re-run (4/4). Old TODO thresholds stay TODO; selected legacy statistical checks are not an acceptance gate.
- Performance sample compares prepared main and candidate on the same inputs. 29,400 ticks/side per sample; concurrent-work runs were noisy with differing directions, so no no-regression claim before isolated follow-up. Use `perf.mjs <clean main>`.

### Owner handoff / open gates

| Owner | Public surface and exact remaining gate |
|---|---|
| B01 / B02 | B01 `BattleStep` connects phase 07 shots and bullets. B04 owns target damage/slow/movement; B03 owns acid on obstacles; B02 still reads legacy target handles and writes some status/effect counters through compatibility objects. Move remaining writes to named commands, verify sealed ownership and exact replay. |
| B03 | Phase 04 rows use narrow gate commands; wall, mine, rolling barrel, flame, pool and related paths still have legacy owner bridges. G01/G02 own placement and learned hazard rules, never move RNG/effect changes into generation. |
| B04 | Contact resolver uses the composed registry. Preserve exact counter → bite → base/bomb/cart → guard/frost/early action/flame → medic capture → absorption/breach action → lose → late shatter/heal. Arena/pattern/bonus extensions connected but legacy G02/G03 providers still contain unapplied typed fact/admission boundaries. |
| B05 / M02 | Optional `projectedLoadout` in campaign/endless factories; B05 consumes kit stat/charge floor/duration/cooldown/support chance with existing star/resonance rules. Phase 06/07 action hooks. Legacy character initialization and some effect IDs/party compatibility remain until full Catalog/A01 assembly; G03 must choose defense roster. |
| G01 | B01 stage/in-flight snapshots, normal stage result and boss placement unchanged. Stage generation, learning, calibration data and its ambient caches stay G01. |
| G02 | Arena context, mode-generation facts, selected relics, warmup/offer and endless ledger stay in core compatibility. Boss death delegates to `finishEndlessBoss` (mode port), which does not persist permanent awards. Move dedicated mode providers to G02 and prove segment transitions and all relevant variants before deleting this bridge. |
| G03 | Facility stage order unchanged. Existing absorption function still mutates facility durability as part of G03 compatibility; breach action is now distinct. G03 retains proven direct/fixed/repair paths and D8 statistical gate. |
| P01/A01 | Existing snapshot/restore round-trips projected fields; P01 owns digest/session envelope and A01 owns admission/checkpoint. No permanent settlement as a side effect of battle. Integration with actual A01 repository is not implemented here. |
| P02 | Telemetry is still bridged in named places but some combat rules directly write legacy stats (kill/heal/flips etc.). Finish owner port without moving order-sensitive reads or mutating old receipts. |

B01 review dispositions: P2-3 injectable contact resolved/coordinator-tested; P2-4 field ownership recorded above; P2-2 early shatter and breach split at original positions, G03 absorption remains legacy; P2-1 raw modifier-provider contexts were narrowed in the later checkpoint below; internal compatibility still remains. T01 nested projectile/hazard/hero modifier sites are partially migrated, not an asserted 43/43. Current structural HOLD: full raw compatibility state is still passed into several active B owner functions, Catalog registries cover selected rule families rather than all legacy kit/attack decisions, and not every branch has individual evidence. No PR, merge, or G01–G03 integration approval until gates close.

### Additional boundary pass before handoff

- P02 compatibility commands now own healing, specials, casts, crates, flips, kill and arena counters; B04 commands apply acid damage/expiration, movement/chill/stun and target marks. B03/B05 commands own scenario prop, poison pool and flame creation. B02 commands own weapon rush and reschedule; B01 owns allocation and arena lifecycle. Any residual direct mode effects still fall under the HOLD above.
- A projected actor with a new ID and a supported Catalog lead-kit reference can run the actual skill path; the unit asserts the new ID on the cast event and effects from projection, not an ID fallback. Projection still uses the admitted built-in kit behavior registry; a new behavior type requires an owner implementation.
- Remaining next actions: close borrowed/mutable state views for affected effects (especially G02 cure/bolt/quasi-root state), branch-by-branch slot/behavior assertions, and isolate representative performance before judging. Do not restart the baseline or repeat long statistical balance tests.

### Before-07:00 self-review checkpoint

- Contact and mode modifier providers receive frozen scalar facts or bound commands, not a live battle, opponent, or squad object. Live fixtures check injection and the supplied fact shapes. B02/G02 cure accounting and bolt timer are now behind the compatibility port with the existing persisted fields.
- B03 rolling-barrel updates, B04 pushed-target reset/direct facility boss damage, and B05 ember creation now run through their owners. Facility boss damage intentionally still bypasses the boss bonus budget.
- Integration remains HOLD. Some active B02/B03/B04/B05 handlers still borrow a mutable full state, and parts of the elite/boss/effect registries still dispatch on legacy content IDs rather than Catalog behavior. These are implementation gaps, not just missing tests. No merged-product or G01–G03 promotion claim.

- Verified code tree (before this documentation-only update): 28 frozen-oracle cases / 82,361 ticks / 28 restorations; 29 boundary cases / 8,779 ticks; 18 real M02 cases / 7,560 ticks; 58 local light units; 26 legacy kit/defense regressions; T01 SIM11 campaign aggregate 4115398684 (40/40); B01 same-mode interleave and no-op mutation detection. No GitHub PR CI on this unsubmitted branch.
- Isolated performance comparison: Node v24.24.0, one CPU, 9 interleaved baseline/candidate trials, 43,200 active ticks/side each for campaign and endless and 33,768 for defense; setup and post-result no-ops excluded. Median CPU cost in microseconds per tick (main → candidate): campaign 6.09→7.14, endless 6.73→7.81, defense 3.57→4.27. The absolute differences are under 1.1 microseconds here, but the measured increases are about 16–20%, with wide trial variation. This is not browser FPS evidence or a no-regression claim.


### Independent review remediation (2026-12-12; HOLD)

Source review: [#290 independent partial review](https://github.com/Ssuuks/Webpages/pull/290#issuecomment-7637496241), runtime base `b8fea23`. User authorized direct correction on this PR, not merge.

| Finding | Implemented change | Remaining acceptance gate |
|---|---|---|
| P1-1 | `0b8c32e`: M02 support effect/params validated and preserved through battle admission, use and restore. Runtime lookup uses projected behavior, with legacy fallback for existing non-projected input. Rally/sniper parameters and campaign cheer duration consume projection. New-ID crit live-step unit and checkpoint continuation. | Elite and boss behavior/parameter Catalog migration, full M02 support variants, real projection.mjs using latest main/M02 and new-ID live cases. Existing legacy-only UI/auto-bot admissions and full hash/checkpoint semantics are not claimed migrated. |
| P1-2 | `0b8c32e`: B03 weapon tier via B02 command; build gun level through named G02 temporary command; B05 drum fuse via B03, thaw via B04. Read-only foreign-state crate fixture. | Audit remaining direct mutable state/handles and actual B-owner boundary isolation, mode compatibility writes must have explicit named ownership. |
| P1-3 | `f2fe8a5`: primary projectile impact dispatch after base hit on gate/prop/foe/boss routes. Frozen facts + bounded synchronous damage command; boss uses existing bonus budget. Expired command rejected; normal foe live mutation verified by CI unit. | Confirm semantic contract (first/overflow, lethal effect, boss budget, gate/prop timing), nested secondary hit effects and hazard/skill/special/boss provider commands. New command semantics are proposed for independent review; no new default provider or balance change. |

Exact runtime `f2fe8a555e80b4539b762e0a6ac6945b70bf65cd`: [light CI 48892947400](https://github.com/Ssuuks/Webpages/actions/runs/48892947400), job 150363974145, syntax/import success, TAP 61 pass / 0 fail / 0 skipped, including three new unit cases. Supplemental V8 pre-commit syntax and focused support/crate checks passed. Prior 82,361/8,779/7,560 ticks, SIM11 and Node performance figures are historical b8fea23 evidence, not re-executed on this runtime. Local GitHub clone DNS failed; regular Node full differential, actual M02 projection, combined latest main, Chromium frame measurement remain HOLD. No oracle or golden values changed; projection comparison strips only representation metadata and explicitly asserts the metadata before comparison.

Do not promote G01–G03 from this checkpoint. Close remaining B-side contracts and independent Node/Chromium checks, reconcile latest main/SW and synchronize product version at merge-prep. No merge without user approval.


### Requirement-driven remediation round 2 (2026-12-12; independent review required)

Branch `claude/elegant-feynman-0e0688`, base `38808ad`. The user asked the independent reviewer of [#290 re-review](https://github.com/Ssuuks/Webpages/pull/290#issuecomment-7638552150) to fix its findings and then re-check B02–B05 against the requirements. Because the same session reviewed and fixed, another reviewer has to check these commits independently. Commits: `fc24422` impact/support fixes, `0bcff27` owner commands, `5a6925d` evidence harness, `ab4053e` elite/boss behaviors, `ca327e3` special/kit behaviors and action slots, `02fb866`/`31e3f94`/`d9eca42` hot-path lookups. No product version, oracle or golden value was changed. The one existing assertion that changed is the `skill.cast` facts check. It now checks the extended contract (`level`, `commands.extend`) and keeps the original fields.

| Requirement (source anchor) | Implementation | Evidence | Judgment |
|---|---|---|---|
| Content-ID strings must not drive engine branches; behavior types may (AR-ARCHITECTURE 공통 규칙 카탈로그). R04 enemy behaviors | Catalog `elite`: toxic, split, shield, bomb→explode, cart, leap, healer→heal, thief→steal, firez→fire, mole→burrow, cannon, ice→freeze. B02/B03/B04/B05 compare `eliteBehavior(f.elite)` | Unit: new IDs `glacier`/`digger` run freeze/burrow. A legacy ID that is not in the Catalog gets no behavior. A static guard rejects `.elite === '…'` in the battle modules. Frozen-oracle parity and branch evidence below | Met. Tuning stays in the keyed TRAP3/FOE2/ELITE records. Per-ID parameter overrides are left to a later generalization, after the comparison passes |
| R05 boss patterns (slam/barrage/dash/wall/compound; phase scheduling) | Catalog `bossPattern`: slam, volley→barrage, charge→dash, line→wall, wide→wide-slam, double→double-slam, drumroll→roll, firespray→spray. `patOn`/`specialsOn`/`kingPats`/`kingPhase`/`bossPatUpdate`/`bossUpdate` resolve the pattern ID by behavior. Cooldown, up-bit, cue and seen keys stay the content ID | Unit: new ID `storm` (barrage) fires a volley, keeps the `pcd.storm` cooldown and emits the `bossPat k:'storm'` cue. Static guard | Met. Pattern assignment (`bossPats`/`cycBoss`/`knS`) is G01/G02 content composition by ID, which is a permitted content relation |
| R07 SpecialDef behavior; B05 owns the hero-ID → kit behavior inventory | Catalog `special`: medic, sniper→marksman, rocket, flame→flamer. Special branches and `spLvBy` use behaviors; data lookups use the unit's own ID. Hero kit keys resolve through `kitKeyOf` | Unit: new special `hawk` counts as marksman. **Defect found and fixed:** `heroRange` and the endless horn pump dispatched on `hero.id`. A new actor ID on the penguin kit lost its range bonus (bullet reach 24.92 vs 32.10 for the legacy ID on `38808ad`). Unit asserts equal reach | Met. G02 enhancement keys (`legOn`/`legKs`/`enhN`/`ENH`/`SP_EVO`, keyed by unit ID) are G02 modifier data and are handed off to G02 |
| P1-2 B-owner writes through named commands | B04 `stunFoe`/`counterPush`/`markTarget`/`clearAcid`/`drainCell` via B03. B03 `accrueLoss`/`countBattleStat`. G02 `clearDownedSpecial`/`takeRecentLoss`/`takeWholeLoss`/`finishBattle`/`recordBossTime`. Ownership table: B02 `acids`, B03 `mineAt`/`fireFrac` | Parity, boundaries and branch evidence oracle-exact | Met for the audited writes. Handlers that still take the full mutable battle state remain an A-gate concern |
| P1-3 slot contracts: "typed actions" for projectile.impact, hazard.hit, skill.cast, special.update, boss.pattern | `runActionSlot`: frozen facts plus bounded commands that expire when the slot returns. `projectile.impact.damage` is a no-op on a dead target, keeps overflow `noFx` and returns the applied amount (boss: within its bonus budget). `hazard.hit.spare(n)` (saw bite and contact) withholds part of the pending loss. `skill.cast.extend(sec)` is capped at the starting duration. `special.update.haste(sec)` floors at 0. `boss.pattern.delay(sec)` affects active pattern cooldowns only | Units for each command: bounds, invalid amounts, expiry, single kill/crate/blast/wall, boss budget invariant | Met. These are **proposed semantics for owner review.** No product provider is registered, so outcomes are unchanged |
| Restore validation (P2) | `admittedSupport` validates projected metadata for every ID | Unit: forged `rally` on a legacy ID is rejected on admission and restore | Met |

Contract notes:
- `projectile.impact` covers the primary bullet contact only. Secondary hits (wallThru, ricochet, shock chain, splash) reach providers through `damage.hit`, which runs on every damage source in `hitFoe`.
- If a provider kills the first target, the base-hit `kill` flag stays as it was, so no sniper pop or overflow pierce follows. The kill is still counted once.
- `hazard.hit` sits at `sawsUpdate`, the call site the slot table names. Other hazards are not dispatched.

Verification (Node v22.23.5). Code SHA `d9eca42` unless a different SHA is stated:
- `node --test squad/tests/ar-*/unit.mjs`: 73/73 PASS.
- Frozen-oracle runs:
  - `ar-combat/parity.mjs`: 28 cases / 82,361 ticks / 28 restores.
  - `boundaries.mjs`: 29 / 8,779.
  - `projection.mjs` against main `4e13c41` (M02): 18 / 7,560.
  - `ar-k01/parity.mjs`: SIM11 40/40, aggregate 4115398684.
- Legacy regressions on `ca327e3`: `kits.mjs` 10/10, `defense.mjs` 20/20, `bosses.mjs` 10/10. Later commits change only lookup caching and slot guards, re-covered by parity and the fast evidence run.
- Requirement-evidence harness `node squad/tests/ar-combat/features.mjs <oracle>`:
  - It compares stateHash, RNG cursor, events and snapshot every tick, including restores.
  - Full mode on `02fb866`: 228 runs (generated campaign levels 1–60 × cycles 1–3, endless gun/ammo/mutation runs with card picks, crafted crate/gun-level/cage/drum-thaw fixtures) / 909,573 ticks / 192 restores, all oracle-exact. 78/78 requirement keys evidenced: 70 IDs plus 9 kit casts; see the updated [requirements table](AR-B02-B05-REQUIREMENTS.md).
  - Fast mode (`AR_FAST=1`): 96 runs / 371,718 ticks / 60 restores, 78/78.
- Node CPU per active tick, single-core separate processes, 3 interleaved rounds, medians in µs: `38808ad` → `d9eca42`:
  - campaign 4.35 → 4.29
  - endless 5.74 → 5.72
  - defense 2.63 → 2.68

  These are within run-to-run noise. Optimizations: the behavior lookup is skipped for foes without an elite ID, base patterns are resolved once, and action-slot facts are built only for a registered provider.
- Chromium (Playwright headless, 390×844 mobile, `38808ad` vs `d9eca42` interleaved, no other load). Measured with an uncommitted scratch harness.
  - In-page engine µs/tick, median of 4: campaign 3.57 → 3.66, endless 3.60 → 3.72, defense 1.92 → 2.03. A clean run on `31e3f94` gave 3.51 → 3.50, 3.49 → 3.50 and 1.57 → 1.69, so the difference is 0–7% and at about the timer resolution.
  - Auto-play frames at 4× CPU throttle, 3 rounds × campaign/endless: p50 16.7 ms and p95 16.7–16.8 ms in both builds, 0 errors. The only long tasks fall on the first-run guide screens, in both builds.
  - This is relative to `38808ad`. The earlier review's +16–31% engine-only gap of `38808ad` against main is not re-measured here.

Still open, with owner or gate:
- G02 enhancement, relic, mutation and lab modifiers keyed by content ID → G02.
- Elite and boss-pattern assignment in the generators → R08/G01.
- `parFor` drops new support IDs → G01.
- Remaining borrowed full-state handlers and the full 247-ID AR-EQ → A gate.
- An independent review of this branch, the product version bump at merge-prep, and user merge approval.
