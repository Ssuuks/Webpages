# AR foundation requirements trace — K01 / C01

기준 main 2bbd1a753d7428e5ab956605c03d453c4e7f2c4f (#282/#284 머지). #279 AR-ARCHITECTURE v1.2 AR-02/03/04 및 Work packages, #280 AR-VERIFICATION-PROTOCOL/F38-01, #281 product decision, TOBE-ARCHITECTURE를 기준으로 요구를 먼저 추출하였다. 아래 K/C 번호는 검토용 식별자이며 기존 247 F ID 또는 승인 명세 번호를 대체하지 않는다. C01은 직접 legacy F ID 0개. #276 및 squad-next는 변경하지 않음. 전체 247 재매핑 아님.

판정: 충족 = 현재 범위 구현 및 관련 실행 근거, 부분 = 일부 구현/증거, 이관 = 설계상 후속 책임과 gate 명시, 누락 = 해당 범위 미구현. 이전 head 시험은 해당 코드/계약이 유지된 범위에만 인수. 변경 HEAD의 시험은 별도 확인.

## K01 — 요구 추적
| ID / 정본 | 구현 근거 | 검증 근거 | 판정 |
|---|---|---|---|
| K-01 AR-02 K01, AR-03 fixed DT | kernel/contracts.DT; core import/re-export; t+=DT | ar-k01/unit math; original parity | 충족 |
| K-02 AR-03 SIM11, seed inputs | kernel/hash.hash, core same binding | literal UTF-16 vectors, pinned legacy comparison and E-CAMP aggregate 4115398684 | 충족 |
| K-03 AR-03 uint32 & exact rand consumption | rng.rand/randomBetween/chance, core U alias | baseline 8 vectors, wrap, p=0/1 and equal endpoints, original parity | 충족 |
| K-04 AR-03 keyed/sequential & independent stream | rng.createRng/keyedRng | unit 5-stream interleave vs isolated, same seed separate objects | 충족 |
| K-05 AR-03 snapshot/restore | rng.snapshotRng/restoreRng | unit copy/100 draw replay, original parity 4×361 | 충족 |
| K-06 AR-02 math & AR-03 float/rounding | math.clamp/overlap, core actual imports; native rounding stays at source | unit NaN/-0/boundary and repeated DT, original pinned primitive parity | 충족 |
| K-07 AR-03 stable ID, finite, integer, uint32, units | contracts.stableId/requireFinite/Count/Uint32/ValidationError; unit conventions in K01 handoff; C01 typed quantity validator | unit invalid/opaque ID/uint32 -0; C01 schema/unit test | 충족 (JS convention + runtime boundary checks, no TS brand required) |
| K-08 AR-02 clock port/AR-03 explicit entropy | contracts.readClockMs/readEntropy, no default or global cursor | unit call count/range, dependency guard | 충족 (port only) |
| K-09 AR-02 one-way dependency | kernel 4 leaf modules, only sibling imports; actual core imports; SW entries | unit dependency + SW/version; core smoke | 충족 |
| K-10 AR-04 work package caps/rounding, F38-01 and full session isolation | K01 handoff distinguishes primitive math from domain caps, existing core RCAP/NCAP/GK/etc. | original representative parity, T01 inventory; not claim complete battle isolation | 이관: B01/B03/G01~03 explicit caps and native rounding at owner; B01 same-mode interleave complete state/events/RNG, B01/P01 checkpoint/stateHash |
| K-11 AR-03 permanent/visual entropy separation & clock wiring | explicit ports + ownership map | unit independent streams; legacy adapters untouched | 이관: A01 injects, M02/M03/M04/G02 draws, U02 visual; preserve draw order/clock contract |

K01 judgement: 9 satisfied, 2 assigned, no P0/P1 found. Exact final #282 head 78357ae1 light CI 48809726267 9/9; earlier 6a355a5 parity run 48806406500, legacy run 48806406153 and independent review; #284 fix head e80ef5f light 48813718048 includes K01 9/9. No new full parity claimed. Core imports inspected at base main. No new Kernel code necessary.

## C01 — 요구 추적
| ID / 정본 | 구현 근거 | 검증 근거 | 판정 |
|---|---|---|---|
| C-01 AR-02 source compile, AR-03 namespace-indexed read-only Catalog | compileCatalog/get/require/list, snapshot + frozen index | unit lookup/deep freeze/source isolation | 충족 |
| C-02 AR-03 version & contentHash | compile canonical ordered definitions+versions/profile/source, K01 hash | unit reorder/order/version/profile sensitivity | 충족 (fingerprint only; P01 below) |
| C-03 AR-03 duplicate/unknown/typed ID refs | idNamespace, index, validate ref | unit duplicate/missing/wrong ns/required asset refs | 충족 |
| C-04 AR-03 required types, finite/overflow/count/units, weights/divisor | validate/snapshot/exact | unit malformed values/fields/rules, quantities, nonfinite, negative zero, weights | 충족 |
| C-05 AR-03 no unauthorized cycles and semantic pre-run | rejectCycles before semantic | unit ref/raw cycle, owner callback gate; reviewer 50k chain/cycle | 충족 |
| C-06 AR-03 registered behavior kinds & condition nesting, no eval/raw JS | rule registry, condition, snapshot | unit unregistered kinds, depth, not/all/any, getters/function rejects; independent probes | 충족 |
| C-07 AR-03 Predicate compare value number|string|boolean, typed FactKey | condition previously forced number before registry descriptor; now registry scalar descriptor controls validation, eq/ne nonnumeric, numeric ordering | new regression for valid/mismatched number/string/boolean/enum, missing value, operator and unknown kind | P1 gap at baseline, fixed in this PR; pending exact-head execution/review |
| C-08 AR-03 error source/ID/field/code, startup invalid required content | CatalogError and compile throws before catalog returned | unit error paths, reviewed probes | 충족 compiler; A01 startup admission gate below |
| C-09 AR-03 representative source compile, no content edits; work package fixtures | sample-schema/data source-backed actor/skill/effect, enemy, stage subset, facility/growth, fixture only | legacy actual symbols/function boundary tests, new ID resolves generic refs | 충족 scope (not full product definitions/behavior execution) |
| C-10 AR-03 fixture distinct, mandatory asset refs and optional omit/fallback | explicit profile, required refs; sample fixture not product | unit fixture/profile and ASSET_MISSING | 충족 compiler; A01 approved assembly + P03 actual asset existence below |
| C-11 AR-02 C01→K and data only; no state/DOM | compile imports kernel, samples not connected to product | unit dependency/SW, #284 independent grep | 충족 |
| C-12 AR-03 pure condition evaluation, missing fact distinct from false | declaration only; no reader/evaluator by design | typed AST checks only | 이관: N01/A01 owner reader/evaluator, fail-closed missing; reader max-cleared-level=maxL−1 and boundary tests N01/M02 |
| C-13 AR-03 full release definitions/assetKey fallback and startup gate | sample schemas intentionally partial; required asset ID check only | no actual manifest/file-wide proof or startup wiring | 이관: domain owners schema/semantic rules, A01 reject fixture/collisions and block invalid product startup, P03 actual mandatory file/manifest/explicit fallback validation before release. No unverified asset PASS |
| C-14 AR-03 save envelope & determinism | contentHash is 32-bit change fingerprint, not equality/integrity proof | independent collision reproduced at #284; versions/profile included | 이관: P01/design envelope agreed BEFORE P01 implementation; decide stronger digest/mismatch policy and separate checksum; A01-approved assembly; keep legacy oracle hash unchanged |
| C-15 AR-04 new-ID data execution and rule parity | C01 generic new ID lookup only | unit lookup, no actual battle effect execution | 이관: B01/B05 actual new-ID execution, no ID dispatch; G03 lamp boundaries, B05 hero level/post-Lv5 growth; no full layout claim G01 |

C01 baseline: 10 satisfied, 1 P1 partial (C-07), 4 assigned. C-07 correction limited to common comparator type admission, no new evaluator/behavior, no legacy gameplay modifications, no new framework. Domain registry/schema versions remain owner-bumped; representative fixture data/registry not changed. #284 final CI 48813718048 12 C01 + 9 K01; new test must pass on correction head. Non-numeric ordering deliberately disallowed (no string ordering/coercion game rule authorized). Numeric ops unchanged. Illustrative AR-03 union includes string/boolean; this is concrete implementation contract completion, not new story content.

## Gate and follow-up
- K01 remains complete within scope. No blanket reopening or full regression repeat.
- C01 correction required before declaring foundation requirement coverage complete. Review only the new gap and trace accuracy, use exact-head light CI. No user merge by agent.
- B01 and M04 after correction merged; P01 additionally requires explicit save envelope agreement. Domain/evaluation/admission/asset/complete state gates are binding owner obligations, not silently waived.
- AGENTS §6 adds requirements-first trace and missing/partial/assigned/evidence status for implementation + independent review. No expanded CI, no 247 ID remap, no new blanket review.
- Prior test evidence: #282 PR body and K01 handoff; #284 review 7625195622 and correction 7625365968; #280 baseline/verification protocol. Full oracle/browser deferred on this correction because no legacy gameplay path changed. Product version patch/sw/RULES synchronized for internal change.
