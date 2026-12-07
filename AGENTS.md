# 에이전트 작업 분담

이 저장소는 엔진·UX·테스트 세 역할로 나눠 만든다. 2026-12-08부터 세 역할 모두 ChatGPT 우선 수행하며, 별도 세션과 GitHub 기록으로 역할을 분리한다. **주고받는 길은 GitHub의 브랜치 · PR · PR 댓글 · 이슈, 그리고 사람이 전달하는 프롬프트뿐**이다.

**사람(Ssuuks)은 전달 · 머지 · 결정만 한다.** 할 일은 `squad/PLAN.md` 0절 작업판을 보고 스스로 고르고, 일하는 동안은 묻지 않는다. 사람에게는 결정만 묻고, 일을 끝내면 끝 보고에 결과와 다음 세션에 넣을 프롬프트(다른 역할 몫까지)를 적는다. 세션의 흐름 · 묻는 것 · 끝 보고 꼴 · 시작 프롬프트는 `squad/PLAN.md` 6절이 정본이다.

이 문서는 `squad/` 기준이다. `travel/`은 사람이 따로 맡길 때만 손댄다. 무엇을 만드는지는 `squad/PLAN.md` · `squad/STORY.md` · `squad/lore/`가 정본이고, `squad/PLAN.md` 1절 '지키는 것'은 셋 모두 지킨다.

## 1. 역할

| 역할 | 누구 | 브랜치 | PR 제목 머리 |
|---|---|---|---|
| **엔진** — 판 규칙 · 셈 · 저장 · 데이터 · 측정 | ChatGPT 우선, 필요시 Codex/Claude Code | `chat/engine-…` 또는 `ccr-…` | `[엔진] {작업판 ID}` |
| **UX** — 화면 · 그림 · 소리 · 조작 · 글 배치 | ChatGPT 우선, Codex 실행 지원 | `chat/ux-…` 또는 `codex/ux-…` | `[UX] {작업판 ID}` |
| **테스트** — 시험 · CI · 화면 직접 검사 · PR 검토 | ChatGPT 별도 검증 세션·GitHub Actions 우선, 필요시 Codex | `chat/test-…` 또는 `codex/test-…` | `[테스트] {작업판 ID}` |

2026-12-08 운영: [UX 통합 실행 지침](squad/work/UX-INTEGRATION.md). 모든 역할은 [Chat 우선 운영 지침](squad/work/CHAT-FIRST.md)에 따라 코드·테스트·에셋·GitHub 작업을 직접 수행한다. GitHub Actions 및 Chat에서 실제 접근 가능한 실행 환경 우선. Codex/Claude Code는 대체 실행 수단으로만 사용한다. 독립 검증은 별도 Chat 테스트 세션과 CI로 수행 가능하되 실제 미실행 항목은 HOLD. 관련 UX ID는 검증 가능한 하나의 PR로 묶을 수 있으며, 실제 필수 검증 전 머지 금지. 파일 주인과 사용자 승인 절차는 변경하지 않는다.

## 2. 파일 주인

주인이 아닌 파일은 고치지 않는다. 고쳐야 하면 3절대로 요청한다.

| 주인 | 파일 (`squad/` 아래) |
|---|---|
| 엔진 | `assets/core.js` · `store.js` · `save.js` · `roster.js` · `town.js` · `guard.js` · `defense.js` · `mates.js` · `chronicle.js` · `story.js` · `insight.js` · `playlog.js` · `caltable.js` · `cyctable.js` · `raidtable.js` · (새로 만들 셈 모듈) `village.js` · `bond.js` · `deco.js` · `send.js` · `quest.js` · `lab.js` · `tools/`(`townart.py` 빼고) · `RULES.md` · `DESIGN.md`(판 → 화면 약속) · `ENGINE.md`(엔진 설계서) · `work/`(엔진 작업지시서) · `ENDGAME.md` · `STORY.md` · `lore/` |
| UX | 화면 · 그림 전부: `assets/*view.js`(`townview` · `matesview` · `storyview` · `raidview` · `fortview`) · `render.js` · `view.js` · `townworld.js` · `townscene.js` · `townart.js` · `settlementart.js` · `pix/` · `audio.js` · `music.js` · `settlement.css` · `index.html` · `assets/town/` · `assets/fonts/` · 아이콘 · `art-src/` · `art-concepts/` · `tools/townart.py` · `manifest.webmanifest` |
| 테스트 | `tests/` · `../.github/workflows/` |
| 같이 | `PLAN.md` · `assets/main.js` · `assets/patch.js` · `sw.js` — 아래 규칙대로 |

**같이 쓰는 파일**

- `PLAN.md`: 0절 **작업판**이 할 일 목록(Jira 대신)이다. 일은 작업판 ID로 맡고, 끝낸 PR이 자기 줄만 `완료`로 바꾼다. 새로 찾은 일은 `제안` 줄로 더한다(쓰는 법은 0절). 3절 단계 설명 · 2절 코드 지도는 엔진이 쓰고, 화면 쪽 메모는 UX가 그 단계 아래에 `- **화면**:` 줄로 더한다. 세션 운영 · 끝 보고 · 시작 프롬프트는 6절.
- `main.js`(4천 줄 남짓): 판 흐름(시작 · 끝 · 저장 부르기 · 셈 부르기)은 엔진, 화면 열기 · 그리기 · 입력은 UX. 한 PR에서 고치는 줄은 짧게 하고, 큰 일은 새 모듈로 뺀다.
- `patch.js` · `sw.js`: 4절 '버전'대로 한다. `sw.js`의 `SHELL` 목록에는 새 파일을 만든 쪽이 그 파일을 더한다.
- 엔진이 바꾼 셈 때문에 시험 기대값이 달라지면, 엔진이 그 PR에서 `tests/`의 해당 줄을 고친다. 단, 해시 고정값(`tests/endgame.mjs`)이 바뀌면 PR 본문에 크게 적는다.
- 새 기능의 셈을 시험하는 파일(예: `tests/defense.mjs`)은 그 셈을 만든 엔진 PR에 함께 넣는다(`PLAN.md`가 단계마다 정한 '시험'). 별도 테스트 담당 세션은 그 위에 독립 시험을 더한다.

## 3. 다른 역할에 요청하기

- 할 일이면 `PLAN.md` 작업판에 `제안` 줄로 더한다. 사람이 `대기`로 바꾸면 맡길 수 있다.
- PR 본문의 **'요청'** 절에 `@엔진` · `@UX` · `@테스트`처럼 받는 역할을 적고 무엇이 필요한지 쓴다(GitHub 아이디가 아니라 글자 그대로).
- PR과 상관없는 요청은 GitHub 이슈로 남기고 제목 머리에 받는 역할을 쓴다(예: `[UX 요청] 방어 시트에 확률 막대`).
- 기다리는 동안 내 쪽은 임시 값으로 돌게 둔다. 예를 들어 UX는 엔진 함수가 없으면 지금 화면을 그대로 보여 준다.

## 4. 경계 약속

- **엔진은 DOM을 모른다.** 셈 모듈은 `document` · `window`를 쓰지 않는다. 화면이 쓸 값은 함수로 내준다(예: `raidInfo` · `townStageInfo`).
- **UX는 저장을 직접 바꾸지 않는다.** `data`를 읽기만 하고, 바꾸는 일은 엔진 함수(`buyRecruit` · `setLead` 같은 것)를 불러서 한다. 필요한 함수가 없으면 요청한다.
- **판 규칙은 엔진만.** `core.js`의 `SIM` · `stateHash` · 판 수치는 UX · 테스트가 건드리지 않는다.
- **기능 하나는 엔진 PR 다음 UX PR.** 엔진 PR은 셈 · 저장 · 시험 · 최소한의 연결(버튼 하나라도 눌러 볼 수 있게)까지. 그 PR의 '요청' 절에 화면에 필요한 것을 적으면 UX가 이어 받는다. 화면만 바뀌는 일은 UX 혼자 한다.
- **버전.** 버전(`patch.js`의 `PATCH.ver` · `sw.js`의 `VERSION` · `RULES.md` 머리)은 **머지 직전에** 그 PR이 올린다. 최신 `main`을 받아 합친 뒤, `main`의 버전보다 한 칸 위로 올린다. 기능은 가운데 자리(2.88.0), 화면 손질 · 고침은 끝자리(2.87.2). 패치 노트는 지금처럼 이번 판에 바뀐 것만 쓴다.

## 5. PR

본문은 아래 네 절로 쓴다(#52 꼴).

```
## 변경 사항
## 검증        — 돌린 시험과 결과(개수), 브라우저로 본 것
## 요청        — 다른 역할에게 넘기는 일(없으면 '없음')
## 직접 확인    — 사람이 /squad/에서 해 볼 순서
```

- 머지 전에 최신 `main`과 합쳐 충돌이 없게 한다. 남의 브랜치에 강제 푸시하지 않는다.
- **이어 쌓기**: 같은 역할의 다음 일이 내 열린 PR에 기대면, 그 PR의 브랜치 위에서 새 브랜치를 만들어 이어 해도 된다(엔진의 `squad/work/` 지시서 차례가 이 꼴이다). 새 PR의 바탕(base)은 `main`이고, 본문 맨 위에 `앞 PR #n이 먼저 머지되어야 한다`고 적는다. 사람은 앞 PR부터 차례로 머지한다.
- 테스트 담당은 엔진 · UX PR의 정확한 head에서 전체 시험을 실행하거나 CI 결과를 확인하고 독립 검토 결과를 PR 댓글로 남긴다. 고칠 것은 댓글로만 알리고 남의 브랜치에 직접 커밋하지 않는다.

## 6. 시험

```
node --test squad/tests/*.mjs        # 전부(10분 남짓). Node 22는 폴더를 넘기면 실패하니 파일 글로브로
node --test squad/tests/run.mjs      # 규칙 · 저장 · 버전 · 오프라인 캐시 목록(2분 반쯤)
node --test squad/tests/endgame.mjs  # 해시 고정값 · 원정
```

- 엔진 PR: 전부 돌린다.
- UX PR: 적어도 `run.mjs` · `town.mjs` · `art.mjs` · `story.mjs`와, 고친 화면에 걸린 시험. 그리고 휴대폰 크기 브라우저로 직접 본다.
- 현재 CI는 guard/defense/story/mates/kits/learn/bond/deco 및 주요 화면 흐름을 이미 실행한다. X-T3에서 quest/lab/finale/scar/guard2 등 실제 누락과 전체 테스트 목록을 대조해 CI를 보완한다. 정확한 PR head에서 실행된 전체 결과 및 건너뛴 시험을 확인한다. CI 성공만으로 실제 수동 플레이·성능·독립 통계 검증까지 통과했다고 간주하지 않는다.

## 7. 이 문서

이 문서를 바꾸는 PR은 사람이 승인한 뒤 머지한다. 역할을 넘나드는 일이 자주 생기면 이 표를 고치자고 이슈로 제안한다.
