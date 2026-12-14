# BT — 전투 제품 완성 상세 설계 및 작업판

2026-12-14 KST / BT-00~02 설계 검토용. 구현·규격 확정·출시 승인 아님.
기준 main `8a3e81aa1dcd84985e4baef56234714d110eb8a2` (#392), S9 개발 `1c4d9fec041346ff4a85098ec77bd8a2c1f65fc1` (#389). [3트랙 계약](PRODUCT-TRACKS.md), [AGENTS](../../../AGENTS.md), [PLAN](../../PLAN.md).

## 0. 작업판 / 게이트

| ID | 담당·산출물 | 현재 상태 / 선행 |
|---|---|---|
| BT-00 | 총괄: 실제 제품/정책 기준 분리, S9 증거·잔여 인수 | 정적 확인 완료 후보, 이 PR 독립검증 |
| BT-01 | UX/성능: U02-B 실제 표시·접점·기존 예산 인수, 파일/표시 A/B | 설계 후보, #390 owner 확정/실측 HOLD |
| BT-02 | UX/아트/콘텐츠: 화면·식별·수직 슬라이스 및 결손 요청 | 설계 후보, 사용자 승인 대기 |
| BT-03A | UX/아트: 첫 전투 정적 sprite, HUD·게이트 숫자 배경 제거·조작·결과 대표 슬라이스 | HOLD: S9 승계, ST-04/06·BR10, 승인된 U02-C/B 파생 |
| BT-03B | UX/아트: 혼성 병과·영웅·무기/탄종·정예·보스 cue·고화질 컷인 및 방어시설 | HOLD: 03A 독립검증 |
| BT-03C | UX/아트: 6지역 배경·장애물·필수 효과·선택적 모션 확대 | HOLD: 03A/B 검증·납품 승인 |
| BT-04A | 콘텐츠/G01·C01·N owner: P01 15판·진행/VN 정합 및 실제 플레이 | HOLD: ST-04/06·BR10, 대표 03A |
| BT-04B | 콘텐츠: P02~06 100판 및 해금·정예/보스 배치 | HOLD: 04A·승인된 배치; C2 미결 제외 |
| BT-04C | G02/G03 owner 협의: 무한·방어 모드 콘텐츠/표현 통합 | HOLD: 03B/C 및 현행 모드 계약 |
| BT-05A | 테스트: 기능/그래픽 차등, 실제 모바일 및 콘텐츠 회귀 | HOLD: 03/04 |
| BT-05B | 독립검증: 정규 후반·복합 최대 부하·실기·PWA/정산 증거 | HOLD: 05A; 총괄 S9/BR11과 합의해 한 번 실행 |

작업판은 본 문서 §0을 갱신한다. 247 ID, 콘텐츠 정의, 에셋, 성능 규격, 사용자 승인 원장은 각각 기존 정본만 유지. 신규 SSOT/별도 런타임 catalog 없음. 구현 PR 수 6~9개 + 설계/독립검증 2~3개 추정; 아트 생산·공통 총괄 PR 제외. 독립검증 및 사용자의 승인 전 제품 변경 금지.

## 1. BT-00 — 제품과 정책 기준

| 대상 | 확인된 내용 / 해석 |
|---|---|
| main 실제 제품 | patch.js v2.107.1; #392는 제품 설계 문서, S9 후속 승계 아님 |
| S9 개발 제품 | patch.js v2.108.0; #389 머지 SHA 1c4d9fe, 검증 HEAD f6d6216 |
| 직접 비교 | main.js blob 0b03abad→e9274ea2; render.js 8bcb13cf→0d4478d6; campaign-session.js 9f9c0e58→102bc0f7; endless-product.js 67fce603→9a10f905. 모두 다름. main/개발 동등하다고 주장하지 않음 |
| CD 인수 | [CD-AR-HANDOFF](../combat-design/CD-AR-HANDOFF.md) E08 GO는 인수 증거. E08의 당시 v2.102.1/BR rules10/state4는 최신 제품 버전 아님. 이후 #375 본대 총기 복원·#384 보스 계약 등 현행 승인 차이를 존중 |
| AR-EQ | [AR-FEATURE-EVIDENCE](../base-remaster/br-c-functional-analysis/AR-FEATURE-EVIDENCE.md) 247 ID는 legacy 인수표이며 신규 제품 PASS 표가 아님. [AR 재개 작업판](../base-remaster/br-c-functional-analysis/AR-RESUME-WORKBOARD.md) S9/S10, 기존 owner의 공식 판정표 및 #373 잔여 시험 인수 요청 |
| 최신 정책 | main의 [SCENARIO](../../lore/SCENARIO.md), [FOE-BOARD](../base-remaster/FOE-BOARD.md), [ART-PIPELINE](../base-remaster/ART-PIPELINE.md), [ART-DELIVERY](../../art-concepts/ART-DELIVERY.json); 개발 브랜치의 구 아트·서사를 최신 승인으로 덮어쓰지 않음 |

### S9 증거 및 담당 경계
- [#389](https://github.com/Ssuuks/Webpages/pull/389): exact head f6d6216, 653/653 인수. 대표 브라우저 28행 PASS23 / APPROVED-DIFF1 / PARTIAL4. F30-02 대장 수동 자동 OFF 승인 유지, F31-01~09 대표 조작/표현/예고 PASS. F31-10 성능, F33-01/02 실제 음향·진동, F33-04 Wake Lock/품질 부분. 구 캠페인 재시작 및 무한 보스 직후 저장 두 P1 수정은 개발 브랜치에 있음. Galaxy 실청·물리 진동·Wake Lock, 정상 난이도 17→19 연속 완주, 최대 복합 부하 잔여. 제목/HUD 겹침·결과 내부 문자열 squad는 P2 후보, 사용자 영향에 따라 수정.
- [#390](https://github.com/Ssuuks/Webpages/pull/390) draft head 67e1de35d32443d78f08c48322ea27ea50316bef: [ART-TECH-SPEC 고정 제안](https://github.com/Ssuuks/Webpages/blob/67e1de35d32443d78f08c48322ea27ea50316bef/squad/work/base-remaster/ART-TECH-SPEC.md). 기존 owner가 공통 LOCK 제안·규격 PILOT·실측·S9-D/E 및 총괄 승계 관리. BT는 해당 결과를 소비하며 동일 모션 코덱 비교/공통 규격서/공식 S9 판정표를 중복 작성하지 않는다. BT 추가 시험은 새 전투 파생 실제 적용 증분, 접점·가독성·복합 장면. 겹치는 실기·후반 시험은 동일 SHA/fixture/로그의 증거 공유, 제품 변경 후 영향만 재시험.
- 열린 #393 VN 상세 설계, #381 아트 모션, #373 S9 증거, #376 검증 전용을 건드리지 않는다. 총괄의 S9 승계와 ST-03R→ST-04/06→BR10 승인을 기다린다. #366 통째 재머지 금지. 착수 시 실제 최신 승인된 main 재고정; S9 개발 SHA는 설계 증거일 뿐 BT 구현 base 아님.

## 2. BT-02 — 화면/플레이 계약

기존 2D 원근 러너·좌우 조향·자동 사격. 새 카메라/렌더러/엔진 없음. 전투 판단의 우선순위는 **위험/안전 경계 → 선택지/수치 → 조향 위치 → 병력·영웅·적 역할 → 장식**. 화면 작을수록 장식을 먼저 줄이고 의미는 유지.

| 영역 | AS-IS 확인/인수 | TO-BE / 합격 조건 |
|---|---|---|
| 투영·입력 | render.js가 view.js project, core 좌표, pix/atlas 및 telegraph-view를 소비. #389 터치/키보드/일시정지 대표 통과 | 같은 camera/world 좌표·lane·hit geometry; 캐릭터 하단 접지, 원근 변화·crop 안정. 손가락에 가려지지 않는 현재 분대와 전방 선택. 버튼/컷인이 조향을 먹지 않음 |
| 상단 HUD | #389 실제 병력/코인/진척, 특수병 칩, 스킬 게이지; 제목 겹침 P2 | 병력 숫자 최우선, 진행·보스 HP/상태·일시정지 고정 영역; 장식이 수치/예고를 가리지 않음. 기존 특수병 레벨/효과·탄종 표시를 아이콘+형태/텍스트로 구별. 정보 과밀 시 부차 표시 축소, 숨겨진 신규 규칙 없음 |
| 아군 본대 | #389 병력 10·100 묶음 표시, 기존 tiers 및 draw 예산 | 기존 1/10/100 등 표시 의미 및 실제 승급을 유지; 병사·장교·장갑차·전차 외형/무기/티어를 작은 크기에서 구별. 개별 병사 수만큼 draw 금지. 기존 혼성 대형, 수치, 폭/충돌 유지 |
| 영웅·특수병 | #389 대장 뭉치·로켓병·수동 컷인; roster의 HERO_IDS는 전체 최신 캐릭터 목록이 아님 | 기존 출격 snapshot과 발동 cue로 선택된 SD·아이콘·컷인만 표시. 지원 직접공격 제거 등 승인 현행 hero 계약과 등록 여부 확인, 미구현 신규 영웅은 owner/ST에 요청. 자동 대장 스킬 OFF 유지. fullbody를 SD로 억지 축소하지 않음 |
| 총기·탄종 | #375 본대 SMG/Shotgun/Rifle 무유도; 기존 특수병/영웅 무기 별도 | 총기 실루엣/산탄·연사·소총의 차이는 현재 발사 event만 표현. 탄종은 동일 기본 탄 + 전기/독/관통 등 승인된 효과 기호, 작은 탄에서 색만 의존하지 않음. 미사일/저격 보조 유도 등 기존 계약 유지. 새 효과·수치 금지 |
| 적·특수·보스 | render.js pix/art, bosses, telegraph-view, core projection; FOE-BOARD 기존 16 ID | 기본/질주/거구, 방패·얼음·자폭·수레 등의 silhouette 우선. 예고·활성·해제는 동일 엔진 cue, 타격 영역과 그리기 좌표 동일. 보스 단계/약점/격앙·차단 시각화 기존 상태 소비. 사망/피격 애니메이션 길이로 판정 지연 금지 |
| 게이트·장애물 | #389 네 연산, 벽 숫자 공개·회피 대표 통과 | +/-/×/÷ 연산 기호와 숫자 화면 중앙 읽기, 이득/손실의 색+부호/형상. 벽/문 HP·숨김·나침반·위험 구역 현행 공개 시점 유지. 포격/폭발/독/톱날 등 cue 가림 금지 |
| 배경 | pix/ground·biome cache 기존 | 사막/눈보라/도시/숲/용암/놀이공원의 색·도로 밖 오브젝트·원경 변화. 주행 가능 도로·차선 경계 명확, 침식 보라색은 국소·외곽 위주, 판정 없는 배경과 실제 장애물 혼동 방지. 정적 층·기존 원근·cache 재사용 |
| 방어전 | raid-session 및 render.js townprops/settlementart 연결, #389 시설 화면은 검증했으나 실제 전 시설 혼성 표현 미완 | 바리케이드·감시탑·기관총·박격포·램프·탄약고·종·의무실 기존 8역할의 작동·파손·내구를 해당 G03 상태로 표시. VD 구매/복구·시설 상태 표시와 디자인 일치. 피해/파손 확정·회복·정산 권위 불변 |
| 출격/결과 | A01 및 기존 화면/정산/continuation | 확인 전 반복 출격 차단, 명확한 선택/장착 정보, 결과 승패·별·보상·다음 행동. 정산 실패 시 기존 재시도; 성공 후 기존 VN 호출/VD 복귀 순서. 최초 마을 이전 강제 hub 금지 |

### 2026-12-14 사용자 추가 결정 — 게이트 숫자와 컷인

- **게이트 숫자 배경 제거(P1, BT-03A).** 사용자 지적은 게이트 전체 색상의 변화가 아니라 숫자 뒤에 게이트와 별개로 생기는 사각 배경이다. S9 고정 render.js `cellLabel`(약 2248~2264행)의 `scale === 2` 조건에서 `ctx.fillStyle = st.out; ctx.fillRect(...)`로 숫자 뒷면을 칠하는 코드가 직접 원인 후보로 확인되었다. 승인된 기존 패널 색(양/음/중립·특수병), 선택/피격/역전 효과와 연산 규칙은 유지. 해당 숫자 전용 사각 채움만 제거하고 흰색 글자·글리프 외곽선은 유지한다. 기존 특수병 아이콘 자체의 테두리/배경은 대상 아님. 선택 강조가 별도 숫자 배경을 다시 만들지 않는지도 확인. 320×640/390×844 high/low에서 가까운 큰 숫자와 작은 숫자, +/−/×/÷, 0 교차 및 선택/사격 상태 실제 화면 비교. 숫자 대비가 부족하면 글리프 외곽선만 최소 개선; 패널 전면 리디자인 금지. 실제 사용자 현상 재현은 구현 단계에서 확인한다.
- **고화질 컷인(P1, BT-03B).** S9 render.js `heroCast`, `drawCut`, `drawBossCut`, `overlay` 확인: 영웅 전투 첫 스킬 및 보스전 첫 스킬 0.8초, 보스 등장 1.4초(등장 후 0.2초 시작), 별도 고DPR 얇은 덧캔버스는 현재 제목 중심이고 이미지/띠는 전투 버퍼에 그린다. 기존 덧캔버스 또는 동등한 기존 UI 표현 경로를 활용해 승인된 정적 고해상도 원화의 얼굴/상반신 및 보스 원화 crop을 기기 DPR에서 직접 합성. 기존 발생/지속 시간·비차단 입력·기존 cue 보존; HUD·게이트·적 경고를 가리지 않는 기존 안전 영역 우선. 전체 렌더러 해상도 상승/전투 정지/매 발동 컷인/모든 캐릭터 전용 CG 강제 금지. 투명 원화 1024×1536 수준 보존, 정적 컷인 가로 1024×512 내외 파생은 후보(실제 띠 크기 및 crop으로 결정), 360×640 Animated WebP는 선택적 확대 연출 원본 활용 후보일 뿐 필수 아님. 정적 우선, 미납품/로드 실패/저사양은 기존 초상·도트 fallback. #390 owner와 U02-B 파생 및 예산 합의 후 실제 표시·가독성·DPR·로드/메모리 A/B를 검증한다. 기존 발동/보스 진입/정산 결과 변경 없음.
- **본대 사격 엔진은 별도 세션 소유.** 사용자 지시: 본대는 적을 노리지 않고 적 유무와 무관하게 전방 연속 사격, 특수병 등 기존 고유 조준 공격과 분리. #375 및 S9 `catalog/battle-allies.js`의 forward 설정은 확인되었으나 실제 런타임 원인/동작은 미확인. BT에서 엔진 수정/원인 판정/중복 PR을 진행하지 않는다. 별도 전투 담당의 검증·승인·승계 결과를 인수하고 그 후 BT에서 시각적 표현 정합만 확인한다.

기존 경고의 바닥 영역/남은 시간/발동 상태는 원본 cue의 정보량을 보존한다. 적 sprite의 불투명 폭을 hitbox로 사용하지 않는다. 그래픽상 공격/피격과 엔진 clock 일치; 장식 VFX에 game RNG 사용 금지. 본대·적 상태/피격·피해·상성·발동·receipt 변경은 BT 표현 PR에서 금지.

### 대표 화면 (설계 와이어프레임; 실제 캡처 아님)
390×844 기준, 320×640 재배치 필수. 실제 CSS safe-area·기존 화면 비율로 조정. 기존 canvas 버퍼 195×422 사례를 레이아웃 px와 혼동하지 않는다.

```
┌─────────────────────────┐
│ 병력  124   진행 ▰▰   || │  상단 정보 / 일시정지
│ 특수병 칩 / 활성 탄종     │  기존 슬롯 범위
│       보스 HP (조건부)    │
│       원경·지역 실루엣    │
│     적/보스·공격 예고      │  앞쪽 위험 읽기
│    +12   |    ×2         │  선택 기호·숫자
│      안전/위험 차선       │
│     분대 10/100 묶음      │  조향 가시 영역
│     대장 SD + 특수병      │
│      스킬 버튼/게이지     │  기존 수동 발동
└─────────────────────────┘
```

HUD 고정 px 신설 확정 아님. 보스 제목/컷인은 안전 영역 또는 짧은 비차단 overlay 후보; 실제 경고를 가리면 축소/비표시. 선택/보상/결과 화면도 기존 UI 진입과 뒤로가기 계약을 유지.

### 수직 슬라이스
A: P01 초반 실제 첫 출격(병력12 기준 기존 L1, 두 연산 선택→증원→기본 적→정산), 정적 fallback 대 신규 정적 병력/기본 적/뭉치·도로 대표 파생. 아직 P01 L1의 신규 115판 데이터 확정 아님. B: 승인된 혼성 분대/특수병과 실제 보스 예고 fixture, 신규 도입 전후 동일 피해/회피/phase. C: 마을 방어 실제 시설 파손→확정 결과→VD 복귀. A 먼저 사용자 실제 모바일 화면 확인, B/C 확장. VN/VD 새 구현이 미승계면 기존 호출/화면 유지, 가짜 보상·가짜 scene 엔진 금지. 각 슬라이스 normal/low, cold/warm, fallback 실패, 실제 입력·저장/reload 포함.

## 3. 아트 인수 / 결손 (요청판, 새 registry 아님)

main 고정 ART-DELIVERY JSON: 전체 demands137/assets5/bindings23. `battle.` prefix만 demands40(REQUESTED25/HOLD9/READY6), bindings11(승인 asset2, 승인 fallback4, HOLD5). READY6은 사막 road/sand 2개, 연산 gate 3개 및 일반탄 1개의 승인 fallback 포함; 새 전투 sprite 실물 READY 6개라는 뜻 아님. 다른 prefix의 vfx.battle.hit, background.c1-p01.battle.far/mid, ui.battle.hud/skill.mungchi/result는 READY. town.facility.watchtower REQUESTED. 이는 정본 상태 카운트이지 실제 런타임 적용 검증 아님.

| 분류 | 재사용 / 실제 결손·요청 | 우선 |
|---|---|---|
| 기본 병사·대장·적·보스 | 기존 도트 atlas fallback, AP2 병력/특수병 채택 원화 및 AP1 Clean은 제작 입력 후보. soldier/grunt/mungchi/basic normal/rage 5 binding HOLD. 먼저 각 승인 정적 파생 1개 및 접지, 작은 화면 구별 검수 | P0 |
| 아군·특수병/영웅 | 장교·장갑차·전차·특수병 및 추가 영웅: 현재 prefix40 내 별도 demand 없음. 실제 카탈로그 IDs/기존 manifest 납품을 대조하여 기존 관련 demand 재사용 또는 아트 owner 등록 요청. 모든 후보에 전용 애니 요구 금지 | P0/P1 |
| FOE | FOE-BOARD 기존 16 ID, 대표 조형 15종(도약 미채택). battle.foe 11 demand 중 grunt/fire HOLD, 나머지 9 REQUESTED. leap/healer/thief/mole/cannon 5 미등록; 기존 행동·최초 배치 확인 후 등록 요청. 채택 원화와 실제 atlas는 분리 | P0/P1 |
| 보스 | 6지역 주 보스 REQUESTED; generic basic 2 HOLD; last-parade HOLD P2. BOSS-ART-BOARD 및 최신 manifest 우선. 중간보스·장교·균사 후보는 승인 상세 등록/배치 확인 전 신규 ID 발급 금지 | P1 |
| 배경 | 사막 road/sand + far/mid READY 상태 재사용 검증. 다른 5지역 기존 biome 도트 우선, 새 파생 layer와 장애물 식별 검토 후 필요한 demand만 요청 | P1 |
| 무기·탄종/아이콘 | 일반탄 fallback READY, 3 본대 총기와 효과 기호·특수병 아이콘 최신 아트 원본/manifest 대조, 실제 런타임 결손은 art owner 확인 후 등록; 불필요한 별도 탄 모델·무기 종류 추가 금지 | P0/P1 |
| 게이트/장애물 | gate 3 fallback READY; wall/shot-gate/crate/cage/armored-door/drum/drum-roll/saw/poison-pool/boulder REQUESTED, fire/shutter HOLD. 나눗셈 표현은 기존 연산 renderer와 실제 가독성 검증, 독립 이미지 의무 아님 | P0/P1 |
| 방어 시설 | 기존 townprops 및 VD 공통 원화 디자인. watchtower 이외 8시설 상태별 필요 납품을 VD/아트와 합의; 동일 상태에 중복 원화 제작 금지. 파손은 기존 이미지 overlay 가능하면 우선 | P1 |
| 컷인·효과 | 기존 HUD/skill/hit/result fallback 및 승인 AP1 Clean; 상세 360×640 제품 후보(원본 유지), 필수 cue·정적 fallback 먼저. 선택적 애니는 정적 통과 후 | P1 |

아트 담당에게 전달할 단위: 실제 gameplay ID/기존 demand 또는 등록 요청, 채택 Master/Clean manifest ref, 대표 화면 표시 크기/anchor, crop/필수 pose, 상태·가독성·공개 가드, P0/P1, 승인 조건. 승인 전 신규 키·binding·READY·원화 재생성 없음. 실제 binary/개별 제작 manifest 전수 검수는 이번 설계 범위 밖. 최신 아트 PR의 원화 보유와 제품 납품을 동일시하지 않는다.

## 4. BT-01 — U02-B 표시 및 성능 인수

#390 제안은 기존 owner의 단일 규격서에서 관리. 아래는 전투 적용 요구의 요약 및 기존 측정 참조이며 별도 확정 규격이 아니다.

| 대표 draw (#389, buffer→CSS) | anchor buffer 좌표 | #390 PILOT 파생 상자 |
|---|---|---|
| 병력10 18×18→36×36, 100 22×22→44×44 | (9,17)/(11,21) | 64×64 RGBA PNG→atlas |
| 대장 18×22→36×44 | (9,21) | 80×96 |
| 특수병/일반 적 14×15→28×30 | (7,14) | 64×80, 대형 96×96 |
| 사막 보스 56×54→112×108 | (28,53) | 192×192/가로 256×192 |
| 선인장/통 6×7~10×12/5×6~7×7 buffer | 하단 중심 | 32~128 long, atlas |
| 특수병 HUD CSS 366×32, (12,122.2) | 기존 UI | 최대 칩·아이콘 실제 실측 |
| 확대 컷인 | 미계측 | 360×640 PILOT contain |

원본/제작용 Clean과 파생 분리, 원본 비율 유지. 사용자 최근 제작 한계(360×640 애니, 투명 고해상도 원본 약 1024×1536 및 유사 1500×1000 상자, 9:16 중심)는 아트 담당과 #390 owner에 전달할 방향이며 전투 atlas 크기 확정 아님. 작은 SD는 union crop/padding·공통 bottom anchor, 기존 LOD 및 nearest/pixel 스타일을 실제 검수; 필수 정적/필수 pose 우선, per-entity 상세 animated WebP 0개 권장. 기존 atlas/캐시 이용, 상세 컷인에서만 선택적 모션 1개 후보. motion은 cue의 engine time과 독립 재생 표현, 중단/low/failure static fallback. atlas lateBake=0 목표. 기존 quality 전환 로직 유지. 새 로딩/코덱 체계 또는 메모리 원장 신설 금지.

### 성능 OBS / PILOT
#389 Chromium 390×844 DPR3, 장18 실제 생성 240프레임씩: 병력17,089, 적21, 투사체82~84. 1× rAF p50/95/99 16.7/16.8/16.8ms, tick .6/1.4/2.0, draw1.4/2.2/3.1, >50ms 0. CPU4× rAF p95 33.5~50, p99 99.9~100.1ms, >50ms 7/12프레임(2.92~5%); 1회만 autoLow 전환. 정상 정규 17→19 완주·복합 최대·실기 PASS 아님.

#390 owner 제안 인수(60Hz 중급 실제 Galaxy / low): raw rAF p50/95/99 ≤17/20/33.5ms / ≤33.5/33.5/50ms; >50ms ≤0.5%/1%; tick p95 ≤3/6ms, draw ≤4/8ms; 입력→표시 p95 ≤50/100ms·누락0. 동일 checkpoint/trace A/B p95 증가 ≤2ms, p99 ≤4ms, draw p95 +1/+2ms, >50ms +0.5%p 이내, 절대 상한도 준수. 신규 전투 visual 초기 전송 ≤2MiB, decoded incremental ≤8MiB PILOT, 기존 biome keep3, current+next 필요한 것만. 압축 용량≠디코드 메모리(1024² RGBA 약4MiB); heap/RSS/GPU 측정 가능한 값 별도. 수치는 총괄 승인 및 실측 전 HOLD.

시험 계획: A/B 동일 seed만이 아니라 checkpoint·입력·entity/cue count 동일. 정적 fallback과 새 파생 비교. 정상 생성 L1, 혼성/보스, 실제 17→18 및 정규 18→19, 시설 복합 방어. 240 frames smoke, 정규 전투 전체/연속 반복 및 장면 3회 이탈/복귀, CPU4× stress(실기 대체 불가), Galaxy 60Hz 및 native refresh 기록, 320×640/390×844, high/low/manual/auto. raw rAF, tick합, draw, projection/HUD/save dispatch/잔여 callback 및 IDB latency 별도, 최대 draw/cull/atlas/decode/입력 event count. 정상 생성·승인 fixture만, 인위적 engine cap 개체 주입 금지. S9 공통 측정과 중복하지 않고 같은 증거 인수, 신규 파생 영향만 재시험. 실패하면 optional 모션/장식→로드 시점→atlas 파생 최적화 순; 판정·속도·적 수 변경 금지. 자동 low 정책 변경은 실기 재현 및 별도 승인.

## 5. BT-04 — 115판 콘텐츠 구성

현 AR 재개 정본의 G01 L1~60 생성/학습/회차 경로와 최신 115판 승인 시나리오는 별개. 실제 115판 구현 완료 아님. G01/C01 소유 기존 생성·catalog·progression에 매핑, 전역 레벨/회차/기존 저장·별·해금 의미 ST-04/06/BR10 승인 전 변경 금지. 아래 누적 수는 산술 검토용, 전역 runtime ID 아님.

| 월드 | 판수/누적 | 전투 설계 입력 (승인 앵커는 SCENARIO) |
|---|---|---|
| P01 모래 고개 | 15/15 | 기본 L1·질주 L5·거구 L10; 기존 기초 게이트/회피/보스; L15 우락이·첫 정착 |
| P02 눈보라 기지 | 20/35 | 방패 L6·얼음 L11; 첫 방어 P02 L5 이후 계약; 빙수, 의무/박격포/장교 후보는 승인 배치 확인 |
| P03 무너진 도시 | 20/55 | 자폭 L5·수레 L6~9, 서로 다른 예고/폭발; 와장창. 쪽지 L10 앵커 |
| P04 버섯 숲 | 20/75 | 독침 L1~5·오염 L11~15·분열 L16~19; 뽀글이, 이슬 L10 지급 앵커. 균사 신규 방향 후보 별도 |
| P05 용암 협곡 | 20/95 | 불 L1~5, 굴착 후보·화르륵; 영차 L5, 전력 관련 서사/외형과 전투 규칙 분리 |
| P06 놀이공원 | 20/115 | 기존 적 재조합·게이트 도둑 후보·곰곰이, 짤랑 발견/정착 별도. C1 종료 후 보상/해금 기존 권위 |

판별 기존 schema의 실제 필드를 확인한 뒤 월드/local level→기존 canonical ID, 생성 profile(적/게이트/장애물/보스), 학습/난이도·attempt 조건, 승인 전후 VN occurrence, 최초 승리/별/지급/해금 fact를 기존 정본에 등록. 이 표로 새 schema/전역 번호·수치 확정하지 않음. 첫 도입은 짧은 기존 안내·안전한 선택, 이후 조합/보스에서 숙련 확인; 반복 구간 내 핵심 플레이 5~10분 확보 여부 실측, 신규 해금은 분산. 중간보스 패턴은 기존 조합 우선, FOE §5 승인 상태와 실제 등록을 비교해 미결은 owner 승인. 기존 무한/방어전 계약 보존, 신규 C2 상세·자동 영웅 스킬·새 경제·새 모드 제외. CD-BAL 전에는 잠정 기존 수치/승인된 조정만 사용, 임의 난이도 완화 금지.

115/115 ID/참조/발생 조건 정적 검증, 모든 판 시작/종료·보상/해금 데이터 경로 자동 검증(실제 제품 생성·대표 seed 및 기존 runner), 월드 시작/새 기믹/마지막 보스·필수 VN/실제 첫 마을 및 첫 방어 실제 UI, 각 월드 정상 플레이 표본 및 사용자 지정 구간. 115판 전부 사람이 완주했다는 주장은 실제 증거 없으면 금지. 밸런스는 CD-BAL 후 정규 진행/난이도/연속 완주 검증.

## 6. BT-03~05 실행 지시 / 승인

1. BT-03A: 승인 main/공통 규격·사용할 exact artKey/assetId 및 fallback 확인. 기존 render/pix atlas/manifest 소비 경로에서 최소 표현 변경. 기존 registry 생성·캐시 경로 재사용, main.js/index/sw 공용 수정은 owner와 조정. 최초 슬라이스 capture(변경 전/후 같은 state), 사용자 화면 리뷰. 제품 판정 동일 증거 없으면 HOLD.
2. BT-03B/C: 병과/보스/시설과 지역별 확장. 신규 ID/pose/규칙 요청은 owner에게; 아트 양산 전에 대표 파생/화면 승인. optional 모션은 static 성능 통과 후 별도 증분 검증.
3. BT-04A/B/C: 승인된 콘텐츠를 기존 data/catalog/생성 계약에 반영. P01 실제 15판이 먼저, 이후 100판 batch 및 무한/방어. VN은 기존 stable route/continuation, VD는 공통 조회/결과 fact 소비. 제품 코드가 scene/해금·receipt를 직접 수정하지 않음.
4. BT-05: 관련 ID 변경 영향 및 기존 시험 재사용. 동일 input/seed/checkpoint에서 표시만 변경한 경우 tick별/종료 stateHash, PRNG/피해/상성/정산 receipt 및 기존 저장/복원 동일. 콘텐츠가 승인 변경되면 같은 판 hash를 억지 보존하지 않고 승인 차이와 새 계약 시험 기록. 정상/low/fallback/오프라인/SW 갱신/다중 입력·중복 출격/승패/reload/복귀, 실제 보스 경고/피격 회피 및 시설 파손. 기존 P0/P1 재발 및 신규 0, 실기와 성능 절대 목표 확인. P2는 근거·영향·수용 승인. 공통 owner의 BR11/출시와 연결, BT PASS 단독 출시 아님.

| 사용자 검토 안건 | 권장 / 대안·비용 |
|---|---|
| 화면 스타일 | 기존 2D 원근 + SD 리마스터. 3D 또는 전면 renderer 교체는 입력·접점·성능 재검증 비용 큼, 제외 |
| 파생 우선 | 정적·공통 필수 pose 먼저. 360×640 상세 모션을 개체마다 쓰는 안은 메모리/가독성 비용 때문에 제외 |
| 규모 표현 | 기존 티어 묶음·HUD 수치 유지, 새 외형으로 성장 체감. 1인 1sprite 모델은 부하 증가/규칙 혼동 |
| 첫 사용자 리뷰 | P01 초반 대표 화면 먼저, 그 후 보스/혼성/방어. 6지역 일괄 제작은 재작업 위험 |
| 성능 | #390 PILOT 인수·기존 quality 유지. 목표 승인·실기 tail 증거 전 규격 LOCK/새 품질 알고리즘 금지 |
| 콘텐츠 | 115판 승인 분량 유지, 실제 전역 ID/배치·미결 신규 적 및 영웅은 기존 owner 승인 후. 새 기능·C2 확장·수치 확정 보류 |

모델 배분: 03A/B High, 단순 승인 에셋 연결/콘텐츠 등록 Medium~High, 04A 진행/서사/정산 정합 High~Extra High, 05B 별도 Extra High/Pro급 독립검증. 복잡한 계약은 총괄에 되돌리고 반복 단순 작업은 낮은 비용 모델. 사용자는 화면/플레이 결과와 승인 차이 중심 확인.

## 7. 이번 설계 PR의 검증과 한계

원격 GitHub API로 main/S9 SHA, #389/#390/#392 상태, open PR, AGENTS/PLAN/PRODUCT-TRACKS, CD 인수, AR 인수/증거, FOE/ART 정책/ART-DELIVERY, SCENARIO, 제품 핵심 파일 일부 경로·blob·import 및 #389/#390 보고서를 대조. 설계 수치와 관측/제안 구분. 코드/버전/저장/아트/공식 동등성 표 수정 없음. 직접 제품 실행, 실제 캡처·개별 binary 검사, 신규 성능 측정, 115판 생성 전수·실기·전체 공식 AR-EQ 판정표 독립검증은 수행하지 않음. #373/S9 공식 표 및 #390 최종 실측은 owner 인계 필요. 따라서 BT-00~02는 설계 검토 후보이며 기술 완료/실측 합격 아님. 최종 U02-B 상세 파생·실제 화면 좌표는 대표 적용 후 확정. 독립검증 및 사용자 머지/구현 승인 요청; #390 또는 S9 branch 직접 수정/머지 금지.
