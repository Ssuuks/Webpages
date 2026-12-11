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
