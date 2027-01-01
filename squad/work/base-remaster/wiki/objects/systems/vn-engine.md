---
wiki_kind: "squad-object"
object_id: "system:vn-engine"
object_kind: "systems"
aliases: ["대사", "장면", "N01", "VN", "이야기", "대화"]
---

# VN 서사 실행

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

C01 공개 장면과 C02 장면 정의를 별개 소스에서 조회. 메니페스트에서 카탈로그·장면 큐·화자/배우·가드와 저장을 함께 확인. 테스트 프리뷰는 실제 보상이나 플레이의 그대로 재현이 아니다. 승리 뒤 장면과 합류 장면은 결과 화면보다 먼저 나온다. 마을 장면은 출격이나 방어를 마치고 돌아올 때 마을 메뉴보다 먼저 하나씩만 열리고, 새로 열린 기능의 해금 장면이 일상 장면보다 먼저다. 밀린 기능 소개는 앱을 다시 켠 마을에서도 볼 수 있다. 경보 중에는 기다린다. 마지막 지원 자리 소개는 첫 침식 수색 출발 카드에서 열린다. 사용자 입력은 화면 탭/마우스 표준, LOG/AUTO/SKIP은 별도 제어.

VN 대화의 전신 원화는 1인과 2인에서 같은 표시 크기를 유지하고 좌우 앵커만 바꾼다. 뭉치와 짤랑은 기본·감정 4종의 투명 여백을 동일한 캔버스 변환으로 정규화한 VN 전용 납품을 사용하며, 합류·편성 얼굴 원본과는 분리한다. 각본의 1인 상반신 정지 컷은 뭉치·보리를 포함한 동료별 표정 전용 원화를 사용한다. 전신 정본을 기준으로 구도를 확인하고, 로드 실패 시 기존 전신 표정으로 복귀한다. 다인·CG·허벅지·전신·명시적 모션은 상반신 원화로 자동 교체하지 않는다. [원화 규격](../../../../../art-concepts/vn-pose/README.md)과 캐릭터 manifest를 따른다.

모닥불 특별 대화에서 다른 탭이 저장을 맡고 있거나 선택지가 이미 지난 상태면 진행을 거절한 이유와 복귀 방법을 화면에 표시한다. 이전 선택의 점수·기록은 중복 지급하지 않으며, 기존 명령의 단일 저장 계약은 변하지 않는다.

지역 안에서도 preBoss와 postClear에 판을 지정할 수 있다. 출격 카드는 해당 판에서만 열리고, 승리 뒤에는 본 장면을 제외하고 순서대로 이어진다. 차 속의 목소리는 방송과 같이 화면 가운데에 초상 없이 쓴다.

## 원본

- [assets/c02-scenes.js](../../../../../assets/c02-scenes.js)
- [assets/catalog/c02-vn.generated.js](../../../../../assets/catalog/c02-vn.generated.js)
- [assets/catalog/narrative-product.js](../../../../../assets/catalog/narrative-product.js)
- [assets/domain/narrative-condition.js](../../../../../assets/domain/narrative-condition.js)
- [assets/domain/scene.js](../../../../../assets/domain/scene.js)
- [assets/vn-player.js](../../../../../assets/vn-player.js)

## 관련 객체

[출격 해금·전투 정산](progress-settlement.md) · [음악·효과음](audio.md) · [chapters/c01](../chapters/c01.md) · [chapters/c02](../chapters/c02.md) · [guide/story.md](../../guide/story.md) · [narrative-continuity.md](../../narrative-continuity.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)
