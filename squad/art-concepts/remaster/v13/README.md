# Phase 1 — 리마스터 후보 v01

사용자 승인: 귀여운 SD 좀비 감각, 기존 마을/전투 디자인 일체화. 이 묶음은 원본과 축소 시험이며 실제 게임 적용/채택/성능 검증 완료가 아니다.

## 후보
- soldier: 기존 12×12 + 외곽선, 6장 원본. 파란 헬멧/후면/장비, 총구 앵커 미검증.
- sq10: 이번에 새로 제작한 분대장 6장 원본. 금색 계급/망토. 셀 내 위치 편차 보정 필요.
- hero_mungchi: 기존 16×20 + 외곽선, 15장 원본. 군모/귤빛 머리/확성기. 외형은 참고 SD 계승, 세부 스킬/눈깜빡임/발 위치 검수 필요.
- grunt: 사용자가 승인한 귀여운 좀비 6장 원본. 기존 코드 12×13 + 외곽선. 전투 의미색(기존 녹색 피부/보라 옷) 확인 및 조정 필요.

각 폴더: source(생성 원본), clean-grid(알파 128 컷 후 공통 셀/중앙 하단 정렬), size-test(기존 외곽선 포함 표시 크기 시험). `manifest.json`은 크기/프레임 순서 목표와 bbox를 기록. `size-test-contact-sheet.png`는 확대 및 2배 픽셀 표시 비교. 이미 외곽선이 있는 그림이라 게임 굽기에서 이중 외곽을 피해야 한다. 색상 양자화, 기존 격자·실루엣/발/총구 앵커·LOD·alts 검증 및 팔레트 변환은 후속 작업. 실제 애니메이션 프레임 순서와 타이밍은 아직 검증하지 않았다. 축소 시 병사 몸통/좀비 팔 등 외형이 원래 폭과 달라질 수 있으므로 그대로 런타임에 투입 금지.

## 참고만
reference-only의 측면 좀비들은 정면 전투 시트가 아니므로 미채택. 원래 덜 귀여운 좀비는 사용자 요청으로 대체. 이번에 반복 생성된 종합 보드는 독립 에셋이 아니며 뭉치 디자인과 전투 방향도 맞지 않아 패키지에서 제외했다. 그림 속 완료 표시를 실제 완료로 취급하지 않는다.

## 다음 작업
중장갑병 sq100, 전차 sq1000, 정면 runner(주황색 복장), spit(보라 피부와 발광 배, 5장), brute(넓은 몸체, 4장), 모래 고개 원경/중경/소품 및 도로, 전투 합성. 기존 시안/코드/가독성 계약 유지. GitHub 미등록. 코드/PLAN/기존 파일 변경 없음.

## 해상도 시험 추가
`density-comparison.png`는 동일 CSS 표시 크기를 가정한 기존 논리 픽셀과 2배 논리 밀도의 정적 비교. 2배 시트도 포함한다. 원본 디테일이 현 규격에선 크게 손실되어 단순 축소본은 교체 채택을 보류한다. 기존 해상도 맞춤 수동 픽셀 정제와 제한적 해상도 상향을 실제 엔진에서 비교할 근거로만 활용. 성능/기하/충돌 호환 미검증.

## v02 update
Nine distinct combat families have independent source sheets: soldier, sq10 (two alternatives), sq100, sq1000, hero_mungchi, grunt, runner, spit, brute. All are candidates only. New sheets use alpha threshold and largest connected component per cell; no palette quantization, muzzle/anchor contract verification or runtime integration. Spit 6 source frames mapped provisionally to 5; brute first 4 retained and extra attack frames are in the source only. Runner dust/speed marks, spit projectile and tank proportions require revisions. The board extracts under regions/sand-pass are references, not independent background assets. Dedicated layers, seamless terrain, props and actual 390x844 battle comparison remain pending.

## v03 update
New image-generation output was a composite board containing fictitious completion/upload claims. Those claims are false and the full board is excluded. Cropped environment art only: far/mid/near concept panels, props reference, battle mockup, and five 16×16 mirrored repeat texture tests. These are actual cropped/processed images, not independently authored transparent parallax layers or game-tested terrain. The road sample must be checked against existing semantic-color and L* contracts; mirroring can create repetitive patterns. No new runtime assets are approved.

Nine props were cropped from concept artwork and edge-connected dark board background removed. These alpha candidates require manual edge cleanup, anchor, shading and size review. GitHub draft PR #87 contains only two 16-color indexed PNG derivatives and README; both blob hashes verified. Full package and originals not uploaded.

## v04 — Phase 2 start
- Added medic source, alpha-cleaned grid, 1x/2x size tests (candidate, not integrated).
- Added Sand Pass environment board and 17 rectangular crops for further processing. These are not independently authored seamless layers.
- Sniper/rocket/flame output failed facing/equipment/frame requirements and remains reference-only. Existing flame class throws a bottle, not a flamethrower. No new classes or characters approved.
- No new GitHub upload in this batch; PR #87 contains earlier indexed previews only. No game tests performed.

## v05 — Phase 2 sniper
- Added sniper 6-frame rear-facing original, alpha-cleaned grid, 14×14/28×28 density tests and extracted walk/idle GIF previews. Long rifle shrinks body at fixed cell size; compare muzzle and palette to current implementation before adoption.
- Rocket and flame still pending. Repeated composite boards rejected, not counted or included. No new characters or classes.
- All v04 assets retained. No runtime integration, performance testing, or new GitHub upload.

## v06 — Rocket and firebomb movement
- Added two six-pose rear-view movement originals, cleaned and palette-corrected candidate grids, 1x/2x size tests and movement GIFs. Helmet recoloring is approximate and preserves source separately.
- Added separate two-pose rocket aim/fire source and size tests. Not a seamless 8-frame sheet: helmet, launcher and equipment continuity need correction.
- Flame windup and release still absent; source movement poses need gait/idle mapping. Rejected another composite board. Four captive sheets and eight companions remain pending. No runtime tests or GitHub uploads.

## v07 — Captive medic
- Added front-facing captive_medic (wave left/right, sad), original and normalized 3-cell 1x/2x tests. Existing code captive() uses 12×13 pre-outline. Detached gesture accents removed via connected-component masking. Anchor, actual palette and game integration pending.
- Captive sniper/rocket/flame and flame attack poses remain incomplete. Rejected composite boards excluded; their progress indicators are not factual. No GitHub or runtime changes.

## v08 — Bori companion movement
- Added Bori rear movement/idle original, normalized grid, 1x/2x and walk GIF. Six source poses only, not the full 15-frame heroine contract. Existing village SD and code checked; pink twin-tails, white nurse cap and bag preserved. Remaining poses and exact frame mapping/anchors pending.
- Nabi attempts returned unrelated composite dashboards; rejected and not included. No runtime testing or GitHub changes.

## v09 — Nabi, Fox, Penguin rear masters
- Added one three-character transparent source, three separate cropped rear-pose masters and each 18×22/36×44 test. These are static pose candidates, not 15-frame completed sheets. Alpha threshold and connected-component cleaning applied, aspect ratio and foot baseline preserved.
- Village SD is the preferred design reference where code design differs. Nabi: tan coat vs older navy coat; Fox: tied brown hair and red gloves; Penguin: headset/fur coat, radio backpack still to reconcile. All require exact costume/anchor/frame verification.
- Cat, Sprite, Newt and Puppy attempts returned unrelated composite boards and animal-form designs; rejected and not included. Do not treat their fabricated progress indicators as factual. No game tests or GitHub changes.

## v10 — Cat rear master
- Added one human office-worker rear-pose original, cropped alpha-cleaned master and 18×22/36×44 tests. No animal features. Single pose only, not complete heroine animation.
- Sprite, Newt and Puppy remain pending after repeated noncanonical animal-form generation. Failed outputs excluded. No GitHub or runtime changes.

## v11 — Sprite / Newt / Puppy
- Added an independent transparent human ranger rear master (hero_sprite), plus two cropped board references (hero_newt and hero_puppy) with experimental outline masks and 18×22/36×44 tests. The two board crops are NOT independent high-quality masters and need replacement; ignore all text and completion claims on the source board. Seven of nine independent companion designs now have candidate art, two have rough references only. No new complete 15-frame sheet, runtime integration, or GitHub upload.

## v12 — Newt independent rear pose
- Added independent transparent source, alpha-cleaned crop, 18×22 / 36×44 tests and comparison. Orange curls, yellow hard hat, ochre workwear and silver wrench. One slightly stepping rear pose, not a completed animation sheet. Prior board references retained as historical alternatives. Eight of nine companion candidates now have non-board originals. Puppy independent generation failed with tool error; its v11 board reference remains provisional. No GitHub/runtime changes.

## v13 — Puppy independent rear pose / nine-character lineup
- Added original, alpha-cleaned crop, 18×22 and 36×44 tests for the human ticket attendant. Brown hair, pink bow, burgundy uniform and coin pouch. All nine companions now have independent non-board candidate art; full 15-frame animation contracts are not complete. The lineup compares existing files at equal display size, not a gameplay screenshot. Unrelated generated progress boards and failed Nabi walk attempt excluded. No GitHub/runtime changes.

**2026-12-25 보관 정리:** 과거 v13의 비선별 원본·크롭·비교·테스트 파생본 171개는 Drive ZIP에 보관했다. 선별 v13 20개, 직접 제품/시험/도구 참조 및 승인 연결은 유지한다. manifest는 당시 전체 묶음 기록이다. [보관 원장](../../IMAGE-ARCHIVE.json).
