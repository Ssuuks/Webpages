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

Existing attack types/affinities and displacement/execute effects reused; basic visualKey is catalog metadata only. Production hero data, removing current direct support attacks, replacing cure ammo, Eutteum exclusive ammo, endless segment reference/retention, grade-to-effective-level mapping, detailed skill values, actual rendering/UI and balance are deferred to respective owners. New rule/schema version 6/4; legacy saves not migrated. Test evidence pending exact-head CI and independent review. No product cutover or merge.
