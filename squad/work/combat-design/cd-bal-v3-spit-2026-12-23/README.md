# #653 통합 후 V3 재측정 (2026-12-23)

기준: #653 019e2b4 + main f5028ea (#645/#647 포함), 제품 v2.129.1. 독침좀비 후방 재발사는 차단하고 이미 시작한 공격의 예고·판정을 유지한다. 원본 비교 파일 `../cd-bal-v3-all-2026-12-22/matrix.jsonl`과 요약은 보존했다. 이 비교는 #647을 포함한 통합판 전체의 차이이며, 모든 차이가 독침 변경만의 효과라는 의미는 아니다.

재현:
```
node squad/tools/combat-balance-matrix.mjs run --rules v3 --heroes bori,mungchi,nabi,penguin --jobs 4 > matrix.jsonl
node squad/tools/combat-balance-matrix.mjs summary matrix.jsonl > summary.md
```

1824개 동일 조합: 1497승 → 1508승(18패→승, 7승→패). 1146개 행에서 수치가 변했다.
승→패 상세(기존 생존자 / 신규 패배 원인):
- 보리 L35 평범 greedy: 15 / boss@336B
- 보리 L45 평범 greedy: 25 / boss@336B
- 방울 L29 평범 greedy·sloppy: 각각 68 / foe@528
- 방울 L35 평범 greedy·sloppy: 각각 14 / boss@336B
- 방울 L30 유리 sloppy: 140 / boss@340B

L39 단독 회귀: #653 적용 전 평균 뭉치 person1은 105명, 13.7초 중간보스 승. 후방 독침 제한 적용 후 세 이동 봇 모두 533m 전멸. 승인된 길 생성기의 마지막 증원 줄 558m→540m 이동만으로 person1/person2/careful 모두 104명 입장, 13.8/13.8/15.4초 승(보스 행동 1/1/2회). 적 70, 정예 8, 함정 1, 게이트 5, 보스 작성 체력 4185 및 게이트 수치 불변. 기존 중간보스 정지 승리(13초 내외) 성격은 유지하며 이름 있는 보스의 정지 패배 계약 전부 통과. 승인 지문 81042ad0→ec9fdb41, 후보 2060bbe9.

전체 AR·UX-E 1047개: 최초 쓰기 가능한 실행에서 1046개 통과, 유일 실패는 동시에 생성 중이던 빈 새 매트릭스 파일. 완료 후 동일 증거 시험 1/1 통과. 모바일 실제 실행은 Chromium 실행 파일 부재로 재검증하지 못했다. 다른 편성의 7건 승→패는 별도 밸런스 판단 대상으로 남긴다.
