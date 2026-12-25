# 영웅 GIF 진척 작업판

2026-12-14 기준. 제작과 검수 기준은 [ART-PIPELINE](ART-PIPELINE.md#캐릭터-gif-2종-제작검수github-등록), 아트 전체 현황은 [ART-DIRECTOR-BOARD](../../art-concepts/br-character/ART-DIRECTOR-BOARD.md). 이 작업판은 **다음 작업·상태만** 관리한다. 실제 파일/해시/채택/검수 증거는 영웅별 제작 manifest, 제품 납품·연결은 [ART-DELIVERY](../../art-concepts/ART-DELIVERY.json)가 정본이다.

## 기본 모션

| 영웅 | 배경 분리용 전신 | 배경 있는 대표 연출 | 다음 작업 |
|---|---|---|---|
| 보리 | 전신 수첩 v04 채택·등록 | 의무실 줌아웃 v13 채택·등록 | 기본 2종 확보. v08 미포함, 게임 연결 별도 |
| 나비 | 등록: 전신 무전 v01 | 등록: 창가 나비핀 v02 | 기본 2종 완료. 기지 무전 대안은 미등록 |
| 방울 | 전신 헤드셋 루프 참고 원본 등록 | 정면 첫 등장·광장 공지·머그·초기 무전실 문가 4편 참고 원본 등록 | 제품 미연결. 첫 등장 기준은 정면 v04, 나머지는 용도별 후보. 다음 영웅 진행 |
| 뭉치 | 등록: 확성기 구령 전신 v01 (참고 원본) | 등록: 확성기 줌인 v02 (대표 참고 원본) | 기본 2종 완료. 저녁 순찰은 미등록 후보. 제품 적용 전 잘림 검토 |
| 모루 | 전면 v11 채택·등록 | 첫 만남 v10 채택·등록 | 기본 2종 확보. 투명 파생 v03 등록, 제품 연결 별도 |
| 쪽지 | 전신 크로마키 v01 채택·등록 | 보고서 줌인 v05 채택·등록 | 기본 2종 확보. 투명 파생 v03 등록, 게임 연결 별도 |
| 이슬 | 전신 민트 보행 v09 채택·등록 | 버섯 터치 v08 메인 채택·등록 | 기본 2종 확보. 숲길 v05 별도 보존. 투명 파생 v03 등록, 게임 연결 별도 |
| 영차 | 전신 렌치·웃음 v08 채택·등록 | 작업대 첫 만남 v01 채택·등록 | 기본 2종 확보. 투명 파생 v03 등록, 게임 연결 별도 |
| 짤랑 | 전신 크로마키 v01 채택·등록 | 매표소 첫 만남 v02 채택·등록 | 기본 2종 확보. 투명 파생 v03 등록, 게임 연결 별도 |
| 으뜸 | 전신 수첩 v02 채택·등록 | 정지 시안 기반 작업장 합류 v08 등록 | 기본 2종 확보. 별도 특수탄 연출 후보 미포함, 게임 연결 별도 |
| 딸깍 | 전신 크로마키 브이 v03 채택·등록 | 피난 캠프 전투 합류 v03 채택·등록 | 기본 2종 확보. 투명 파생 v03 등록, 게임 연결 별도 |

보리·나비의 등록 여부는 #381 브랜치의 [보리 manifest](../../art-concepts/br-character/bori/manifest.json)와 [나비 manifest](../../art-concepts/br-character/nabi/manifest.json)에서 확인했다. **미확인**은 이 작업판에 근거가 아직 없다는 뜻이며, 이미 존재하는 GIF가 없다는 뜻이 아니다. 작업 전 해당 캐릭터가 승인 영웅 그룹에 속하는지와 등록된 기존 자료를 확인한다.

## 2026-12-24 전신 투명 파생 11종 (모닥불 전용)

사용자가 승인한 쪽지 v03 수준의 분리·외곽선 보완을 나머지 단색 전신 원본에 일괄 적용했다. 원본과 배경 있는 연출은 보존한다. 전부 360×640, 30프레임, 100ms/프레임, 3초 반복. 18:13 사용자 승인: 모닥불 선택 동료 이미지에만 같은 크기로 모션 적용. 18:23 사용자 승인에 따라 제품용은 animated WebP(q90, 알파 품질 100)로 경량화하고, GIF는 제작용으로 보존한다.

| 영웅 | 투명 전신 GIF | 상태 |
|---|---|---|
| 보리 | [bori-gemini-notebook-green-v04-transparent-v03.gif](../../art-concepts/br-character/bori/bori-gemini-notebook-green-v04-transparent-v03.gif) | GIF 정본·WebP 모닥불 전용 |
| 나비 | [nabi-radio-key-green-v01-transparent-v03.gif](../../art-concepts/br-character/nabi/nabi-radio-key-green-v01-transparent-v03.gif) | GIF 정본·WebP 모닥불 전용 |
| 방울 | [bangul-headset-loop-v01-transparent-v03.gif](../../art-concepts/br-character/penguin/bangul-headset-loop-v01-transparent-v03.gif) | GIF 정본·WebP 모닥불 전용 |
| 뭉치 | [mungchi-megaphone-loop-v01-transparent-v03.gif](../../art-concepts/br-character/mungchi/mungchi-megaphone-loop-v01-transparent-v03.gif) | GIF 정본·WebP 모닥불 전용 |
| 모루 | [moru-front-v11-transparent-v03.gif](../../art-concepts/br-character/moru-sol/moru-front-v11-transparent-v03.gif) | GIF 정본·WebP 모닥불 전용 |
| 쪽지 | [jjokji-front-v01-transparent-v03.gif](../../art-concepts/br-character/cat/jjokji-front-v01-transparent-v03.gif) | GIF 정본·WebP 모닥불 전용 |
| 이슬 | [iseul-walk-cutout-v09-transparent-v03.gif](../../art-concepts/br-character/sprite/iseul-walk-cutout-v09-transparent-v03.gif) | GIF 정본·WebP 모닥불 전용 |
| 영차 | [yeongcha-front-v08-transparent-v03.gif](../../art-concepts/br-character/newt/yeongcha-front-v08-transparent-v03.gif) | GIF 정본·WebP 모닥불 전용 |
| 짤랑 | [jjallang-front-keygreen-v01-transparent-v03.gif](../../art-concepts/br-character/puppy/jjallang-front-keygreen-v01-transparent-v03.gif) | GIF 정본·WebP 모닥불 전용 |
| 으뜸 | [eutteum-front-keygreen-v02-transparent-v03.gif](../../art-concepts/br-character/eutteum/eutteum-front-keygreen-v02-transparent-v03.gif) | GIF 정본·WebP 모닥불 전용 |
| 딸깍 | [ddalkkak-front-peace-v03-transparent-v03.gif](../../art-concepts/br-character/click/ddalkkak-front-peace-v03-transparent-v03.gif) | GIF 정본·WebP 모닥불 전용 |

## 2026-12-24 표시용 파생 정리 및 표정 GIF

- 기존 전신 11종 모두 별도 표시용 GIF/WebP 생성. 보리·나비·방울·뭉치·이슬·짤랑·으뜸·딸깍은 강한 키색 잔여를 v04로 추가 정리했고, 모루·쪽지·영차는 색상 비트스트림을 유지한 v03 표시 파생. 이슬은 신발과 겹치는 16프레임에 대해 인물 보존을 우선해 작은 흔적이 남음. 원본·v03·기존 WebP는 삭제하지 않음. 각 manifest의 exact 파일/해시 및 모닥불 슬롯 참조.
- 뭉치 happy 정본 기준 Gemini GIF 1종 채택·참조 등록, v04 및 표시용 파생 저장(모닥불 기본 11편과 별개). 신규 표정의 제품 연동은 승인 전 금지.

## 인연 컷

| 영웅·장면 ID | 승인 원화 참조 | 애니메이션 상태 | 다음 작업 |
|---|---|---|---|
| 아직 이 작업판에서 대조한 항목 없음 | — | 미확인 | 승인된 원화와 공개/해금 조건을 확인하면 추가. 원화 후보는 채택으로 세지 않음 |

인연은 영웅·장면별로 한 행씩 기록한다. 해당 원화가 실제로 승인된 뒤에만 대기열에 넣고, 인연 성급은 서사 정본에서 확정된 경우에만 기록한다.

## 표정·특수 환경

2026-12-24 사용자 지시: 기본 2종 확보 이후 승인 영웅의 모든 승인 VN 표정 원화별 Gemini GIF 확보를 우선한다. 신규 인연 컷도 별도 큐로 유지한다. 정본 없는 표현은 만들지 않고, 표정 원본 채택과 제품 적용을 구분한다. 2026-12-25 기준: 영웅 11명 × 기쁨·슬픔·진지·대표 4종 = 44종 전부 Gemini 원본(Drive 보존)과 투명 표시용 파생(GitHub)을 개별 manifest에 등록(43종 채택 참조, 보리 대표 1종은 사용자가 임시 등록 지시). 보리 대표 v02는 수첩 원화 형상 보완 후 재제작할 HOLD_FOR_SOURCE_FIX이며 제품 적용 금지. 영차 슬픔은 사용자가 직접 생성한 Gemini 채택 원본을 사용한다. 기존 모닥불 전용 기본 모션 11편, VN·합류·편성 정지 정책, ART-DELIVERY 제품 연결 및 버전은 이번 표정 추가로 바꾸지 않는다.

## 2026-12-25 상반신 표정 55종 (제작 정본 확정, 제품 적용 별도)

사용자 확정 규격은 11명 × 기본·기쁨·슬픔·진지·대표 5종. 전신 44종과 별개이며 대화창용 상반신·표정 중심, 최소 자세 움직임, 모자·머리·장신구 전체 보존. 원본을 1:1 크로마키로 준비해 Gemini GIF 생성, 투명 표시용 정사각형(대부분 380×380; 짤랑 대표 400×400), 일반적으로 30프레임·100ms·3초 반복. 이슬 대표는 잎 깜박임을 줄인 22고유 프레임·3초. 후처리 확대 없음. 2026-12-25 사용자 승인: 55종 WebP를 상반신 표정 제작 정본으로 확정한다. 파일·해시·승인 상태는 각 제작 manifest의 `motionPilot.bustExpressionCanon` 및 `motionPilot.bustExpressionMotions`가 정본이다. 기존 후보 대신 해당 경로를 우선 사용하며 새 원화 제작·재선택은 별도 아트 승인 필요. 제품 모닥불·VN·합류·편성 연결 변경 없음.

| 영웅 | 기본 | 기쁨 | 슬픔 | 진지 | 대표 | 상태 |
|---|---|---|---|---|---|---|
| 뭉치 | 참조 | 참조 | 참조 | 참조 | 참조 | 5종 사용자 승인 |
| 나비 | 참조 | 참조 | 참조 | 참조 | 참조 | 5종 사용자 승인, 진지/대표 상체 크롭 보완 |
| 모루 | 참조 | 참조 | 참조 | 참조 | 참조 | 5종 사용자 승인 |
| 보리 | 참조 | 참조 | 참조 | 참조 | 참조 | 5종 보완 완료 |
| 방울 | 참조 | 참조 | 참조 | 참조 | 참조 | 눈동자 색 보완 |
| 쪽지 | 참조 | 참조 | 참조 | 참조 | 참조 | 대표 서류철 위치 고정 |
| 이슬 | 참조 | 참조 | 참조 | 참조 | 참조 | 파란 크로마키, 대표 버섯 잎 보완 |
| 영차 | 참조 | 참조 | 참조 | 참조 | 참조 | 기쁨·슬픔 v04: 대표 성공 세션에서 이어 생성, 동일 상반신 크기 승인 |
| 짤랑 | 참조 | 참조 | 참조 | 참조 | 참조 | 슬픔 정본 표정 보강 |
| 으뜸 | 참조 | 참조 | 참조 | 참조 | 참조 | 기본·기쁨 구분, 대표 책 위치 유지 |
| 딸깍 | 참조 | 참조 | 참조 | 참조 | 참조 | 5종 사용자 검토 후 일괄 등록 지시 |

55슬롯 참조 확보(신규 상반신 모션 55개, 임시 크롭 0개). 2026-12-25 18:55 KST 사용자 승인: 투명 표시용 GIF 55종을 모두 무손실 애니메이션 WebP로 변환·교체하고, 변환 전 승인 GIF의 원래 바이트는 별도 비공개 Drive ZIP(55개)에 보존한다. 91,283,304 → 73,691,862 bytes(19.27% 절감), 총 1,642프레임·해상도·프레임별 재생 시간·알파 및 각 프레임의 보이는 RGBA 픽셀 동일. 각 제작 manifest의 archivedDisplayGif와 기존 archivedOriginal을 분리 유지. 제품 연결은 하지 않는다. 18:29 사용자 승인 영차 v04 기쁨·슬픔 두 종으로 임시 크롭을 교체. 기존 임시 크롭은 전 커밋에서 복원 가능하며 v03 얼굴 후보 및 v04 원본 raw 4개는 별도 Drive ZIP 보관. 2026-12-25 17:25~17:27 KST 사용자 일괄 등록 지시. 제품 적용은 별도 승인. 1차 등록(17개) 이후 보완·신규 원본 38개와 영차 얼굴-only 후보 raw 2개는 Drive ZIP에 원본 바이트 그대로 보관. 영차 face-only v02·v03 후보는 상체 프레이밍 불일치로 채택 제외. 영차처럼 비슷한 표정은 동일 성공 세션의 캐릭터·구도를 이어 쓰며, 복장/프레이밍 유지 여부를 검수한다. 보리 이전 두 표시 파생 및 아카이브 참조는 superseded 기록으로 유지하며 전신 대표 수첩 원화 보완 기록도 유지한다.

**2026-12-25 제품 적용 (사용자 지시):** base·happy·sad·serious 44편을 전투 결과·훈련소 편성·무전탑·방어 화면에 연결했다. signature 11편은 참조로 남는다. 사용처와 로딩 규칙은 [ART-PIPELINE](ART-PIPELINE.md#gif-사용처와-로딩-결정).

## 2026-12-25 원본 GIF 보존과 경량화 (사용자 결정)

신규 Gemini 표정 raw GIF 61종(전신 44·상반신 17)은 Google Drive 프로젝트 `Animations/GIF Originals - 20261225 - PR697`의 두 ZIP에 원본 비트 그대로 보관한다. 각 제작 manifest의 `archivedOriginal`에 ZIP ID/파일명/ZIP SHA-256/entry/개별 원본 SHA-256 및 원래 Git 경로를 남겼다. ZIP과 개별 파일의 해시를 대조한 후, 해당 61개 raw 바이너리만 GitHub 현행 트리에서 제거했다. 승인 표시용 투명 GIF/WebP·정본·제품 바인딩과 다른 과거 원본은 건드리지 않는다. Drive 비공개 권한은 그대로이며 CI·실행에는 Drive 접속이 필요 없다. 이후 신규 raw는 Drive 원본 보존, GitHub는 검수된 표시 파생 및 manifest 중심. 과거 커밋 내용은 보존되며 Git history 강제 재작성은 하지 않는다.

## 갱신 규칙

- 상태: 미확인 → 미착수 → 생성 중 / 보류 → 선택 대기 → 등록. 원본 있기/사용자 채택/제품 적용을 섞지 않는다. 제품 미적용은 제작 manifest에서 확인한다.
- 한 영웅의 빠진 컷부터 처리하고, 승인 대기·한도 등 일시 상태는 Activity에 남긴다. 작업판은 다음 회차 판단이 달라지는 의미 있는 변화만 공용 GIF PR에 커밋한다. 이미 채택된 원본은 덮어쓰지 않는다.
- 새로 등록할 경우 기존 공용 GIF PR의 같은 캐릭터 커밋에 원본·제작 manifest·작업판 상태를 함께 갱신한다. 승인 없는 생성 후보는 원본을 게시하지 않는다.
