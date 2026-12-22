# BR-C V0 reuse evidence — short decision inputs

비교 pin 750602fb368266199fee85a6b9f1f95bf94d0d76. 구 수치는 비교 자료, 신규 승인 수치 아님. 최신 원고/정책 우선. 실제 기능 구현 착수 아님.

| 대상 | 기존 실제 입력/효과 | 신규 설계 확인 | source |
|---|---|---|---|
| 이동 | ACCEL=80m/s², VMAX=11m/s, TURN=140m/s² | fixed tick/axis, 반대 방향 및 frame 불변 | core.js L125~142 |
| 회피 공정성 | WARN_MIN=.7s, REACT_FAR=.45s, 한 칸 초과 moveTime+반응 여유 | 길 폭/보스 기믹 검증 | core.js L127~150 |
| 접촉 | rect vs ellipse, 엄격 <1, 시각 R와 hitHalf 분리 | 그림/충돌 일치 | core.js L102~116 |
| 게이트 | add/unit, mul, div ceil, 구 결과 음수 가능 | 신규 결과 0·전멸 종료; unit/사격 gate 별도 계약 | core.js L293~312, tests/run.mjs L32~43 |
| RNG | mulberry32, uint32 | A01 일부 이식; 전체 전투 결정론 HOLD | core.js L255~261 |
| 뭉치 캠페인 | pump 1.2~1.4; dmg 1.12~1.25; skill cd16s/dur5s | 구 L2 합류와 다름; 신규 L1 지급/L2 효과. 수치/최종 키트 확인 | roster.js L82~95 |
| 특수병 | 의무병 share .6/.7/.8, 저격 every 1.2/.9/.7 | 신규 해금/무한 성장 별도 | roster.js L12~74 |
| 정산 | 구 패배 기본코인 일부+kill+수집, 승리 별·특수병 보너스 | 패배 별/뭉치 없음 ≠ 모든 보상 없음 | core.js L7443~7459 |
| 방어 시설 | 8 ID, 시설 tick 단위(예 tower420, mg24) | tick 단위 명시, 판내 파손/영구 경보 손실 구별 | facilities.js L2~61 |
| 호출 | parts10/sig3, pity10/pick5, pack600코인→10부품 | hidden 가드/가격 승인, 구 egg 제외 | roster.js L979 |
| 캐릭터 ID | engine fox ↔ art manifest moru/cast fox.md | 명시적 mapping, 별칭으로 지급/공개 추측 금지 | roster.js L952~964, art manifest characters |

## 검증 준비

- V0 계약: `npm --prefix squad/archive/squad-next run verify`. 실제 V01~22 HOLD는 PASS 아님.
- 구 엔진 참조: `node --test --test-name-pattern='게이트 계산|결정성: 같은 입력' squad/tests/run.mjs`. 정확한 이름은 probe에서 확인. 기존 PASS는 신규 PASS 아님.
- 기존 browser CI: Node22 + playwright@1.63.0 + chromium(구 workflow 값; 신규 선택 아님), 390×844.
- 구 endgame 전체는 X-T4 이연, 표준 CI는 구 캠페인 고정 해시만. 신규는 의미 있는 fixture 선별, legacy hash 제외.
- squad-engine-targeted는 economy/recovery/raidfront exact-head 참조용; 필수 CI를 대체하지 않음.
- 아트 개발 모델은 manifest 행과 audit만 이용. 채택 불명·누락은 아트 총괄에 요청.

## 종료 기준

10 DIP + 17 dataset + 52 static probe + 이 요약으로 상세 설계를 시작할 수 있다. 추가 준비는 실제 설계가 확인한 결손에 한정한다. 전수 transitive graph/모든 상수·에셋 복제/추가 추상화는 의도적으로 하지 않는다. 실제 게임 착수 승인과 S-DONE/A-DONE 통합·출시 유지.
