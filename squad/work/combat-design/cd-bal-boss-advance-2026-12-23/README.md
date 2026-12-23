# 보스가 다가온 뒤 V3 재측정 (2026-12-23)

기준: 보스 다가오기(v2.135.0). 앞선 기록 [`../cd-bal-hero-traits-2026-12-23/`](../cd-bal-hero-traits-2026-12-23/README.md)은 그대로 보존한다.

```
node squad/tools/combat-balance-matrix.mjs run --rules v3 --heroes bori,mungchi,nabi,penguin --jobs 2 > matrix.jsonl
node squad/tools/combat-balance-matrix.mjs summary matrix.jsonl > summary.md
```

1824개 동일 조합: 1534승 → 1538승, 별 3336 → 3368. L30은 보스 체력을 다시 맞춘 뒤 16행을 새로 뽑아 바꿔 넣었다.

| 대장 (456판) | 승수 | 별 |
| --- | --- | --- |
| 보리 | 414 → 412 | 932 → 939 |
| 뭉치 | 356 → 355 | 739 → 738 |
| 나비 | 372 → 377 | 799 → 815 |
| 방울 | 392 → 394 | 866 → 876 |

- 승→패 9: L25(3), L30(2), L40(2), L100(2)
- 패→승 13: L18(1), L20(1), L45(6), L56(1), L71(2), L85(2)

괄호는 그 레벨에서 바뀐 조합 수다. 보스전을 사람처럼 피하는 봇의 결과는 [보스 대결 기록](../boss-duel-2026-12-22/README.md#다가오기-v21350)에 있다.
