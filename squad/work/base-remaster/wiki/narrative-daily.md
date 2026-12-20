# C01 서사 연결 인덱스 · 일상 이벤트

[C01 본편·합류](narrative-links.md) · [인연·모닥불](narrative-optional.md) · [일상](narrative-daily.md)

기준: [main `de8759c`](https://github.com/Ssuuks/Webpages/commit/de8759c2a3121390b9c20934fc268f303e722fc4). [인덱스 사용법과 검증 범위](narrative-links.md). 인물 보유와 관련 이벤트 조건 등은 각 장면의 전체 조건을 확인한다.


## 과거 재현과 현행 · 일상 선행 ID와 배치 순서

**아래 재현은 수정 전 `de8759c` 기준이다.** [광장 손님과 대화](../../../assets/main.js#L766-L780)는 `daily:<동료 ID>`를 요청한다. [N01 장면 큐](../../../assets/domain/scene.js#L12-L56)는 신규 장면 기록에 `narrative-scene:` 접두어를 유지한다. [조건 평가](../../../assets/domain/narrative-condition.js#L25-L42)는 카탈로그가 알지 못하는 선행 ID를 미확정으로 반환해 장면을 열지 않는다.

| 구분 | 재현과 해석 |
| --- | --- |
| 등록 ID 불일치 | 일상 159개 중 150개의 `scene-seen`이 접두어 없는 이전 일상을 참조한다. 이 이름은 기존 장면 목록에도 없어 평가 불가다. 예: [뭉치 05](../../../assets/catalog/narrative-product.js#L14736). N01 실행에서 **정규 ID로 이전 장면을 본 상태여도** 뭉치·모루·쪽지 05 모두 큐에 오르지 않았다. 각 인물의 첫 일상은 이 불일치와는 별개다. |
| 시간 순서 불일치 | 테스트에서만 참조 ID를 정규화해도 독립적인 초반 일상이 늦은 화제 뒤로 밀린다. [뭉치 05 원고](../cast/mungchi.md#L455)는 P02 초반 우선 후보지만 [04](../../../assets/catalog/narrative-product.js#L14646)는 전역 L115와 짤랑 소유를 요구한다. [쪽지 05 원고](../cast/cat.md#L484)는 P03 후보지만 [04](../../../assets/catalog/narrative-product.js#L29068)는 전역 L115까지 열리지 않는다. [모루 05 원고](../cast/fox.md#L460)는 첫 정착 후보지만 [03](../../../assets/catalog/narrative-product.js#L17550)의 나비 소유(전역 L25)를 지나야 한다. |

두 문제를 따로 검증한다. ID만 고쳐도 일상의 늦은 해금은 남는다. 반대로 선행 조건을 모두 없애면 N01이 그날 열리는 대사를 한 번에 여러 개 넣을 수 있다. 수정 검토 시 **진짜 앞뒤 사건만 선행으로 유지**, **독립적인 일상은 현재 맥락·해금·안전 조건으로 골라 방문당 한 편만 표시**, **기존 열람 기록·인연 지급 보존**을 분리해 확인한다. 여기서는 코드나 이벤트를 변경하지 않았다. N01 합성 상태 재현이며 광장 실기나 모든 화자의 개별 재생을 의미하지 않는다.

일상 후속의 선행 열람은 제품 카탈로그가 저장하는 `narrative-scene:…` ID를 쓴다. [발동 조건 원천](../narrative-intake.json) · [광장 대화 진입](../../../assets/main.js) · [장면 큐](../../../assets/domain/scene.js). ID를 맞춘 것이며 날짜·클리어·수비대·보유 조건이나 포인트는 바꾸지 않는다. 예를 들어 뭉치 02는 01을 본 뒤, 03은 기존 수비대 조건을 충족한 뒤, 04는 전역 L115 클리어, 짤랑 보유 및 일상03 열람이 필요하다. 이 조건을 상속하는 발행 장면은 15편이다. [사건 및 상태 편차](narrative-continuity.md#확인된-편차와-보류) 참조.

## 일상 · 159개

| 장면 ID → 제품 | 승인 원고 위치 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |
| --- | --- | --- | ---: | --- | --- |
| [`br_mungchi_daily_01`](../../../assets/catalog/narrative-product.js#L14406) | [mungchi.md:351](../cast/mungchi.md#L351) | `event` `클리어 gt 2` · `클리어 gte 15` · `daily:mungchi` | 1 | `town-plaza` | `clean:mungchi` |
| [`br_mungchi_daily_02`](../../../assets/catalog/narrative-product.js#L14482) | [mungchi.md:377](../cast/mungchi.md#L377) | `event` `클리어 gt 2` · `클리어 gte 15` · `daily:mungchi` | 1 | `town-plaza` | `clean:mungchi` |
| [`br_mungchi_daily_03`](../../../assets/catalog/narrative-product.js#L14565) | [mungchi.md:403](../cast/mungchi.md#L403) | `event` `클리어 gt 2` · `daily:mungchi` | 1 | `town-plaza` | `clean:mungchi` |
| [`br_mungchi_daily_04`](../../../assets/catalog/narrative-product.js#L14646) | [mungchi.md:429](../cast/mungchi.md#L429) | `event` `클리어 gt 2` · `클리어 gte 115` · `daily:mungchi` | 1 | `town-plaza` | `clean:mungchi` |
| [`br_mungchi_daily_05`](../../../assets/catalog/narrative-product.js#L14736) | [mungchi.md:455](../cast/mungchi.md#L455) | `event` `클리어 gt 2` · `클리어 gte 15` · `daily:mungchi` | 1 | `town-plaza` | `clean:mungchi` |
| [`br_mungchi_daily_06`](../../../assets/catalog/narrative-product.js#L14819) | [mungchi.md:481](../cast/mungchi.md#L481) | `event` `클리어 gt 2` · `클리어 gte 15` · `daily:mungchi` | 1 | `town-plaza` | `clean:mungchi` |
| [`br_mungchi_daily_07`](../../../assets/catalog/narrative-product.js#L14902) | [mungchi.md:507](../cast/mungchi.md#L507) | `event` `클리어 gt 2` · `클리어 gte 15` · `daily:mungchi` | 1 | `town-plaza` | `clean:mungchi` |
| [`br_mungchi_daily_08`](../../../assets/catalog/narrative-product.js#L14985) | [mungchi.md:533](../cast/mungchi.md#L533) | `event` `클리어 gt 2` · `클리어 gte 15` · `daily:mungchi` | 1 | `town-plaza` | `clean:mungchi` |
| [`br_mungchi_daily_09`](../../../assets/catalog/narrative-product.js#L15068) | [mungchi.md:559](../cast/mungchi.md#L559) | `event` `클리어 gt 2` · `클리어 gte 15` · `daily:mungchi` | 1 | `town-plaza` | `clean:mungchi` |
| [`br_mungchi_daily_10`](../../../assets/catalog/narrative-product.js#L15151) | [mungchi.md:585](../cast/mungchi.md#L585) | `event` `클리어 gt 2` · `클리어 gte 15` · `daily:mungchi` | 1 | `town-plaza` | `clean:mungchi` |
| [`br_mungchi_daily_11`](../../../assets/catalog/narrative-product.js#L15234) | [mungchi.md:611](../cast/mungchi.md#L611) | `event` `클리어 gt 2` · `daily:mungchi` | 1 | `town-plaza` | `clean:mungchi` |
| [`br_mungchi_daily_12`](../../../assets/catalog/narrative-product.js#L15315) | [mungchi.md:637](../cast/mungchi.md#L637) | `event` `클리어 gt 2` · `클리어 gte 15` · `daily:mungchi` | 1 | `town-plaza` | `clean:mungchi` |
| [`br_mungchi_daily_13`](../../../assets/catalog/narrative-product.js#L15398) | [mungchi.md:663](../cast/mungchi.md#L663) | `event` `클리어 gt 2` · `클리어 gte 56` · `daily:mungchi` | 1 | `town-plaza` | `clean:mungchi` |
| [`br_mungchi_daily_14`](../../../assets/catalog/narrative-product.js#L15481) | [mungchi.md:689](../cast/mungchi.md#L689) | `event` `클리어 gt 2` · `클리어 gte 15` · `daily:mungchi` | 1 | `town-plaza` | `clean:mungchi` |
| [`br_mungchi_daily_16`](../../../assets/catalog/narrative-product.js#L15564) | [mungchi.md:741](../cast/mungchi.md#L741) | `event` `클리어 gt 2` · `daily:mungchi` | 1 | `town-plaza` | `clean:mungchi` |
| [`br_mungchi_daily_17`](../../../assets/catalog/narrative-product.js#L15645) | [mungchi.md:767](../cast/mungchi.md#L767) | `event` `클리어 gt 2` · `클리어 gte 15` · `daily:mungchi` | 1 | `town-plaza` | `clean:mungchi` |
| [`br_mungchi_daily_18`](../../../assets/catalog/narrative-product.js#L15728) | [mungchi.md:793](../cast/mungchi.md#L793) | `event` `클리어 gt 2` · `daily:mungchi` | 1 | `town-plaza` | `clean:mungchi` |
| [`br_mungchi_daily_19`](../../../assets/catalog/narrative-product.js#L15809) | [mungchi.md:819](../cast/mungchi.md#L819) | `event` `클리어 gt 2` · `클리어 gte 15` · `daily:mungchi` | 1 | `town-plaza` | `clean:mungchi` |
| [`br_mungchi_daily_20`](../../../assets/catalog/narrative-product.js#L15892) | [mungchi.md:845](../cast/mungchi.md#L845) | `event` `클리어 gt 2` · `daily:mungchi` | 1 | `town-plaza` | `clean:mungchi` |
| [`br_fox_daily_01`](../../../assets/catalog/narrative-product.js#L17407) | [fox.md:352](../cast/fox.md#L352) | `event` `클리어 gte 15` · `daily:fox` | 1 | `town-plaza` | `clean:fox` |
| [`br_fox_daily_02`](../../../assets/catalog/narrative-product.js#L17475) | [fox.md:379](../cast/fox.md#L379) | `event` `클리어 gte 15` · `daily:fox` | 1 | `town-plaza` | `clean:fox` |
| [`br_fox_daily_03`](../../../assets/catalog/narrative-product.js#L17550) | [fox.md:406](../cast/fox.md#L406) | `event` `클리어 gte 15` · `daily:fox` | 1 | `town-plaza` | `clean:fox` |
| [`br_fox_daily_04`](../../../assets/catalog/narrative-product.js#L17639) | [fox.md:433](../cast/fox.md#L433) | `event` `클리어 gte 15` · `daily:fox` | 1 | `town-plaza` | `clean:fox` |
| [`br_fox_daily_05`](../../../assets/catalog/narrative-product.js#L17728) | [fox.md:460](../cast/fox.md#L460) | `event` `클리어 gte 15` · `daily:fox` | 1 | `town-plaza` | `clean:fox` |
| [`br_fox_daily_06`](../../../assets/catalog/narrative-product.js#L17803) | [fox.md:487](../cast/fox.md#L487) | `event` `클리어 gte 15` · `daily:fox` | 1 | `town-plaza` | `clean:fox` |
| [`br_fox_daily_07`](../../../assets/catalog/narrative-product.js#L17878) | [fox.md:514](../cast/fox.md#L514) | `event` `클리어 gte 15` · `daily:fox` | 1 | `town-plaza` | `clean:fox` |
| [`br_fox_daily_08`](../../../assets/catalog/narrative-product.js#L17953) | [fox.md:540](../cast/fox.md#L540) | `event` `daily:fox` | 1 | `town-plaza` | `clean:fox` |
| [`br_fox_daily_09`](../../../assets/catalog/narrative-product.js#L18026) | [fox.md:566](../cast/fox.md#L566) | `event` `daily:fox` | 1 | `town-plaza` | `clean:fox` |
| [`br_fox_daily_10`](../../../assets/catalog/narrative-product.js#L18099) | [fox.md:592](../cast/fox.md#L592) | `event` `클리어 gte 15` · `daily:fox` | 1 | `town-plaza` | `clean:fox` |
| [`br_fox_daily_11`](../../../assets/catalog/narrative-product.js#L18174) | [fox.md:618](../cast/fox.md#L618) | `event` `클리어 gte 15` · `daily:fox` | 1 | `town-plaza` | `clean:fox` |
| [`br_fox_daily_12`](../../../assets/catalog/narrative-product.js#L18249) | [fox.md:644](../cast/fox.md#L644) | `event` `daily:fox` | 1 | `town-plaza` | `clean:fox` |
| [`br_fox_daily_13`](../../../assets/catalog/narrative-product.js#L18322) | [fox.md:670](../cast/fox.md#L670) | `event` `daily:fox` | 1 | `town-plaza` | `clean:fox` |
| [`br_fox_daily_14`](../../../assets/catalog/narrative-product.js#L18395) | [fox.md:696](../cast/fox.md#L696) | `event` `클리어 gte 15` · `daily:fox` | 1 | `town-plaza` | `clean:fox` |
| [`br_fox_daily_15`](../../../assets/catalog/narrative-product.js#L18470) | [fox.md:722](../cast/fox.md#L722) | `event` `클리어 gte 56` · `daily:fox` | 1 | `town-plaza` | `clean:fox` |
| [`br_fox_daily_16`](../../../assets/catalog/narrative-product.js#L18545) | [fox.md:748](../cast/fox.md#L748) | `event` `daily:fox` | 1 | `town-plaza` | `clean:fox` |
| [`br_fox_daily_18`](../../../assets/catalog/narrative-product.js#L18618) | [fox.md:800](../cast/fox.md#L800) | `event` `daily:fox` | 1 | `town-plaza` | `clean:fox` |
| [`br_bori_daily_01`](../../../assets/catalog/narrative-product.js#L20398) | [bori.md:367](../cast/bori.md#L367) | `event` `클리어 gte 15` · `daily:bori` | 1 | `p01-infirmary` | `clean:bori` |
| [`br_bori_daily_02`](../../../assets/catalog/narrative-product.js#L20466) | [bori.md:394](../cast/bori.md#L394) | `event` `클리어 gte 15` · `daily:bori` | 1 | `p01-infirmary` | `clean:bori` |
| [`br_bori_daily_03`](../../../assets/catalog/narrative-product.js#L20541) | [bori.md:421](../cast/bori.md#L421) | `event` `클리어 gte 15` · `daily:bori` | 1 | `p01-infirmary` | `clean:bori` |
| [`br_bori_daily_04`](../../../assets/catalog/narrative-product.js#L20616) | [bori.md:448](../cast/bori.md#L448) | `event` `클리어 gte 15` · `daily:bori` | 1 | `p01-infirmary` | `clean:bori` |
| [`br_bori_daily_05`](../../../assets/catalog/narrative-product.js#L20691) | [bori.md:476](../cast/bori.md#L476) | `event` `클리어 gte 15` · `daily:bori` | 1 | `p01-infirmary` | `clean:bori` |
| [`br_bori_daily_06`](../../../assets/catalog/narrative-product.js#L20766) | [bori.md:503](../cast/bori.md#L503) | `event` `클리어 gte 15` · `daily:bori` | 1 | `p01-infirmary` | `clean:bori` |
| [`br_bori_daily_07`](../../../assets/catalog/narrative-product.js#L20841) | [bori.md:530](../cast/bori.md#L530) | `event` `클리어 gte 15` · `daily:bori` | 1 | `p01-infirmary` | `clean:bori` |
| [`br_bori_daily_08`](../../../assets/catalog/narrative-product.js#L20916) | [bori.md:557](../cast/bori.md#L557) | `event` `클리어 gte 15` · `daily:bori` | 1 | `p01-infirmary` | `clean:bori` |
| [`br_bori_daily_09`](../../../assets/catalog/narrative-product.js#L20991) | [bori.md:583](../cast/bori.md#L583) | `event` `클리어 gte 56` · `daily:bori` | 1 | `town-hq` | `clean:bori` |
| [`br_bori_daily_10`](../../../assets/catalog/narrative-product.js#L21066) | [bori.md:609](../cast/bori.md#L609) | `event` `클리어 gte 15` · `daily:bori` | 1 | `p01-infirmary` | `clean:bori` |
| [`br_bori_daily_11`](../../../assets/catalog/narrative-product.js#L21141) | [bori.md:635](../cast/bori.md#L635) | `event` `클리어 gte 15` · `daily:bori` | 1 | `p01-infirmary` | `clean:bori` |
| [`br_bori_daily_12`](../../../assets/catalog/narrative-product.js#L21216) | [bori.md:661](../cast/bori.md#L661) | `event` `클리어 gte 15` · `daily:bori` | 1 | `p01-infirmary` | `clean:bori` |
| [`br_bori_daily_14`](../../../assets/catalog/narrative-product.js#L21291) | [bori.md:713](../cast/bori.md#L713) | `event` `daily:bori` | 1 | `p01-infirmary` | `clean:bori` |
| [`br_bori_daily_15`](../../../assets/catalog/narrative-product.js#L21364) | [bori.md:739](../cast/bori.md#L739) | `event` `daily:bori` | 1 | `p01-infirmary` | `clean:bori` |
| [`br_bori_daily_17`](../../../assets/catalog/narrative-product.js#L21437) | [bori.md:791](../cast/bori.md#L791) | `event` `daily:bori` | 1 | `p01-infirmary` | `clean:bori` |
| [`br_nabi_daily_01`](../../../assets/catalog/narrative-product.js#L22444) | [nabi.md:340](../cast/nabi.md#L340) | `event` `클리어 gte 16` · `daily:nabi` | 1 | `town-plaza` | `clean:nabi` |
| [`br_nabi_daily_02`](../../../assets/catalog/narrative-product.js#L22512) | [nabi.md:366](../cast/nabi.md#L366) | `event` `클리어 gte 16` · `daily:nabi` | 1 | `town-plaza` | `clean:nabi` |
| [`br_nabi_daily_03`](../../../assets/catalog/narrative-product.js#L22587) | [nabi.md:392](../cast/nabi.md#L392) | `event` `클리어 gte 35` · `daily:nabi` | 1 | `town-plaza` | `clean:nabi` |
| [`br_nabi_daily_04`](../../../assets/catalog/narrative-product.js#L22662) | [nabi.md:418](../cast/nabi.md#L418) | `event` `클리어 gte 16` · `daily:nabi` | 1 | `town-plaza` | `clean:nabi` |
| [`br_nabi_daily_05`](../../../assets/catalog/narrative-product.js#L22737) | [nabi.md:444](../cast/nabi.md#L444) | `event` `클리어 gte 35` · `daily:nabi` | 1 | `town-plaza` | `clean:nabi` |
| [`br_nabi_daily_06`](../../../assets/catalog/narrative-product.js#L22812) | [nabi.md:470](../cast/nabi.md#L470) | `event` `클리어 gte 56` · `daily:nabi` | 1 | `town-plaza` | `clean:nabi` |
| [`br_nabi_daily_07`](../../../assets/catalog/narrative-product.js#L22887) | [nabi.md:496](../cast/nabi.md#L496) | `event` `클리어 gte 16` · `daily:nabi` | 1 | `p02-watchtower` | `clean:nabi` |
| [`br_nabi_daily_08`](../../../assets/catalog/narrative-product.js#L22962) | [nabi.md:522](../cast/nabi.md#L522) | `event` `클리어 gte 35` · `daily:nabi` | 1 | `p02-watchtower` | `clean:nabi` |
| [`br_nabi_daily_09`](../../../assets/catalog/narrative-product.js#L23037) | [nabi.md:548](../cast/nabi.md#L548) | `event` `클리어 gte 16` · `daily:nabi` | 1 | `town-plaza` | `clean:nabi` |
| [`br_nabi_daily_11`](../../../assets/catalog/narrative-product.js#L23112) | [nabi.md:600](../cast/nabi.md#L600) | `event` `daily:nabi` | 1 | `town-plaza` | `clean:nabi` |
| [`br_nabi_daily_12`](../../../assets/catalog/narrative-product.js#L23194) | [nabi.md:626](../cast/nabi.md#L626) | `event` `클리어 gte 35` · `daily:nabi` | 1 | `town-plaza` | `clean:nabi` |
| [`br_nabi_daily_13`](../../../assets/catalog/narrative-product.js#L23269) | [nabi.md:652](../cast/nabi.md#L652) | `event` `클리어 gte 35` · `daily:nabi` | 1 | `town-plaza` | `clean:nabi` |
| [`br_nabi_daily_14`](../../../assets/catalog/narrative-product.js#L23344) | [nabi.md:678](../cast/nabi.md#L678) | `event` `클리어 gte 35` · `daily:nabi` | 1 | `town-plaza` | `clean:nabi` |
| [`br_nabi_daily_15`](../../../assets/catalog/narrative-product.js#L23419) | [nabi.md:704](../cast/nabi.md#L704) | `event` `클리어 gte 35` · `daily:nabi` | 1 | `town-plaza` | `clean:nabi` |
| [`br_nabi_daily_16`](../../../assets/catalog/narrative-product.js#L23508) | [nabi.md:730](../cast/nabi.md#L730) | `event` `클리어 gte 35` · `daily:nabi` | 1 | `town-plaza` | `clean:nabi` |
| [`br_nabi_daily_18`](../../../assets/catalog/narrative-product.js#L23597) | [nabi.md:782](../cast/nabi.md#L782) | `event` `클리어 gte 35` · `daily:nabi` | 1 | `town-plaza` | `clean:nabi` |
| [`br_nabi_daily_19`](../../../assets/catalog/narrative-product.js#L23672) | [nabi.md:808](../cast/nabi.md#L808) | `event` `daily:nabi` | 1 | `town-plaza` | `clean:nabi` |
| [`br_penguin_daily_01`](../../../assets/catalog/narrative-product.js#L25090) | [penguin.md:358](../cast/penguin.md#L358) | `event` `클리어 gte 16` · `daily:penguin` | 1 | `p02-comms` | `clean:penguin` |
| [`br_penguin_daily_02`](../../../assets/catalog/narrative-product.js#L25158) | [penguin.md:384](../cast/penguin.md#L384) | `event` `클리어 gte 16` · `daily:penguin` | 1 | `p02-comms` | `clean:penguin` |
| [`br_penguin_daily_03`](../../../assets/catalog/narrative-product.js#L25233) | [penguin.md:410](../cast/penguin.md#L410) | `event` `클리어 gte 16` · `daily:penguin` | 1 | `p02-comms` | `clean:penguin` |
| [`br_penguin_daily_04`](../../../assets/catalog/narrative-product.js#L25308) | [penguin.md:436](../cast/penguin.md#L436) | `event` `클리어 gte 16` · `daily:penguin` | 1 | `p02-comms` | `clean:penguin` |
| [`br_penguin_daily_05`](../../../assets/catalog/narrative-product.js#L25383) | [penguin.md:462](../cast/penguin.md#L462) | `event` `daily:penguin` | 1 | `p02-comms` | `clean:penguin` |
| [`br_penguin_daily_06`](../../../assets/catalog/narrative-product.js#L25456) | [penguin.md:488](../cast/penguin.md#L488) | `event` `클리어 gte 35` · `daily:penguin` | 1 | `p02-comms` | `clean:penguin` |
| [`br_penguin_daily_07`](../../../assets/catalog/narrative-product.js#L25531) | [penguin.md:514](../cast/penguin.md#L514) | `event` `클리어 gte 35` · `daily:penguin` | 1 | `p02-comms` | `clean:penguin` |
| [`br_penguin_daily_08`](../../../assets/catalog/narrative-product.js#L25606) | [penguin.md:540](../cast/penguin.md#L540) | `event` `클리어 gte 35` · `daily:penguin` | 1 | `p02-comms` | `clean:penguin` |
| [`br_penguin_daily_09`](../../../assets/catalog/narrative-product.js#L25681) | [penguin.md:566](../cast/penguin.md#L566) | `event` `클리어 gte 35` · `daily:penguin` | 1 | `p02-comms` | `clean:penguin` |
| [`br_penguin_daily_10`](../../../assets/catalog/narrative-product.js#L25756) | [penguin.md:592](../cast/penguin.md#L592) | `event` `클리어 gte 16` · `daily:penguin` | 1 | `p02-comms` | `clean:penguin` |
| [`br_penguin_daily_11`](../../../assets/catalog/narrative-product.js#L25831) | [penguin.md:618](../cast/penguin.md#L618) | `event` `클리어 gte 35` · `daily:penguin` | 1 | `p02-comms` | `clean:penguin` |
| [`br_penguin_daily_12`](../../../assets/catalog/narrative-product.js#L25906) | [penguin.md:644](../cast/penguin.md#L644) | `event` `클리어 gte 35` · `daily:penguin` | 1 | `p02-comms` | `clean:penguin` |
| [`br_penguin_daily_13`](../../../assets/catalog/narrative-product.js#L25981) | [penguin.md:670](../cast/penguin.md#L670) | `event` `daily:penguin` | 1 | `p02-comms` | `clean:penguin` |
| [`br_penguin_daily_14`](../../../assets/catalog/narrative-product.js#L26054) | [penguin.md:696](../cast/penguin.md#L696) | `event` `클리어 gte 115` · `daily:penguin` | 1 | `p02-comms` | `clean:penguin` |
| [`br_penguin_daily_15`](../../../assets/catalog/narrative-product.js#L26136) | [penguin.md:722](../cast/penguin.md#L722) | `event` `클리어 gte 115` · `daily:penguin` | 1 | `p02-comms` | `clean:penguin` |
| [`br_penguin_daily_16`](../../../assets/catalog/narrative-product.js#L26218) | [penguin.md:748](../cast/penguin.md#L748) | `event` `클리어 gte 115` · `daily:penguin` | 1 | `p02-comms` | `clean:penguin` |
| [`br_penguin_daily_17`](../../../assets/catalog/narrative-product.js#L26300) | [penguin.md:774](../cast/penguin.md#L774) | `event` `클리어 gte 35` · `daily:penguin` | 1 | `p02-comms` | `clean:penguin` |
| [`br_penguin_daily_18`](../../../assets/catalog/narrative-product.js#L26389) | [penguin.md:800](../cast/penguin.md#L800) | `event` `클리어 gte 35` · `daily:penguin` | 1 | `p02-comms` | `clean:penguin` |
| [`br_penguin_daily_19`](../../../assets/catalog/narrative-product.js#L26478) | [penguin.md:826](../cast/penguin.md#L826) | `event` `클리어 gte 115` · `daily:penguin` | 1 | `p02-comms` | `clean:penguin` |
| [`br_cat_daily_01`](../../../assets/catalog/narrative-product.js#L28836) | [cat.md:376](../cast/cat.md#L376) | `event` `클리어 gte 36` · `daily:cat` | 1 | `p03-office` | `clean:cat` |
| [`br_cat_daily_02`](../../../assets/catalog/narrative-product.js#L28904) | [cat.md:403](../cast/cat.md#L403) | `event` `클리어 gte 36` · `daily:cat` | 1 | `p03-office` | `clean:cat` |
| [`br_cat_daily_03`](../../../assets/catalog/narrative-product.js#L28979) | [cat.md:430](../cast/cat.md#L430) | `event` `클리어 gte 55` · `daily:cat` | 1 | `p03-office` | `clean:cat` |
| [`br_cat_daily_04`](../../../assets/catalog/narrative-product.js#L29068) | [cat.md:457](../cast/cat.md#L457) | `event` `클리어 gte 115` · `daily:cat` | 1 | `p03-office` | `clean:cat` |
| [`br_cat_daily_05`](../../../assets/catalog/narrative-product.js#L29150) | [cat.md:484](../cast/cat.md#L484) | `event` `클리어 gte 36` · `daily:cat` | 1 | `p03-office` | `clean:cat` |
| [`br_cat_daily_06`](../../../assets/catalog/narrative-product.js#L29225) | [cat.md:511](../cast/cat.md#L511) | `event` `클리어 gte 36` · `daily:cat` | 1 | `p03-office` | `clean:cat` |
| [`br_cat_daily_07`](../../../assets/catalog/narrative-product.js#L29300) | [cat.md:538](../cast/cat.md#L538) | `event` `클리어 gte 36` · `daily:cat` | 1 | `p03-office` | `clean:cat` |
| [`br_cat_daily_08`](../../../assets/catalog/narrative-product.js#L29375) | [cat.md:564](../cast/cat.md#L564) | `event` `클리어 gte 55` · `daily:cat` | 1 | `p03-office` | `clean:cat` |
| [`br_cat_daily_09`](../../../assets/catalog/narrative-product.js#L29450) | [cat.md:590](../cast/cat.md#L590) | `event` `클리어 gte 55` · `daily:cat` | 1 | `p03-office` | `clean:cat` |
| [`br_cat_daily_12`](../../../assets/catalog/narrative-product.js#L29525) | [cat.md:668](../cast/cat.md#L668) | `event` `클리어 gte 55` · `daily:cat` | 1 | `p03-office` | `clean:cat` |
| [`br_cat_daily_14`](../../../assets/catalog/narrative-product.js#L29600) | [cat.md:720](../cast/cat.md#L720) | `event` `클리어 gte 56` · `daily:cat` | 1 | `town-hq` | `clean:cat` |
| [`br_cat_daily_15`](../../../assets/catalog/narrative-product.js#L29675) | [cat.md:746](../cast/cat.md#L746) | `event` `클리어 gte 55` · `daily:cat` | 1 | `p03-office` | `clean:cat` |
| [`br_cat_daily_16`](../../../assets/catalog/narrative-product.js#L29750) | [cat.md:772](../cast/cat.md#L772) | `event` `daily:cat` | 1 | `p03-office` | `clean:cat` |
| [`br_cat_daily_17`](../../../assets/catalog/narrative-product.js#L29823) | [cat.md:798](../cast/cat.md#L798) | `event` `클리어 gte 50` · `daily:cat` | 1 | `p03-office` | `clean:cat` |
| [`br_cat_daily_18`](../../../assets/catalog/narrative-product.js#L29898) | [cat.md:824](../cast/cat.md#L824) | `event` `클리어 gte 56` · `daily:cat` | 1 | `town-hq` | `clean:cat` |
| [`br_sprite_daily_01`](../../../assets/catalog/narrative-product.js#L31282) | [sprite.md:353](../cast/sprite.md#L353) | `event` `클리어 gte 56` · `daily:sprite` | 1 | `p04-forest` | `clean:sprite` |
| [`br_sprite_daily_02`](../../../assets/catalog/narrative-product.js#L31343) | [sprite.md:379](../cast/sprite.md#L379) | `event` `클리어 gte 56` · `daily:sprite` | 1 | `p04-forest` | `clean:sprite` |
| [`br_sprite_daily_03`](../../../assets/catalog/narrative-product.js#L31411) | [sprite.md:405](../cast/sprite.md#L405) | `event` `클리어 gte 56` · `daily:sprite` | 1 | `p04-forest` | `clean:sprite` |
| [`br_sprite_daily_04`](../../../assets/catalog/narrative-product.js#L31479) | [sprite.md:431](../cast/sprite.md#L431) | `event` `클리어 gte 75` · `daily:sprite` | 1 | `p04-forest` | `clean:sprite` |
| [`br_sprite_daily_05`](../../../assets/catalog/narrative-product.js#L31547) | [sprite.md:457](../cast/sprite.md#L457) | `event` `클리어 gte 75` · `daily:sprite` | 1 | `p04-forest` | `clean:sprite` |
| [`br_sprite_daily_06`](../../../assets/catalog/narrative-product.js#L31622) | [sprite.md:483](../cast/sprite.md#L483) | `event` `클리어 gte 56` · `daily:sprite` | 1 | `p04-forest` | `clean:sprite` |
| [`br_sprite_daily_07`](../../../assets/catalog/narrative-product.js#L31690) | [sprite.md:509](../cast/sprite.md#L509) | `event` `daily:sprite` | 1 | `p04-forest` | `clean:sprite` |
| [`br_sprite_daily_08`](../../../assets/catalog/narrative-product.js#L31756) | [sprite.md:535](../cast/sprite.md#L535) | `event` `클리어 gte 75` · `daily:sprite` | 1 | `p04-forest` | `clean:sprite` |
| [`br_sprite_daily_09`](../../../assets/catalog/narrative-product.js#L31824) | [sprite.md:561](../cast/sprite.md#L561) | `event` `클리어 gte 75` · `daily:sprite` | 1 | `p04-forest` | `clean:sprite` |
| [`br_sprite_daily_10`](../../../assets/catalog/narrative-product.js#L31906) | [sprite.md:587](../cast/sprite.md#L587) | `event` `클리어 gte 56` · `daily:sprite` | 1 | `p04-forest` | `clean:sprite` |
| [`br_sprite_daily_11`](../../../assets/catalog/narrative-product.js#L31974) | [sprite.md:613](../cast/sprite.md#L613) | `event` `클리어 gte 56` · `daily:sprite` | 1 | `p04-forest` | `clean:sprite` |
| [`br_sprite_daily_13`](../../../assets/catalog/narrative-product.js#L32042) | [sprite.md:665](../cast/sprite.md#L665) | `event` `클리어 gte 75` · `daily:sprite` | 1 | `p04-forest` | `clean:sprite` |
| [`br_sprite_daily_14`](../../../assets/catalog/narrative-product.js#L32110) | [sprite.md:691](../cast/sprite.md#L691) | `event` `클리어 gte 75` · `daily:sprite` | 1 | `p04-forest` | `clean:sprite` |
| [`br_sprite_daily_16`](../../../assets/catalog/narrative-product.js#L32178) | [sprite.md:743](../cast/sprite.md#L743) | `event` `클리어 gte 75` · `daily:sprite` | 1 | `p04-forest` | `clean:sprite` |
| [`br_sprite_daily_17`](../../../assets/catalog/narrative-product.js#L32246) | [sprite.md:769](../cast/sprite.md#L769) | `event` `클리어 gte 75` · `daily:sprite` | 1 | `p04-forest` | `clean:sprite` |
| [`br_sprite_daily_19`](../../../assets/catalog/narrative-product.js#L32314) | [sprite.md:821](../cast/sprite.md#L821) | `event` `daily:sprite` | 1 | `p04-forest` | `clean:sprite` |
| [`br_sprite_daily_20`](../../../assets/catalog/narrative-product.js#L32380) | [sprite.md:847](../cast/sprite.md#L847) | `event` `daily:sprite` | 1 | `p04-forest` | `clean:sprite` |
| [`br_newt_daily_01`](../../../assets/catalog/narrative-product.js#L33893) | [newt.md:365](../cast/newt.md#L365) | `event` `클리어 gte 76` · `daily:newt` | 1 | `p05-workshop` | `clean:newt` |
| [`br_newt_daily_02`](../../../assets/catalog/narrative-product.js#L33961) | [newt.md:391](../cast/newt.md#L391) | `event` `클리어 gte 76` · `daily:newt` | 1 | `p05-workshop` | `clean:newt` |
| [`br_newt_daily_03`](../../../assets/catalog/narrative-product.js#L34036) | [newt.md:418](../cast/newt.md#L418) | `event` `클리어 gte 95` · `daily:newt` | 1 | `p05-workshop` | `clean:newt` |
| [`br_newt_daily_04`](../../../assets/catalog/narrative-product.js#L34111) | [newt.md:444](../cast/newt.md#L444) | `event` `클리어 gte 95` · `daily:newt` | 1 | `p05-workshop` | `clean:newt` |
| [`br_newt_daily_05`](../../../assets/catalog/narrative-product.js#L34193) | [newt.md:470](../cast/newt.md#L470) | `event` `클리어 gte 76` · `daily:newt` | 1 | `p05-workshop` | `clean:newt` |
| [`br_newt_daily_06`](../../../assets/catalog/narrative-product.js#L34268) | [newt.md:496](../cast/newt.md#L496) | `event` `클리어 gte 76` · `daily:newt` | 1 | `p05-workshop` | `clean:newt` |
| [`br_newt_daily_07`](../../../assets/catalog/narrative-product.js#L34343) | [newt.md:523](../cast/newt.md#L523) | `event` `클리어 gte 95` · `daily:newt` | 1 | `p05-workshop` | `clean:newt` |
| [`br_newt_daily_08`](../../../assets/catalog/narrative-product.js#L34418) | [newt.md:549](../cast/newt.md#L549) | `event` `클리어 gte 95` · `daily:newt` | 1 | `p05-workshop` | `clean:newt` |
| [`br_newt_daily_09`](../../../assets/catalog/narrative-product.js#L34493) | [newt.md:575](../cast/newt.md#L575) | `event` `클리어 gte 76` · `daily:newt` | 1 | `p05-workshop` | `clean:newt` |
| [`br_newt_daily_10`](../../../assets/catalog/narrative-product.js#L34568) | [newt.md:601](../cast/newt.md#L601) | `event` `클리어 gte 95` · `daily:newt` | 1 | `p05-workshop` | `clean:newt` |
| [`br_newt_daily_12`](../../../assets/catalog/narrative-product.js#L34643) | [newt.md:653](../cast/newt.md#L653) | `event` `클리어 gte 95` · `daily:newt` | 1 | `p05-workshop` | `clean:newt` |
| [`br_newt_daily_13`](../../../assets/catalog/narrative-product.js#L34718) | [newt.md:679](../cast/newt.md#L679) | `event` `클리어 gte 95` · `daily:newt` | 1 | `p05-workshop` | `clean:newt` |
| [`br_newt_daily_14`](../../../assets/catalog/narrative-product.js#L34793) | [newt.md:705](../cast/newt.md#L705) | `event` `클리어 gte 76` · `daily:newt` | 1 | `p05-workshop` | `clean:newt` |
| [`br_newt_daily_15`](../../../assets/catalog/narrative-product.js#L34868) | [newt.md:731](../cast/newt.md#L731) | `event` `클리어 gte 95` · `daily:newt` | 1 | `p05-workshop` | `clean:newt` |
| [`br_newt_daily_16`](../../../assets/catalog/narrative-product.js#L34943) | [newt.md:757](../cast/newt.md#L757) | `event` `daily:newt` | 1 | `p05-workshop` | `clean:newt` |
| [`br_newt_daily_17`](../../../assets/catalog/narrative-product.js#L35016) | [newt.md:783](../cast/newt.md#L783) | `event` `daily:newt` | 1 | `p05-workshop` | `clean:newt` |
| [`br_newt_daily_18`](../../../assets/catalog/narrative-product.js#L35098) | [newt.md:809](../cast/newt.md#L809) | `event` `daily:newt` | 1 | `p05-workshop` | `clean:newt` |
| [`br_newt_daily_19`](../../../assets/catalog/narrative-product.js#L35180) | [newt.md:835](../cast/newt.md#L835) | `event` `daily:newt` | 1 | `p05-workshop` | `clean:newt` |
| [`br_newt_daily_20`](../../../assets/catalog/narrative-product.js#L35253) | [newt.md:861](../cast/newt.md#L861) | `event` `daily:newt` | 1 | `p05-workshop` | `clean:newt` |
| [`br_puppy_daily_01`](../../../assets/catalog/narrative-product.js#L36538) | [puppy.md:380](../cast/puppy.md#L380) | `event` `클리어 gt 2` · `클리어 gte 96` · `daily:puppy` | 1 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_daily_02`](../../../assets/catalog/narrative-product.js#L36614) | [puppy.md:406](../cast/puppy.md#L406) | `event` `클리어 gt 2` · `클리어 gte 96` · `daily:puppy` | 1 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_daily_03`](../../../assets/catalog/narrative-product.js#L36697) | [puppy.md:432](../cast/puppy.md#L432) | `event` `클리어 gt 2` · `클리어 gte 115` · `daily:puppy` | 1 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_daily_04`](../../../assets/catalog/narrative-product.js#L36787) | [puppy.md:459](../cast/puppy.md#L459) | `event` `클리어 gt 2` · `클리어 gte 115` · `daily:puppy` | 1 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_daily_05`](../../../assets/catalog/narrative-product.js#L36877) | [puppy.md:486](../cast/puppy.md#L486) | `event` `클리어 gte 96` · `daily:puppy` | 1 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_daily_06`](../../../assets/catalog/narrative-product.js#L36952) | [puppy.md:512](../cast/puppy.md#L512) | `event` `클리어 gte 96` · `daily:puppy` | 1 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_daily_07`](../../../assets/catalog/narrative-product.js#L37027) | [puppy.md:538](../cast/puppy.md#L538) | `event` `클리어 gte 96` · `daily:puppy` | 1 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_daily_08`](../../../assets/catalog/narrative-product.js#L37102) | [puppy.md:564](../cast/puppy.md#L564) | `event` `클리어 gte 115` · `daily:puppy` | 1 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_daily_09`](../../../assets/catalog/narrative-product.js#L37177) | [puppy.md:590](../cast/puppy.md#L590) | `event` `클리어 gte 96` · `daily:puppy` | 1 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_daily_10`](../../../assets/catalog/narrative-product.js#L37252) | [puppy.md:616](../cast/puppy.md#L616) | `event` `클리어 gte 115` · `daily:puppy` | 1 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_daily_11`](../../../assets/catalog/narrative-product.js#L37327) | [puppy.md:642](../cast/puppy.md#L642) | `event` `클리어 gte 115` · `daily:puppy` | 1 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_daily_12`](../../../assets/catalog/narrative-product.js#L37402) | [puppy.md:668](../cast/puppy.md#L668) | `event` `클리어 gte 115` · `daily:puppy` | 1 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_daily_13`](../../../assets/catalog/narrative-product.js#L37477) | [puppy.md:694](../cast/puppy.md#L694) | `event` `클리어 gte 56` · `daily:puppy` | 1 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_daily_14`](../../../assets/catalog/narrative-product.js#L37552) | [puppy.md:720](../cast/puppy.md#L720) | `event` `클리어 gte 115` · `daily:puppy` | 1 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_daily_15`](../../../assets/catalog/narrative-product.js#L37627) | [puppy.md:746](../cast/puppy.md#L746) | `event` `클리어 gte 115` · `daily:puppy` | 1 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_daily_17`](../../../assets/catalog/narrative-product.js#L37702) | [puppy.md:798](../cast/puppy.md#L798) | `event` `daily:puppy` | 1 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_daily_18`](../../../assets/catalog/narrative-product.js#L37784) | [puppy.md:824](../cast/puppy.md#L824) | `event` `daily:puppy` | 1 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_daily_19`](../../../assets/catalog/narrative-product.js#L37866) | [puppy.md:850](../cast/puppy.md#L850) | `event` `daily:puppy` | 1 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_daily_20`](../../../assets/catalog/narrative-product.js#L37948) | [puppy.md:876](../cast/puppy.md#L876) | `event` `daily:puppy` | 1 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_daily_21`](../../../assets/catalog/narrative-product.js#L38030) | [puppy.md:902](../cast/puppy.md#L902) | `event` `daily:puppy` | 1 | `p06-entrance` | `clean:puppy` |
| [`br_puppy_daily_22`](../../../assets/catalog/narrative-product.js#L38119) | [puppy.md:928](../cast/puppy.md#L928) | `event` `daily:puppy` | 1 | `p06-entrance` | `clean:puppy` |
