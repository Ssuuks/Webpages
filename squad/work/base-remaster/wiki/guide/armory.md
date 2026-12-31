# 무기체계와 성장

[위키 홈](../index.md) · [등장인물과 적](characters.md) · [서사와 집필](story.md)

**본대 무기 / 영웅 무장 / 탄종 / 특수병 / 성장**은 서로 다른 객체다. 필요한 항목 아래의 데이터나 적용 경로만 읽는다. 출격 전 어느 요소를 고려할지는 [맵 특성·출격 브리핑](map-briefing.md)을 본다.

## 무기

- **본대가 캠페인·무한 출격 전에 고르는 총:** [총기 해금과 선택 원본](../engine.md#본대-총기와-특수병-출현) · [승인 무기 계약](../../../combat-design/CD-BODY-WEAPON-RESTORE.md). <!--fact:gun.unlock-->기관단총 기본, 산탄총 누적 ★50, 소총 누적 ★90<!--/fact-->. 캠페인 병과 출현과 무관하다.
- **영웅·특수병 전용 무장:** 나비와 저격수의 저격총처럼 개별 능력에 묶인다. [개별 영웅 노트](../heroes-index.md), [전투 능력 카탈로그](../../../../assets/catalog/battle-allies.js), [무기·공구 원화](../../../../art-concepts/bg3-sd-roster-v2/weapons/README.md)에서 해당 객체만 읽는다. 디자인 원화는 전투 적용 여부의 증거가 아니다.

- **저격 상성:** 저격 계열 기본 위력 1.2배, 일반형 1.0·방패형 1.3·대형 1.1·건물형 0.4·보스 0.6배. 본대 소총·산탄총 상성은 별개다. [카탈로그](../../../../assets/catalog/battle-common.js)와 [규칙](../../../../RULES.md)을 참조한다.

## 탄종

- [현재 제품 로스터 · `AMMO`](../../../../assets/roster.js)에서 이름·해금·기존 출격 가능 여부를 확인하고 [전투 데이터](../../../../assets/catalog/battle-allies.js)에서 실제 효과 ID를 읽는다. 총기와 별개다.
- **소멸탄 ↔ 기존 치료탄**, **충격탄 ↔ 전격탄**이 혼동되면 [대체 결정과 현행 제품 구분](../engine.md#소멸탄치료탄-전투-카탈로그와-해금-상태)만 먼저 본다. C02 서사의 소개 시점은 [챕터 지도](../canon.md#c02--누가-돌아오고-누구를-배웅하는가)에 있다.

## 특수병

특수병의 해금은 **전투 맵에 보상으로 등장할 수 있다는 뜻**이다. 영구 병력 지급이나 동료 편성이 아니다. 실제 맵에서 해당 보상을 얻어야 그 판에 들어오며, 해금 이후 모든 판에 나오지는 않는다.

| 병과 | 전투 ID 및 능력 | 현행 출현 문턱 |
| --- | --- | --- |
| 의무병 | [`bspecial:medic` · `battle`](../../../../assets/catalog/battle-allies.js) · 회복 | 1회차 캠페인 <!--fact:special.medic-->L10<!--/fact--> |
| 저격수 | [`bspecial:sniper`](../../../../assets/catalog/battle-allies.js) · 저격 | 1회차 캠페인 <!--fact:special.sniper-->L26<!--/fact--> |
| 로켓병 | [`bspecial:rocket`](../../../../assets/catalog/battle-allies.js) · 범위 공격 | 1회차 캠페인 <!--fact:special.rocket-->L31<!--/fact--> |
| 화염병 | [`bspecial:flame`](../../../../assets/catalog/battle-allies.js) · 화염 지대 | 무한 4단계(2회차 엔딩); 일반 캠페인 출현 없음 |

[출현 문턱 코드 · `UNLOCK`](../../../../assets/core.js) · [철창·게이트 → 판 안 합류](../hd3-product-links.md#특수병과-철창보급-상자) · [ID별 원화·후면 시트·공용 머리](../art.md#전장-특수병-도트-소비처--실제-소스-지도). 기관총병은 본대 승격 표현이고 다섯 번째 특수병이 아니다.

## 성장

- [전투 중 성장 V3](../engine.md#v3-핵심-변경): 본대 병력, 특수병 구간 최고 병력과 레벨, 대장 성장 축. [유형별 영웅](../engine.md#v3-영웅의-정의와-역할).
- [영구 강화·보상·해금](../../BR4-CONTENT-PROGRESSION.md): 장과 월드 사이의 진행 정책. 현재 실제 적용은 [제품 규칙](../../../../RULES.md)과 해당 코드에서 별도로 확인한다.

## 개별 객체

[본대 무기·탄종·특수병 객체](../objects-index.md) · [병력 등장·강화](../objects/systems/troop-promotion.md) · [무한 모드](../objects/systems/endless.md). 본대 총기 선택은 캠페인·무한에 공통이고, 탄종 설명은 장착한 총의 실제 수치로 나온다. [맵 유형 객체](../objects-index.md#맵-유형)에서 유리한 조합의 근거를 확인한다.
