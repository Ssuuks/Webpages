# S8 U01/U02/U03/P03 제품 인수

기준 `f8f0d488` (#363 → 기준 main), 후보 v2.108.0 / BR10 / L2 11. 본 표는 ASIS-FEATURE-MAP 247와 AR-FEATURE-OWNERSHIP에서 S8의 30개를 그대로 인수한다. 정산·판정·시드·성장·기존 디자인의 소유자를 바꾸지 않았다. **검증 범위가 설명 전체를 덮지 않으면 부분/미검증으로 유지한다.** 독립 검토 및 종료 게이트를 대신하지 않는다.

| ID | 현재 제품 경로 | 증거 및 판정 |
|---|---|---|
| F29-01 | main.goTitle/renderTitle → townview | 제품 대역 마을 회귀·Chromium 판 저장 후 타이틀 — 부분, 시설 전수는 아래 |
| F29-02 | main.openLevels/renderLevels/fillCard | 실제 출격·S7 2회차 카드와 재접속 인계, L2 연타 대역 — 부분(회차별 UX 추가) |
| F29-03 | main.openLoad/renderLoad → ownerAct | 코드 연결 — 미검증: 전체 보급 할인/선택 조합 |
| F29-04 | main.openHero/openUpg → A01 M02/M04 | 제품 대역 소유자 경로·강화/실패·시설 진입 — 부분(지원 UI 전수 제외) |
| F29-05 | main.openPick/renderPick/renderRest | E07 실행/제품 대역 무한 인계 — 부분, 실제 카드·정비 UI 추가 |
| F29-06 | main.finishNow/result + renderResultStats | 제품 대역 첫 보상·이어하기·직접 방어·복구; 실제 UI 통계 전수 미검증 — 부분 |
| F29-07 | main.openBuilding → 각 view | 제품 대역 모든 마을 화면 열림, 시설 지불/거절 — 부분(실제 터치 동선) |
| F29-08 | main.show/armHistory/popstate | Chromium 전투→일시정지와 백업→설정→일시정지→같은 판 재개, 연구소→게시판→마을 뒤로가기 통과; Galaxy 제스처 별도 |
| F30-01 | main.currentInput/onDown/onMove 및 keydown | Chromium 390×844 키 이동·실제 터치 입력 드래그/홀드·재접속 — 브라우저 계약 통과, 실기 감각 별도 |
| F30-02 | main.pressSkill/updateHeroUi → BR input | 실제 Chromium L3 뭉치 수동 터치/키 중복 1회와 자동 ON/OFF 확인 — 부분(활성 링 수정 및 재접속 검증 완료; 기존 자동 타이밍 대조 별도) |
| F31-08 | main.showGuide/watchTips/endTutorial | 실제 최초 출격 키 입력·이동, 안내 반복키 억제 — 부분 |
| F31-09 | main.startAttract/frame | 비실전 BR로 구분; 타이틀 렌더 경로 확인 — 부분, 상태 무변이 재측정 필요 |
| F31-01 | campaign-view → render.drawRow | 기존 BR cue/행 시각화 유지; actual gate preview 대조 — 미검증 |
| F31-02 | render.drawFoe/drawBoss/drawWall | art 자동 시트 검사, E08 판정과 표현 인수 — 부분; 취약 화면 직접 비교 추가 |
| F31-03 | render.formationPlan/drawMember/drawSpecial/drawHero | art 기존 대형·병과 테스트 — 부분, 실제 편성 화면 추가 |
| F31-04 | main.updateHud/showHudCoins → BR display | 제품 경로 렌더 확인; 수치‑HUD 동시 계측 추가 — 미검증 |
| F31-05 | main.setBossPats/updateEta/updateSpChips | E08 소유 증거 재사용 가능; 현재 연결 대표 경계 추가 — 미검증 |
| F31-06 | render.drawBullets/drawSpits/drawDecals/drawFx | 기존 art 시험 일부 인수; 실제 예고/판정 비교 추가 — 부분 |
| F31-07 | render.renderBossTitle/drawBossCut + cues | 기존 보스·스킬 연출 연결; 화면 시간 지점 직접 대조 — 미검증 |
| F31-10 | render.pickBuffer/lensOpt/createRenderer | 기존 art 내부 버퍼 단위; 성능/판정 무변이 통합 증거 필요 — 부분 |
| F21-01 | main.openBuilding/townview 시설 진입·귀환 | 제품 대역 여러 시설 출입, 최신 화면 터치/조건 전수 확인은 미완 — 부분 |
| F32-01 | townview.createTownView + townworld + main.openBuilding | 마을 화면 제품 대역 통과, 실제 시설별 클릭/크롭 추가 — 부분 |
| F32-02 | storyview.startScene/nextScene, settlementart.paintedPortrait | Chromium 정상/404/잘못된 초상 390×844, S7 실제 장면 복원·실패 재시도 — 부분(화자·표시 전체) |
| F32-03 | storyview.renderBand/openPast | 기존 로직, 현재 보상 띠·회상 전체 추가 — 미검증 |
| F33-01 | audio.sfx + main.vibe/handleEvents | 설정 저장만 확인, 실청/물리 진동 — 미검증 |
| F33-02 | music.createMusic + main.updateMusic/musicMood | 브라우저 음악 플래그 유지, 지역 전환 재생/실청 — 부분 |
| F33-03 | main.renderSet/applySettings → app.settings | Chromium 음악/효과음/저사양 저장, 다음 부팅 보존 — 부분(전체 옵션 적용) |
| F33-04 | platform.createWakeKeeper + main.frame/requestWake | 늦은 lock·중복·미지원 브라우저 대역과 품질 설정 저장, 성능/하드웨어 추가 — 부분 |
| F38-05 | sw.install/activate/fetch + manifest + A01 CAS | Chromium HTTPS 자동 등록·오프라인·대기·캐시 정리, 151개 셸 — 브라우저 계약 통과, OS 설치 UI 별도 |
| F38-06 | patch.PATCH + sw.VERSION + RULES | 자동 정확 버전 정합성과 제품 로드, 화면 바인딩 확인 — 부분(패치 표시 관측 보강) |

실기·물리 고갈/OS 강제 종료는 개발 환경으로 합격 처리하지 않는다. #363의 검증된 시나리오는 정확한 변경 범위를 대조해 인수한다. S8의 남은 UI/표현 근거와 S9 제품 247행 증거는 최종 게이트에서 함께 연결한다. 무한모드 신규 구현·정식 출시·아트/서사 전면 적용은 정상 이관.

## 후속 필수 기술 인계 (사용자 결정: 지금 확정하지 않음)

실제 renderer 및 모바일 표시 계약이 안정되면 [U02 기술 규격 체크포인트](AR-S8-S9-WORKBOARD.md#후속-필수-작업--u02-제품-에셋-기술-규격-시행-보류)를 수행하고 `ART-TECH-SPEC.md`와 대표 실측을 아트 총괄에게 별도 인계한다. 이 후보에서는 규격이 아직 미완료다. 실측·규격서·아트 총괄 인계는 이번 U02 완료 조건으로 남아 있다. 제품 파생 규격/형식을 예단하지 않으며 승인 Clean 마스터·ART-DELIVERY·S10 미정 수량을 변경하지 않는다.
