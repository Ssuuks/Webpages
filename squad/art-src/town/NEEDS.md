# 마을 그림 — 더 필요한 것(그림 주문서)

> **공통 부대 문장:** [디자인 정본](../../art-concepts/common-emblem/README.md) 적용. 문장이 필요한 신규/수정 아트는 정식·약식 용도 및 원본 참조 규칙을 따른다. 기존 채택/제품 상태는 변경하지 않는다.

v2.86.1의 새 시트는 `facilities.webp`(훈련소 · 보급창 · 숙소), `defenses.webp`(성문 · 망루 · 담), `decor.webp`(마당 · 골목 소품)이다. 투명 격자를 `townart.py`의 `GRID_SPEC`으로 읽고 기존 시트와 함께 굽는다. 주민 보행 프레임은 현재 아틀라스의 앞·뒤 그림에서 만들고, 동료는 전투 시트의 프레임을 공유한다.

지금 마을(`assets/townworld.js`, PLAN.md 3.1.6)은 AI 시트 다섯 장(`hq` · `forge` · `radio` · `lab` · `sheet`)과 코드 도트(`assets/pix/townprops.js`)로 그린다.
아래 그림이 오면 코드 도트 · 임시 그림을 갈아 끼운다 — 배치 · 주민 · 길 · 탭은 그대로 두고 **`tools/townart.py`의 `SPEC` 한 줄 + `townworld.js`의 `LOOKS` · `PLACES`만** 고친다.

## 공통 규칙(지금 시트와 맞추기)

| 항목 | 규칙 |
| --- | --- |
| 크기 | 1376×768 한 장(지금 시트와 같게). 더 커도 되지만 가로:세로는 비슷하게 |
| 시점 | 지금 `hq.webp`와 같은 3/4 내려다보기(정면 + 오른쪽 옆면이 조금 보이게), 빛은 왼쪽 위 |
| 화풍 | 지금 시트와 같은 픽셀 아트 · 굵은 어두운 외곽선 · 따뜻한 안쪽 / 바랜 바깥(포스트 아포칼립스 생존자 기지) |
| 배경 | **한 가지 평평한 색**(흰색 또는 연회색, 그라데이션 · 바닥 그림자판 · 땅 조각 없이) — 배경을 흘려 지우므로 그림 테두리에 같은 색을 쓰지 말 것 |
| 간격 | 그림끼리 **최소 30px 띄우기**(붙으면 한 덩어리로 오려진다) |
| 금지 | 글자 · 이름표 · 워터마크(✦)를 그림 옆에 두지 않기(있으면 `ERASE`로 지워야 한다), 그림 아래에 깔린 바닥 원판 |
| 단계 | 네 단계 시트는 **왼쪽 → 오른쪽으로 천막 → 나무 → 돌 → 강철**, 뒤로 갈수록 크게(지금 `hq` · `forge` 시트처럼) |
| 기준점 | 건물은 바닥 가운데가 땅에 닿는 자리 — 바닥선을 평평하게 |

## 우선순위 1 — 건물 네 단계 시트(셋)

지금은 한 장짜리 그림을 키우고 소품을 붙여 메웠다. 단계가 올라도 '같은 건물이 커지는' 느낌이 약한 곳.

| 파일 이름 | 건물 | 네 단계(천막 → 나무 → 돌 → 강철) | 지금 메운 것 |
| --- | --- | --- | --- |
| `camp.webp` | 훈련소 | 천막 + 짚 허수아비 → 나무 울타리 훈련장 + 망대 → 돌 막사 + 사격장 → 강철 병영 · 깃발 | 천막 → 나무 비계(`sheet`) → 성채 |
| `depot.webp` | 보급창 | 수레 · 상자 더미 → 나무 창고 + 차양 → 돌 창고 + 하역장 → 강철 격납고 + 크레인 | 노점 → 낡은 우체국 |
| `lodge.webp` | 동료 숙소 | 큰 천막 둘 → 2층 나무 숙소 → 돌 기숙사(창 많게) → 강철 · 콘크리트 숙소 + 옥상 정원 | 천막 → 낡은 집 하나를 키움 |

다른 AI에 줄 말(예):
> pixel art, 3/4 top-down view like a strategy game town, post-apocalyptic survivor base, the same building in 4 upgrade stages from left to right (tent camp, wooden, stone, steel fortress), each stage larger, thick dark outline, light from top-left, plain flat white background, no ground tile under buildings, no text, wide spacing between buildings — **[훈련소 / 보급창 / 동료 숙소 설명]**

## 우선순위 1.5 — 방어 시설(단계 6 — 새 건물) · 덩굴 · 판자

방어 시설은 단계마다 성문 왼쪽의 기존 구조를 사용한다. 누르는 자리와 보행 좌표는 `assets/townscene.js`에 있다. 침식 흔적(보랏빛 덩굴) · 고친 자리(판자 · 반창고) · 잠든 주민(Zzz)은 `assets/townworld.js`의 `drawFortMarks()`에서 덧그린다.

| 파일 이름 | 무엇 | 내용 |
| --- | --- | --- |
| `fort.webp` | 방어 시설 네 단계 | 모래주머니 초소 + 나무 망대 → 나무 망루 + 탐조등 + 바리케이드 → 돌 보루 + 종탑 + 탄약 창고 → 강철 방어 거점(망루 · 탐조등 탑 · 종 · 적십자 천막) |
| `marks.webp` | 덧그림 조각 | 건물에 감기는 보랏빛 덩굴 2~3종(작게 · 크게), 판자 덧댄 자국 · 반창고(X자) 2종, 'Zzz' 말풍선 없는 졸린 주민 1~2명 |

- 덧그림 조각은 **배경 없이 따로따로**(건물 위에 얹는다). 덩굴은 아래쪽이 땅에 닿게.
- 다른 AI에 줄 말(예): > pixel art, 3/4 top-down, post-apocalyptic survivor base defense post in 4 upgrade stages left to right (sandbag outpost with wooden lookout, wooden watchtower with searchlight and barricades, stone bastion with bell tower and ammo shed, steel fortified post with searchlight tower), each stage larger, thick dark outline, light from top-left, plain flat white background, no text, wide spacing

## 우선순위 2 — 주민 걷기 시트

지금 주민은 한 장짜리 그림이 위아래로 통통 튄다(걷는 다리가 없다).

- **사람 6~8명**: 주민 남 · 여 · 아이, 대장장이(앞치마 · 망치), 훈련병(헬멧), 경비(모자 · 총), 상인, 짐꾼, 통신병(헤드셋).
- 한 사람마다 **4방향(아래 · 위 · 왼 · 오른) × 걷기 4장 + 서 있기 1장**, 가능하면 일하는 몸짓 1~2장(망치 내리치기 · 짐 들기 · 경례).
- **같은 칸 크기의 격자**로(예: 칸 64×64, 칸 사이 16px), 발끝이 칸 바닥에서 같은 높이.
- 주의: 지금 오리기 도구는 '덩어리'로 오리므로 격자 시트는 **`townart.py`에 격자 자르기를 하나 더해야 한다**(코드 쪽 일 — 그림이 오면 한다).

## 우선순위 3 — 담 · 망루 · 성문(단계마다)

지금은 코드 도트(목책 · 돌담 · 성벽 · 망루 · 탑)를 담 모양 따라 늘어놓는다. 이어 붙일 수 있는 조각이면 훨씬 좋아진다.

| 단계 | 조각 |
| --- | --- |
| 천막 | 바리케이드 조각(모래주머니 · 폐차 · 판자) 3~4종, 임시 초소 |
| 나무 | 목책 곧은 조각(가로 · 비스듬히), 나무 망루, 나무 성문(닫힘 · 열림) |
| 돌 | 돌담 곧은 조각, 모서리 탑, 돌 성문(닫힘 · 열림) |
| 강철 | 성벽 곧은 조각, 포탑 · 탐조등 탑, 강철 성문(닫힘 · 열림) |

- 곧은 조각은 **왼쪽 끝과 오른쪽 끝이 이어지게**(같은 높이 · 같은 무늬).

## 우선순위 4 — 주거 · 광장 소품

| 무엇 | 내용 |
| --- | --- |
| 집 | 단계마다 2~3종(천막 · 판잣집 → 나무집 → 돌집 · 상점 → 2층 집 · 공방). 지금은 코드 도트 |
| 장터 | 가판 3~4종(채소 · 통조림 · 고철 · 옷), 차양 색만 달라도 된다 |
| 생활 소품 | 장작 더미 · 수레 · 빨랫줄 · 큰 솥 · 작업대 · 우물 · 게시판 — 지금 코드 도트로 충분하지만 시트가 오면 결이 맞는다 |

## 뒤에(이야기 단계에서)

- 동료 9명의 마을 도트(4방향 걷기) — PLAN.md 단계 2~3.
- 수비 모드용 성문 부서짐 · 불탄 담(단계 5), 시장 · 의뢰 게시판 큰 그림(단계 7~8).

## 그림이 오면(코드 쪽 할 일)

1. `art-src/town/`에 시트를 넣는다.
2. `tools/townart.py`의 `SPEC`에 이름 · 사각형 · 배율을 더하고 `python3 tools/townart.py`를 돌린다(아틀라스는 700KB 아래 — 시험이 본다).
3. `assets/townworld.js`의 `LOOKS`(건물) · `PLACES`(소품) · `ROLES`/`FOLK`(사람)에서 이름을 바꾼다.
4. `node --test tests/town.mjs` — 쓰는 그림이 아틀라스에 다 있는지 본다.
