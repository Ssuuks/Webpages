# VD04 제품 지도 첫 적용 (2026-12-15)

> **보관 (2026-12-22):** 지도 이동·줌은 2026-12-21 마을 범위 결정으로 제품 범위 밖이다. 아래 `assets/vd04map.js`·`assets/vd04/`·`vd04-preview.html`·`tests/ar-vd04/`는 [squad/archive/](../../archive/README.md)의 같은 경로에 있다.

사용자 #405 VD04 지도 기준 착수 결정. 출처 exact PR head `bbef87718606259b2260c44cadc300e0a145eae9`, merge `b9eea09e3f9c1c42ab0a310902e0d619501a6403`, Drive 원본 VD04-VD04.zip `1uPPzUdCmMHOXeA_UQsi6aDNICBMePh2k`, SHA-256 `73e196637465207d14e54b9184407e1450e79ba4d875740f774fe35de2a0be94`.

- 2765×2843 공통 좌표와 stage1~4 배열의 순서/좌표 유지. V1 고정(640,1060), V2 세로 이동, V3/4 자유 이동 및 확대. V4 추가 건축 없음. 원본 NPC와 바로 앞 그림자는 검토용 임시 표현이므로 제외. 실제 동료는 다음 단계에 연결한다.
- 제품 파생: 공통 base 2074×2132(원본 약 75%), 개별 sprite/지면/침식/계단을 6개 WebP atlas page로 묶되 원래 레이어별 draw 유지. 원본 master 불변. V1은 base+sprites+early 3개 페이지(약 3.55 MB compressed), 후속 페이지는 해당 단계에서만 로드. 화면 밖 오브젝트 제외. DPR 2 상한, 프레임 상시 재생 없음. 성능·화질 실측 목표가 아니라 첫 PILOT. 원본 동일 픽셀 보장은 하지 않는다.
- `assets/vd04map.js` 실제 canvas 합성/카메라/입력. `assets/vd04/layout.js`는 #405 배열 및 atlas 좌표의 생성 결과이며 새로운 상태/에셋 승인 원장이 아니다. `prepare-vd04.py <원본 ZIP을 푼 vd4 폴더> <출력 폴더>`로 재생성 가능(Pillow/libwebp 버전에 따라 인코딩 bytes 달라질 수 있음).
- `squad/vd04-preview.html` 4단계 실물 지도 검토, `squad/?vd04=1` 기존 게임 V1 지도 시범. 일반 게임 진입/서사/저장/진행 상태는 변경하지 않음. 실제 공통 진행 및 정착 개방 계약이 연결되기 전 capStage로 새 지도 단계를 판정하지 않음. 검수 옵션에서 기존 기능 메뉴와 command를 재사용, 본부/훈련·정비 2개 지도 버튼만 제공. 방문자 리스트는 실제 대화 callback으로 연결하나 NPC 지도 표현은 미구현. 방어/꾸미기 실제 상태·기능 메뉴 유지, 지도 위 표시·야간 조명·생활 모션은 후속. V1의 천막과 좌측 목재 건물을 임시 기능 거점으로 지정(외형 재검토 가능).
- 원본 ZIP 해시 및 내부 hashes.txt 92/92 일치, 원본 test.cjs 4개 viewport 통과. 독립 재합성 verify.py는 WebP 바이트 일치 실패: 재인코딩 후 원본 world1~4 RGB 평균 절대 오차 0.328/0.359/0.371/0.370(255 기준), 최대 13/13/14/14. 인코더/리사이즈 차이 가능성은 있으나 원인 확정 안 됨. 원본 파일 변조는 없음. 파생본도 바이트 동일성/픽셀 동일성 기준이 아님.
- `node squad/tests/ar-vd04/unit.mjs` 실제 로컬 실행 PASS: 7개 WebP SHA-256, 56개 atlas entries, 350 placements, 4 viewport × 4 stage, 모의 Canvas/drag/race/active. Chromium HTTP 및 file URL 접근은 ERR_BLOCKED_BY_ADMINISTRATOR로 브라우저 시각/터치/게임 전체 실행 미검증. CI 및 Galaxy 성능 미실측. 본 pilot은 ART-DELIVERY READY 또는 전체 제품 완료가 아님.

다음: 검수 옵션에서 실제 화면/조작과 본부·훈련 메뉴 확인 → 최초 마을 개방/정착 및 V2/V3 단계 조건 공통 query 연결 → 실제 동료/방어시설/조명 레이어. 기존 기본 렌더 교체는 검수 후. 새 지형 생성이나 도시 건설 엔진 추가 없음.
