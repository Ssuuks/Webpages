# ART-TECH-SPEC — S9-D / AR-I-U02 제품 에셋 기술 규격 v0.3 — HD2

2026-12-15 KST. **HD2 전투 렌더링 2배 기준 LOCK(사용자 결정 및 #402 머지), #424/#425 파일 기반 소비 구현 및 1차 제품 적용 완료, 실제 화면·성능 검증 별도.** 이 문서는 [ART-PIPELINE](ART-PIPELINE.md)의 제품 기술 인계이며 [ART-HANDOFF-CONTRACT](ART-HANDOFF-CONTRACT.md)와 [ART-HANDOFF-SCHEMA](ART-HANDOFF-SCHEMA.json)를 대체하지 않는다. ART-DELIVERY.json만 납품/승인/binding 정본. 별도 SSOT·catalog·runtime 변경 없음. 기존 ADOPTED Master/Clean/모션, READY·CD-BAL·제품 버전·전체 동등성 표 변경 금지.

> **전투 모션 제작 순서 갱신 (2026-12-15 사용자 결정):** [BT-S 실행 계획](../product-design/BT-COMBAT-PRODUCT-PLAN.md#4-bt-s--전투-스프라이트-표준-선행-및-비주얼-완성-2026-12-15-kst) 우선. 본 문서는 HD2/좌표/성능 공통 계약이며 프레임별 모션 제작 계약의 완료를 의미하지 않는다. S01~03 단일 개발 PR에서 실제 소비 규격 및 목표 상세 규격(`BT-SPRITE-SPEC.md`)과 막대인간/단순 도형 표준 시트를 확보하고 S04 실제 재생 검수 전 해당 계열 추가 양산을 금지한다. 아래 기존 동작형 제작 권장값은 상세 계약 확정 전 참고값; 확정된 기존 공통 기술 계약은 유지한다.
>
> **BT-S01~03 결과(2026-12-15):** 전투 동작형 시트의 프레임 순서·자세·접지(시트 공통 anchor + 들림)·총구·관절 규격은 [BT-SPRITE-SPEC](../product-design/BT-SPRITE-SPEC.md), 표준 시트 실물은 [`art-concepts/battle/sprite-standard/`](../../art-concepts/battle/sprite-standard/README.md)(STANDARD_REFERENCE, S04 사용자 채택 전). 이 문서의 HD2·알파·성능 계약은 그대로다.

## HD2 현행 기준 — 아트 전담 먼저 읽기 (LOCK)

- [#402](https://github.com/Ssuuks/Webpages/pull/402) 머지 `10e4a4c4721ae7d4d183b3b59ad389bcf3108c9b`, [#403](https://github.com/Ssuuks/Webpages/pull/403) 머지 `4742bfd2d994a278af9bbc4b937a60a2e948b23f`로 HD2 유지. 최신 확인 main `cf39b0ae0a5de350b86b480ec2241090df5e9bf9`의 render.js에서 battlePixelScale(high=2, low=1), resizeSurface, groundPixelView, info.bufferW/H 확인. 신규 전투 아트는 일반 2× 실제 픽셀을 활용할 수 있도록 제작하며 저사양은 기존 1×를 유지한다.
- 논리 px, worldSize, 투영, 접지점, HUD/컷인, CSS 이동, 판정은 변경 대상 아님. 390×844 CSS/DPR3 예: 논리 195×422, 실제 high 390×844, low 195×422. 기기별 실제 값은 info.BW/BH(논리), bufferW/H(실제), pixelScale, DPR을 기록. high의 픽셀 수 및 단일 RGBA 버퍼는 4배(82,290→329,160 px; 약 0.314→1.256 MiB CALC). 전체 프레임 비용/메모리가 4배라는 뜻은 아님.
- 현재 적용: #424/#425 머지(`7c0ee974`, v2.112.0). `tools/battle-hd.mjs`가 ART-DELIVERY의 승인 binding에서 `assets/pix/hd-sheets.js` 및 `assets/battle-art/hd/`, `assets/battle-art/env/` 제품 PNG를 생성한다. source rect와 논리 destination rect·anchor 분리, HD2/1× 및 원래 1× 시트(s=1) 지원, 기존 atlas fallback, 공용/지역별 로딩 및 캐시. 픽셀 내장 JS 방식은 승계하지 않았다. 현재 74개 시트 및 5개 신규 지역 환경(원경·중경·도로 15파일); P01은 기존 환경. 실제 규격은 기존 시트 논리 칸과 생성 도구가 우선하며 자동 가공으로 단순 크기·anchor 차이를 처리한다. 대표 후보 크기를 강제해 재제작하지 않는다. [제품 인수 기록](AP-BT-PRODUCT-INTAKE.md).
- 본대 티어별 신규 HD bake 기준: 1인 28×28, 10인 36×36, 100인 44×44, 1000인 60×44. 특수병 대표 28×30, 대장 36×44, 일반 적 대표 28×30, 사막 보스 대표 112×108은 해당 기존 논리 box의 2× 후보(원근/종류/LOD/실물 비율에 따라 다름). 기존 §3 중간 rendition 상자는 유지; 최종 source rect와 anchor는 실물 검수 후 확정. 전투 외 마을/VN/컷인/HUD에 일괄 2× 강제 금지. BT-B 컷인은 현행 384×384 alpha WebP 9개(별도 슬롯, #409), 기존 전신/모션 원본 보존. 마을/VN 신규 트랙의 실제 규격은 각 제품 PR이 우선한다.
- 성능 §5~6은 #389의 HD2 이전 역사 baseline과 목표. #425 단위 검증 595/0 및 Node DOM 대역 굽기 보고는 인수했다. 실제 브라우저·실기기·장시간 성능 및 신규 atlas A/B 실측은 별도이며 이 문서에서 재실행하지 않았다. 아트 제작/규격 인수는 진행 가능; 실기 미검증을 원화 제작 중단 사유로 쓰지 않는다.

## 0. 기준과 증거 등급

- 개발 base chat/engine-ar-s8-s9-product-equivalence = 1c4d9fec041346ff4a85098ec77bd8a2c1f65fc1 (#389 merged). #389 exact 검증 f6d62162d01b789e7dd2e2b51cc6fe3da1c951c1, [CI 653/653](https://github.com/Ssuuks/Webpages/actions/runs/49239000381) 및 [C 종료 실측](https://github.com/Ssuuks/Webpages/blob/1c4d9fec041346ff4a85098ec77bd8a2c1f65fc1/squad/work/base-remaster/br-c-functional-analysis/S9-C-BROWSER-CLOSURE.md), [C 1차](https://github.com/Ssuuks/Webpages/blob/1c4d9fec041346ff4a85098ec77bd8a2c1f65fc1/squad/work/base-remaster/br-c-functional-analysis/S9-C-BROWSER-RESULTS.md), [#384](https://github.com/Ssuuks/Webpages/pull/384) 기존 판정 증거 인수. 독립 재실행 아님.
- 아트/정책 참조 main f6dcfab61ba6ef2464d2bc921dac7db866dffa57: AGENTS, TOBE §1.1, AR-ARCHITECTURE, ART-PIPELINE, HANDOFF 및 schema. #366 과거 merged/revert 이후 개발 브랜치 계속 사용, [WORKBOARD](https://github.com/Ssuuks/Webpages/blob/1c4d9fec041346ff4a85098ec77bd8a2c1f65fc1/squad/work/base-remaster/br-c-functional-analysis/AR-S8-S9-WORKBOARD.md) 참조. main과 개발 branch는 diverged. 이 항목은 역사적 출처이며 최신 main에는 문서만 승계한다. 과거 개발 브랜치의 제품 코드/동등성 표를 다시 머지하지 않는다.
- [AR-U01-U03-P03-HANDOFF](https://github.com/Ssuuks/Webpages/blob/1c4d9fec041346ff4a85098ec77bd8a2c1f65fc1/squad/work/base-remaster/br-c-functional-analysis/AR-U01-U03-P03-HANDOFF.md), [AR-EQ-TRACE](https://github.com/Ssuuks/Webpages/blob/1c4d9fec041346ff4a85098ec77bd8a2c1f65fc1/squad/work/base-remaster/br-c-functional-analysis/AR-EQ-TRACE.tsv)의 공식 판정은 총괄 소유.
- **OBS** = #389 실측을 그대로 인수하거나 이 세션에서 원격 코드/파일 header를 확인한 사실(구분 표시). **CALC** = 식으로 계산한 값; 실측 아님. **LOCK** = 기존 계약에서 그대로 확정 가능한 제작/좌표 규칙. **PILOT** = 권장 제품 파생/예산, 대표 파일 화면 및 성능 비교 후 승격. **HOLD** = 아직 증거 부족/미구현. Galaxy 실제, 신규 브라우저/동일 모션 인코딩 비교는 미실행(현 환경 원격 GitHub 읽기/쓰기 가능, git clone 네트워크 및 제품 실행 불가). 새 수치를 기존 실측으로 표기하지 않는다.
- 역사적 #390 원장 스냅샷: 137 demands, 5 assets, 23 bindings; 본 문서는 원장 분모의 정본이 아니다. 현행 수치는 ART-DELIVERY 및 ART-PIPELINE 상단 #425 인수 기록에서 조회한다. 예: 승인된 mungchi 초상 336×505 WebP 50,060B, contain, [0.5,0.5]. 이는 신규 초상 전수 규격 승인 아님.

## 1. 세 단계 및 공통 LOCK

| 단계 | 원칙 |
|---|---|
| Master / Clean | 사용자 채택 Master 불변, 후속 제작은 기존 승인 Clean. PNG RGBA 무손실 우선; 이미 채택한 WebP/PNG 원본은 변경하지 않음. 기존 최대 해상도/구도/동작/프레임/시간/loop 보존. 신규 마스터는 표의 권장 크기 참고, 낮은 원본 인위적 업스케일 및 일괄 재생성 금지. 배경 일체형 CG 제외 실제 투명 알파; 가짜 체크·색 번짐·잔상·발/장비 절단 금지. |
| Production | Master와 별도 rendition; 사용 슬롯별 크롭/정렬/압축/시트, 기존 승인 외형 유지. 실제 RGBA 검수(밝고 어두운 배경), 파일 해시/치수/프레임 검증. 축소 가독성 및 투명 경계 검수 후 아트 총괄에 제출; 권장 픽셀 수치는 PILOT이지 READY 승인 아님. |
| Runtime | 기존 렌더러의 실제 사각형/좌표/스케일을 따르고 product variant만 사용. 원화와 충돌/피해/경고 크기 별개. 에셋 해상도 변경이 worldSize, 엔진 RNG·tick·저장, 게이트 수치, 히트박스를 바꾸지 않는다. 로딩 실패 시 승인 fallback. 새 asset loader/renderer/engine 선행 금지. |

좌표(LOCK): cropRect/frame rect = 원본 좌상단 정수 px [x,y,w,h], 각 frame rect 내 anchor=[ax/w,ay/h] (0~1). 실제 접지 픽셀을 찍고 x/y 분수값 및 단위를 기록; 하단 여백이 있는 경우 무조건 (0.5,1) 금지. 발·바퀴·건물 문턱 등 같은 세계 접점 기준. 프레임별 root 이동 방지: 동일 canvas/기준선, 움직이는 소품 포함 union bounds, per-frame rect/anchor 명시. 투명 여백은 필수 형상 및 1~2px 제품 셀 extrusion/gutter 검토(필터·패커에 따라); 임의 전신 10% crop 강제 금지. 엔진 warning shape는 별도 projection, 가독성 저하 시 VFX를 줄이지 경고를 제거하지 않는다.

필터: 현 pixel canvas nearest 유지, 신규 회화 원화는 오프라인 축소 시 고품질 alpha-aware filter 후 최종 픽셀 확인, 일반 DOM illustration linear. 투명 RGB fringe/isolated alpha 검사. DPR을 이유로 모든 전투 원화를 3배 버퍼에 상주시킬 필요 없음. 기존 논리/CSS 비율 유지; 실제 high backing buffer 2×, low 1×.

## 2. 실제 표현 경로 및 OBS

아래 비-HD2 OBS 및 실측은 위 역사 개발 base 기준이다. HD2 변경은 상단 LOCK 및 최신 main 확인이 우선한다. 마을/VN의 현행 제품 트랙은 별도 최신 코드/승인 PR을 확인한다.

| 경로 | OBS (코드 확인) |
|---|---|
| [render.js](../../assets/render.js) pickBuffer / resize / lensOpt / layout | 기기 px 기준 도로 기둥 190 내부 px 근처(160~220 선호), 정수 K=1..12 선택, 실제 viewport VW/VH 및 CSS 정렬. #389 390×844에서 관측 195×422(논리); #402 이후 high 실제 390×844, low 195×422(코드 계산). 다른 비율·DPR은 실제 pickBuffer 및 bufferW/H 출력 사용. 보스 dolly 보정, far high 180 / low 150. |
| render.js TIER / formationPlan / drawMember | 1,10,100,1000 worth → 14×14 /18×18 /22×22 /30×22 논리 px 코드 기준. high의 대응 실제 px는 28×28 /36×36 /44×44 /60×44. 대형은 표시 폭/줄에 맞춰 묶음 선택; 병력 수가 곧 sprite 수가 아님. 1000단계 실제 최대 동시 수 미계측. 기존 사격/걷기 표시 전용. |
| render.js drawSpecial / drawHero | 특수병 slotPos 최대 4번째 자리가 존재; 별도 영웅 heroZ. 기존 atlas frame과 고정 anchor 사용. 전체 지원/최대 동시 모션 수로 추정하지 않음. |
| render.js drawFoe / drawBoss / drawRow / drawWall / drawFx | 적 want=projected P.s×WORLD_H/(원본 frame h-2), 1/.75/.5 LOD; 보스 want=P.s×6.4/(frame h-2), 1/.75/.5/.33 LOD, 1 상한. 원근/종류별 실제 범위는 대표 실측 외 미확정. 경고·벽·피해는 기존 geometry/cue. |
| [pix/atlas.js](../../assets/pix/atlas.js) createAtlas / draw / createBiomeCache | 실제 코드 sheet→frame record→drawImage(r.img,sx,sy,w,h,round(x)-ax,round(y)-ay,w,h). 1024 일반 페이지, 256 소형 페이지; biome cache keep=3(render.js). 준비 후 lateBake=0 계약. 기존 sprite sheet/variant/LOD/anchor와 연결. 새 arbitrary WebP 파일 직접 적용 경로를 확인하지 못함. |
| [townart.js](../../assets/townart.js), [townworld.js](../../archive/assets/townworld.js) atlasDraw / drawAgent 계열 | atlas 2048×1215, rect와 별도 logical w/h; 하단 중앙 접지. camp0..3 logical 91×69.7~111×92.7, house 110.3×107.5. town cast 72×96 source tile, 코드 draw 배율 .265(원 tile 가정 약 19×25 논리 px; 실제 frame 재가공/화면 배율 확인 필요). viewport scale=overview min(w/768,h/432), wide max, 기본 max(w/360,h/(432+42)); DPR 최대 2. |
| [townscene.js](../../archive/assets/townscene.js) | scene 768×432 (16:9), 검수 grid 768×512 y 환산. 별도 배경/동선/클릭 영역 분리. 새 배경이 클릭 hit 영역을 바꾸지 않음. |
| [settlementart.js](../../assets/settlementart.js), [settlement.css](../../assets/settlement.css), [storyview.js](../../assets/storyview.js) | 기존 초상 3×3 192px tile, 9인, 576×576; canvas fallback. 대화 painted face 70 CSS px, ≤440px에서 55px(outer57), deck34/pick49. CG cover, width min(100%,940px), height 100%, 기본 focal 50%/40%, 일부 장면 개별 focal, 52% 이하부터 mask fade. 11인/new registry 연결·fullbody/CG 신규 slot은 확인된 코드 밖; 임의 구현 금지. |
| [ART-HANDOFF](ART-HANDOFF-CONTRACT.md) §1,3,7 | 생성 runtime registry는 승인 delivery의 결과라는 계약. 역사 개발 base의 전투는 직접 atlas, 마을/대화는 legacy mapping 사용. app/catalog 및 main import 확인 범위에서 일반 artKey registry가 전투/마을 전체에 연결됐다는 증거 없음. READY를 실제 적용으로 간주하지 말고 후속 담당이 승인 binding의 기존 생성/resolve 경로만 연결. |

역사적 #389 OBS: 390×844 CSS / 195×422 buffer (DPR3 Chromium). #402 high 실제 px는 아래 CSS px와 같은 수치(CALC); 내부 px 열은 논리 좌표이며 실제 신규 source rect 승인 아님. 사각형은 padding 포함, 피격 박스 아님.

| 대상 | 논리 px(기존) | CSS px / HD2 대응 실제 px(CALC) | 기존 pivot px / anchor(정규화) |
|---|---:|---:|---|
| 1 / 1000 병력 | 14×14 / 30×22 (코드) | 28×28 / 60×44(해당 2배 조건 계산) | 실제 frame 조사 필요; 하단 접점 |
| 10 | 18×18 | 36×36 | (9,17) / (0.5,17/18) |
| 100 | 22×22 | 44×44 | (11,21) / (0.5,21/22) |
| 대장 | 18×22 | 36×44 | (9,21) / (0.5,21/22) |
| 로켓병 | 14×15 | 28×30 | (7,14) / (0.5,14/15) |
| 일반 적 | 14×15 | 28×30 | (7,14) / (0.5,14/15), LOD별 실제 접점 확인 |
| 사막 보스 | 56×54 | 112×108 | (28,53) / (0.5,53/54), 원근 대표 단계 |
| 선인장/통 | 6×7~10×12 / 5×6~7×7 | 12×14~20×24 / 10×12~14×14 | 하단 중심; 화면 가장자리 의도적 crop 허용 |
| 특수병 HUD | — | 칩 영역 366×32, (12,122.2) | 실제 1칩; 칩별 max 표시 수 미계측 |

기존 pixel frame과 신규 Clean anchor의 수치 복사 금지. 실제 crop 안의 발 위치를 맞춘 뒤 기존 표시 box에 대응. 전투 portrait/컷인, 일반 보스/대왕 variant는 독립 사용 슬롯.

## 3. 유형별 제작/납품 실무표 (PILOT 크기와 파일 예산)

아래 해상도는 납품 중간 rendition 권장 상자(W×H px, 내용물 비율 보존, 필요 시 확장), 기존 atlas 실제 baked frame 크기가 아니다. 기존 active slot은 논리 rect/anchor 유지. 신규 HD2 bake는 아래 기준으로 원본에서 직접 파생하고, 현행 source/destination 분리 경로로 적용; 64px/128px 파일을 새로 매 frame decode하지 않는다. 예산 KiB=1024B, MiB=1024²B; 목표를 초과하면 대표 1개 비교/사유 제출(무조건 품질 저하 금지), 개별 파일 초과가 자동 출시 금지나 READY 승인으로 이어지지 않는다.

| 유형 | 신규 Master 권장(기존 불변) / 비율 | Production 권장 / 형식 | 개별 전송 목표 / 검수 |
|---|---|---|---|
| 병력 1·10·100 | 512~1024 long edge SD, 1:1 | 64×64 셀, RGBA PNG→기존 atlas, 28/36/44 실제 px HD2 bake 후보(논리 14/18/22 유지) | 정적 ≤16KiB, clip sheet ≤128KiB; 무기·머리 잘림/티어 실루엣, 실제 3단계 |
| 1000 전차 | 768~1024 long edge, 4:3 가까운 자연 비율 | 96×72 셀→60×44 HD2 bake 후보(논리 30×22 유지) | 정적 ≤24KiB, sheet ≤192KiB; 바퀴 접지/차체 폭, 상징 |
| 특수병/대장 | SD 512~1024, 3:4 또는 자연 비율. 대장 Clean 고해상도 별도 | 특수병 64×80, 대장 80×96, RGBA→atlas | 정적 ≤24KiB, sheet ≤192KiB. 28×30/36×44 HD2 대표 실제 px(논리 14×15/18×22)에서 병과/무기 구분; 컷인과 분리 |
| 일반 적/정예 | 512~1024 long, 1:1~3:4 자연 비율 | 64×80, 대형은 96×96; PNG→atlas, 기존 LOD 및 2× source rect 후보 | 정적 ≤24KiB, sheet ≤192KiB; 정예 표시/타격 cue/원근별 가독성 |
| 보스/대왕 | 1024~2048 long, 조형 우선 | 192×192 상자, 가로형 256×192; PNG→atlas, 기존 1/.75/.5/.33 | 정적 ≤80KiB, sheet ≤512KiB; 사막 대표 112×108 HD2(논리 56×54), 최전방/최원거리·대왕 표식, 컷인 분리 |
| 장애물/함정/게이트 | 512~1024, 물체 형상 자연 비율 | 32~128 long, 게이트 panel 기존 코드 조합; PNG/WebP alpha→atlas | 소품 ≤16KiB, 큰 장애물 ≤48KiB, sheet ≤192KiB. 수치/연산/위험 표시와 안전 간격은 코드, 가림 금지 |
| 마을 이동 캐릭터 | 승인 Clean 원본, 3:4~9:16 | 96×128 또는 기존 72×96 atlas tile 재사용, PNG/WebP alpha; 동선 발점 | 정적 ≤32KiB, 행동 sheet ≤256KiB; 19×25 논리 px는 추정만, 실제 CSS·줌 최대 확인 |
| 마을 건물·시설·소품 | 768~1536 long, 건물 자연 비율 | 소품 64~128 long, 건물 256~512 long, atlas ≤2048 edge 목표, PNG/WebP | 소품 ≤32KiB, 건물 ≤128KiB, 지역 atlas ≤768KiB; 문턱/기초 하단, hover/hit zone 별도 |
| 마을 장면 배경 | 1536×864 이상 16:9 (기존 scene 비율) | 1536×864 WebP, 상황별 768×432 저해상도 후보 | ≤500KiB, 2-layer 총 ≤768KiB; 동선/건물 클릭 좌표 검수, 16:9 좌표 고정 |
| 대화 초상 | Clean에서 별도 crop, 512~1024 long 자연 비율 | 얼굴 crop 192×192(현 tile), 상세 초상 336×505 기존 승인 재사용; WebP/PNG | tile ≤32KiB, 상세 ≤80KiB; 현 55/70 CSS, 34/49 UI, 눈/얼굴 중앙 및 UI cover 확인 |
| 전신/컷인/확대 행동 | 승인 Clean, 9:16 또는 원본 비율; 1024~2048 long 권장 | 360×640 기본 PILOT, 상세 540×960은 확대 이점 있을 때만, 원본 종횡비 contain | 정적 ≤160KiB(상세 ≤256KiB); 실제 컷인 표시 상자 미계측, 320×640/390×844에서 HUD/대사 가림 확인 |
| CG/서사 배경 | 승인 장면, 9:16/16:9 중 실제 슬롯에 맞춤, 1440~2048 long | 모바일 cover 720×1280 또는 원본 1280×720, 별도 crop은 필요 시 | WebP ≤400KiB, 고디테일 ≤600KiB 검토. focalPoint/textSafeArea 개별 확인; 현재 mask 52%부터, 아래 대사 영역에 필수 인물/행동 배치 금지 |
| 아이콘/HUD | 512×512 원화, 1:1; 총기 자연 비율 contain | 64×64 / 얇은 glyph 32×32, UI scale/기존 픽셀 atlas | 아이콘 ≤8KiB, 공용 atlas ≤128KiB. AP4 채택 총기 유지, 탄종 공통 캡슐+기호; 색만으로 구분 금지. 글자/게이지 코드 |
| 공격/경고 VFX | 512~1024 long, 의미별 자연 비율 | 64~128 셀, 큰 보스 effect 192, alpha PNG/WebP/시트 | 정적 ≤24KiB, sheet ≤192KiB. 중심/발사점/지면 anchor 명시. 위험 geometry는 기존 코드 유지, 폭발/잔상 장식과 분리 |

마스터 권장 크기는 재가공 여유를 위한 작업 관행으로 성능 합격선 아님. 제작 완료 파일을 위 크기만 맞추려고 다시 생성하지 않는다. 제품 상자와 실화면 크기 차이는 최종 bake·스케일·DPR·화질 tradeoff 때문. 비정형 보스/가로형 무기·게이트는 실제 모양 우선, 빈 공간을 맞추려 늘리거나 찌그러뜨리지 않는다. 320×640과 390×844 양쪽에서 전투 실측/화면 가장자리, boss dolly, 작은 HUD 및 대화 crop 확인 후 개별 rect/anchor 확정.

## 4. 애니메이션: 형식별 도입 원칙과 실제 재고 비교

OBS: #362 원격 보고서의 실제 Pillow 전체 decode 59/59, 100ms/frame, loop=0, 모든 frame alpha min/max (0,255). 현재 새로 decode한 것이 아님. [#371](https://github.com/Ssuuks/Webpages/pull/371) 사용자 승인 쪽지/보리 최종 정리 품질 계약 유지(파일 재처리 금지, 승인 파일은 repo 해시만 기록되어 직접 읽지 못함). [#362](https://github.com/Ssuuks/Webpages/pull/362) 이슬/영차는 CANDIDATE/referenceOnly이며 적용 승인이 아니다.

| 실제 대표 파일(정본 경로/증거) | 크기, 프레임/시간 | 파일 bytes | 1 RGBA surface / 전 프레임 RGBA CALC |
|---|---|---:|---:|
| art-concepts/br-character/newt/newt-idle-v01.webp (#362) | 360×640, 29, 2.9s, 10fps | 2,286,244 | 0.879 / 25.49MiB |
| art-concepts/br-character/sprite/sprite-idle-v01.webp (#362) | 720×1280, 30, 3s, 10fps | 6,284,734 | 3.516 / 105.47MiB |
| art-concepts/remaster/v13/allies/flame/flame-movement-source-v02.png (main header/byte 검사) | 2172×724 PNG, 3×724 정사각 셀 배치 가능(프레임/동작 순서는 A01 manifest 참조) | 779,073 | 전체 6.00MiB |
| assets/town/atlas.webp (개발 base header/byte) | 2048×1215 정적 | 691,230 | 9.49MiB |
| assets/town/town-cast.webp (동일) | 216×288 정적 | 40,402 | 0.237MiB |
| assets/town/portraits.webp (동일) | 576×576 정적 | 110,018 | 1.266MiB |

비교 한계: 서로 다른 실제 파일의 container header와 기존 decode metadata를 비교했으며, 동일 모션의 두 codec/동일 해상도/알파 품질 비교가 아니다. flame 시트는 제작 원본, 정적 atlas는 실행용. RGBA=4×w×h, 전체 프레임 합은 worst-case 보유 가정이며 Animated WebP decoder 실제 메모리/RSS/GPU 복제/캐시가 아님. 시트는 전체 page와 padding/variant/LOD 메모리 계산. #362 이슬의 외곽 미세 청록 흔적은 기존 보고에 남아 있음. #371 승인본은 유지한다.

| 항목 | Animated WebP | 정적 sprite sheet | 정적 fallback |
|---|---|---|---|
| 압축 | temporal patch/codec 특성; 실제 파일마다 편차. 영차 2.18MiB/이슬 5.99MiB 원본은 곧바로 상시 preload하기 부적합 | PNG/WebP atlas 공간 중복 및 padding, 작은 프레임에서는 비교 유리할 수 있음 | 1 frame만; 제품에 가장 단순 |
| decode memory | 현재 frame+decoder cache 구현별 상이; 모든 frame preload 금지 | page RGBA + CPU/GPU 복제 가능; 상한 산정 용이 | frame 1장의 RGBA |
| 타이밍/반복/제어 | img의 자체 재생은 Canvas draw와 독립, 정확한 seek/pause/once/attack cue 제어가 보장되지 않음. ImageDecoder 등의 신규 엔진은 이번 범위 아님 | 기존 atlas frame/clip/loop/once, tick/cue 시각화, 동기/비동기 phase 제어 가능 | frozen/pause/저사양/오류·로딩 중 |
| offscreen | DOM hidden만으로 decode 중단 보장 안 됨; 선택/화면 이탈 시 element/source 수명 관리, 실측 | draw loop에서 culled/offscreen 생략. atlas page 공유, scene 전환 시 기존 cache 관리 | 화면 밖 draw 없음 |
| 품질 | 기존 승인 Clean/동일 frame duration 유지, 밝/어두운 바탕 fringe 확인 | 공통 anchor/union crop; extrusion, scale 후 윤곽/지글거림 확인 | 승인 neutral/대표 frame; 임의 pose 금지 |
| 런타임 연결 | 상세 화면/대기/일상 한 명 preview 우선 PILOT. 전투/복수 마을 캐릭터에 직접 img 삽입하지 않음 | 전투·마을 반복 sprite의 우선 권장, 기존 atlas 사용 | 필수 준비 우선. 필수 에셋 누락을 fallback으로 숨기지 않음 |

권장 납품(PILOT): 기존 전투 fps/pose order를 우선 인수(TIER 10/8fps walk, idle 2/3; foe runner 12/brute5/normal7, idle2; 실제 필요 공격은 cue/기존 FR 참조). 신규 제작은 우선 기존 필수 정적 및 필수 pose만. 이동/대기 4~8 frame, 6~10fps 후보; 공격/피격 2~6 frame, once, 길이는 cue 의미/기존 animation 계약 기준. 보스 경고/차단/피격 시점은 엔진 clock이 권위; 그림 자체 시간이 damage를 결정하지 않음. 마을 행동 6~12 frame 6~10fps pilot; 서사 행동은 원본 시간 보존, 360×640/10fps 1명 우선 제품 인코딩 시험, 2~3초 루프 후보. 원본 29/30프레임에서 frame 수를 줄이면 별도 rendition과 시간 총합/시각 검수; 승인 원본 불변.

예산 후보: 상세 animated WebP 360×640 ≤600KiB 목표/1MiB 리뷰선, 현재 보유 원본은 미충족이 아니라 제작 자산이므로 변경 없음. 최대 1 active 상세 모션, low/pause는 정적 fallback. 마을 우선 1~2개 시트 움직임으로 시작, 실제 다중 성능 PASS 전 모든 동료 상시 모션 확대 금지. 전투에는 per-entity decoded Animated WebP 0개 권장. 96×128×12 RGBA = 0.563MiB(시트 padding 전), 360×640×29 = 25.49MiB worst-case; 그래서 사용처별 분리. 최대 수는 제품 생성/viewport cull 결과 계측 후 조정, 캐릭터 수나 엔진 entity cap을 표시 수로 쓰지 않는다.

동일 모션 시험(잔여): #362 영차 29 frame을 임시 scratch에서 lossless decode, 공통 alpha/anchor/union crop 확인. (A) 360×640 WebP, (B) 같은 frame/시간의 정적 sheet, (C) 실제 마을 축소 96×128 WebP/시트, (D) 정적 fallback, 모두 동일 source & output crop/scale, frame duration/loop와 reference PNG 대비 alpha/경계 차이 기록. compressed bytes, decode median/p95, decoded surface/actual heap+GPU 가능 범위, first draw, 1/2/4명의 동일 화면에서 frame 분포/추가 draw, 화면 이탈/일시정지/low/error 후 CPU·재개 동작 비교. source 변경·전체 모션 재압축 금지. scratch 결과만 제출; 새로운 runtime binding은 별도 승인. 직접 decode/시각/브라우저 재생 검증이 없어 이 비교 완료는 HOLD.

## 5. 성능 OBS 및 해석 — HD2 이전 역사 기준선

#389 실제 생성 L1 저부하(초기12명): 100 rAF 간격 1× p95 16.7/16.7ms, 4× 16.7/16.8ms, >50ms 0. drawMs snapshot 약 0.92→3.83 / 1.00→3.78ms(분포 아님). L1 low 부하 tick/p50/p99/동시 부하 전체 미계측.

#389 실제 생성 무한 18 밀집(앞 16 기록 fixture, 17 보스 직전→실제 조향→제품 생성 18; 정상 HP 대왕 격파 미완). 인위적 적 추가 없음. 표본 최대 병력17,089 / 적21 / 투사체82~84; 동시 draw call 수/atlas page 수/실제 메모리 미계측.

| 조건 각 240프레임 | rAF p50/p95/p99 ms | tick p50/p95/p99 ms | draw p50/p95/p99 ms | >50ms |
|---|---|---|---|---|
| 1× | 16.7/16.8/16.8 | .6/1.4/2.0 | 1.4/2.2/3.1 | 0/240=0% |
| CPU4× 2회 | 16.7/33.5~50/99.9~100.1 | 2.1~2.3/5.0~6.9/16.2~19.9 | 5.2~5.6/9.3~9.5/15.1~19.9 | 7/240=2.92%, 12/240=5% |

HD2 이전 기존 품질 한 회 high→low, 한 회 high 유지. 4× 저장/reload 동일 tick, 조향 x0→-4.4 확인(반대방향 차선 제약). **CPU4×는 Galaxy 성능으로 환산 금지, 표는 합격선 아님.** tick/draw 서로 다른 분포의 p95를 빼거나 더해 기타 시간을 산출하지 않는다. 같은 프레임 timestamp에서 raw rAF interval, 실제 step 총합(0~5), draw, app projection/event/HUD/save dispatch, 전체 callback CPU time, residual=callback CPU−계측 구간 합을 각각 기록. IDB async 완료 latency 별도. callback 밖 wait/paint/composite/GC는 raw interval과 callback CPU를 구분해 기술하고 중복 계상하지 않는다. 기존 0.1s clamp는 게임 진행용이지 측정용 아님.

최종 대표 장면(기존 생성/승인 fixture만): A L1 시작12→자연 게이트 증가, B 캠페인 대장/특수병 혼성 및 보스 경고, C 실제 17→18 생성 구간, D 정규 HP 18대왕/소환·광역→19 선택, E 방어 시설/보스, F 마을 이동/동료 및 대화/CG. C를 현 고부하 baseline으로 사용, D/E/F 신규 실측 필요. 최대 부하는 현재 허용 생성에서 관측; 엔진 cap(병력 999,999,999,999 등) 강제 주입 금지. oracle #280(c8e037a9b3da520f09ee154a573154ffab7cd5df)과 현 제품은 전투/생성 구조가 달라 동일 seed만으로 동일 work 보장 안 됨. 실제 동일 scene/entity count/cue/버퍼가 재현될 때만 A/B; 아니면 현 제품에서 정적 fallback↔대표 신규 파생 A/B 동일 checkpoint/입력 기록. 여기서 oracle A/B 미실행.

## 6. 제품 예산 및 합격 목표 (PILOT, 총괄 승인·실기 전 PASS 아님)

60Hz 16.67ms 단위. HD2 적용 후 실측 없음; 아래 목표는 유지하되 실제 high/low 별도 측정. CPU 1× #389 HD2 이전 18구간 p95 tick1.4/draw2.2는 각각 기준점이지 같은 프레임 합 아님. 기존 4× 꼬리 실패를 숨기지 않는다. 다음은 **초기 설계 예산**: 여유를 남기고 증분을 제한하려는 목표이며 모든 기기 보장 아님.

| 측정 | 60Hz 중급 실제 Galaxy 목표 | low/저사양 허용 목표 | 대표 신규 적용 A/B |
|---|---|---|---|
| rAF p50/p95/p99 | ≤17/20/33.5ms | ≤33.5/33.5/50ms | 동일 quality에서 p95 +2ms 이내, p99 +4ms 이내 및 절대 한도 준수 |
| >50ms frames | ≤0.5% | ≤1% | +0.5%p 이내 및 절대 한도 |
| tick 합 p95 | ≤3ms (18 기준 1.4) | ≤6ms | 규칙/판정/입력 동일; 에셋으로 유의한 증가 없어야 함 |
| draw p95 | ≤4ms (18 기준 2.2) | ≤8ms | +1ms 이내 정상, +2ms 이내 low |
| 기타 callback p95 | ≤4ms | ≤8ms | 같은 프레임 계측으로 HUD/로딩/GC 구분 |
| 터치→첫 조향 표시 | p95 ≤50ms, 입력 누락0 | p95 ≤100ms, 입력 누락0 | 동일 checkpoint/터치 trace; 버튼 중복·저장 손실0 |

60Hz 조건으로 고정한 목표; 120Hz native data는 refresh 기록하고 60Hz 별도 측정. 실기 저사양 목표도 실패 시 출시 판정 HOLD. 끊김/장시간 프레임은 평균 FPS로 덮지 않는다. 4×는 stress 비교용이며 위 목표의 기기 대체 아님. 240 프레임은 smoke: 2.92%/5%처럼 꼬리를 드러내지만 장기 성능을 대표하지 않는다.

| 에셋 resource | 초기 목표 및 근거(PILOT) |
|---|---|
| 초기 전투 visual 전송 | 기존 필수 shell 제외 추가 visual ≤2MiB, P0 필수 정적 우선; 실제 cache inventory 재측정 후 전체 총량 확정. Master/후보/원본 GIF shell 추가 금지. |
| scene 전환 전송 | 다음 1장면 ≤1MiB 추가, 큰 CG+배경 ≤1.5MiB 리뷰. 현재 장면+다음 한 장면만 prefetch, 공개 guard 지킴. 병렬 decode ≤2 후보(기존 로딩 경로로 불가하면 별도 승인). |
| decoded incremental | 전투 추가 ≤8MiB (~1024² RGBA 2페이지), 마을 추가 ≤12MiB, 대화 추가 ≤8MiB; 1024 page 4MiB, 256 page .25MiB, 720×1280 3.52MiB. 기존 atlas page와 GPU 복제·LOD variant 제외한 추가 예산; 전체 live decoded/heap는 새 실측 후 확정, 단순 합을 실제 RSS로 부르지 않음. |
| live scene/cache | 전투 biome keep3 기존 유지, 새 자산은 현재 scene+필요한 다음만, no eager gallery. atlas lateBake=0. 화면 이탈/3회 반복 후 decoded/heap 상승 지속 여부 검증. 정적 cache는 동일 URI/hash dedup, SW 버전/오프라인 계약 유지; 새 large optional assets shell 선탑재 금지. |
| cold/warm UX | 10Mbps/100ms RTT 제한에서 필요한 정적 fallback 먼저, 신규 파일 1MiB당 전송 약0.84s 이론치+RTT/decode. 목표 first visible fallback ≤300ms warm, cold product image ≤2s for one small scene (별도 측정), decode 작업으로 gameplay >50ms 프레임 유발 금지. 실패/timeout 시 정적 대체, 진행 명령/저장 차단 금지. |
| total installed bytes | 기존 제품 shell과 cache inventory + 필요한 V0~V3 필수 파일 합·사용 패턴을 확인하기 전 절대 전체 용량 확정 HOLD. 지금 모든 원화/모션 일괄 배포 금지. |

## 7. 자동 저사양 정책

main.js frame(4390~4445), applySettings: dtReal=min(0.1,max(0,delta)); play 중 수동 low/autoLow 아닌 경우 120 frame rolling mean >0.024s → autoLow true; render.setQuality low. 코드 확인: quality 변경은 projection far180→150, 일부 VFX·glow·muzzle·날씨 감소, pickBuffer 자체는 동일(역사 F31-10). #402 이후 pickBuffer 논리 좌표는 동일하지만 resizeSurface가 high 2×→low 1× 실제 버퍼를 재할당한다. 수동/자동 전환 시 일회성 할당/GC 및 화면 깜빡임 검수. 별도 해상도 알고리즘 신설 불필요.

CALC: 120프레임 중 7개 100ms + 113개 16.7ms이면 평균 약21.56ms, 24ms 미만이라 꼬리 5.83%여도 전환하지 않을 수 있다. #389 한 회 전환/한 회 미전환 및 p99 약100ms와 부합하는 위험 설명이며 동일 구간 인과 증명 아님. dt clamp도 긴 stall을 과소반영. 자동 low 전환 후에도 꼬리가 남는지 실기/동일 생성 checkpoint 비교 필요.

판단: 정책 **그대로 유지**. 우선 static/atlas 공유/로드 시점 분리와 기존 low 수동 비교. 사용자 승인 없이 알고리즘 변경 안 함. 실제 기기에서 high/low의 tail 차이와 미전환 체감 문제가 재현되면 (1) 기존 평균 기준 유지(가장 단순), (2) 같은 window에 raw >50ms count 추가(후보: 120 중 3회 이상, 단 visibility/복귀 프레임 제외, 실기 자료로 조정), (3) 별도 downscale/state 알고리즘(복잡도/가독성 비용 커서 보류) 순서로 판단. (2)는 구현 요청 아님; false trigger, 재진입/수동 설정/장면 전환 및 경고 가독성 검증 후 승인. 판 규칙·속도 변경 금지.

## 8. 인계 및 등록 (LOCK)

1. 최신 main의 ART-PIPELINE/AP와 기존 demand 조회. AP2 티어 색/실루엣, 특수병 4종, AP4 총기 3개 채택 원화/공통 탄종 기호, AP1 11 Clean과 승인 모션을 그대로 사용한다. 기존 정적 필수 순서, 신규 애니메이션 이연 정책 유지. 승인된 역할/슬롯 없는 에셋을 만들지 않는다.
2. 기존 파일 이름의 버전/owner 관행 유지. 신규 파생 권장: subject-usage-pose-vNN.ext 또는 기존 manifest 규칙; 명시 role/variant/facing, frame rect 및 durationMs, cropRect/anchor/worldSize와 단위, fit/filter/alpha, sourceRef. 파일명으로 actorId·assetKey·visibility 추론 금지(moru↔fox 명시).
3. Master/Clean 별도 보존; 원화 source path/commit/blob, output bytes/dimensions/mime/sha256/gitBlobSha/alpha/frame metadata를 기존 제작 manifest에 기록. 실제 파일/해시/치수/알파 검사 도구 결과만 개발 담당에게 전달. 기존 ART-HANDOFF schema를 그대로 검증; 새 assetId는 승인 rendition, 안정 assetKey는 기존 demand 사용, 동일 binding 하나, fallback 승인/visibilityRef 필수. schema 미지원 신규 animation format은 임의 필드 추가하지 말고 기술 검토.
4. 이 문서로 READY 승격·새 manifest SSOT·제품 코드 배선 승인하지 않음. 제품 적용은 UX가 기존 renderer 경로의 sprite rect/anchor/cue와 맞추고 실제 화면 evidence, exact SHA CI 및 해시/저장 무변이 검증. 아트 총괄은 별도 승인. ART-PIPELINE 및 ART-DELIVERY의 최신 원장에 이 문서 링크를 연결(#409 머지본 기준), 과거 분기 파일은 덮지 않는다.

| 아트 담당 지금 가능 | 제품 적용 전 남은 일 |
|---|---|
| 병력/특수병/일반 적/보스/장애물의 승인 원화와 개별 정적 파생 1개씩, 명확한 접지선 및 자연 비율. | 대표 제품 bake/실화면 320×640+390×844, 모든 필수 프레임/원근/피해경고 경계, 정확한 max draw 수 |
| 마을 캐릭터/건물/시설/소품 Master/Clean, 16:9 마을 배경, 기존 클릭 좌표/개별 anchor 참조 | 실제 확대·viewport crop/동시 표시 및 scene cache 예산(VD04 최신 승인 별도) |
| 초상/전신/CG 원본 유지 및 192 tile/360×640/720×1280 등 대표 파생 후보 | 상세 슬롯 크롭·컷인·11인 공개 가드 및 CG fallback |
| 아이콘·HUD·VFX 승인 디자인에 맞춘 작고 선명한 정적 glyph 후보 | 실제 작은 UI/전투 식별성, 기존 binding |
| 기존 대기/행동 모션 원본 보존, 필요 시 영차 1개 파일럿용 파생(별도 승인) | 동일 source codec/메모리/시간/알파 및 1·2·4 동시 비교, 저사양/화면 이탈; 일괄 제작 금지 |

사용자 결정 사항: (a) 현 60Hz 중급/low 성능 목표와 초과 시 HOLD 정책 승인 여부, (b) 대표 모바일 확대 컷인의 360×640 기본 후보와 고디테일 variant 필요성, (c) 상세 Animated WebP 1명 우선/마을 시트 및 static 우선 도입 순서, (d) 실기 tail 재현 시에만 자동 정책 변경 여부. 기술 확정 가능한 제작 규칙은 지금 시행 가능하며 이 선택들이 기존 Master/Clean 작업을 막지 않는다.

## 9. Galaxy / 후속 수행 절차

- 정확한 제품 SHA/배포 URL·브라우저/Android 버전·모델·refresh 60Hz/120Hz·DPR·배터리/충전/절전·온도/밝기, 앱 background 상태 기록. 60Hz 기본/low 각각, cold/warm/오프라인 구분. 실제 Galaxy 중급기 1대 + 가능하면 저사양 1대, 또는 사용자 실기 1대로 확인 범위 명시.
- #389 harness squad/tests/ar-s9-c/browser.py 및 C 보고서를 재사용. 동일 제품 checkpoint와 정상 입력 trace, L1/A~F 장면별 warmup 10초, 최소 60초×3회(rAF raw, tick sum, draw, 기타, 50ms초과%, entity/cue/visible draw/atlas pages/heap, cache hit/bytes/decode durations). normal 17→19 정규 HP 완주 및 10분 연속 고부하에서 thermal/GC/메모리 상승 확인. 앱을 계속 쓰는 실제 사람 조향 별도 확인. high↔manual low↔auto low와 품질 전환 시간, 논리/실제 bufferW/H, 재할당 직후 frame tail 및 HD2 sprite source/destination/anchor 일치를 기록. 4×는 Chromium stress로만 사용.
- 비교는 기존 정적 fallback vs 신규 대표 한 개(전투 sprite/마을 모션/상세 모션/CG), 동일 frame trace, capture + input latency + save roundtrip; 가능한 동일 source sheet vs Animated WebP. 계측은 test harness에서만, 제품 stateHash/checkpoint/receipt 동일. 브라우저 메모리 API 미지원 시 불명 표시하고 RGBA 추산과 구분.
- F31-10: §6 한도와 실제 조향, 실제 고부하 판 중 저장→나가기→reload→동일 tick/병력/보스 예고/카드→이어하기→정산 1회. 가독성(게이트 숫자/경고) 및 touch 누락0.
- F33-01/02: 실제 스피커/진동 켬·끔 각각 게이트/스킬/보스, 배경음 지역/보스/일시정지 및 reload 설정 유지, 중복/끊김 없고 OFF일 때 물리 출력 없음. WebAudio/API 호출만으로 PASS 금지.
- F33-04: 시스템 화면 잠금 30초 설정, foreground 전투 45초 이상에서 잠금 방지, pause/마을/background 전환 때 해제, 복귀 재취득(허용 조건에서). 권한 거절/미지원은 오류 없이 정상 fallback, 취득 성공으로 기록 금지. #389 Chromium NotAllowedError 인수. 4행 공식 PASS 변경 없음.

## 10. 요구사항 추적 및 종료 경계

| 사용자 요구 | 이 문서/증거 | 판정 |
|---|---|---|
| 전체 유형 제작·납품·표시·좌표/등록 | §1~3,8, #389 실측, render/town/story 코드, HANDOFF | 공통 규칙 LOCK, 픽셀 권장값·개별 확대/크롭 PILOT |
| 실제 애니메이션 비교 | §4, #362/#371, 대표 실제 header/bytes, RGBA 계산 | 부분 충족(동일 source 실제 비교/동시 재생 미실행) |
| 저/고부하 분리·성능 목표·예산 | §5~6, #389 OBS | 기준 인수/목표 제안 완료, 신규 A/B/기타 비용/최대 복합 부하 HOLD |
| 자동 저사양 | §7 actual source + #389 | 현행 유지 판단, 실기 tail/전환 효과 미완 |
| 실기 인계 | §9 및 4 ID 유지 | 절차 완료, 실기 미검증 |
| 기존 승인/SSOT/코드 유지 | doc-only PR, source metadata read-only | 변경 없음 |
| CI/작업 SHA | PR exact HEAD 및 Actions 별도 참조 | 이 문서 작성 시 새 CI 미확인, 기존 653/653은 #389에 한정 |

총괄 요청: 최신 main 문서 승계 및 HD2 제작 LOCK 인수용. S9-D 전체 종결 또는 S9 전체 GO 아님. #389 기존 화면 증거를 다시 전수 실행하지 말고 미실행 비교·실기만 보강. 새 합격 근거 없이 제품 에셋 READY 및 F31-10/F33-01/F33-02/F33-04 PASS 변경 금지. 최종 승계는 총괄만.
