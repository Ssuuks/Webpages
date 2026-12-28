# 숫자부대 개발 위키

**[C01·C02 챕터 지도 · P01~P06 핵심 메시지·발견·해금](canon.md#c01c02-챕터-지도)** · [서사 정합 · 사건 타임라인과 인물 상태](narrative-continuity.md)

지금 하는 일, 승인된 설정, 실제 구현을 찾는 목차다. 변경은 링크가 가리키는 원본 한 곳에서만 한다.

## 질문별 첫 문서

이름을 알면 먼저 찾는다: `node squad/tools/wiki.mjs find 등장 강화` (이름·별칭·ID·코드 파일명 모두 가능). 함수의 위치와 호출 관계는 `node squad/tools/wiki.mjs code <함수 이름>`이 그때 코드에서 계산한다. 명령을 쓸 수 없으면 아래 표에서 고른다. **문서 하나를 열고, 답이 없을 때만 그 문서의 원본 링크로 간다.**

| 알고 싶은 것 | 첫 문서 | 값의 원본 |
| --- | --- | --- |
| 총·탄종·특수병·시설·지역·맵 유형 하나 | [제품 객체 지도](objects-index.md) → 해당 객체 | 제품 카탈로그 (자동 생성) |
| 영웅의 스킬·지원·합류 조건 | [영웅 조회표](heroes-index.md) → 해당 영웅 | 전투·동료 카탈로그 (자동 생성) |
| 적·보스의 패턴과 등장 지역 | [적·보스 조회표](combat-index.md) → 해당 적 | 적 카탈로그 (자동 생성) |
| 기능이 어떻게 동작하나 (캠페인·무한·HUD·저장·음악 등) | [시스템 객체 지도](objects/systems/index.md) → 해당 시스템 | 각 문서의 ‘원본’ 코드 |
| 장·P의 레벨 범위, 보스, 장면 | [제품 객체 지도](objects-index.md)의 챕터·P | 레벨·장면 카탈로그 (자동 생성) |
| 이 장면의 조건·배경·배우 | [본편·합류](narrative-links.md) · [인연·모닥불](narrative-optional.md) · [일상](narrative-daily.md) | 제품 장면 (자동 생성) |
| 이야기의 줄기가 무엇이고 어디에 놓이나, 장면을 옮기거나 빼도 되나 | [핵심 서사와 배치](core-narrative.md) | 사용자 결정 |
| 무엇을 언제 공개해도 되나, 인물이 무엇을 아나 | [챕터 지도](canon.md#c01c02-챕터-지도) · [인물 상태](narrative-continuity.md) | 승인 원고 |
| 이 함수가 무엇이고 게임이 쓰나 | [코드 지도](code-index.md) → 해당 파일 | 코드 (자동 생성) |
| 고쳐도 되는 코드인가, 옛 코드인가 | [게임이 쓰지 않는 함수와 값](code-unused.md) | 코드 (자동 생성) |
| 코드 호출 경로를 끝까지 추적 | [엔진 연결 지도](engine.md)의 해당 절만 | 코드 |
| 그림이 어디에 쓰이나 | [아트 지도](art.md) | ART-DELIVERY |
| 화면에 쓰는 말, 표준 용어, 문구 줄이는 법 | [화면 표준 용어](../../../lore/GLOSSARY.md#화면-표준-용어) | 용어집 (UX-13) |
| 지금 진행 중인 일, 머지 여부 | [개발 상태](development.md) → GitHub | PLAN · 열린 PR |

답할 때는 **제품 동작 / 승인된 원고 / 후보**를 구분한다. 위키와 코드가 다르면 코드가 맞고, 위키를 같은 PR에서 고친다.

## 개발
- **계획·진척:** [PLAN](../../../PLAN.md) · [개발 상태 지도](development.md)
- **열린 PR·나중에 할 일:** [열린 PR](https://github.com/Ssuuks/Webpages/pulls?q=is%3Apr+is%3Aopen) · [#493 상시 백로그](https://github.com/Ssuuks/Webpages/pull/493)
- **검수와 결정 대기:** [QA 확인 경로](development.md) · [#562 서사 검수 보드](https://github.com/Ssuuks/Webpages/pull/562)

## 객체별 조회
- **[제품 객체 지도](objects-index.md)** — 챕터/페이즈/지역, 본대 총기/탄종/특수병, 방어시설/마을 단계
- **[시스템 객체 지도](objects/systems/index.md)** — 캠페인/무한/방어, 전투·HUD·편성·VN·저장·음악

## 주제별 조회
- **[등장인물과 적](guide/characters.md)** — 영웅 / 적·보스 / 주요 인물
- **[무기체계와 성장](guide/armory.md)** — 본대 무기·전용 무장 / 탄종 / 특수병 / 성장
- **[서사와 집필](guide/story.md)** — 집필 원칙 / 챕터 구성 / 공개·제품 연결

## 제품 연결
- **전투·마을·서사 실행:** [엔진과 제품 연결](engine.md)
- **UX 디렉팅·원화·납품:** [아트 지도](art.md) · [기존 어셋 재사용표](art.md#ux-작업-전-정본-확인)
- **전투 성장과 훈련소:** [V3 핵심 변경](engine.md#v3-핵심-변경) · [편성·스킬·지원](heroes-index.md#훈련소-편성) · [설명 관리](contribute.md#훈련소-설명-관리)

[전체 문서 트리](directory-index.md) · [전체 검색 · Obsidian](documents.base) · [위키 갱신과 검증](contribute.md)

Obsidian은 저장소 루트를 보관함으로 열린 상태에서 내장 Bases만 사용한다. 전체 원문 검색에서 찾은 과거 계획·완료 기록·초안은 현행 승인이나 출시를 뜻하지 않는다.
