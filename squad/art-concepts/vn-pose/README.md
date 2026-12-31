# AP-VN-POSE 전신 감정 원화

기존 VN 얼굴 파생본과 별도로 제작한 전신 감정 원화다. 각 캐릭터의 `vn-pose-manifest.json`에 생성 참조와 파일 증거를 기록한다. 제품 납품과 binding은 기존 `ART-DELIVERY.json`의 `vn-pose` 항목이 소유한다. 기존 얼굴 슬롯은 유지한다.

## 검수

사용자가 요청한 80점 기준에 따라 채택 참조와 생성 결과를 대조했다. 전체 몸과 손발, 의상·소품, 감정과 자세의 구분을 확인하고 투명 WebP의 치수·해시를 기록했다. 일부 소품 세부와 의상 문양은 생성 과정에서 달라질 수 있다. 사용자 개별 채택 여부는 별도로 기록하지 않는다.

레지스트리는 `node squad/art-concepts/vn-pose/build.mjs`로 갱신한다. 납품 binding과 파일 해시를 대조한다. #436의 감정 키를 공유하며 원고와 얼굴 자산은 변경하지 않는다. VN은 전신 포즈가 없거나 로드에 실패하면 기존 원화로 돌아간다.

## 뭉치 전신 여백 규격

사용자 승인(2026-12-23): VN 기본·표정 4종은 1024×1536 투명 캔버스에서 동일한 균일 확대(1485/1360) 및 이동으로 정규화한다. 알파 실루엣은 높이 약 1485px, 발 기준 y=1504~1505. 머리 위 여백을 약 20px로 맞춘다. 신규 생성·왜곡 없이 기존 승인 원화를 재표본화한 납품 파생본이며, 기존 원본 파일과 합류·편성 얼굴 크롭은 유지한다. 원본·파생 SHA와 변환은 캐릭터 manifest, 제품 binding은 ART-DELIVERY에 기록한다. VN은 정규화된 기본 전신을 표정 로드 실패 시에도 사용한다. 1인/2인 및 표정 전환 때 인물별 CSS 확대를 적용하지 않는다.

## 방울이슬영차 전신 비율

2026-12-24 사용자 승인 방향을 2026-12-26 생성 재개로 마무리. 방울·이슬은 나비보다 조금 작게, 영차는 모루와 같은 장신 그룹. 1024×1536 원본 PNG를 재생성 후 픽셀·알파 그대로 lossless WebP로 저장한다. 기존 합류·편성·전투 도트, VN 상반신/전신 애니메이션 파일은 교체하지 않는다. 원본 PNG는 비공개 보존. 전신 제품 경로와 안정적인 런타임 역할 ID만 업데이트. 구버전 정본은 저장소에 보존.

이슬은 v2.149.5에서 #736의 V09 정본을 비율 그대로 높이 1410px로 줄이고 1024×1536 투명 캔버스에 아래 여백 18px로 맞췄다. 아래 이슬 해시는 제품 WebP(품질 94) 인코딩 직전 PNG 기준이다.

| 영웅 | 표정 | 알파≥128 가시 영역 (x0,y0,x1,y1) | 원본 PNG SHA-256 |
|---|---|---|---|
| penguin | base | [281, 84, 748, 1509] | `93a61c9e52a226f1db009b9a67fcd1dae3dd7d4e77aefa60d775956eb9b1db47` |
| penguin | happy | [288, 90, 880, 1494] | `c5f171030e315d51c81053a16cbd72a78ba82c29ff0ac8339d3d80f220e7a155` |
| penguin | sad | [319, 91, 669, 1497] | `21d256acf2de047b236ba8fb7bb46ec393058b24621e0151aa115104578f63b5` |
| penguin | serious | [250, 93, 809, 1508] | `5ee2a0cc8a25c17d2eaf6cd6c899e715224cd2727585f7b2f48bc393d51e3d03` |
| penguin | signature | [176, 64, 884, 1519] | `6463c47332a523ab74254b56a7c0e6dfe2d3c03c7144a9e8ed434b171f7bd9a1` |
| sprite | base | [199, 113, 824, 1515] | `5b04ead8417baa6cb5fe99ee8190c566c029182f2aec1c52b2a32906e8dd7cba` |
| sprite | happy | [158, 113, 866, 1516] | `2302176021b2cdb1024fd4001ecedf5a91c2a41f82da0cb6184beced0fb5fc1b` |
| sprite | sad | [240, 112, 783, 1516] | `0fd1a4e4c003b64a5bae6235f05ccf266edb7aff04ba8a7d036db8de6e137f11` |
| sprite | serious | [194, 113, 829, 1516] | `bbb917f2649754185a0cc8b6b723ba395c5bcd4d78cd2178a2e66778b0f3cd2b` |
| sprite | signature | [143, 115, 882, 1516] | `14356408e6643c0d72ecf2c2294eab28109b74e00d9a780b6d55b22355492738` |
| newt | base | [154, 15, 854, 1517] | `1dd6c85cfddeec5affba1fa626d6f5f639adf05014d724644689bfe6b1590c7f` |
| newt | happy | [103, 8, 828, 1501] | `da9972cadc198632cc90a2416ba677ad142f53a14ee8e0fc347d0cfbf8e3c199` |
| newt | sad | [289, 26, 712, 1508] | `5c07cb75e12040daa3328992f867e00ee3825e8ad252dd74faf97684af10b17a` |
| newt | serious | [171, 24, 848, 1509] | `caa5e239ae8ce7b14065acd54e8f1ab0b8bf60b550ea8232a65c3dd43e18db7c` |
| newt | signature | [108, 11, 902, 1510] | `091ef5dc687d47cabe4d3c4dc33b9605655bc1fc972aa2b33564a6789653544b` |

이슬 대표 자세 보완: 사용자가 직접 선택한 기존 그림을 94% 균일 축소(Lanczos), 발선 보존 후 무손실 WebP로 저장하였다. 축소 전 PNG 및 WebP는 비공개 보존/Git 이력에서 유지한다.

## 촌장과 콩이 정본

2026-12-26 사용자 승인: 촌장 진지 전신 표정은 기존 기본 전신과 동일한 인물·복장을 유지하며 VN 진지 슬롯에 등록한다. 기본 포즈 및 다른 표정의 fallback은 유지한다. [촌장 진지](../br-character/chief/chief-vn-pose-serious-v01.webp) · [manifest](../br-character/chief/vn-pose-manifest.json).

콩이는 강아지 모티브를 재해석한 여섯발 괴물로, 보건소 벽 그림과 보리 설정에 맞춘 최종 시안을 정본 승인했다. [콩이 원화](../br-character/kongi/kongi-fullbody-v01.webp) · [manifest](../br-character/kongi/canon-manifest.json). 2026-12-26 사용자 추가 승인으로 C02 VN에 연결한다. 사람 키의 약 1/3로 줄여 대사창 위(발선 y=1100)에 세운 [VN 파생본](../br-character/kongi/kongi-vn-base-v01.webp)을 콩이 첫 등장·세 번째 붕대·마지막 준비에 쓴다. 대사·화자 이름은 없고, 자는 장면(경계 중)과 엔딩에는 넣지 않는다. 촌장 진지는 회사 본사 뒤 마을, 20시 41분, 촌장의 고백, 손님 명단 장면에 쓴다. 두 원본 PNG 및 이전 시안은 보존하며 저장소에는 채택본 무손실 WebP만 추가했다.

## 보리 특별 표정 책 정본

2026-12-27 사용자 승인: 보리 특별 표정(한 권의 책, 내용은 보리 쪽으로만 보이고 독자에게는 표지와 책등만 보임)을 v03으로 교체. [전신](../br-character/bori/bori-signature-fullbody-v03.webp) · [허벅지 구도](../br-character/bori/bori-signature-thigh-v03.webp) · [상반신 재생성](../br-character/bori/bori-signature-bust-v04.webp) · [manifest](../br-character/bori/vn-pose-manifest.json). 허벅지 구도는 동일 픽셀 크롭, 상반신은 화질을 위해 1254×1254 정방형으로 다시 그린 별도 원화. PNG 원본은 Library 보존, 모든 파생 WebP는 무손실(완전 투명 픽셀 RGB만 0). 기존 모션 제작의 sourceStill과 전투·합류 그림은 유지. 전신 정지 VN 슬롯의 기존 binding만 교체, 두 파생본은 후속 모션·화면 제작 정본으로 등록하되 아직 제품 미연결.

새 특별 표정 모션(2026-12-27, 사용자 제작 요청): [전신](../br-character/bori/bori-signature-fullbody-v04-display.webp), [허벅지](../br-character/bori/bori-signature-thigh-v05-display.webp), [상반신](../br-character/bori/bori-signature-bust-v05-display.webp). 얼굴 참고와 단색 크로마키 원화를 Gemini에 각각 전달, 30프레임·3초 반복. 원본 GIF는 전용 Drive 보관 후 SHA-256 대조. 무손실 투명 WebP와 고정 원본/크롭 증거는 보리 제작 manifest의 expressionMotions / thighExpressionMotions / bustExpressionMotions 및 signatureMotionCanon에 정본 확정. 사용자 승인에 따라 모닥불 대표 모션과 정지 첫 컷을 교체. 허벅지·상반신 대표 모션은 현재 제품 사용처 없이 정본 보관하며 기존 네 상반신 표정과 서사 정지 표시 규칙은 유지.

## VN 상반신 정지 고해상도 정본

2026-12-28 사용자 승인. 모루·나비·방울·쪽지·이슬·영차·짤랑·딸깍·으뜸 9인 × 기본/기쁨/슬픔/진지/특별 5종 = 45장. 전신 정본의 동일 인물·복장과 표정을 참조하여 독립적으로 재생성한 투명 PNG 원본(1024 또는 1254 정방형)은 사용자 비공개 Library에 보관한다. 원본명·SHA-256·치수 및 참조 전신 원화 고정 SHA, 제품 WebP 해시·치수·알파 경계는 각 `vn-pose-manifest.json`의 `upperSlots`에 기록했다. 딸깍의 새 슬픔/진지/특별만 기존 기본/기쁨과 얼굴 크기를 맞추기 위해 1254→952px 균일 축소 후 1024 정방형 캔버스 아래에 정렬(왜곡·크롭 없음). 모든 제품 WebP는 q94, 알파는 무손실. 머리·장신구·소품이 잘리지 않도록 안전 여백을 유지한다.

제품의 새 `upper:<actor>:<expression>` 안정 키는 `ART-DELIVERY.json`의 `fullbody.<actor>.vn.upper.<expression>` 승인 역할 및 `VN_UPPER_ART` 생성 레지스트리에서 해석한다. **각본이 지정한 1인 상반신 정지 프레임만** 새 원화를 사용하며 다인·전신·허벅지·CG·명시적 모션·합류·전투·편성·모닥불·380px UI/GIF 규격을 유지한다. 당시 뭉치/보리는 미포함이었으며, 아래 2027-01-01 보완에서 연결했다. 로드 오류 때 기존 전신 표정 및 구도 방식으로 복원한다. 대사·장면 발동·해금·보상·저장 및 전투 수치는 변경하지 않는다.

## 2027-01-01 상반신 프레이밍 보완

사용자 승인(2027-01-01): 전신 정본을 기준으로 상반신 구도를 비교했다. 뭉치의 기본 원본은 보존하고 신규 네 표정은 같은 1024 캔버스의 상단 및 하단에 맞췄다. 보리는 기존 허리 컷 대신 골반과 치마 하단까지 이어지는 다섯 고해상도 원화를 정본 전신의 표정·복장·소품에 맞춰 독립 제작했다. 쪽지 93%, 짤랑 96%, 이슬 94%는 기존 승인 상반신의 비율 그대로 하단 정렬한 신규 파생본이다. 짤랑 VN 전신 기본·표정도 96% 비율 및 발 기준의 독립 파생본으로 연결했다. 모든 이전 제품 원화·전신 정본·합류·모닥불·전투 자산과 원본 PNG는 그대로 보존한다. 뭉치 원본 10장 Library ZIP (libfile_05da3fb2164881918a2032cc33e8f47a), 보리 새 원본 및 검수·후보 ZIP (libfile_994d6611c2ac819184890065622e6de2). 기존 #753 승인 45장과 새 뭉치·보리 10장을 포함해 VN 11인×5표정이 연결된다.
