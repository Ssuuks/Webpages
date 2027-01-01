# 탄환이 게이트를 지나는 규칙 뒤 재측정 (v2.178.0, 2027-01-01)

PR #795의 규칙(숫자 게이트가 탄환을 막지 않음)에서 예전 1장 길 표를 다시 쟀다. 이전 [12/31 표](../cd-bal-early-growth-2026-12-31/README.md)는 그때 규칙의 기록으로 둔다.

```sh
node squad/tools/combat-balance-matrix.mjs run --rules v3 --heroes bori,mungchi,nabi,penguin --jobs 3 > matrix.jsonl
node squad/tools/combat-balance-matrix.mjs summary matrix.jsonl > summary.md
```

| 대장 | 승수/456 | 별 합계 | 승→패 | 패→승 |
| --- | --- | --- | --- | --- |
| bori | 387 → 384 | 859 → 859 | 3 | 0 |
| mungchi | 344 → 343 | 670 → 677 | 2 | 1 |
| nabi | 362 → 360 | 731 → 730 | 2 | 0 |
| penguin | 350 → 351 | 726 → 735 | 0 | 1 |

이 표는 예전 1장 길과 자동 봇의 비교다. 지금 본편의 전후 값과 맞춘 판은 [CD-BAL §3.36](../CD-BAL-DESIGN.md)에 있다.
