# 길의 위험물 비율 피해 뒤 V3 재측정 (2026-12-23)

기준: v2.135.0(#680, 보스 다가오기) + 길의 위험물 비율 피해, 제때 떨어지는 낙석·지뢰, 이슬 특성(v2.136.0). 앞선 기록 [`../cd-bal-boss-advance-2026-12-23/`](../cd-bal-boss-advance-2026-12-23/README.md)은 그대로 보존한다.

```
node squad/tools/combat-balance-matrix.mjs run --rules v3 --heroes bori,mungchi,nabi,penguin --jobs 4 > matrix.jsonl
node squad/tools/combat-balance-matrix.mjs summary matrix.jsonl > summary.md
```

| 대장 (456판) | 승수 | 별 |
| --- | --- | --- |
| 보리 | 408 → 408 | 923 → 919 |
| 뭉치 | 355 → 353 | 738 → 723 |
| 나비 | 377 → 377 | 815 → 805 |
| 방울 | 390 → 387 | 868 → 853 |

1824행 중 508행이 바뀌었다. 이기던 판이 지게 된 것은 5행(L20·20·27·71·71), 그 반대는 없다.

이 표는 예전 1장 길(`STAGE_ROUTES`)을 쓴다. 지금 1장 본편 길의 결과와 이슬·짤랑 비교는 [CD-BAL §3.14](../CD-BAL-DESIGN.md)에 있다.
