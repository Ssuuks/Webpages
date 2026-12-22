# 제품/설정 조회 기준 대조 — 2026-12-22
[위키 홈](index.md) · [제품 객체](objects-index.md) · [시스템](objects/systems/index.md) · [개발 상태](development.md)

기준 main: [f5028ea](https://github.com/Ssuuks/Webpages/commit/f5028ea70f8a5c06a65163c98801728a449f6e65), 제품 v2.129.0, #656·#645·#647 통합 이후. 이 페이지는 이 시점의 감사 기록이지 최신 PR 상태를 영구 보증하지 않는다. 현재 적용은 [patch.js](../../../assets/patch.js)와 실제 원본으로 재확인한다.

| 대상 | 조회에서 바로잡은 점 / 현행 근거 |
|---|---|
| 챕터·서사 | #626/#627 이후 C01 115판 / C02 90판. C02 P03 숲, P04 용암, P05 도시, P06 놀이공원 L90 퍼레이드 차. [챕터/페이즈](objects-index.md) |
| VN | C01 316개 씬/1511프레임, C02 39개 제품 씬. L31 로켓병 발견 장면을 포함한 C01 조회표의 원고/카탈로그 행·프레임·배경·배우 키와 집계(과거 314개/1311프레임)를 실제 정의에서 재생성. 카탈로그 등록과 각 조건/화면 발동을 구분. [VN 실행](objects/systems/vn-engine.md) |
| 인물·세계 | [서사 객체](objects/narrative-index.md)와 기존 정본을 연결. 발견/NPC/전투 보유를 분리; 기존 영웅 조회에 합류 및 C02 근거를 추가. |
| 출격 | #625/#627 실제 배치와 비중 브리핑; [지역/맵](objects/systems/map-briefing.md). 원고의 보상 후보와 지급 루틴은 별도. #647에서 C02 P01 L3·4·7·8·13에 실제 5가지 맵 생성 유형 배정, 기존 맵의 T0~T5 측정 축은 새 표시 명칭으로 대응한다. [맵 유형 객체](objects-index.md#맵-유형). |
| 무기·탄종·특수병 | [객체](objects-index.md)로 분리. 현재 C01 특수병 출현 문턱 10/25/31, C02·무한은 기존 5/9/13, 소멸탄의 저장 키 cure와 실제 효과 execute 구분, 본대 무기 선택은 캠페인·무한 공통(산탄총 ★50, 소총 ★90), 별 소비 없음. [#647](https://github.com/Ssuuks/Webpages/pull/647)의 총·탄종별 효과는 생성 객체에서 조회. |
| 성장 | [#645](https://github.com/Ssuuks/Webpages/pull/645)로 C01 L1–115·C02 L1–90의 새 출격(205판) 및 새 무한이 V3 기본. 학습·순찰·마을 방어는 기존 규칙. 이전 실행 중인 판은 contentIdentity 변경으로 재출격(기존 보상·진도 유지). 으뜸 방어형, 딸깍 운영형 및 지원 가능. [엔진](engine.md#v3-핵심-변경). #635 등장 강화는 별개 시스템. |
| 마을 | C1 엔딩 및 C2 실제 진행, [V1~4](objects-index.md), [방어](objects/systems/defense-raid.md), [파견·연구](objects/systems/dispatch-research.md). |
| 최근 전투·UX | #631~636, #642/#643/#646/#649/#650가 통합된 현행 구현의 [전투/HUD/보스/표시](objects/systems/index.md). |
| 음악 | #648/#651/#652/#655가 포함된 [오디오](objects/systems/audio.md). |

## 후보 및 과거 문서 경계
이 시점 다음은 **미머지**. 사용자 승인이나 PR 테스트가 곧 제품 적용은 아니다.
- [#653](https://github.com/Ssuuks/Webpages/pull/653) VN/합류/스킬 HUD/시각 개선 통합 후보; #654 별도 PR은 닫혔으나 그 자체로는 머지되지 않았다.
- [#657](https://github.com/Ssuuks/Webpages/pull/657) 전환 표시, [#658](https://github.com/Ssuuks/Webpages/pull/658) VFX, [#659](https://github.com/Ssuuks/Webpages/pull/659) 뉴스 UI.
- 과거 #565, SSD7 후보, 초기 C02 원고, 실험 Lab은 근거·과정으로 보존하되 본편 판정의 근거로 승격하지 않는다.

## 유지 규칙
실제 값은 카탈로그/원고/실행 코드에만 기록하고 위키는 링크와 생성 투영을 유지한다. 장면 등록과 실제 발동, 아트 승인과 실제 바인딩, 설계 보상과 저장 상태의 차이를 별도로 확인한다. 이번 작업은 제품 동작 변경·새 플레이 검증이 아니다. 생성/링크/시험 결과는 이 변경 PR에서 확인한다.
