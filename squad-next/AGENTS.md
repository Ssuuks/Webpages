# squad-next — V0 contract-first

Read root AGENTS.md, then this file. Use ../squad/work/base-remaster/BR-C-DELIVERY-PLAN.md §0.1/§1.2 for approval/scope and the requirements-map.json for relevant code/test paths. Narrative work enters BR4-NARRATIVE-INDEX.md; do not copy prose into this app. Read only the relevant owner source, requirement rows, contract and tests rather than the entire legacy tree. Use ../squad/work/base-remaster/BR-C-DESIGN-INPUTS.md and generated DIP first. Targeted AST/data queries replace full dumps. No raw image/gallery/inline pixel data in model context: use manifest records and metadata audit; designated visual verification remains separate.

- Current scope: 2026-12-11 user "계속해줘" interpreted as approval of the previously proposed common executable contracts/verification preparation only. V0-02 and part of V0-05 ready for review; V0-01 test harness only. Actual game/IndexedDB adapter/compiler/renderer/V0 execution needs subsequent scope authorization.
- Architect owns src/contracts and requirements-map; battle owner owns src/battle/common and future mode loops; application/state owner implements save/command contract; content owner supplies compiler; UX consumes projections. Test owner registers real adapter suites and real integration cases. Shared contract changes require cross-owner review.
- Run npm run verify (Node 22.16+, TypeScript 5.8.3). No runtime imports from squad/. Keep tests/fixtures outside runtime. Test TODO/HOLD is not PASS; actual acceptance V01–22 remains HOLD.
- No blanket 42-function stubs, legacy migration, arbitrary balance, mock production behavior, or duplicated narrative. No old deployment changes or user-independent merge.

