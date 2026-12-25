# ART_REVIEW — 숫자부대 돌격 그래픽 감사 및 리마스터
작성: 2026-12-07 · 아트 디렉션 사용자 승인 · 구현 전 검토 문서
감사 스냅숏: main 71e04f5bc0065e7cdb704134b6ec6edebae8c973

## 0. 결정 및 범위
**사용자 승인:** 기존 게임 구조를 유지하는 전면적 그래픽 리마스터. 기존 그래픽 파워업의 연장선에서 고품질 이미지 기반 도트를 적극 활용하고 전투 전체와 UI/UX를 보강하며, 마을에서 만난 캐릭터와 전투 캐릭터의 일체감을 확보한다. 가시성·성능·개발력 고려. 우수 자산 및 렌더러는 보존하고, 품질이 낮은 요소를 상향평준화한다. 기존 도트 보정만으로 끝내거나 엔진 전면 개편을 전제로 하지 않는다.
- 이미지 기반 전환 자체가 목표는 아니다. 더 나은 실제 화면을 만드는 방법을 선택한다. 코드 도트·동적 효과·이미지의 혼합 허용.
- 앞서 제안한 A/B/C(도트/캐릭터/환경)는 상호 배타적인 선택이 아니므로 폐기. 배경에 45%를 배정했던 초안도 철회.
- 승인 범위는 방향성이다. 아래 등급·세부 규격·예산·순서·제작량은 감사 및 실행 후보로서 검증 후 조정한다. 기능 추가나 렌더러 해상도 변경을 일괄 승인받은 것이 아니다.
- DECISIONS의 전투→보상→성장→전투, 즉시 출격, 마을은 정비·성취 거점, 관리 부담 최소화 원칙을 따른다.
- AGENTS의 역할·소유권 준수. 현재 엔진 세션의 7-E4 이후 연쇄 개발과 독립. PLAN, 기존 work 지시서, STORY, DESIGN, 게임 코드, 저장, 아트 파일을 이 PR에서 수정하지 않는다. 엔진 PR 및 작업판을 재정합화한 뒤 UX가 실행할 참고 문서다. 사람의 머지 전까지 적용 확정이 아니다.

## 1. 증거와 평가 방식
직접 확인한 것은 GitHub 파일·이미지·기존 Chromium 390×844 기록이다. 아래 기록은 시점·검수 상태가 다른 화면이지 최신 main을 이번 세션에서 다시 실행한 결과가 아니다. 동일 파일 목록에 있다는 이유만으로 시안을 실사용으로 분류하지 않는다.
- E1: [L1 1명](../../art-concepts/battle/sand-pass-1-audit-v01.png), [10명](../../art-concepts/battle/sand-pass-10-audit-v01.png), [100명 전후](../../art-concepts/battle/sand-pass-100-comparison-v01.png), [1000명](../../art-concepts/battle/sand-pass-1000-audit-v01.png), [기록](../../art-concepts/battle/README.md). 게이트 부호·숫자와 병력 말풍선 대비 적용 기록 있음. v02 rim 후보는 미채택으로 구분.
- E2: [눈보라 기존](../../art-concepts/regions/snow-base-current-v01.png), [합성 후보](../../art-concepts/regions/snow-base-preview-v01.png), [규격/상태](../../art-concepts/regions/README.md). 원경·중경·소품 개선은 미적용 후보.
- E3: [L60 전후](../../art-concepts/battle/parade-boss/l60-before-after.webp), [외피 변화](../../art-concepts/battle/parade-boss/l60-shell-phases.webp), [적용 기록](../../art-concepts/battle/parade-boss/README.md). 9-U1 v01 적용 기록. 보스 이름/HP 연결 최신 여부 별도 확인.
- E4: 실사용 [초상화](../../assets/town/portraits.webp), [마을 SD](../../assets/town/town-cast.webp), [SD 원본](../../art-src/town/cast.webp), settlementart.js 슬롯/타일 확인.
- E5: 실사용 [초기 원화](../../archive/assets/town/scene-tent.webp), [최종 원화](../../archive/assets/town/scene-steel.webp), [아틀라스](../../assets/town/atlas.webp), [첫 귀환](../../art-concepts/story/first-victory-town-v02.webp), [오프라인 전후](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/ux-audit/town-offline.webp).
- E6: [첫 승리](../../art-concepts/story/first-victory-result-v02.webp), [회상](../../art-concepts/story/first-victory-recall-v02.webp), [시설](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/ux-audit/8-u1/after-facilities.webp), [보스 HUD](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/ux-audit/boss-hud.webp), [위험 예고](https://github.com/Ssuuks/Webpages/blob/c7c506364a2bd731533cd0ed4e4a80b041a1d7a8/squad/art-concepts/ux-audit/raid-warning.webp). 적용 기록: story/README, ux-audit/README. 첫 승리 화면 저사양 전환 토스트는 당시 검수 상태이며 평소 성능 문제라고 단정하지 않는다.
- E7: 주요 코드 정적 확인: DESIGN 4·6, pix/art.js SHEETS/ANIM/WORLD_H, heroines.js, bosses.js, foes.js, biomes.js, ground.js, obstacles.js, atlas.js, raster.js, font.js, townprops.js; render.js FRAMES/TIER/그리기 함수, townworld.js/townscene.js/townart.js/settlementart.js. 프레임 정의와 실제 동작은 구분.
- E8: AGENTS, PLAN, STORY, lore/ 주요 관련 절, work/gpt/DECISIONS·G11·REVIEW, art-concepts 각 README와 art-src/town/NEEDS를 참고. 전체 설정 문장의 전수 정독은 완료하지 않았음. tree 기준 art-concepts/art-src 하위 파일 68개 목록 확보. 전체 이미지 픽셀 검수는 미완료.

A=유지, B=부분 보정/리워크 후보, C=낮은 품질로 재제작 권장, U=직접 품질 미확인, HOLD=가치 대비 우선순위 낮음. A/B/C는 관찰한 대상의 잠정 등급이며 계열 전체에 자동 적용하지 않는다. 1~5 점수는 상용 2D 모바일 게임의 우수한 완성도=5로 두는 정적 전문가 평가. 실제 상용 경쟁작의 실측 벤치마크는 아님.

| 평가 기준 | 전투 | 마을 | 캐릭터 | UI | 근거 |
|---|---:|---:|---:|---:|---|
| 개별 품질 | 2.5 | 4.5 | 4.5 | 3.0 | E1/E2의 작은 도트·색면 vs E4/E5 고밀도 그림, E6 패널 |
| 스타일 일관성 | 2.5 | 3.0 | 3.0 | 3.5 | E1/E5의 밀도 격차, E4와 E7의 외형 정의 차이, E6의 통일된 보라/금색 |
| 가독성 | 4.0 | 3.5 | 3.5 | 4.0 | E1 게이트/숫자 명확, E5의 작은 인물, E6 체력·위험 개선 |
| 움직임/피드백 | U | U | U | U | 동영상·직접 동작 미검증 |
| 세계관 표현 | 2.5 | 4.5 | 4.0 | 3.0 | E2 기존 배경의 단순함, E3 보스 개선, E4/E5의 캐릭터/희망, E6 기능 중심 |
| 상용 대비 정적 완성도 | 2.5 | 4.0 | 4.0 | 3.0 | 동일 자료 기반 전문가 평가; 정량 비교 아님 |

## 2. 진단 요약
가장 잘된 것: 마을 원화, 초상/SD, 게이트/병력 숫자, 퍼레이드 차의 서사와 외피 단계. 낮은 것: 모래/눈보라 배경의 장소성, 병력의 뭉친 실루엣, 정산 성취의 표현, 원화 미수신 시 대체 마을의 시각 격차. 스타일 불일치: 전투와 마을의 밀도, SD와 전투 동료의 디자인, 코드 소품과 원화의 재질 표현. 첫인상은 L1이 결정한다.
최우선 다섯: (1) 기본 병력/적의 도트, (2) 마을 SD와 일치하는 전투 뭉치, (3) 기존 사격/피격/합체의 피드백, (4) 모래 고개 전장 전체와 기존 눈보라 시안, (5) HUD/승리/연속 출격. 위 순서는 승인된 방향을 실행하기 위한 제안이며, 각 과제는 마스터 스테이지에서 함께 비교한다. 이전 배경 단독 최우선안보다 전투 객체·반응을 중시한다.

## 3. 에셋 분류 및 리워크 대장
| 대상(실제 파일/키) | 등급 | 문제·처리 | 신규량/코드/효과 |
|---|---|---|---|
| soldier | B | E1 작고 규칙적인 병력; 기본 파랑, 장비, 후면 실루엣의 질감 개선 | 대표 1시트 리워크/변환+렌더 검증/상 |
| sq10, sq100, sq1000 | B(대형 화면 기준) | E1 10/100/1000의 금색·궤도 등 성장 신호 유지, 각 단계 겹침/외곽 개선; 개별 전차 외형은 U | 각 1시트 후보/필요/상 |
| medic, sniper, rocket, flame 및 captive_* | U | 실제 표시·프레임 확인 후 B/C만 교체; 전용 색, 무기, 구조 상태 유지 | 조건부 4+4시트/필요/중상 |
| hero_mungchi, face_mungchi | B(후면·HUD) | E1/E2/E3와 E4를 대조해 군모/주황 머리/확성기·복장 일치; 스킬 읽기 쉽게 | 대표 1+1시트 후보/필요/상 |
| hero_bori/nabi/fox/penguin/cat/sprite/newt/puppy, face_* | U(개별 실화면) | E4와 E7 정의의 차이 조사. fox(짧은 모래빛 vs 묶은 갈색), penguin(하늘색 털모자 vs 짙은 머리/헤드셋), puppy(분홍 양갈래 vs 갈색+리본)는 외형 정합성 B 후보. 실제 격자 렌더 확인 후 확정 | 8인 순차 리워크 후보/필요/상 |
| grunt | B | E1 초록 기본 적의 실루엣·위협감 개선, 색/충돌 유지 | 대표 1시트/필요/상 |
| runner/spit/brute 및 지역 SKIN | U | E2 적 일부만 관찰; 실제 4종×6지역·변형 검수. 종류 구별 신호 유지 | 기본 마스터 이후 필요 스킨만/필요/상 |
| 우락이·곰곰이 | B | E3/E6 단순 재질·입체감 보강 후보; 보스 캐릭터성 유지 | 선택 리워크/필요/중 |
| 빙수·와장창·뽀글이·화르륵 | U | 11자세 및 지역별 화면 확인 후 판단 | 필요시/필요/중 |
| 마지막 퍼레이드 차 | A(정적) | E3 외피·가면·전구를 유지, 움직임 U | 0/검증/중 |
| 게이트·병력 숫자 | A(정적) | E1 부호/숫자 대비 이미 개선, 중복 제작 금지 | 0/검증/상 |
| 톱날·드럼통·지뢰·낙석·벽·장갑문·상자·방패·구조물 | U | 각 충돌/경고 읽기 먼저; 이미지 교체는 품질 미달일 때만 | 조건부/필요/상 |
| 총탄 | B(정적) | E1/E6 세로선의 밝기와 방향은 유지, 단계별 구분 및 재질 보강 | 코드 우선/필요/상 |
| 총구/피격/폭발/파편/합체·분리/스킬·사망 | U | E7 효과 존재 확인, 실제 시간·겹침·반응 미측정. 불필요한 효과 증설 금지 | 기존 FX 먼저/필요/상 |
| 모래 고개 도로/배경/소품 | B/C | E1 도로 원근 B 유지, 단색 지면/소품 반복 C; 원경·중경·소품·도로 재질로 교체/보강 | 원경 1+중경 1+소품 세트 후보/필요/상 |
| 눈보라 기지 | C(기존 E2) | 기존 far/mid/props 시안 재사용 우선; 합성은 A/B 확정 전 실게임 검수 | 신규 0 우선/필요/상 |
| 도시·숲·협곡 | U | 코드 지역/날씨 정의 있음. 실화면 후 기존 활용 및 보강 | 각 지역 단계적/필요/중상 |
| 놀이공원 | B(보스 캡처 E3) | 빈 공간과 반복 소품 보강, 금/분홍 연석의 가독성 유지 | 조건부/필요/중상 |
| scene-tent, scene-steel | A | E5 분위기·구도·성장 마스터 | 0/유지/상 |
| scene-wood, scene-stone | U(전수 원화) | 실사용 파일 확인, wood는 E6 부분 화면 확인; 원화 전면 재제작 HOLD | 0 우선/검증 |
| atlas.webp 주요 본부/대장간 | A(대표) | E5 재질·좌상단 광원·외형. 일부 가장자리/잔여 배경 B 후보 | 0 우선/가공 도구/중 |
| art-src/town hq, forge, radio, lab, sheet, facilities, decor, defenses | U(각 원본 전수) | 원본 파일 존재 확인; NEEDS의 오래된 발주 문구를 신규 필요 목록으로 복제 금지. atlas 실제 셀과 LOOKS/PLACES/사용 상태 대조 | 0 우선/검증 |
| town-cast/portraits/cast | A | E4 디자인 마스터; 새 9인 초상 생성 불필요 | 0/유지/상 |
| 주민/코드 소품 | B(대표 E5)/U(전수) | 배경과 밀도 차이, 발앵커·그림자·보행 정합 검증 | 기존 재사용/필요시 소량/중 |
| fallback 마을 | C(원화 대비 E5) | 기능상 필요; 단순 길과 배경 개선은 원화 미수신 사용 빈도·비용 확인 후 | 기존 atlas/ridge 사용/필요/중 |
| 시간대/성장 단계/주민 이동/꾸미기 | U | 실제 상태에 맞춰 변화하는지 검수, 기존 광원/시설/경로 사용 | 신규 0 우선/필요/중 |
| 신규 시설/별도 마을 운영/꾸미기 대량 확장 | HOLD | DECISIONS 준수. G11의 51개 논리 ID는 51장 발주 아님 | 0 |
| HUD/보스 체력/출격 | A(대표 E6) | 개선된 가독성 유지, 테마 통일 | 0/보정/상 |
| 버튼/카드/패널/시설 아이콘/이동 조작 | B | E6 표식·재질·여백·터치 위계; 아이콘 기존 hud-icons/atlas 확인 | 소량/필요/상 |
| 승리 결과 | B | E6 표 형태에 치우침; 코인/구조/별/다음 출격 강조, 동료 반응 재사용 | 신규 0 우선/필요/상 |
| 획득/강화/보스 등장·격파/전환 | U | 실제 흐름과 반복 비용 검수, 불필요한 컷신 금지 | 기존 활용/필요/상 |

정적 검사에서 A를 받은 자산도 실제 애니메이션/성능에서 문제 발견 시 등급을 낮출 수 있다. U를 C로 간주해 그림을 주문하지 않는다.

## 4. 스타일 바이블 및 마스터
| 영역 | 정본/마스터 | 규칙 |
|---|---|---|
| 세계/마을 | scene-tent, scene-steel | 보라/황금 조명, 폐허와 안전한 거점의 대비, 3/4 시점과 전중원경 |
| 캐릭터 | portraits, town-cast, art-src/town/cast | 머리·복장·색·소품·성격을 일치시킨다. 새 디자인 창작 금지. 후면에서도 특징 2개 이상 식별 목표 |
| 건물 | atlas의 대표 본부/대장간 | 좌상단 광원, 따뜻한 실내와 바랜 외관, 바닥 중앙 앵커 |
| 보스 | 마지막 퍼레이드 차 | 개성·예고·체력 단계 시각화, 11자세 계약 유지 |
| 정보 | 기존 게이트/숫자, 보스 HP/위험띠 | 플레이 대상이 배경보다 먼저 읽힘 |
| 아군·적·FX | 대표 리워크와 실제 화면 통과 후 지정 | 기존 규격과 의미색, 눈높이, 발/총구 앵커, 그림자, 대비 |
| 지역 | 눈보라 레이어 후보 | 배경이 게이트·예고를 가리지 않는 실제 검증 후 채택 |

- 마을과 전투에 동일 해상도 강제 금지. 전투는 작게 읽히는 도트, 마을은 정교한 원화/SD. 동일 인물·재질·광원·세계라는 인상을 유지한다.
- 전투 짙은 자두 외곽 #2B1D2E 1 논리 px(현행), 마을 코드 소품 #241A2C. 외곽선은 자동 굽기와 중복 금지. 상단/좌측 명암, 3~5단계 재질 팔레트부터 시험. 디테일은 실제 표시 크기에서 남는 것만.
- 의미색 우선. 파랑/빨강 게이트와 위험, 아군 파랑, 질주 적 주황 의상, 독침 발광 신호, 거구 체격, 보스 예고를 보존. DESIGN의 배경/연석 ΔE≥20, 도로 L* 30~42와 실제 tests/art·skins 계약 유지. 미적 효과가 경고를 덮지 않는다.
- UI는 짙은 보라색+금색 주요 행동, 색 이외에 글·아이콘·형태로 상태 구분. 숫자 폰트 유지, 본문/패널 위계와 여백 개선. 390×844의 전투 시야, 기존 조작 영역 유지.
- 세계관 시각 소재: lore/WORLD 6절 준수. 모래 고개(기다림/반복되는 표지와 귀환길), 눈보라(명령/무인 초소·레이더), 도시(은폐/크레인·복구 흔적), 숲(망각/균사·추모비), 협곡(책임 회피/가동 설비), 놀이공원(부정/빈 관람차·전구·가면). 악몽/침식/여명은 기존 설정대로 조명과 환경으로 보여준다. 새 규칙이나 서사 추가 금지.

## 5. 제작 파이프라인: 이미지 우선, 기존 계약 보존
현재 atlas.js는 SHEETS의 문자열 배열 또는 {w,h,ops}를 frameRaster→downscale→outline→atlas로 굽고, alts 팔레트·flash·detail·outFrames를 처리한다. PNG/WebP를 단순 파일 교체하는 API는 확인되지 않았다. 이미지 기반 도입은 일회성 공통 변환 도구 및 소규모 UX 연결 작업이 선행되어야 한다.
권장 첫 접근: 원본 투명 PNG/WebP → 고정 그리드 크롭 → 알파/배경 정리 → 픽셀 그리드/계열 팔레트 양자화 → 현행 문자열 격자 또는 기존 래스터 계약과 호환되는 생성 결과 + 메타데이터 → 기존 굽기. 손으로 거대한 문자열을 만들지 않는다. 같은 그림이 모든 자세에서 일관되도록 대표 자세 승인 후 파생. 현재 계약을 만족하는 한 신규 런타임 이미지 로더보다 오프라인 변환 우선. 변환 후 품질 손실·생성 JS 용량이 과도할 경우에만 작은 이미지 시트 입력 어댑터를 별도 UX PR로 비교한다. 원본 후보는 art-concepts, 채택 원본은 art-src 하위에 명확히 분리; 런타임/캐시 목록에 원본 자동 추가 금지. 파일 위치·도구 이름은 구현 UX가 소유권 확인 후 결정.
- 원본 작업 크기 제안: 병사/동료/적은 논리 셀의 4배 이상 격자로 제작 가능, 정수 배율. 정해진 셀 크기/프레임 순서·공통 바닥선·여백·투명 배경·그림자 별도. 프롬프트에 no text, no watermark, no ground disc, no antialiasing at final grid. AI가 정확한 픽셀/프레임을 보장하지 않으므로 후가공 필수.
- 메타데이터 제안: id, source, w/h, anchor, frameNames/순서, muzzle per frame, palette/alt, outline 정책, LOD/detail, worldH, 상태(candidate/accepted), 비교 캡처 링크. 자동 검증은 누락 프레임/겹친 셀/투명 경계/앵커/색/아틀라스 바이트를 확인. 기존 테스트 기대값을 새 그림에 맞춰 느슨하게 변경하지 않는다.
- 파생 자세: 걷기/정지의 발·몸 움직임을 공유하고, 실제 필요한 공격·기절·돌아보기는 별도 자세. 기존 움직임을 활용할 수 있으면 생성 장수 최소화. 프레임 수와 인덱스는 유지. 실루엣이 달라지는 보스 공격은 단순 회전·색 변경으로 대체하지 않는다.

### 기존 규격(외곽선 전 논리 크기; render.js TIER/FRAMES, pix/art.js ANIM/SHEETS, heroines.js 870~)
| 대상 | 크기 | 프레임 계약 |
|---|---|---|
| soldier | 12×12 (외곽 14×14) | 0~3 걷기,4~5 정지; muzzle 6개 |
| sq10 | 16×16 (외곽 18×18) | 동일, muzzle 유지 |
| sq100 | 20×20 (외곽 22×22) | 동일 |
| sq1000 | 28×20 (외곽 30×22) | 동일 |
| medic/sniper | 12×12 계열 | 걷기 4+정지 2, hurt, medic glow, sniper muzzle |
| rocket/flame | 기존 셀 실측 | 기본 6+공격/던짐 2 |
| hero_<id> | 16×20 | 0~3 걷기,4~7 펄럭임 걷기,8~9 정지,10 기절,11~12 스킬,13 돌아보기,14 눈 깜빡 |
| face_<id> | 30×30 | 0 평소,1 외침 |
| captive_* | 기존 셀 실측 | 0~1 손짓,2 슬픔 |
| grunt/runner | 기존 셀·박스 유지 | 0~3 걷기,4~5 돌진 |
| spit/brute | 기존 셀·박스 유지 | spit 0~1 정지,2~4 예고; brute 0~3 걷기 |
| 보스 | 108×104(외곽 110×106), 닻 (55,105) | walk0~3,windup,slam,roar0~1,stomp0~1,dead, 왕관/flash/rage/LOD |
| 소품/장애물 | 기존 WORLD_H 및 그림 박스 | 기존 프레임과 상태별 의미 유지 |

기존 규격만으로 품질 개선이 보이는지 첫 실화면에서 판정. 픽셀 크기가 한계라면 현재 약 190px 버퍼와 제한 상향안(예: 2배 논리 버퍼, 동일 화면 기하·세계 좌표)을 별도 시험 후보로 둔다. 상향은 자동 승인 아님. 도트 밀도·HUD·앵커·프레임 시간·메모리·캐시가 동시에 통과할 때만 추진. 이미지 해상도만 올리고 같은 저해상도에 축소하면 장점이 사라질 수 있다.

## 6. 대표 제작/리워크 주문
수량은 승인된 제작량이 아니라 마스터 스테이지 최소 후보. 기존 그림 대조 후 불필요한 주문은 취소.
| 묶음 | 우선 주문 | 원본 프롬프트 핵심 |
|---|---|---|
| R01 병력 | soldier 대표 걷기/정지 1세트; 통과 후 sq10/100/1000 | rear view chibi blue-uniform survivor soldier facing up the road, existing blue helmet and gold tier trim, compact distinct silhouette, consistent foot and muzzle anchors; preserve existing silhouette envelope |
| R02 동료 | 뭉치 1인 대표 후면/정지/스킬 및 기존 초상 참조; 통과 후 다른 8인 | match supplied Mungchi portrait and town SD exactly: orange hair, navy officer cap, gold epaulettes and megaphone, back view, adult chibi proportions, no redesign |
| R03 적 | grunt 대표, 통과 후 runner/spit/brute와 필요한 지역 복장 | small front-facing cursed green zombie, clear eyes and limbs, worn survivor clothing, distinguish archetypes using existing palette cues, same bounds and anchors |
| R04 환경 | 모래 고개 원경/중경 각 1세트, 소품 4~6개 후보(기존 소품 교체 우선), 도로 질감 샘플 | abandoned desert mountain pass, dusty distant ridges, abandoned road signs, worn vehicle and weathered roadside debris, muted colors, no road or UI in layer, low visual contrast |
| R05 눈보라 | 기존 far/mid/props 재사용, 누락만 제작 | existing snow-base source and preview as exact art direction reference |
| R06 HUD/FX | 기존 이미지·도트·CSS로 대표 화면 개선, 진짜 누락된 아이콘/효과만 | crisp small pixel icon, readable at actual size, consistent dark plum outline, no text |
공통: isolated transparent fixed cells, consistent top-left light, crisp final pixel grid, no letters/no watermark/no ground disc, no changed gameplay footprint, no extra characters. 실제 원화/시트 제공 시 같은 캐릭터 참조. 독립적인 9인 초상/마을 원화 발주 0. 보스 재제작은 대표 실검수 후 결정. 마을 생활 소품/시간대는 G11 기존 매핑과 실제 활성 상태를 사용.

## 7. 로드맵 및 비용(상대 평가, 미실측)
| 단계 | 우선순위 | 작업 및 완료 기준 | 예상 효과 | 난이도/신규량 |
|---|---|---|---|---|
| AR0 | P0 | 최신 main/열린 PR 대조, 기존 시트 자동 렌더링·접촉시트, 390×844 기준 캡처/녹화, A/B/C/U 업데이트. 기존 자산과 실제 적용 매핑 | 중(실패 비용 방지) | 중/0 |
| AR1 | P0 | 변환 도구 PoC, soldier/뭉치/grunt 각 대표 자세 → 전체 프레임 호환, 원본 vs 최종 실제 픽셀 비교 | 높음 | 중상/대표 3종 |
| AR2 | P0 | 모래 고개 vertical slice: 병력 1/10/100/1000, 동료, 적, 우락이, 장애물, 배경, FX, HUD/정산을 같은 상태로 전후 검수. AR1 통과 자산만 사용 | 매우 높음 | 중상/소규모 세트 |
| AR3 | P0~P1 | 아군/동료/일반 적 계열 순차 확장, 필요시 특수병. 동료 9명 정합성 검사 | 높음 | 중상/필요한 시트만 |
| AR4 | P1 | 눈보라 기존 시안 실적용 후 도시→숲→협곡→놀이공원. 지역 단위 PR | 높음 | 중/지역별 |
| AR5 | P1 | B/C 보스와 장애물 선별, 기존 우수 보스 보존, 경고/상태/외피와 FX 검증 | 높음 | 중상/조건부 |
| AR6 | P1 | UI 공통 토큰/패널/아이콘/결과·강화·획득·전환 통일. 다음 출격 우선 | 높음 | 중/소량 |
| AR7 | P2 | 기존 주민·동료·조명·꾸미기 표시와 실제 구조/성장 연결, 필요하면 fallback 개선 | 중 | 중/소량 |
| HOLD | 보류 | 렌더러 전면 개편, 고해상도 강제, 전 마을/초상 재생성, 비활성 기능 아트, 과도한 컷신 | 불확실 | 높음 |

AR은 이 문서 내 작업 묶음 이름일 뿐 PLAN의 신규 작업 ID가 아니다. X-U5/X-U7/7-U3/G11 등과 중복되지 않도록 기존 작업판과 열린 PR을 정리하고 사람이 승인할 때만 실행. AR0~2 우선. 나머지는 수직 슬라이스 품질과 공수 확인 후 범위 확정. 투자 비중의 초기 가설: 전투 객체 30%, FX/동작 20%, 배경 20%, UI/성취 20%, 마을 10%; 실측 공수 아님. 비용이 늘면 마을 추가 아트/지역 확장보다 핵심 전투 완성 우선.

## 8. 검수·성능·완료 기준
- 같은 시드/검수 상태/카메라/품질/화면 크기에서 전후 캡처와 짧은 녹화. L1 1/10/100/1000, L11, L20, L60 및 각 지역 첫 판, 첫 승리/연속 출격/마을·오프라인. 저사양, 작은 폰, 가로, 터치 및 기존 조작을 검사.
- 정적 A/B/C와 6개 점수 갱신. 색을 가려도 게이트 +/-와 위험/보상이 구분되고, 적 종류·동료·병력 단계가 실제 크기에서 식별되며, 움직임에서 앵커/총구/피격 경계가 맞아야 채택. 개선 폭이 작으면 기존 자산 유지. 신규 장수/해상도 자체는 성공 기준 아님.
- DESIGN 카메라: 분대 약 70%, 영웅 발 78% 이내, 기존 충돌·세계 좌표·LOD(1/.75/.5; 보스 .33) 및 TIER 유지. 화면 흔들림·연출로 조작 방해 금지.
- 기존 atlas 1024², 기본 3페이지/지역 1페이지 추가 과거 검수 기록; 실제 새 페이지/바이트/굽기 지연 기록, prepBiome/evict/fallback, lateBakes=0 유지. 변경 시 저사양 CPU 프레임 시간/메모리/빈 캐시 설치 크기/캐시 응답 바이트 실제 전후 측정. FPS 개선율은 측정 전 주장 금지.
- 마을 atlas 파일 691,230 B, 상한 716,800 B(700KiB), 여유 25,570 B. 기존 소품 재사용/중복 제거 먼저. 제한 완화·모든 콘셉트 SHELL 포함 금지. 단계 원화 지연 로딩 및 오프라인 fallback 유지. 신규 그림이 많으면 로딩/캐시 계약 검토를 별도 제안.
- UX 시험: AGENTS에 따른 run/town/art/story 및 변경 범위 skins/bosses/heroines/town-flow 등. 시뮬레이션/저장/SIM/시드 해시 불변 확인; 테스트 실패를 숨기기 위한 기대값 수정 금지. 버전/캐시/머지 절차는 AGENTS 기준. 이 문서 PR은 코드 시험을 새로 실행한 것이 아니다.

## 9. UX 개발 세션 전달 프롬프트
```
너는 숫자부대 돌격의 UX 담당이다. AGENTS.md, PLAN.md 1·3.5·6절, DESIGN.md 4·6절, STORY/lore, work/gpt/DECISIONS.md·G11.md·ART_REVIEW.md를 읽는다. 사용자가 확정한 방향은 기존 파워업의 연장인 전면 그래픽 리마스터이며, 게임 구조와 가독성/성능 유지, 마을/전투 캐릭터 일체화, 이미지 도트의 적극 활용이다. 신규 기능 개발이나 전체 렌더러 개편은 승인되지 않았다.
최신 main과 열린 엔진·UX PR/작업판을 확인하고, 기존 작업과 충돌하는 경우 먼저 작업판 정합화/요청을 한다. ART_REVIEW의 AR0부터 시작: 모든 art-concepts와 art-src, 실사용 이미지·코드 시트를 목록화하고 실제 셀/적용 매핑 및 기존 시안/캡처 상태를 기록한다. 390×844 새 실행과 짧은 녹화로 기존 자산을 A/B/C/U/HOLD 재분류하고 미확인 항목을 분리한다. 신규 그림을 무조건 주문하지 않는다.
AR1: soldier·뭉치·grunt 한 종씩 이미지 원본→팔레트/격자/앵커/프레임을 보존하는 재사용 가능한 변환 PoC를 검토한다. 기존 atlas/SHEETS 경로 우선. 높은 해상도 원본이 190px 버퍼에서 실제 개선을 만들지 못하면 제한적인 상향 실험을 별도 제안한다. 같은 상태/좌표/프레임·충돌을 유지하며 전후 비교, 채택 전 사용자 검수. 원본/생성물/실사용 파일 분리.
AR2: 모래 고개 vertical slice(병력 1/10/100/1000·뭉치·적·보스·게이트·장애물·환경·FX·HUD·정산), 기존 게이트 및 숫자 개선/마을 원화/동료 초상/퍼레이드 차 재사용. 승인된 대표 기준을 나머지 동료·병력·적·지역으로 순차 확장. 눈보라 기존 시안 먼저. 이미지와 코드 효과 혼합 허용, 실제 개선되지 않는 교체는 취소한다. UX 전용 파일만 수정하고 판 규칙/저장/경제/해시 변경 금지.
기존 카메라·LOD·프레임·앵커·muzzle·의미색·경고·캐시 계약, 마을 atlas 700KiB 미만 및 lateBakes=0 유지. 성능·설치 크기 전후 실측과 관련 시험 결과, 사용자 직접 확인 경로를 PR에 남긴다. 이미 적용된 개선 반복 금지. 기능/에셋별 작은 PR로 독립 완료하고 사람의 승인 없이 다음 범위 확대 금지. PLAN 통합 정비 및 작업 ID 확정은 엔진 개발 종료 후 별도로 한다.
```

## 10. 미확인·보류 및 기록
이번 감사에서 브라우저 직접 실행/녹화·애니메이션·FPS 실측은 하지 못했다. GitHub 연결은 가능했으나 이번 세션에서 로컬 실행용 저장소 전체를 확보하지 못했다. 일부 대용량 이미지 묶음 조회 실패. 전체 68개 art 파일과 전체 코드/설정 문장 전수 확인은 미완료. 현재 art-concepts에는 기존 검수 기록과 미채택 시안이 함께 있으므로 AR0에서 정확한 적용 여부/버전/상태를 재검증한다. 각 세부 등급 및 실제 구현 난이도/효과는 잠정이며, 절대적 성능·상용 비교 수치는 없다. 2026-12-07 감사 시 엔진 PR #79~82가 열려 있었으며 이후 상태 변동 가능. 이번 문서 외 변경 없음. PR 머지는 사람이 결정한다.
