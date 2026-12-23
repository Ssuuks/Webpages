# 중간보스 3종 고유 행동 뒤 V3 재측정 (2026-12-23)

기준: main be9e5f05(v2.129.1) + 설인 눈덩이 · 석탄 노동 거인 석탄 · 악단 지휘자 행진 악대(v2.130.0). 앞선 기록 [`../cd-bal-v3-spit-2026-12-23/`](../cd-bal-v3-spit-2026-12-23/README.md)은 그대로 보존한다.

```
node squad/tools/combat-balance-matrix.mjs run --rules v3 --heroes bori,mungchi,nabi,penguin --jobs 2 > matrix.jsonl
node squad/tools/combat-balance-matrix.mjs summary matrix.jsonl > summary.md
```

1824개 동일 조합: 1508승 → 1513승, 별 3278 → 3302. 바뀐 409행은 모두 설인(L16~34)과 악단 지휘자(L96~114) 판이다. 석탄 노동 거인은 던지는 물건만 바뀌어 한 행도 다르지 않다.

- 패→승 6: 뭉치 L107 유리·평범 sloppy, 나비 L99 유리·평범 sloppy, 방울 L99 유리·평범 sloppy.
- 승→패 1: 나비 L18 유리 sloppy(26명으로 이기던 판, foe@590).

2장(`boss-duel-check.mjs 2:16~24, 2:41~54, 2:71~89 average person1,careful,still`) 126판은 전후 모두 이겼다. 사람 같은 봇의 보스전은 설인 11.8 → 14.5초, 석탄 13.0초 그대로, 지휘자 13.4 → 14.7초다. 밤 행렬(12단계 × 병력 120·300 × 봇 2, 시설 8종 2레벨) 48판은 승패가 모두 같고, 남은 병력은 같거나 늘었다.
