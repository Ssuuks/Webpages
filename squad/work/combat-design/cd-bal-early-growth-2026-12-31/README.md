# 최종 밸런스 재측정 (v2.176.0, 2026-12-31)

기준: PR #792의 0cf103f5에서 공식 CI가 발견한 회귀를 보완한 제품 코드 2cb846da. GitHub [전수 측정 52905572257](https://github.com/Ssuuks/Webpages/actions/runs/52905572257). 이전 [12/24 표](../cd-bal-forward-shots-2026-12-24/README.md)는 역사 기록으로 유지한다.

```sh
node squad/tools/combat-balance-matrix.mjs run --rules v3 --heroes bori,mungchi,nabi,penguin --jobs 8 > matrix.jsonl
node squad/tools/combat-balance-matrix.mjs summary matrix.jsonl > summary.md
```

실측은 동일한 도구를 대장 4 × 정책 2로 8분할하여 각각 228행을 만들고 원래 byTrial 정렬로 합쳤다. 1장 기존 자동 봇 경로 114개 × 대장 4 × 정책 2 × 성장 2 = 1,824개 고유 조건 검증. matrix SHA256: `1ed0a37fa799717290947afd7c803e75b5b39530954d5f346238c9d26acdd43a`, summary SHA256: `f2f28c3571bd9cbb1f9f360e91a5b383534c6af50d360c9a1b219630d9746a1b`; CI와 회수본 일치.

| 대장 | 승수/456 | 별 합계 | 승→패 | 패→승 |
| --- | --- | --- | --- | --- |
| bori | 404 → 387 | 876 → 859 | 18 | 1 |
| mungchi | 346 → 344 | 681 → 670 | 2 | 0 |
| nabi | 376 → 362 | 793 → 731 | 14 | 0 |
| penguin | 381 → 350 | 803 → 726 | 32 | 1 |

전체 승수 1507→1443(승→패 66, 패→승 2). 좋은 성장에서도 32건, 보통 성장 34건이 새로 패배했다. **이 표는 예전 1장 길과 자동 봇의 비교이며 실제 새 본편 경로의 클리어 회귀가 곧바로 증명된 것은 아니다.** 실제 제품 경로에서도 별도 동일 입력 대조를 수행하고 머지 판정에 반영한다.

## 이전 CI 회귀 고침

- 1장 L107 반강화 산탄총 경로 복구(219명 생존); 보스 HP 최종 증가 약 0.8% (최초 후보 +5%). 표준 이동 3/3 ★2, 정지 0/9 승리.
- 2장 L12 보스전 24.1초 → 23.9초 (HP 최종 증가 3.95%). 기존 시간 기준 및 특정 정지 패배 8조건 유지. 다른 표준 이동 봇의 L12 정지 승리는 8/9→8/9, 회피 3/3 승리, B7 부분 미충족.
- 방울 L32 수동·자동 모두 ★2, 4회 발동, 자동 헛발동 0회. 기존 승리 기준 유지.
- L2 범용 능력의 `damageLabels`로 대상별 피해 보정(특정 'boss' 이름의 엔진 하드코딩 제거), 넓은 내려찍기는 예고 띠 경계로 실제 안전한 끝을 선택한다. 제품의 피격 예고 및 실제 피해/회피 시험 유지.
- 2cb846da 공식 ar-light 1616/1617, 유일 실패는 이 전수 기록 교체 전의 옛 수치가 비교되는 표 테스트. 실기기/사람의 재미 미검증. 이전 20개 고강화 정지 비교는 15승으로 B7 일부 미충족.

원칙 B3 정상 성장 ★1 경로와 B7 정지 보스 패배는 새 본편 경로로 별도 검증한다. 실패를 단순히 기대값만 바꾸어 없애지 않는다.

## 새 본편 C01 경로 회귀 대조 (2026-12-31)

[GitHub 8분할 원자료](https://github.com/Ssuuks/Webpages/actions/runs/52907137184), [132개 실행 결과](product-regression.jsonl). 기존 매트릭스 승→패 66개 조건을 기준 main `2a408d0a393845b7637fb5a4e86730e499ff7840`와 후보 코드 `2cb846da6b3810c73cae33128effdfc647526fde`에서 각각 실행했다. 66쌍 모두 시작 병력·총기 강화·영웅 레벨·시드 동일 확인. 최신 제품 `createProductBattleContent`와 `playStage`를 사용했다. 이전 자동 정책을 그대로 재현한 것은 아니며 greedy 표시는 시드 1, sloppy 표시는 시드 2에 대응한다. 표준 소총·의무병, 이동(`hold:null`) 기준이다.

- 승수: **66/66 → 66/66**, 승→패 0, 패→승 0.
- 별 합계 182→184, 하락 0, 상승 2(L25 방울 보통/유리 greedy ★2→★3).
- 생존 병력 합계 28,061→27,540(−1.86%).
- 기존 자동 봇 매트릭스의 신규 패배를 그대로 현행 본편의 진행 차단으로 해석할 근거는 없다. 단, 이 실험은 66개 표본 및 표준 소총·의무병 이동 정책의 범위이며 전체 편성, 정지 B7 완전 충족, 실제 폰 손맛을 증명하지 않는다. 역사적 매트릭스 변화는 위에 그대로 보존한다.

재현: 각 기록에서 hero, L, start, fire, heroLv, seed를 읽고 각 revision에서 다음 호출을 실행한다.
```js
const content = await createProductBattleContent();
playStage(content, L, {chapter:1, hero, start, fire, heroLv, seed, weapon:'rifle', unit:'medic', hold:null});
```
두 함수의 출처는 각각 `squad/assets/battle/product.js`, `squad/tools/map-type-check.mjs`이다. 8개 작업 모두 성공했다. 임시 실행 workflow는 제품에 남기지 않는다.
