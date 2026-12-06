# X-E3 — 문서 맞추기(README · DESIGN · STORY 낡은 줄)

**목표**: 1차 구현 동안 손이 닿지 않아 낡은 문서 셋을 지금 코드에 맞춘다. **코드는 고치지 않는다**(버전도 올리지 않는다).

- 선행: 8-E6(2차 지시서들이 바꾼 이름까지 담는다 — 앞 지시서가 멈췄으면 지금 `main`의 코드 기준으로)
- 판 규칙 · 저장: 그대로

## 먼저 읽을 곳

- `PLAN.md` 2절 코드 지도(정본 — 이 문서들은 거기서 옮긴다) · `ENGINE.md` 3 · 5 · 7절
- `README.md` 전부(마지막 손질 v2.85.0) · `DESIGN.md` 1 · 2절(마지막 손질 v2.75.0)
- `git log --oneline -- squad/README.md squad/DESIGN.md | head`

## 할 일

### 1. `README.md`

- **파일 목록**: 지금 목록에 없는 모듈을 더한다(한 줄씩 — 무엇을 맡는지만, `PLAN.md` 2절의 말 그대로): 셈 `guard` · `defense` · `chronicle` · `village` · `bond` · `deco` · `send` · `quest` · `lab` · `insight` · `playlog`, 화면 `storyview` · `raidview` · `fortview` · `fieldview` · `decoview` · `townview` · `townworld` · `townscene` · `matesview`. 없는 파일을 적지 않는다(`ls squad/assets`로 확인).
- **시험** 절: `node --test squad/tests/*.mjs`(폴더를 넘기면 Node 22에서 실패) · 파일마다 한 줄(`ls squad/tests/*.mjs`) · Playwright 흐름 시험 둘(`town-flow` · `field-flow`).
- 설계 링크 'PLAN.md 3.1 · 3.1.5 · 3.1.6' 같은 1차 단계 절은 `PLAN-ARCHIVE.md`의 같은 절로 바꾼다.
- 그 밖의 절은 고치지 않는다. 옛 규칙이 지금과 다르면 `RULES.md`를 가리키는 한 줄만.

### 2. `DESIGN.md` — 판 → 화면 약속

`DESIGN.md`는 시뮬레이션이 렌더러에 주는 약속이다. v2.75.0 뒤 판에 생긴 선택 필드 · 모드가 없다. 새 절 하나(맨 끝 번호 다음)로 표를 더한다:

| 판 상태 | 언제 생기나 | 화면이 읽는 것 |
|---|---|---|
| `s.mode = 'raid'` · `s.raid { k, c, armor, wall, fix? }` | 방어전 · 복구 의뢰 판(`newRaid`) | 성벽 `rwall` · 행렬 우두머리 · 결과(`raidview`) |
| `s.hero.star` | 대장 3성 이상 | 성 특성(첫 나팔 · 손발) |
| `s.res` | 원정 · 공명 1 이상 | (그림 없음 — 셈만) |
| `s.endless.dawn` | 원정 · 새벽 풀 | 유물 카드 새벽 표시 `dawnPick`(8-E6) |
| `s.endless.lab` | 원정 · 연구소 갈래 | (그림 없음) |
| 키트 사건(`emit` `t:` counter · shells · paper · sale · rope · song) | 고개 길 여섯의 대장 | `render.js` 키트 그림 |
| `bossPat` 사건 · `chronicle.bossBand` | 보스 패턴 · 2회차 L60 밤 방송 | 이름 띠 · 패턴 띠 |

- 각 줄은 `core.js`에서 그 필드를 만드는 함수 이름으로 확인하고, 없는 것은 적지 않는다. `emit`의 사건 이름은 `grep -n "emit(s, { t: '" squad/assets/core.js`로.

### 3. `STORY.md` 낡은 줄

아래만 고친다(다른 줄은 기획이라 손대지 않는다). 고칠 때는 지운 말 대신 **'v{버전}: 지금은 …'** 한 줄을 그 줄 아래 더하는 꼴로(기록을 지우지 않는다).

| 곳 | 낡은 말 | 더할 줄 |
|---|---|---|
| 9 '구현' 줄 | "'파견'(2장) · '연구소'(3장)는 건물이 아직 없어 띠에 안 보이고" | `- v{7-E4 버전}: 파견 · 연구소도 장 끝 띠에 보인다(UNLOCK_ITEMS).` |
| 9 '정한 것' 줄 | '황금 꾸미기로 바꾸는 것은 단계 7로 미룬다' | `- v2.94.0(7-E1): 올 별3은 상한 단계를 그대로 열고 황금 꾸미기 세트(gold_*)를 더 준다 — '힘 대신'과 동료 특별 장면은 결정 D1(PLAN.md 3.4).` |
| 6.6 '가게 효과' 줄 | '원정 지도 — 출격 보급품 할인' | `- v2.94.0(7-E1): 원정 지도 가게 효과(출격 보급품 할인)는 넣지 않았다 — 결정 D5(PLAN.md 3.4): 원정 코인 흐름을 다시 재야 해서 뺀다.` |
| 10.3 '파견 칸' 줄 | '파견 칸은 2개(연구소 · 꾸미기로 3)' | `- v2.95.0(7-E2): 셋째 칸은 무전탑 꾸미기 셋으로만 연다 — 결정 D3(PLAN.md 3.4): 연구소 갈래로 열면 짝 비교를 다시 재야 한다.` |
| 12 '마을 그림' 줄 | '세로 한 장(스크롤 없이 3열 × 5줄)' | `- 지금은 원화 위를 굴려 보는 마을 장면(단계 1.6 · X-U3).` |
| 16 | 1 · 3번 | 각 줄 끝에 `— 정함(v2.85.0 측정)` · `— 정함(v2.87.0 측정)` |

- 결정 D1 · D3 · D5(`PLAN.md` 3.4)가 권하는 답과 다르게 정해졌으면 그 줄은 더하지 않고 PR '요청'에 `@엔진: D{n} 답에 맞는 지시서가 필요`로 남긴다.
- 위 버전 글자(`v2.94.0` 등)는 그 기능이 들어간 판이다 — `PLAN-ARCHIVE.md` 1절 표로 확인한다.

## 시험

- 코드가 그대로이니 `node --test squad/tests/run.mjs` · `endgame.mjs`(문서 시험 — `RULES.md` 머리 버전)만 돌린다.

## 문서

- `PLAN.md` 0절 X-E3 → `완료`.

## PR 초안

```
## 변경 사항
- README.md 파일 · 시험 목록을 지금 코드에 맞춤
- DESIGN.md에 v2.75.0 뒤 생긴 판 상태(방어전 · 성 특성 · 공명 · 새벽 · 연구소 · 키트 사건 · 밤 방송)의 판 → 화면 약속
- STORY.md 낡은 줄 아래에 '지금은 …' 기록(기획 줄은 그대로)

## 검증
- node --test squad/tests/run.mjs squad/tests/endgame.mjs — {n}개 통과

## 요청
- 없음

## 직접 확인
- 없음(문서)
```
