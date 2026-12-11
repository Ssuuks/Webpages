# squad-next — BR-C 신규 제품 (중단·동결)

**2026-12-11 사용자 결정으로 이 앱의 개발은 중단되었다.** 기존 `squad/` 게임이 본 제품이며 서사 보강은 그 위에서 한다([BR-C-DELIVERY-PLAN §0.0](../squad/work/base-remaster/BR-C-DELIVERY-PLAN.md)). 이 폴더는 참고 자료로만 남는다. 새 기능을 여기에 구현하지 않는다.


Read root AGENTS.md, then this file, then ../squad/work/base-remaster/br-c-design/README.md (design index) and the task card in br-c-design/work-packages.md. Use ../squad/work/base-remaster/BR-C-DELIVERY-PLAN.md §0.1/§1.2 for approval/scope. Narrative work enters BR4-NARRATIVE-INDEX.md; do not copy prose into this app. Read only the DIP sections, contract files and tests the task card names rather than the entire legacy tree; legacy evidence comes as line ranges at pin 750602fb. No raw image/gallery/inline pixel data in model context: use manifest records and metadata audit; designated visual verification remains separate.

- Current scope: whole-product (V0–V3) technical detailed design is complete and contracts in src/contracts are executable and tested. Implementing any task card still needs the user's separate start approval for that scope (design approval ≠ implementation approval).
- Ownership: the design lead owns src/contracts, tests/boundaries.test.mjs, requirements-map.json and br-c-design/. Contract changes follow br-c-design/decisions.md §3 (return the request in the PR, do not edit contracts in an implementation PR). Battle owner: src/battle/**; state/app owner: src/domain/**, src/app/**, src/platform/** storage; content owner: tools/content/**, content/**, src/content/**; UX: src/render/**, src/ui/**, platform input/audio; test owner: e2e/** and acceptance registers.
- Layer rules are enforced by tests/boundaries.test.mjs (contracts → nothing else; pure layers have no Math.random/Date/DOM/storage/timers; only `zod` as a package; no squad/ imports).
- Run npm run verify (Node 22.16+, TypeScript 5.8.3). Keep tests/fixtures outside runtime. Test TODO/HOLD is not PASS; acceptance V01–V22, I01–I12, Q01–Q07, A101–A312 remain HOLD until real execution.
- No blanket stubs for unimplemented features (reject with `unsupported` or keep the feature locked), no legacy migration, no arbitrary balance numbers in code (data or HOLD), no mock production behavior, no duplicated narrative. No old deployment changes or user-independent merge.
