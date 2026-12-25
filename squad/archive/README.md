# 보관 영역

제품이 더 이상 쓰지 않는 코드·이미지·도구를 원래 경로 그대로 옮겨 둔 곳이다. `squad/archive/assets/townworld.js`는 원래 `squad/assets/townworld.js`였다. 이력·재사용 참고용이며 현행 규칙이나 정본이 아니다.

- 제품(`squad/assets/`, `index.html`, `sw.js`)은 이 폴더를 참조하지 않는다. `squad/tests/ar-archive/unit.mjs`가 자동 CI에서 막는다.
- 다시 쓰려면 `git mv`로 원래 경로에 되돌리고 import, `sw.js` SHELL, 이미지면 `ART-DELIVERY.json`의 `runtimeImages`를 함께 되살린다.
- 같은 저장소 안의 이동이라 저장소와 GitHub Pages의 용량은 줄지 않는다.

기준: main `df8d124`, 2026-12-22 사용자 지시.

| 보관물 | 옮긴 이유 | 아직 쓰는 곳 |
|---|---|---|
| `assets/firstcamp.js` · `.css`, `assets/pix/town.js` | 옛 마을 첫 화면. 어디서도 불러오지 않음 | 없음 |
| `assets/townworld.js` · `townscene.js` | 둘러보는 마을 지도. 2026-12-21 마을 범위 결정으로 제외 | `archive/tests/townworld.mjs` |
| `assets/vd04map.js` · `vd04/`, `vd04-preview.html`, `testlab/town-vd04.js` | 이동·확대 지도 시범. 같은 결정으로 제외 | `archive/tests/ar-vd04/unit.mjs` |
| `assets/town/` 14개 | 위 화면들만 쓰던 배경과 메뉴 그림 | Test Lab의 `ssd6` · `ssd7` · `ux-reference` 시안(`vd07` · `v1`) |
| `assets/battle/motion.js` | 전투 런타임으로 대체된 옛 이동 계산 | 없음 |
| `assets/domain/loadout.js` | 제품에 연결되지 않은 편성 계산 | 없음 |
| `assets/catalog/sample-*.js` | 카탈로그 검증용 예제 자료 | `tests/ar-c01` |
| `tools/` 11개 | 끝난 측정·이관에 쓴 1회성 도구와 결과 | `ENDGAME.md` 등 측정 기록의 출처. 여기 없는 도구는 아래 커밋에서 찾는다 |
| `squad-next/` | 2026-12-11 개발 중단·동결 | `tools/battle-hd.mjs`(어셋 컴파일러), `inspect-legacy-code.mjs`, 수동 CI 2개. 과거 문서의 `squad-next/` 경로는 여기를 가리킨다 |

## 옛 시험과 도구를 다시 돌리려면

2026-12-24에 옛 엔진 복사본, 그것을 검사하던 시험, 측정 도구(`bench` · `caltable` · `cyctable` · `raidtable` · `endless` · `curve` · `coinflow` 등)를 지웠다. 지금 게임이 쓰지 않는 코드에 매달려 있어 결과가 제품과 맞지 않았다. 과거 문서에 적힌 수치를 다시 확인하려면 지우기 직전 커밋을 따로 꺼내 돌린다. 이 폴더의 보관 시험과 도구도 마찬가지다.

```
git worktree add ../squad-old fa2ba31e
node --test ../squad-old/squad/tests/run.mjs
```
