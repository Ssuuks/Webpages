# 강화 값을 이은 뒤 재측정 (2027-01-01)

1장 레벨 61부터 살 수 있는 강화가 늘어 '유리' 편성(그 레벨에서 살 수 있는 강화를 다 산 부대)의 예전 1장 길 표를 다시 쟀다. '평범' 편성과 레벨 60까지는 그대로다. 이전 [탄환 규칙 뒤의 표](../cd-bal-gate-through-2027-01-01/README.md)는 그때 상한의 기록으로 둔다.

```sh
node squad/tools/combat-balance-matrix.mjs run --rules v3 --heroes bori,mungchi,nabi,penguin --jobs 4 > matrix.jsonl
node squad/tools/combat-balance-matrix.mjs summary matrix.jsonl > summary.md
```

| 대장 | 승수/456 | 별 합계 | 승→패 | 패→승 |
| --- | --- | --- | --- | --- |
| bori | 384 → 394 | 859 → 902 | 0 | 10 |
| mungchi | 343 → 352 | 677 → 735 | 1 | 10 |
| nabi | 360 → 368 | 730 → 776 | 0 | 8 |
| penguin | 351 → 361 | 735 → 777 | 0 | 10 |

바뀐 줄은 1,824줄 가운데 448줄이다. 440줄은 레벨 61부터의 유리 편성이고, 나머지 8줄은 L15인데 이 변경 전 main(1c369777)에서도 이미 같은 값이라 이 변경과 무관하다.

이 표는 예전 1장 길과 자동 봇의 비교다. 본편의 코인과 난이도 전후, 다시 맞춘 보스는 [CD-BAL §3.37](../CD-BAL-DESIGN.md)에 있다.

- `ladder-before-after.jpg`, `ladder-states.jpg`: 시험용 저장으로 찍은 훈련소 부대 강화 화면.
- `coins.png`: 1장 레벨 1부터 2장 레벨 90까지 이어 걸은 봇이 출격 직전에 손에 쥔 코인.
