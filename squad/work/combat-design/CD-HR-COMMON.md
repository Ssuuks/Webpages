# CD-HR common foundation (pre-hero content)

Base b30a81c2640ff21d52928216f1c189f3ac603995. User approved easy–medium common engine work before the hero content pass (issue #332). #334 merged; #329 still open, no shared file edits to its catalog.

| Requirement | Implementation | Evidence |
|---|---|---|
| Optional source definition ID for attack power/rate/riders | content.js attackSourceMatches / forces.js desired; cross-reference and dedupe | HR-P1 |
| Hero basic attack separate from skill activation; effect-only support | kit basic, kitActions, BA queue; no new L2 attack logic | HR-P2/P3 |
| Permanent effective level + troop influence | loadout.kitLevels, kit power data and passive scaleWithLevel | HR-P2/P3 |
| Attack/defense kit | loadout.kitMode, kitForMode; conservative window over both variants | HR-P2 |
| Charge/duration modifiers | kit.charge, kit.duration; one duration multiplier captured at cast entry, shared by activation and all timed modifiers; new effects influence subsequent casts only | HR-P3/P4 |
| One-pass support amplification | support.amp only original numeric support effects, no own or recursive amplification; excludes riders, probability/count and rewards | HR-P3 |
| Fixed reference troop recruitment | grantTroops fraction + loadout.referenceTroops, not current N | HR-P2 |

Existing attack types/affinities and displacement/execute operations reused; basic visualKey is catalog metadata only. Production hero data and removal of direct attacks from existing support kits remain the content pass. Endless segment reference/retention, grade-to-effective-level mapping, actual rendering/UI and balance are deferred to respective owners. Battle rule/schema 6/4; L2 rule/schema 9/6 for the generic per-effect target label filter. No legacy save migration, product cutover or merge.

## Follow-up user request: complete common foundation and ammo prerequisites in #335

- Replace ordinary `ammo:cure` with `ammo:execute` (post-hit HP <=10%, ordinary foe label only, killable check; no boss/prop/gate execution). Seven ordinary special ammo bindings remain. Threshold provisional. Preserve the historical AB result; this section supersedes its cure row for the new catalog. Existing product roster/story/190-star unlock/legacy cards not cut over here; E06-T/D2 and E07 map cure's previous progression slot to execute and BR owner updates recovery-ammo narrative references, not a second unlock.
- Eutteum exclusive `ally-knockback`: 10% on hit, 1m displacement, 0.4s target cooldown (provisional); foe-only and existing displaceable immunity. Three reusable kit-only modifiers: body, all attacking special IDs, sniper only. No general ammo binding; setMods rejects kit-only acquisition and checkpoint restore rejects command-owned instances. No actual hero kit authored here. HR-AMMO1/2 actual hit, immunity, scope, expiry, replay and acquisition tests.
- Level-scaled timed modifier actions and fixed/reference troop grants via optional per-level arrays; validation rejects mixed grant bases and conflicting fixed/scaled levels; checkpoint verifies kit/skill modifier levels against the equipped kit. HR-P5/P6 plus existing HR-P1..4. All data numbers provisional. Independent review and exact-head CI required.
