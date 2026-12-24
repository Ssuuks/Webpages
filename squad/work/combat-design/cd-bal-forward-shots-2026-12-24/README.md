# 전방 표적·질주/수레/자폭 좀비 이동 조정 뒤 V3 재측정 (2026-12-24)

기준: #694 전방 신규 투사체 제한, 질주 5.58m/s, 수레 4m/s, 자폭 2.8m/s(접근 8m 이내 4.48m/s)·체력 +25% 후보. 앞선 기록 [보스 던지기와 원·중·근 동선 뒤 V3 재측정](../cd-bal-boss-pressure-2026-12-24/README.md)은 변경하지 않는다.

```sh
node squad/tools/combat-balance-matrix.mjs run --rules v3 --heroes bori,mungchi,nabi,penguin --jobs 8 > matrix.jsonl
node squad/tools/combat-balance-matrix.mjs summary matrix.jsonl > summary.md
```

| 대장 (456판) | 승수 | 별 |
| --- | --- | --- |
| 보리 | 396 → 400 | 874 → 880 |
| 뭉치 | 352 → 353 | 716 → 716 |
| 나비 | 369 → 372 | 762 → 776 |
| 방울 | 378 → 377 | 811 → 804 |

전체 1824판 중 승수 1495 → 1502. 1396행이 바뀌었고, 이기던 판이 지게 된 것은 8행(L20 1, L30 1, L59 4, L69 2), 반대는 15행(L5 1, L18 1, L27 1, L35 2, L45 3, L49 1, L50 2, L56 1, L57 1, L59 2).

이 표는 이전 기록과 같은 예전 1장 길과 자동 봇을 비교한다. 새 1장 본편 길은 별도로 ar-c01-stand·ar-c01-maps·ar-boss-duel·ar-cd-bal에서 재검증했다. 총 승수 증가는 모든 실전 편성의 난이도를 보증하지 않으며 L59·69는 후속 실제 플레이 점검 우선 후보다.
