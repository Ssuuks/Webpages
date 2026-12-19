# VN-01~02 — 비주얼노벨 제품 상세 설계 / VN 작업판

> **공통 부대 문장:** [디자인 정본](../../art-concepts/common-emblem/README.md) 적용. 문장이 필요한 신규/수정 아트는 정식·약식 용도 및 원본 참조 규칙을 따른다. 기존 채택/제품 상태는 변경하지 않는다.

2026-12-14 KST · [설계 총괄][VN] · 제품 #396 Draft/HOLD (#393 설계는 승인·머지)
기준 main: `8a3e81aa1dcd84985e4baef56234714d110eb8a2` (#392 merge). [상위 3트랙 계약](PRODUCT-TRACKS.md) §2/5/8. 제품 코드/원고/아트/저장 규격 변경 없음. VN-03 착수는 독립검토 및 사용자 승인, 관련 ST-04/06·BR10 계약 확정 뒤.

> 현재 #396 Draft는 #398이 제공한 C1 115판 기반 위에서 P01 첫 출격·첫 정착부터 P06 엔딩까지 대표 장면을 연결했다. 원고별 구현·보류는 [C1 배치판](VN-C1-IMPLEMENTATION-MAP.md). #396은 main에 머지하지 않았고, 기존 정적 아트 재사용은 신규 제품 납품을 뜻하지 않는다.

## 0. 결정 요약 및 작업판

목표는 모바일에서 읽기 좋은 일반 VN. 전투 전후/마을에서 같은 재생 화면을 이용하되 기존 상태 및 지급 권위를 그대로 유지한다. 전투에 필요한 설명은 짧게, 생활/인연은 사용자가 선택해서 충분히 읽을 수 있게 한다. 115판 전체에 장면을 강제하지 않는다. CG는 중요한 순간에 집중하고 55 인연마다 신규 CG를 필수화하지 않는다.

| ID | 상태 | 범위/다음 게이트 |
|---|---|---|
| VN-01 | 독립 설계 GO · #393 머지 | [최종 65851f2 설계 리뷰](https://github.com/Ssuuks/Webpages/pull/393#issuecomment-7697706684). 실제 제품 연결 게이트는 별도 |
| VN-02 | 독립 설계 GO · #393 머지 | 화면 2모드, 표현 정보, U02-N PILOT. 납품/제품 READY 승격 없음 |
| VN-03A | 제품 대표 경로 검증 · 일부 HOLD | C1 L36 C01→N01/A01 프레임 소비·커서 복원·스킵·재열람. 영향 없는 표시 데이터만 등록. 효과 있는 제품 선택지는 승인 계약/별도 시험 필요. |
| VN-03B | 공통 재생기 및 미리보기 검증 · 납품 별도 | 모바일·가로, 1인/2인·선택·CG·자동 모션·실패 시 정적 fallback. [개발 미리보기](../../dev/vn/README.md), 신규 제품 아트 승격 없음. |
| P01 제품 우선 슬라이스 | #396 연결 및 모바일 검수 | L1·L5·L10·L15. L15 정착 읽기/스킵과 재접속, 정착 전 마을·강화·L16 잠금. main 미머지. |
| VN-04A | C1 메인 흐름 L115까지 연결 · 일부 HOLD | [115판 배치판](VN-C1-IMPLEMENTATION-MAP.md). 기존 지급·엔딩 계약. 후보·C2·미결 해금은 출시 안 함. |
| VN-04B | 기존 인연·모닥불 제품 연결 · 확대 원고 HOLD | 공개된 기존 인연만 읽기 전용, 기존 모닥불 2지선다는 N02에서 한 번 확정. cast 55개는 Reference only/Excluded. 확대 인연·일상/공동 및 실제 승인 아트 별도. |
| VN-05 | C1 공통 표시에 연결, 자체검증 · 독립/출시 HOLD | C1 일반 장면·엔딩은 공통 VN 사용. 녹음·보상 띠·C2 화면 분리. 신규 설치와 동일 origin 이전 셸→후보 SW 갱신·오프라인 재개 확인. 기기 실측·승인 콘텐츠 전체·독립 검증은 미완. |
 
PR 예상: 설계 1 + VN-03 1~2 + VN-04 2~3 + VN-05 1 = 총 5~7 (아트·공통 통합 별도; 코드 규모 실측 아님). High 설계/renderer, Medium~High 콘텐츠 변환, Extra High급 저장/공개/복귀 독립검증 권장. 실패 시 영향 부분만 HOLD.

착수 시 main과 open PR 확인: #390 U02 초안은 S8/S9 개발 브랜치 기반 Draft, #381 모션 파일/방법론 Draft, #174/#173 기존 생활/알림 UX Draft, #274 구 BR-C 총괄 PR open. 그대로 병합하거나 최신 제품 증거로 간주하지 않음. VN은 문서 한 파일만 신규 작성하여 병렬 담당과 충돌 최소화. 공통 U02-C 및 #390의 main 승계 상태는 총괄 담당.

## 1. VN-01 실제 구조와 결손

기준 SHA의 소스 및 정본 정적 조사. 테스트 실행이나 제품 동작 PASS 아님.

| 요구/근거 | 현재 소스와 실제 기능 | 제품 결손/판정 |
|---|---|---|
| V01 C01 선언적 데이터 | assets/catalog/narrative-data.js: narrativeContracts의 scene title, trigger(first/card/after/ending/event/followup), condition, priority, frames(who,text,options), stale/late/recallFrames. choice ID/text/points/next, followup 대상 검증. | assets/app/catalog.js createAppCatalog는 wallet+roster definitions/schemas만 합성; narrativeContracts/variables/승인 narrative-scene definitions 미등록. VN-03A에서 기존 컴파일러에 연결, 새 DB 금지 |
| V02 공통 상태·조건 | assets/domain/narrative-condition.js conditionValue, eligible, narrativeFacts: seen, owned/present, no-alarm, guard-formed, cleared-level/회차/마을일/단계/인연/trigger. unknown은 not/any 내부도 fail closed. narrative-context.js detached projection. | 승인 가드와 실제 fact/metric 대조, 부족한 facility/별/실제 read 등은 기존 owner query를 먼저 사용. 실제 차이 증명 시만 기존 C01 어휘 확장, 신규 변수 원장 금지 |
| V03 재생/선택 | assets/domain/scene.js reduceScene: start/replay, advance/choose/skip/complete, active에 cursor/frames/choices/followups/continuation, sceneQuery에 active.frame/recordedChoice/nextId/past. legacy seen=시작, 선언적 seen=완료, history read/skipped/omitted 별개. | assets/storyview.js startScene/advance/resume는 sceneById/linesOf/cur.i에 의존. 실제 제품은 프레임별 명령이 아닌 종료 일괄 scene.finish. 대사별 저장 cursor/선택 UI 및 catalog 장면 렌더 없음. 없는 legacy ID는 missing 처리 후 skip 시도. 이 경로를 신규 콘텐츠에서 금지 |
| V04 조건/재열람/복귀 | N01 queue ready/recall vs deferred, start는 nextId, replay는 openPast, 선택 효과 N02, complete에서 sync-relationship/sync-village. | storyview.playWhere는 dueScenes(legacy) 선조회로 신규 catalog-only trigger를 놓칠 수 있고 renderPast/resume/replay 역시 legacy 조회만 사용. committed sceneNow를 사용. scene.finish 일괄 skip은 필수 선택에서 정지 결과를 제품에 노출하지 못함. 직접 owner command는 continuation이 outcome으로 반환되나 app/commands.js owner handler에서 keepRoute를 호출하지 않으므로 공통 A01 명령이 completion/skip과 route 기록을 같은 commit에 묶도록 검토. 단순 직접 호출 전환 금지 |
| V05 115판 및 회차 | scene.js whereValid card는 L<=60 및 legacy maxL/cyc를 검사; narrativeFacts max-cleared-level=maxL-1. | C1 115판과 구 60판 모델의 정합 결손. ST/BR10 owner가 실제 월드/local level/회차/카드/승리 및 엔딩을 확정해야 함. VN만 숫자 60→115 수정하지 않음. legacy/신규 같은 ID 충돌 검증(definition은 legacy 우선) |
| V06 인연/생활 | domain/relationship.js relationshipQuery/relationshipLines/relationshipEpisode, reduceRelationship tap-plaza(day)/answer-camp(day,id,index)/scene-points owner-only. br.js bondEpisode는 실제 소유·단계·lineOpen·storyGuard, expanded/fallback/original 조회. | main.js openCamp/answerCampNow는 notice 선택 및 답변, talkToVisitor는 단발 N02 명령, brActions.bondEpisode는 기존 원문만 조회. 공통 VN 화면에 연결하되 권위/정산은 유지. 실제 read 기록 요구가 있다면 기존 N01 history에 일치시키고 신규 보상 생성 금지 |
| V07 N03 및 알림 | N03 획득/정착/뉴스/결과 FIFO, A01 동일 transaction에서 owner event/receipt 합성. | 장면은 알림/해금의 시각 표현, 표시 성공과 정산 구분. 경보/안전 방문/실제 focus 계약 유지, 재생이 획득을 지급하지 않음 |
| V08 아트/기존 특수 표시 | storyview.js renderLine/renderBand/faceOf/scramble, sceneId→SCENE_ART 한 장, 타이핑/reduced motion. | 현재 얼굴/고정 삽화 중심. 배경/1~2인 스프라이트/화자 강조/프레임 CG/선택 모션 부족. 기존 지문·띠·회상·noise 표현 중 최신 승인 의미만 보존, 폐기 녹음 수집·해독 부활 금지 |
| V09 저장/정산 | app/owners.js N01 reduceScene→app.sceneSession; commands.js scene.enqueue/scene.finish/scene.route.ack; A01 CAS/receipt | 새 catalog 등록이 appIdentity(소유 catalog digest)에 미치는 영향 먼저 확인. 현재 개발 저장에 대한 명시적 정책/새 checkpoint 계약 검증; 무조건 초기화/구 제품 migration 추가 금지. 장면 완료 직후 route 재개·ack 실패·중복 정산 반례 |
 
기존 시험 squad/tests/ar-n01-n03/unit.mjs에는 F26~28, 선언적 choice/mandatory stop/followup/replay, stale/late/deferred/continuation 사례가 있음. squad/tests/ar-a01/{unit,product,reload,savefail,scene-route-fault-phase}.mjs 등 실제 계약 재사용. 본 PR에서 실행하지 않음. F26~28 총 16 ID의 상위 추적표는 AR-N01-N03-HANDOFF §6, 전체 247 ID는 총괄 단일 원장 사용. V01~09는 VN 설계 추적 라벨이지 별도 기능 SSOT가 아님.

### 1.1 제품 연결 계약 (P0)

- 기존 호출 진입점 story.playCard/first/after/ending, VD의 NPC/인연/모닥불은 안정 ID 및 기존 route로 호출. 새 전역 event bus·UI→UI 직접 호출·게임 상태 복제 금지. U01/A01이 foreground 및 복귀 권위. 전투 실행 중 새 VN을 띄우지 않고 이미 확정된 안전 경계에서 재생. 최초 마을 해금 전에는 hub 강제 금지.
- 발생 판단: 승인 trigger → A01 enqueue/reconcile → sceneNow.nextId → start → commit된 active.frame 렌더. legacy 사전 조회 제거 또는 기존 owner가 제공하는 정확한 read-only 통합 preflight로 대체. 빈 trigger의 route는 기존 호출 순서와 동등하게; 재열람은 query.past에 노출된 ID만. deferred만 남으면 정상 복귀.
- UI는 프레임별 커서/선택 명령을 보내고 성공 후 새 query로 그린다. sessionId, occurrenceId, cursor, cmdId 유지, retry 동일 명령, in-flight 동안 버튼 잠금. 타이핑 중 탭은 로컬 완성만. 마지막 줄 확인 뒤 complete; 마지막 줄 advance 성공/complete 실패는 cursor==length의 완료 재시도 화면으로 복원.
- skip은 기존 N01의 미응답 선택 앞에 정지, 선택을 자동 고르지 않음. 과거 선택은 표시 후 진행만(선택 변경/점수/후속 지급 없음). skip/complete가 반환한 continuation은 A01 route와 같은 commit에 저장. legacy scene.finish는 전환 기간 해당 legacy 범위만; 신규 choice 장면에 사용 금지. 기존 owner 포트/명령 조합으로 구현하고 route 보존에 필요한 최소 A01 보완은 공통 owner 승인 후.
- 읽기 전용 인연/일상 장면은 N02 query로 자격 확인 후 같은 표현 renderer에 정규화. UI가 N01 seen/인연 점수 임의 기록하지 않는다. 승인 원고상 actualReadRequired/후속 가드가 있는 장면은 N01의 기존 occurrence/history 경로로 매핑 검토. 단순 읽기 장면에 신규 저장 필드 추가하지 않음; 재개가 필수인 장면은 N01 권위 경로 사용. 모닥불은 표시된 N02 campToken(day,id,index) 그대로 제출; 다시 조회해 다른 질문에 답하지 않음. 결과를 commit 후 표시하고 이중 제출 금지. 필요한 경우 답변 성공 직후 reload에서 기존 receipt/outcome으로 안전 복귀할 수 있는지 VN-03A 검증(신규 영구 필드 전제하지 않음).
- public gate는 현재 자격/승인 원고의 공개 순서를 먼저 확인하고 이미지도 같은 가드 안에서 로드. 소유/현장/방문/선행 열람과 필수 메인/서비스 해금을 독립. 현재 상태와 모순되는 필수 대사는 승인 compactFallback/중립 지문, 미승인 콘텐츠는 HOLD. locked 목록에 제목·썸네일·CG 노출 금지.
- 오류 시 사용자에게 재시도/안전 복귀를 보여주되 필수 장면을 자동 완료하지 않음. art 실패는 텍스트로 진행(승인된 필수 CG/시각 의미 부족은 출시 HOLD). 상태 commit 실패는 커서/route/보상 변화 없음. 화면 진입/복귀/명령 성공 때 query 갱신.

## 2. VN-02 실제 화면 설계 (모바일 세로)

기존 스토리 UI를 교체/확장하되 동일 앱 shell과 safe-area. 360×640은 논리 디자인 시안(아트 파일 크기 확정 아님). 390×844, 360×640, 가로/넓은 화면 및 큰 글자에서도 내용 잘림/중첩 없어야 한다. UI 버튼은 배경/CG에 그려 넣지 않는다.

```
A. 일반 대화 (1인 중심)    B. 두 사람 대화
┌────────────────┐      ┌────────────────┐
│ 장소/장면   건너뛰기 │      │ 장소/장면   건너뛰기 │
│                │      │                │
│     배경       │      │  배경          │
│     인물       │      │ [화자] [상대]   │
│    (중앙)      │      │ 강조    약화    │
│                │      │                │
│ 화자           │      │ 화자           │
│ 대사 / 지문     │      │ 대사 / 지문     │
│         다음 ▶ │      │         다음 ▶ │
└────────────────┘      └────────────────┘

C. 인연/모닥불 선택         D. 중요 CG
┌────────────────┐      ┌────────────────┐
│ 인연/모닥불     건너뛰기 │      │ 장소/장면   건너뛰기 │
│     배경 + 인물 │      │                │
│     질문       │      │    전용 CG      │
│ ┌────────────┐ │      │   (인물 합성 X)  │
│ │ 선택 A      │ │      │                │
│ │ 선택 B      │ │      │ 화자 또는 지문  │
│ └────────────┘ │      │ 본문   다음 ▶  │
└────────────────┘      └────────────────┘
```

두 모드: **sprite** = 배경+0~2 슬롯(0은 지문/풍경), **CG** = 일러스트가 인물 합성을 대체. 선택지·인연·회상은 별도 화면 엔진이 아니라 공통 dialogue UI 변형. 획득/명부/보상 띠는 기존 band 표현을 호환 모드로 유지(정산하지 않음). 3인 이상 필수 아트는 CG/발화자 교대, 3번째 슬롯은 pilot에서 제외. 배경은 장소/시간대(낮/밤)는 승인 artKey 참조만; 전투 중인 canvas 복제나 마을 실시간 렌더 의존 금지.

| 항목 | 기본 계약 |
|---|---|
| 캐릭터 | 한 명은 중앙, 두 명은 좌우 앵커·동일 기준 높이. 발화자 밝기/이름·테두리, 상대는 약한 명도 저하(색만으로 구별 금지). 다른 인물 발화에 따른 좌우 이동 금지. 지휘관/미공개 인물은 이름 또는 익명 지문만, 얼굴 신규 노출 금지 |
| 대화 | 하단 안전영역 위에 이름/지문/대사. 한 프레임은 기존 who/text. 긴 한국어 줄은 자동 줄바꿈, 필요한 경우 박스 스크롤/확장(원고 임의 축약 금지). 선택 버튼은 별도 영역, 44 CSS px 이상 터치 목표, 복수 줄 가독. Enter/Space 진행, Escape 스킵 요청, 선택 중 일반 탭 진행 금지 |
| 전환 | P0 즉시/정적, P1 짧은 페이드(예: 150~200ms pilot), reduced motion 즉시. 화자 변경/타이핑에 이미지 재디코드 금지. CG 전환 시 기존 sprite 숨김, fallback에 중복 인물 금지 |
| 연출 | 회상/녹음 잡음·지문은 기존 승인 의미만. 효과음/BGM은 U03 공통 설정을 존중; P1 모션은 한 명 우선, 무한 loop 방치 금지. 선택·필수 문장·대사 타이밍을 애니메이션 완료에 종속하지 않음 |
| 조작/복귀 | 스킵은 현 장면 단위, 필수 선택에 정지. 지난 이야기에서 기록된 선택 표시만. 대화 재개 시 commit된 동일 frame/선택, 종료 후 원래 route. 브라우저 back/visibility/resize 시 권위 상태 변경 없이 재구성 |
 
### 서사를 닫고 전투로 직행할 때

- 첫 프롤로그 또는 출격 직전 장면의 완료·스킵이 기존 저장 경로를 마치고 전투로 직행할 때만, 새 전투 화면을 280ms 어두운 페이드로 밝힌다. 추가 화면·탭이나 시뮬레이션 지연은 없다. 동작 줄이기, 저사양, 배경 탭, 저장 전투 이어하기, 중간에 편성·합류 카드가 열리는 기존 경로는 그대로다.
- [본편 엔트리 `beginOwned`](../../assets/main.js) · [320/390px 실제 첫 출격·복원 시험](../../dev/vn/battle-handoff-smoke.py)

### 2.1 최소 시각 정보 확장 제안 (승인 후보)

기존 frame의 who/text/options 및 scene metadata/condition은 그대로. 시각적 정보만 기존 C01 frame에 optional **완전한 시각 snapshot** 한 묶음으로 추가할 것을 권장한다(이름 예: visual; 실제 필드/validator는 VN-03A owner 검토 뒤 확정). 장면 기본값 + 프레임 override를 authoring 도구에서 정규화해 각 런타임 프레임에 완전 snapshot을 넣는 방식; UI가 앞 줄을 재실행해야 복원되는 명령 스크립트 금지. snapshot이 없으면 legacy 표시 호환.

- background: 기존 manifest의 background artKey 또는 중립 fallback.
- actors: 최대 2개, 안정 subject ID + portrait/sprite artKey + slot(center/left/right). 명시적으로 빈 배열이면 숨김. 표정/포즈/복장은 승인 artKey 파생본으로 표현; who와 subject ID 매핑은 공통 기존 roster/화자 정보 사용. 임의 자유 좌표, CSS/URL, 스크립트 금지.
- cg: 기존 cg artKey, sprite 모드와 배타적으로 표시. CG 실패 시 승인된 대체 snapshot 또는 텍스트. 미공개/미승인 key는 fallback.
- motion: 선택적 승인 Animated WebP artKey 및 해당 정적 asset 참조. 기본 P0 없음. P1에도 동시에 1개, 시각 정보만, 선택/조건 효과 금지. 텍스트 없는 별도 타임라인/스케줄러 불필요.
- schema는 enum, 최대 길이, stable ID, namespace/asset kind, slot 중복, CG/sprite 배타성, 실제 ART-DELIVERY binding 검증을 포함. 기존 catalog refs 또는 생성 검증에서 가능한 것을 재사용. assetKey를 별도 registry SSOT로 복제 금지. snapshot은 active.frames에 이미 포함되는 기존 저장 계약 이용, 신규 영구 상태 없음. 저장 용량 및 catalog identity 영향 실측.
- 대안: 별도 cue 엔진/스크립트는 과도(저장·테스트·동기화 비용). 프레임마다 pose를 조작하는 방식 대신 단순 snapshot을 택한다. 장면 전체 한 장만 지정하는 방식은 2인·CG 교대 표현이 어려워 비추천.

## 3. VN-04 콘텐츠 적용 계약

소유 원문: lore/SCENARIO.md, work/base-remaster/cast/*.md 및 BR4-CONTENT-PROGRESSION / BR4-CONTENT-SOURCE-OF-TRUTH / NARRATIVE-INDEX. BR4-SCENE-MANIFEST.json(485 rows) + BR-N3-SCENE-INVENTORY.json(121 rows)은 606 편집 인벤토리이며 모든 행이 승인·실행 장면이라는 뜻 아님. 55 인연(11명×5)의 승인 본문/순번/기존 효과/가드 보존. source blob, sceneID, sourceLine, approved/effectiveCondition, 기존 ID, trigger, 공개/현장, 기존 fallback, skip/replay, artKey 및 실행 증거를 변환/검증 산출물에서 연결. 별도 수작업 원고/변수 DB 금지. 생성 색인 직접 편집 금지. 제품은 승인 MD에서 사전 변환된 데이터만 소비(브라우저에서 MD 파싱/eval 금지). 원고 변환기가 승인 여부를 추측하지 않음.

| 월드 / 내부 판 | 누적 위치(산술 참고; 런타임 ID 아님) | 대표 장면/앵커 예시 (SCENARIO 원문 우선) | 연출 |
|---|---:|---|---|
| P01 모래 고개 15 | 1~15 | L5 구조/뭉치, L10 보리 발견, L15 최초 마을 | 1인/2인, 시작/귀환 CG |
| P02 눈보라 기지 20 | 16~35 | L5 이후 방어 경험, L10 나비, L15 방울, 별50 보리 조건 독립 | 기지 배경/교대 대화 |
| P03 무너진 도시 20 | 36~55 | L5 발견/구조, L10 쪽지 지급, L15 행정부, L20 복구·감시탑 접근 | 도시 전후 배경, 경위서 |
| P04 버섯 숲 20 | 56~75 | L5 이슬 발견, L10 지급/정착, L20 추모 관련 | 숲/추모, 공개 가드 |
| P05 용암 협곡 20 | 76~95 | L5 영차, L10 작업장, L15 공병조, L20 정상화·야간 변화 | 작업장/공구·야간, CG 후보 |
| P06 놀이공원 20 | 96~115 | 동료 동행, 곰곰이, 빈 탈, 승리 잔치, 으뜸 NPC 첫 방문 | 빈 탈/공동 식사 CG 우선 |

이 표는 콘텐츠 매핑 범위이지 신규 해금 규칙/정확한 프레임 위치 승인 아님. 별도 pre/post trigger, 최초 승리/재도전, 실패, 조건 충족 뒤 안전 방문을 확인한다. 월드/회차/레벨 ID 및 승리 milestone의 실제 매핑은 ST-04/06·BR10 승인 없이는 제품 연결 HOLD. 115판 모두에 서사를 강제하지 않으며 승인 원문의 사건 사이 전투 집중 5~10분을 보존. 재도전/무한/방어에서 메인 지급 반복 금지. C2 상세/정확 앵커와 승인되지 않은 후보는 런타임 catalog에서 제외(으뜸/딸깍은 실제 소유 등 승인 가드, 딸깍 C1 미등장).

55 인연은 모두 데이터 정합 시험, 대표 화면은 1~5 단계·선행 읽기·실제 소유·공개 제한·파견/현장·스킵과 읽음 차이 검증. 소유하지 않은 NPC의 서비스/필수 메인 접근과 인연 자격은 별개. 일상 25 기본 및 57 재배치 인벤토리는 모두 강제 노출이 아님; 기존 승인 배치/빈도/late 규칙을 사용. 짧은 일반 인사는 VD 말풍선 유지, 긴 선택 장면/인연/모닥불/공동은 VN. 한 방문에 연속 선택 장면 강제 금지; 안전하지 않으면 기존 경보 우선·defer/recall/omit, 진행 해금은 유지. 정착 확인은 N03 및 실제 focus 계약 준수. 실제 자격 판단에서 '보유=정착=서비스=공개' 합치지 않음.

## 4. U02-N 요구사항 — 사용자 확정 제작 해상도 + PILOT 성능 규격, #390 및 U02-C와 정합

**2026-12-14 사용자 확정:** 투명 원화(스프라이트용) 1024×1536, Animated WebP 360×640 수준을 현 생성형 AI 제작의 실질적 상한으로 사용한다. VN용 1440×2560 등 추가 고해상도 제작/강제 업스케일은 하지 않는다. 기존 원본을 보존하며 화면은 논리 360×640과 별개로 기기 해상도에서 직접 렌더링한다. 생성 원본 및 파생본의 비율을 유지하고 정적↔모션 전환 시 동일 구도/앵커를 맞춘다. 두 규격의 종횡비가 다르므로 강제 stretch 금지. 정적 배경/CG도 생성형 AI의 실질 제작 한계인 약 1500×1000(가로) 또는 1000×1500(세로), 즉 약 150~160만 픽셀의 정적 원본 제작 예산으로 인수한다. 사용자 확인 사례 1672×949(약 159만 픽셀)도 허용하며 장변 1536px을 강제 상한으로 삼지 않는다. 실제 종횡비는 장면에 맞춘다. 기존 고해상도 원본은 재제작/강제 축소하지 않고 보존한다.

ART-DELIVERY 기준 정적 집계: 전체 demands 137 (cg 53, portrait 12, sprite 48, background 11, 기타 13). 전체 137은 VN 전용 수가 아님. cg 53 역시 인연 후보/C2 HOLD/전투 등 섞인 요구이며 신규 제작량 아님. P01 시작 CG와 뭉치 기본 portrait는 READY 기록, P01~04 나머지 CG 일부 REQUESTED/HOLD, P06 빈 탈/잔치 REQUESTED, P05 CG 후보는 현 manifest와 대조 후 아트 총괄에 필요한 슬롯 요청. background 11 중 일부는 전투/terrain용; 협곡과 마을 내부 장소 등 부족 후보를 승인 장면별 재사용 검토. 이 조사에서 파일 픽셀/실제 디코딩/실제 제품 연결은 검증하지 않음. READY도 제품 binding/공개/실제 표시 검증 별도. C2 및 인연 HOLD를 일괄 제작/READY 승격 금지.

### 아트 디렉팅 인계 — 2026-12-14 초기 방향 (2026-12-15 갱신)

**2026-12-15 최신 사용자 확정:** 아래 초기 방향 중 ‘신규 배경 원화 9:16 우선’과 ‘VN 인물 전용 상체 원화 우선’은 [현재 VN 아트 인계 기준](VN-ASSET-HANDOFF.md)으로 대체한다. 9:16은 화면 규격, 배경 원화 기본은 16:9 지역 키이미지와 장면별 화면 크롭, 캐릭터 대화는 1인·2인 모두 채택된 투명 전신 원화를 발끝까지 표시한다. 합류·편성의 전신 표시와 모션 규격, 원본 보존·미승인 비공개 원칙은 그대로다.

- VN 배경/전용 CG 및 화면 전체를 채우는 신규 원화는 모바일 세로 9:16 구도를 기본으로 제작. 약 150~160만 픽셀 범위의 예시 936×1664(정확한 9:16, 약 156만 픽셀). 생성기가 지원하는 인접 종횡비/해상도 허용; 강제 리사이징·업스케일 금지.
- 캐릭터 투명 원화는 기존 1024×1536 기준 유지. 투명 스프라이트 자체를 9:16으로 강제하지 않고 VN 9:16 화면의 1/2인 배치와 하단 대사창을 고려한 구도/앵커 검수. Animated WebP 360×640 수준 유지.
- 배경/CG 제작 시 상단 안전영역·하단 대사창(약 하단 25~30%, 시안)을 고려하여 얼굴·핵심 소품/사건을 가리지 않도록 구성. UI 문자/버튼은 원화에 포함하지 않는다.
- 채택된 가로 원본은 보존/재사용 우선. 가로 구도가 필요한 특별 CG, 마을의 확장형 공간(VD), 전투 배경·개별 스프라이트(BT) 등은 각 트랙 규격을 따르며 모든 에셋에 9:16을 일괄 강제하지 않는다. 기존 채택 원화의 재생성 의무 없음.
- 아트 총괄 인수 요청: 위 방향을 신규 VN 원화 제작 지시/검수에 적용하고 ART-PIPELINE/ART-DELIVERY 및 공통 U02 규격과 정합화. 본 VN PR은 타 소유 정본을 직접 수정하거나 READY/양산 승인을 선언하지 않는다.

| 자산 | 제안 규격 (실측 전) | 요구/검수 |
|---|---|---|
| 배경 | 논리 360×640 세로 표시, 16:9 지역 키이미지 원본 기본, 약 150~160만 픽셀 | 승인된 원화에서 장면별 위치를 잡아 비율을 유지한 채 화면 크롭. 낮/밤 기존 아트 재사용 우선. 원본 덮어쓰기·왜곡 금지 |
| 캐릭터 | 투명 원화 1024×1536 (사용자 확정), alpha WebP 제품 파생; 1인/2인 공통, 유효 표시 높이 논리 약 350~440px. 필요 시 축소만, 고해상도 기기에서는 원화 범위의 파생본 직접 표시 | 원본 aspect 유지, 투명 여백/발·허리 기준점, 얼굴·손 잘림 방지, 외곽선/halo/반투명 잔상, 두 인물 키 차이 원화 존중. 실제 slot 폭은 2인 pilot 확정. 마을 SD/전투 규격과 별도 |
| CG | 신규 원본 9:16 우선, 약 150~160만 픽셀(예: 936×1664); 특별 가로 CG 예외, 원본 종횡비 유지 + contain/승인 crop | 전용 일러스트, 얼굴/서사 핵심 영역 보호, 지문/대사 UI 오버레이. 정적 fallback. P06 빈 탈/잔치 우선, 필수 CG 여부 원본/manifest 승인 확인 |
| 모션 | 승인 Animated WebP 360×640 수준 (사용자 확정) + 동일 pose/구도의 정적 WebP | 원본 master 유지, 제품 파생만. AGENTS 승인 animated-webp-cleaner 후처리/프레임·시간·loop 계약, 허공 저알파 잔상 검사. 무한 반복/메모리 압박/화면 이탈시 정지·정적 대체. 저사양/reduced motion는 기본 정적 |
 
초기 파일 예산 후보(목표, 강제 용량 규칙 아님): 정적 배경 150~350KB, 인물 각 100~250KB, CG 200~500KB, motion 0.5~2MB; quality 기준 우선. 대표 2인 장면(1000×1500 배경 + 2×1024×1536 인물) RGBA 단일 프레임 계산 약 17.7 MiB; 실제 브라우저는 디코드/복제/애니 프레임 수 등에 따라 훨씬 커질 수 있으므로 총량 보장 아님. 현재+다음 장면의 필요한 승인 자산만 lazy load/preload(최대 1 다음 프레임 세트 후보); 뒤/미공개/C2를 전부 선로딩하지 않는다. 캐시 버전/오프라인은 U02-C/P03 소유, 앱 shell과 승인 필수 텍스트·정적 fallback은 오프라인에서도 작동. 로드 실패·지연 시 텍스트는 즉시 보여주고 이전 장면 이미지 잔류 방지(generation token). 동시 모션 1개; VN 이탈/visibility hidden 시 해제. 전투 draw/tick과 동시 측정 필요 없도록 정상 전환에서 전투 정지 확인.

실측 계획: 360×640/390×844 실제 Chromium, Android 실기 + 저사양/큰 글자/reduced motion; cold/warm, offline, 1인/2인/CG/모션, 20장면 연속 왕복, 이미지 실패/지연. p50/95 프레임 전환(텍스트 표시, art decoded), long task/메모리 추세·화면 이탈 후 잔류, input→표시 지연, 화면/접근성 스크린샷. 초기 목표: 텍스트 및 버튼 반응 100ms 이내(저장 commit 시간 별도 기록), warm 정적 전환 p95 250ms 이하, cold asset 지연에도 대사 진행 가능; 실측 후 총괄과 LOCK. 강제 preloading/애니 정지로 gameplay state 변경 금지. P1 모션 미달은 정적 fallback으로 제한, P0 정적 가독/필수 시각 표현·오프라인 실패는 HOLD.

## 4.1 사용자 검수용 VN 플레이어 (2026-12-14 사용자 요청)

VN-03A/B의 첫 대표 슬라이스에 **실제 공통 VN 재생기**를 호출하는 독립 미리보기 진입점을 제공한다. VN-04 전체 원고 이관 전 사용자가 스마트폰에서 직접 플레이해 구도/화질/대사/선택 조작을 확인할 수 있어야 한다. 별도 renderer나 제품 상태를 복제하는 mock으로 완료 처리하지 않는다.

- 대표 선택 목록: 1인 대화, 2인 화자 교대, 지문/CG 전환, 모닥불 또는 선언적 선택지, 정적↔Animated WebP, 스킵/재개/재열람. 기존 승인 원고/에셋만 사용하고 누락 시 명시적 fixture 또는 정적 대체(승인 원고가 아님을 표시).
- 개발 전용 격리 상태/테스트 namespace 및 명령 포트를 사용한다. 실제 제품 localStorage/IDB/보상/인연/해금/telemetry/진행에는 읽기·쓰기 영향 없음. 해금 우회는 격리 fixture에서만 허용하며 미승인 C2 또는 공개 제한 원고·에셋을 배포하지 않는다. 실제 제품의 공개 가드는 유지한다.
- 실제 renderer의 9:16 구성, 투명 원화 1024×1536, 모션 360×640, 정적 fallback을 비교할 수 있도록 표시. debug UI는 검수 모드에만 존재. 스마트폰에서 링크 또는 검증 가능한 실행 경로 제공, exact HEAD·에셋 출처 및 실제 Chromium 화면 증거 첨부. 링크 미배포 시 접근 가능 경로와 미검증 사유 명시.
- 검수 페이지는 별도 제품/서사 엔진이 아니며 VN-03의 일부. 사용자 검수 의견은 기존 P0/P1 범위에서 반영. 정식 출시 전 개발용 진입점 제거 또는 배포 제외. 실제 제품 경로 및 저장·정산 독립검증은 VN-05에서 별도로 실시한다.

## 5. 구현·독립 검증 패키지

| 패키지 | 산출물 및 요구 추적 | 완료 증거 |
|---|---|---|
| VN-03A | 제품 대표 경로 검증 · 일부 HOLD | C1 L36 C01→N01/A01 프레임 소비·커서 복원·스킵·재열람. 영향 없는 표시 데이터만 등록. 효과 있는 제품 선택지는 승인 계약/별도 시험 필요. |
| VN-03B | 공통 재생기 및 미리보기 검증 · 납품 별도 | 모바일·가로, 1인/2인·선택·CG·자동 모션·실패 시 정적 fallback. [개발 미리보기](../../dev/vn/README.md), 신규 제품 아트 승격 없음. |
| VN-04A | C1 메인 흐름 L115까지 연결 · 일부 HOLD | [115판 배치판](VN-C1-IMPLEMENTATION-MAP.md). 기존 지급·엔딩 계약. 후보·C2·미결 해금은 출시 안 함. |
| VN-04B | 기존 인연·모닥불 제품 연결 · 확대 원고 HOLD | 공개된 기존 인연만 읽기 전용, 기존 모닥불 2지선다는 N02에서 한 번 확정. cast 55개는 Reference only/Excluded. 확대 인연·일상/공동 및 실제 승인 아트 별도. |
| VN-05 | C1 공통 표시에 연결, 자체검증 · 독립/출시 HOLD | C1 일반 장면·엔딩은 공통 VN 사용. 녹음·보상 띠·C2 화면 분리. 신규 설치와 동일 origin 이전 셸→후보 SW 갱신·오프라인 재개 확인. 기기 실측·승인 콘텐츠 전체·독립 검증은 미완. |

필수 반례: (1) 최초 출격→필수 장면→전투→승리 commit→후속 VN→hub, 최초 마을 전 hub 진입 금지 (2) 전투 정산 직후 reload/종료, route ack 실패 후 재시도 (3) cursor 이동/선택 commit 직전·직후 reload/저장 실패, 선택 앞 skip/재열람 및 중복 클릭 (4) 선언적 장면만 존재, legacy 동일 ID 충돌, 누락 asset, deferred-only/new trigger/recall (5) 캠프 stale day/index/파견/경보 동시, 읽지 않은 인연/미공개 CG, C2·미소유 딸깍/으뜸 노출 금지 (6) read vs skipped vs omitted, 필수 서비스 지급 불변, 과거 선택으로 점수·보상 재지급 금지 (7) 20회 왕복/모션/오프라인/낮은 메모리·실기. 요구별 승인 앵커→심벌→실행 명령/증거→판정 기록, 전체 AR 게이트는 총괄 유지. 관련 필수 미검증 HOLD.

## 6. 사용자 결정 요청 (추천안)

| ID | 추천 | 대안/비용 |
|---|---|---|
| D1 | 1인 기본 + 2인 대화, 중요 CG만 전용 화면. 배경 및 스프라이트 공유 | 3인 고정/다중 장면 타임라인은 작은 화면과 자산 비용 때문에 P2 |
| D2 | 프레임별 정적 visual snapshot, 기존 C01/N01/A01 포트 최소 확장 | 장면 고정 이미지 방식은 저비용이나 화자/CG 교대 부족; 별도 스크립트 엔진은 불필요 |
| D3 | 정적 P0 우선; Animated WebP는 대표 인물/인연의 P1, 동시 1개 | 전원 상시 모션은 디코드/제작/배터리 부담, 미달 시 정적 |
| D4 | 55 인연 모두 재생 가능하게 하되 CG는 기존 승인 demand 우선, C1 시작/종료 및 P06 중요 장면부터 | 55개 신규 CG 일괄 제작은 일정·예산 과다. 필수 CG 및 기존 REQUESTED/HOLD 변경은 아트·서사 owner 승인 |

본 설계는 확정 사용자 방향의 세부 추천, 추가 승인 전 구현/아트 양산 금지. 투명 원화 1024×1536 및 Animated WebP 360×640 수준은 사용자 확정 제작 기준; 정적 배경/CG는 약 150~160만 픽셀 수준(종횡비 유연, 1672×949 포함)으로 인수. #390 수치 및 성능 예산은 PILOT. 본 PR은 코드 실행/브라우저/실기/아트 픽셀/원고 전수 변환/CI 수행 없음. 606 행의 모든 승인 상태, 55 개별 가드와 정확한 115판 제품 mapping은 VN-04 및 ST/BR10에서 증거화. 신규 공개 내용·대사·해금·점수·보상 변경 없음. 독립검증은 별도 세션에서 요구/소스/경계/과잉 확장 및 누락을 확인하고 사용자 승인 전 머지/구현 금지.


### VN-04A C1 원고 진행 (2026-12-14 KST)

[C1 115판 원고 제품 배치판](VN-C1-IMPLEMENTATION-MAP.md)에서 월드별 앵커와 준비/보류를 관리한다. L15 정착의 읽기·스킵 Chromium 재접속 확인 뒤, P02 방울의 승인 원문을 전역 L30 전후로 연결한 [BT 결합 후보](https://github.com/Ssuuks/Webpages/commit/ecf4a1d2c9a65de8c72eb7ab12cafcfc583d41bb)를 확인했다. BT 기반 미머지 상태에서도 배치판은 갱신하되 결합 코드는 main이나 #396 실행판에 먼저 내보내지 않았다.


### #398 기반 통합 (23:20 KST)

#398이 main `8d9470a`으로 머지되어 #396 Draft에 VN 실행 경계를 안전하게 합쳤다. 승인 P01와 P02 L20·L30, C1 배치판 및 기존 미리보기 포함. 머지 승인 대기 중. 로컬 결합 검수와 정확한 Draft HEAD CI를 분리한다. 다음 우선 작업은 첫 방어 뒤 안전 복귀·촌장과 L35 정본이다.


### 2026-12-14 야간 VN-03A/04B/05 검증 기록
- **VN-03A 진행:** 제품의 플레이 중 한 줄씩 실제 N01 커서로 A01에 저장한다. 저장 실패 시 표시 줄을 바꾸지 않으며, 세션 ID/커서 재전송은 중복 전진하지 않는다. 재접속 프레임은 확정된 N01 스냅샷을 소비한다. C01 선언적 제품 등록/선택지 전체는 아직 완료 아님.
- **VN-04B 1차:** 동료 상세에 기존 N02 에피소드 자격을 충족하는 인연만 공통 VN으로 읽는 입구를 연결. 잠긴 인연 숨김. 원문·인연 점수·재생 이력 비변경. 승인 11인 55개 원고 일괄 등록, 일상·모닥불/상태별 모션은 후속 검수.
- **VN-05 착수:** 390×844 Chromium에서 실제 IndexedDB 재접속·한 줄 복구·스킵 후 최초 출격 1회, 인연1 원문 표시와 인연5 숨김·영구 상태 무변경. Node A01/재접속/BT 51/51. 정확한 PR CI, 독립 검토, 전체 후반 월드 실제 모바일, 배포 오프라인·저사양 장시간은 별도.


- **VN-03A 제품 C01 1차:** 승인 C1-P03 EP0 출격 전 컷을 전역 L36 선언적 카탈로그 장면으로 가동했다. 기존 C01 검사, N01 발생/스냅샷/재개/기록 및 공통 VN 렌더러를 실제 제품에 연결했다. 이 파일은 표시 전용으로 선택이나 재화/포인트 효과를 허용하지 않아 현재 영구 소유자 카탈로그 저장 지문을 바꾸지 않는다(자동 시험 확인). 효과가 있는 서사 선택은 승인된 소유 계약에서 별도 연결. 원고 확대 55개는 cast placement가 모두 reference_only/excluded(11인 각 5개)인 상태로 확인되어 게시하지 않는다. 동료 상세에서는 기존 실제 자격을 충족하는 공개된 원문만 제공.

### VN-05 야간 자체 검수 범위
- 현재 Draft의 제품 코드: 로컬 A01/재접속/BT 52/52. 390×844 Chromium·IndexedDB: L36 C01 실제 카드/화면·복원·스킵, 첫 정착/성장 조건, 인연 읽기만으로 점수/이력 불변. 1~115 앞 판은 fixture이며 전수 직접 플레이 아님.
- 로컬 HTTPS·Service Worker와 390×844 Chromium: 캐시 164개 확인, reduced motion에서 네트워크 차단 뒤 프롤로그 같은 줄 복원과 첫 출격 1회. 설치판/Galaxy 실기는 미검증.
- 미리보기 390×844·360×640·844×390: N01 선택 전 스킵 정지, 읽기 전용 재열람, 1/2인 동일 인물 크기, CG, 저장 접근 0. 자동 모션, 가로에서 두 모션 리소스를 끊어도 정적 이미지로 대체. 이는 독립 외부 리뷰나 제품 내 보상이 있는 선택지 PASS가 아니다.
- CI 초기 실패 원인은 C01 데이터 모듈의 역방향 BT import. 지역 번호를 상위 앱에서 주입하도록 수정(카탈로그 의존권 완화 없음). 최신 exact HEAD CI 확인 필요.

- **VN-04B 기존 제품 모닥불 선택:** 기존 N02의 질문·두 응답·점수/선행 조건을 바꾸지 않고 공통 VN에 표시한다. 선택 명령에 보여 준 날짜·동료·질문 순번을 고정하고 중복 클릭/낡은 질문을 거부한다. 390×844 Chromium에서 ‘나중에’로 상태가 바뀌지 않고, 실제 답 1회 후 새로고침에도 인연 상태가 유지되는 것을 확인했다. C01의 새 선택 효과/55개 확대 원고와 별개다.

### VN-05 출시 전 남은 확인

- C1 일반 장면은 id·저장·정산 변경 없이 공통 재생기에서 표시한다. 기존 아트는 재사용하고, 별도 승인 이미지가 없는 장면은 지문과 대사로 진행한다. 녹음 잡음과 보상 띠의 화면 경로는 바꾸지 않는다.
- `sw.js`의 제품 버전은 최신 main 통합 뒤 머지 직전에 동기화한다. #398 캐시만 설치한 같은 origin에서 기존 HTTP 캐시와 신규 ESM 혼합으로 프롤로그가 부팅하지 않는 것을 재현했다. SW 설치 시 셸 재수신·완료 후 활성화, 요청 시 셸만 HTTP 재검증한다. 파일 한 개 실패에서 직전 셸 보존, 정상 재시도·오프라인 복귀 확인. 이전 버전 저장을 만들거나 이관하지 않았다.
- 개발 미리보기는 루프백 실행으로 제한했고 제품 SW는 해당 경로를 캐싱하지 않는다. 공개 origin에서 fixture 미로딩을 Chromium으로 확인했다. 최종 릴리스 경로에서 디렉터리를 물리적으로 제거하는지 여부는 실제 패키징 뒤 별도 확인한다.
- 출시 조건: 승인된 전체 원고 범위·미공개 조건 확정, 모바일 실기, 적용 범위 독립검증과 최종 exact-head CI. 기존 엔진 검증에 통과한 항목으로 이 게이트를 대체하지 않는다.

### 제품 완성 이어받기 (2026-12-15 KST)

- 기준 main `209c7ed` (#404)과 #396의 두 부모를 보존해 통합했다. BT 해상도, 드래그, 보스 컷인, 무기 단계, 결과 UI는 main 것을 유지한다. 일반 결과의 메뉴는 즉시 이동하고, L15 첫 마을 진입만 승인된 새벽 장면을 연결한다.
- 합류 안내는 큰 인물 화면, 이름·짧은 기존 소개, 자세히 보기와 확인만 사용한다. 자세히 보기는 숙소의 능력 표시 컴포넌트를 쓰되 편성·강화 명령은 제공하지 않는다. 소유는 기존 정산에서 확정하고, 확인은 N03 알림만 저장한다. 메뉴에서 이탈한 미확인 안내는 다음 출격에 읽되 확인 뒤에는 재표시하지 않는다.
- Main에 있는 이슬·영차의 WebP는 이번 검수의 임시 기존 에셋, 다른 동료는 기존 Clean 원화로 표시한다. 모션 실패·저모션에서는 정적, 이미지 네트워크 실패에서는 기존 제품 초상. 원화 및 모션 파일·비율·픽셀은 변경하지 않았다. 해당 두 모션 manifest에 명시된 하단 제외 수치가 없어 별도 자르지 않았다. 소스와 생성/가공 기록은 각 캐릭터 manifest에 유지하며 이번 적용은 ART-DELIVERY READY 승격이 아니다.
- 폰 검수는 소유자 전용 별도 사이트에서 실제 공통 재생기와 공개 안전 검수용 예문을 사용한다. 제품 원고, 게임 저장, 권위 명령, 배포 번들과 분리. 합류 예시는 버튼과 아트 확인용이며 실제 제품 확인은 #396 실행 경로에서 한다.

- 당시 결정은 합류·편성에서 전신 표시로 유지한다. VN 대화도 12/15 사용자 최종 확인에 따라 원본 전신을 온전히 표시하며 전용 상체는 만들지 않는다. [최신 아트 인계 기준](VN-ASSET-HANDOFF.md).

### 합류 화면과 모션 창 (12/15 검수 기준)

- [본인 전용 합류 검수판](https://number-squad-vn-review.adroitstingray128.chatgpt.site/join-check/)의 상단 제목·중앙 전신·하단 이름/한 줄 소개·상세/확인 구도. 승인 정적 전신은 화면 중앙에 발끝까지 표시한다.
- 제품 승인된 Animated WebP가 있을 때에만 공통 배경 위의 작은 재생창으로 표시한다. 원래 비율·해상도 보존, 원본 1:1을 넘어 늘리지 않는다. 저동작·저사양·미승인·로드 실패는 프레임 없는 전신 정적으로 복귀. GIF 파일 규격을 UI 전체의 논리 해상도로 쓰지 않는다.
- 배경과 문장은 본문/캐릭터 위에 구워 넣지 않는 독립 아트 레이어. 합류는 정식 풀 헤일로 사용처지만 현재 등록본은 디자인 원본이라 제품용 알파·축소 검수와 별도 등록을 거친다. 제공된 배경 원본은 본인 전용 검수판에서만 사용한다. 실제 역할·소개만 쓰며 예시 별 등급·가짜 캐릭터 설정은 옮기지 않는다.
