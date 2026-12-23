# 길의 위험물 비율 피해 뒤 V3 재측정 (2026-12-23)

기준: v2.134.0(#676) + 길의 위험물 비율 피해, 제때 떨어지는 낙석·지뢰, 이슬 특성(v2.135.0). 앞선 기록 [`../cd-bal-hero-traits-2026-12-23/`](../cd-bal-hero-traits-2026-12-23/README.md)은 그대로 보존한다.

```
node squad/tools/combat-balance-matrix.mjs run --rules v3 --heroes bori,mungchi,nabi,penguin --jobs 4 > matrix.jsonl
node squad/tools/combat-balance-matrix.mjs summary matrix.jsonl > summary.md
```

| 대장 (456판) | 승수 | 별 |
| --- | --- | --- |
| 보리 | 414 → 414 | 932 → 922 |
| 뭉치 | 356 → 353 | 739 → 717 |
| 나비 | 372 → 373 | 799 → 773 |
| 방울 | 392 → 387 | 866 → 840 |

1824행 중 555행이 바뀌었다. 이기던 판이 지게 된 것은 8행(L20·27·44·49·49·57·100·100), 그 반대는 1행(L18)이다.

이 표는 예전 1장 길(`STAGE_ROUTES`)을 쓴다. 지금 1장 본편 길의 결과와 이슬·짤랑 비교는 [CD-BAL §3.14](../CD-BAL-DESIGN.md)에 있다.
