---
wiki_kind: "squad-object"
object_id: "system:village-home"
object_kind: "systems"
aliases: ["정착지", "SSD7", "HOME", "마을", "마을 소식", "소식", "알림", "상단", "홈 버튼"]
---

# 마을 홈

제품 조회 — 실제 구현의 소유권은 아래 파일에 있다.

현재 정적 마을 그림+선택 메뉴이며 실제 이동형 도시 공간이 아니다. 단계: C01 L45 승리 전 V1, L45 승리 이후 V2(L95 승리부터 전기가 들어온 그림), C01 엔딩 이후 V3, C02 L53 승리 이후 V4, C02 엔딩 이후 V5. 그림은 `settlementart.villagePlate`가 단계와 하루의 때로 고른다. 외형 단계와 강화·동료 상한·방어/분대/꾸미기 칸은 독립(`store.capStage`). 딸깍 해금은 두 챕터 모두 별3 완수 조건 그대로다. 독립 방어시설과 건물 화면·기능을 구분한다. 출격이나 방어에서 돌아오면 마을 장면이 하나 나올 수 있다. 병과나 시설이 실제로 열렸는데 아직 쓰지 않았으면 그 해금 장면이 먼저 나오고 안내가 이어진다. 장면과 안내는 `unlocks.js`의 같은 판정을 읽는다. 호출·파견은 침식 수색 첫 보스 승리 뒤 함께 보인다. 현장 의뢰는 소개 장면이 곧 해금이다(`quest.js`의 `questsOpen`). 귀환 전에 앱을 껐어도 못 본 해금 장면은 다시 켠 마을에서 한 번 이어진다. 마을 소식 띠에는 안 읽은 개수가 보이고, 누르면 소식 목록이 열린다. 읽은 소식은 회색으로 남으며 최대 20개다. 창으로 본 해금 안내도 여기에 남는다. 인연·의뢰·파견·연구 소식은 해당 화면으로 이동한다. 목록을 여는 순간 보여 준 소식을 읽음으로 저장하고, 의뢰·파견·연구·그 동료의 모닥불을 직접 열어도 해당 소식을 읽음으로 저장한다. 없앤 꾸미기 소식은 만들지 않으며 이미 쌓인 것도 읽을 때 빠진다. 모든 메뉴 화면의 맨 윗줄(뒤로·화면 이름·코인·부품·별)은 `topbar.js` 하나가 그린다. 아래 한 줄은 마을·작전본부·훈련소·모닥불 네 칸이며 마을은 어느 기능군 화면에서든 마을로 돌아온다. [공통 하단 메뉴](../../../../../assets/bottomnav.js)는 예전 HTML이 캐시에 남아 있어도 줄을 나누지 않는다. 타이틀은 톱니 메뉴에서 간다. 영웅의 레벨업과 상세 효과는 모닥불에서 동료를 고른 뒤 ‘성장’에 있다.

공통 마을 하단 네 항목과 훈련소 강화 세 항목의 승인 아이콘은 제품 등록 경로에서 미리 받는다. 하단 메뉴와 상단 자원 표시를 붙인 뒤 실제 화면 그림을 준비하고, 첫 강화 화면은 대기 상한이 있는 기존 가림막을 사용한다. 실패한 아이콘은 재진입 때 다시 시도한다. 훈련소의 잠긴 강화는 `upgState.at`를 읽어 더 올리려면 클리어해야 하는 레벨을 표시한다.

지난 이야기는 본편(프롤로그·출격 전후·합류·엔딩)과 마을(생활 사건·기능 해금)으로 나누고 장·지역·진행 기준으로 정렬한다. 모닥불에서 제공되는 인연·일상·특별·동료 대화는 목록에서만 제외한다. 2장 엔딩 뒤 으뜸과 딸깍의 합류 장면을 차례로 정렬한다. 이전 버전에서 도시의 마지막 줄 장면을 본 경우 이미 깬 공원 전투의 대면과 퇴각을 다시 볼 수 있다. 엔딩을 보고 합류 카드를 확인한 동료의 새 합류 장면도 다시 볼 수 있다. 다시보기는 보상이나 진행 기록을 바꾸지 않는다. 이미 본 특별·동료 대화도 해당 동료의 모닥불에서 오늘 대화와 긴 인연·일상 목록 사이의 펼침 항목으로 다시 볼 수 있다. 선택·재생만 지원한다.

## 원본

- [assets/store.js](../../../../../assets/store.js)
- [assets/town.js](../../../../../assets/town.js)
- [assets/townview.js](../../../../../assets/townview.js)
- [assets/settlementart.js](../../../../../assets/settlementart.js)
- [assets/newsview.js](../../../../../assets/newsview.js)
- [assets/topbar.js](../../../../../assets/topbar.js)
- [assets/unlocks.js](../../../../../assets/unlocks.js)
- [assets/domain/village.js](../../../../../assets/domain/village.js)
- [assets/app/commands.js](../../../../../assets/app/commands.js)

## 관련 객체

[동료·편성·지원](formation-roster.md) · [마을 방어전](defense-raid.md) · [파견·연구·유물](dispatch-research.md) · [villages/v1](../villages/v1.md) · [villages/v2](../villages/v2.md) · [villages/v3](../villages/v3.md) · [villages/v4](../villages/v4.md) · [villages/v5](../villages/v5.md)

[시스템 조회](index.md) · [객체 조회](../../objects-index.md)

- 2026-12-24 모닥불: 선택한 합류 영웅 한 명의 투명 animated WebP를 기존 초상 위치·크기로 지연 표시한다. 모션의 첫 프레임인 정지 컷을 먼저 보여 주며 저품질/동작 감소/로딩 실패는 정지 컷 유지. 표정은 동료의 상황으로 고른다(2026-12-25). 다른 화면의 정지 원화와 대화·인연·성장 동선은 불변. `assets/settlementart.js`의 `paintCamp`·`campMood`, `assets/main.js`의 `renderSocial`, `sw.js`의 `HERO_MOTIONS`, ART-DELIVERY.runtimeImages. [모닥불 전신](../../art.md#모닥불-전신).
