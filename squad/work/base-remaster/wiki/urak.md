---
wiki_kind: "squad-boss-reference"
actor_id: "urak"
---

# 우락이 · C01 교차 탐색

[조회 시작점](index.md). 이 페이지는 **경로 안내**이며 새 세계관, 승인 또는 전투 데이터가 아니다.

| 확인할 것 | 해당 원본 | 찾을 키 |
| --- | --- | --- |
| 인물 설정과 공개 제한 | [우락이 소유 원고](../bosses/urak.md) · [공통 CANON](../CANON.md) | 서사 배우 urak. 인간형과 정체의 공개 조건은 원본에서 확인. |
| 대사와 장면 순서 | [SCENARIO](../../../lore/SCENARIO.md) · [공개 연결 대장](../narrative-intake.json) · [제품 장면 카탈로그](../../../assets/catalog/narrative-product.js) | L5 boss_p01_l05, L10 boss_p01_l10, L15 p01_boss / dawn1_1. 원고와 실제 연결은 동일한 층이 아니다. |
| 최종 형태와 승인 그림 | [제작 디자인](../../../art-concepts/br-boss/urak/DESIGN.md) · [제작 manifest](../../../art-concepts/br-boss/urak/manifest.json) · [ART-DELIVERY](../../../art-concepts/ART-DELIVERY.json) | fullbody.urak.vn.general / fullbody.urak.vn.king은 서사 초상. battle.boss.desert.general / battle.boss.desert.king는 별도 전투용 납품 키. |
| 실제 전투 원본 | [전투 배치 결정](../../product-design/BT-COMBAT-PRODUCT-PLAN.md) · [전투 적 카탈로그](../../../assets/catalog/battle-foes.js) · [HD3 네이티브 등록](../../../assets/pix/bg3-native-roster.js) | bboss:desert / bboss:desert-king. 별개 보스 bboss:mid-lost-giant와 혼동하지 않는다. |
| 적용 확인 기록 | [#566 C01 서사](https://github.com/Ssuuks/Webpages/pull/566) · [#567 원고 메모 정리](https://github.com/Ssuuks/Webpages/pull/567) · [#563 전투 통합](https://github.com/Ssuuks/Webpages/pull/563) | 이후 적용 변경은 PR의 최신 검증 근거에서 확인. |

**이름과 등급을 구분한다.** C01 L5·L10의 전투 명판은 **우락이**이고, 정예는 어려움 등급을 뜻한다. L15의 **대왕 우락이**는 같은 인물의 진보스형(`bboss:desert-king`)이며 별개의 인물이 아니다. VN 화자는 세 조우 모두 `urak`이다. [C01 전 지역 명판·보스 형태 비교](hd3-product-links.md#c01-보스-명판--난이도형태와-분리).

**최신 서사와 남은 옛 문구를 구분한다.** [#566](https://github.com/Ssuuks/Webpages/pull/566)은 C01 본편의 금관 문구를 제거하고 진보스 아트 키를 유지했다. [#567](https://github.com/Ssuuks/Webpages/pull/567)은 SCENARIO 참고 문구를 정리했다. 둘 다 main에 반영됐다. 이 위키는 소유 원고를 변경하지 않는다.

[우락이 소유 원고](../bosses/urak.md)와 [성장·해금](../BR4-CONTENT-PROGRESSION.md#2-획득-구조와-단계-계약), [전장 설명](../../../lore/FIELD.md#3-보스-패턴--터줏대감의-버릇), [기존 제품 계약](../../../STORY.md#31-장-하나의-틀), [레거시 렌더 경로 · `bossSheet`](../../../assets/pix/bosses.js)에는 옛 금관 표현이 남아 있다. 이 목록은 대표 예시이며 전수 목록이 아니다. C01 서사의 최신 판단은 SCENARIO와 실제 장면 연결을 따르고, 잔존 문구 정리는 [서사 검토 보드 #562](https://github.com/Ssuuks/Webpages/pull/562)에서 별개로 추적한다. 내부 `king` 키·전투 등록·별도 납품 상태는 각각 다른 원본에서 확인한다.
