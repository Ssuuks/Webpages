# % 효과와 영웅 특성 뒤 V3 재측정 (2026-12-23)

기준: v2.133.0(#674, 병력 효과의 % 전환) + 영웅 특성(v2.134.0). 앞선 기록 [`../cd-bal-midboss-2026-12-23/`](../cd-bal-midboss-2026-12-23/README.md)은 그대로 보존한다.

```
node squad/tools/combat-balance-matrix.mjs run --rules v3 --heroes bori,mungchi,nabi,penguin --jobs 2 > matrix.jsonl
node squad/tools/combat-balance-matrix.mjs summary matrix.jsonl > summary.md
```

보리 456행은 회복 %를 낮춘 뒤 `--heroes bori`로 다시 뽑아 같은 순서로 바꿔 넣었다. L33·L88의 네 영웅 32행을 새로 돌려 저장된 행과 일치함을 확인했다.

| 대장 (456판) | 승수 | 별 |
| --- | --- | --- |
| 보리 | 393 → 414 | 898 → 932 |
| 뭉치 | 356 → 356 | 739 → 739 |
| 나비 | 372 → 372 | 799 → 799 |
| 방울 | 392 → 392 | 866 → 866 |

이 표의 편성에는 지원과 특수병 출발이 없어 나비 특성은 특수병 게이트가 있는 판에서만 드러난다. 특성 상황의 비교는 [CD-BAL §3.13](../CD-BAL-DESIGN.md)에 있다.
