# DR 후속 방어전 — 출시 실행 정합화 (2026-12-08, 기획 전용)
상태: PROPOSED / DR0 정식 착수 HOLD. 사용자 목표: 2026-12-11 금요일 Claude 독립 통합 시험 및 오픈. 목표일은 합격 기준 변경이나 구현 승인으로 해석하지 않는다. 기존 DEFENSE-REMASTER.md, defense-remaster 7개 문서 및 AGENTS/CHAT-FIRST/PLAN의 계약을 유지한다. DR-D1~5 재심의 금지. 본 문서는 실행 순서와 출시 게이트를 정합하는 별도 제안이며 게임 코드·수치·저장·이미지 변경 없음.

## 1. 관측 기준선
- main 1f986bfde191870347194e133c532f4791dcf973 (2026-12-08 16:55 KST 머지), patch.js/sw.js/RULES.md 2.98.7. push CI 48014800843 success. 전체 통합 X-T4 성공으로 간주하지 않는다.
- #112/#113/#115/#126, #114, #121, #133 merged. #121 head 4464f6a, merge 6a656bcf. 심층 연구 및 DR-P1~5 준비 문서 재사용. #114 head 391aba44 CI 48009791646 success, Test A 독립 영향/성장 검증 PASS. #117/#118/#135만 열린 제품 PR; #128/#129/#130 테스트 전용 머지 금지.
- #117 d971af00 CI 47992129879 success, Test B 댓글 7506983605: 후보 36/36, legacy 36/36, 72/72 배수 일치, raidfront 11/11, 신규 P0/P1 없음. 최신 main 정합·필수 CI 및 증거 재사용 판정 필요. 난이도 재탐색 금지.
- #118 e5c6a973 CI 47994660465 failure: 실제 보유 시설·터치·고정 카메라 및 자연 패배 PASS, 자연 승리 결과 120s timeout. 댓글 7507702080: 첫 보스 안내 guideHold 유력(미확정); 실제 재현 후 팝업 조작/fixture 최소 수정. 제품 규칙/난이도/시험 기준 약화 금지. X-T5와 기본 활성 검증 전 완료 아님.
- #135 9435e9da CI 48018249778 success. 구현자 V8 90 sheets/389 frames, 310 variants, ground 6지역 high/low synthetic PASS. A31 snow far/mid WebP 2개 잔여, 독립 기술 판정 및 실제 배포 Test C 필요. A49~54 제외, A56~59 기존 정책, 보스 보존. #134 해상도 확대 범위 제외. #133 승인된 직접 원본 샘플링/기존 논리 해상도·LOD 유지.
- PLAN X-E4 제안, X-T4/X-T5 대기, DR0 보류. 일부 완료 PR의 작업판 기록 지연: 실제 증거로 정합하되 실행 미확인을 PASS로 변경하지 않는다. Test C 이전 플레이 P2 3건/원거리 적 식별 문제는 이전 세션 기록; 최신 실제 배포에서 재확인 필요. 이번 감사에서 Node/Playwright/픽셀/경제/실기기 실행하지 않음.

## 2. 코드 감사 (현재 main과 미머지 D8 구분)
- main core.js newRaid/buildRaid/stateHash에는 fixedFront 없음. #117은 opt-in, raid.front pending/spawnZ=36/lineZ=-2, squad.z/vz=0, 시간 기반 적 등장/보스, breach 처리 및 별도 hash. #118은 opt-in UX 및 실제 facOn snapshot, 고정 camera; 표시 wall/lamp/tower/magazine, 나머지 4종은 DR 대상. 기본 활성 및 최종 코드 다시 감사.
- defense.js FACS 6종, facSlots 2/3/4/6, facCount가 FACS 전체 계산, buildFac는 경보/침식/슬롯/도면 체크, facCost는 bp[id] 사용. 신규 2종을 단순 FACS 추가하면 기존 슬롯 침범 및 존재하지 않는 도면 요구가 발생한다. hardpoint 별도 계산과 기존 도면 매핑 권고.
- 현재 직접 raidOpts: magazine 시작 fire + 유료 ammo 합산, barricade wall, lamp 전역 HP, infirmary 시작 medic. core 공병 wall 별도 추가. bellBack 결과 잔존병력 표기. 각각 직접 효과 전환 시 기존 시설분만 제거/대체, 유료 소모품/병과 독립 유지. fix/legacy 기존 계약 유지. renderer에 전투 규칙 금지.
- 자동 autoCalc R=P*(1+F)/T+S, facShare 기존 3종과 lamp rush 보정. 신규 독립 시설 효과와 중복 금지. P/T 및 위임/자동 비용·보상 유지 우선, DR3 실제 paired 측정 후 모델 승인. autoOpen tower active, L30 선물, magazine 할인/수량, infirmary 출격 부상 단축, bell 주민 보호 보존 권고.
- applyLoss는 sleep/scar/hurt, fort.mark 비활성 이력. 판 내 BROKEN은 전투 메모리만; 기존 scar/유료·무료 fix와 별개. DR-D4 기본 복구를 영구 scar 삭제/새 비용으로 해석 금지. 경보 중 건설은 현재 차단; 별도 사용자 승인 없으면 유지.
- guard.BLUEPRINTS 12개 유지; tower/magazine 기존 ID 등 매핑은 DR3 실측 후 승인. 현재 가격 1B, 2B+10, 3B+20, 직접 2B+8, 자동 비용1.5B/승리1.4B+3, 위임 비용2.5~3B/승리1B, 반올림/동적 B 실제 실험. 신규 2종 같은 가격이면 12B+60 추가(고정 B 비교). 신규 화폐·도면·기존 가격 일괄 변경 제외.
- store.js FORT_IDS/fixFort는 기존 6종 allowlist로 fac/fixed/scar 재구성; 구버전 탭이 신규 ID를 삭제할 가능성. DR4에서 additive 별도 ownership 필드 또는 호환 가능한 버전 게이트 비교, old/new/rollback·다중탭 roundtrip 및 SW offline 검증. field name/버전 계약 승인 전 확정 금지.
- fortview/raidview/townworld는 기존 목록·단계/장식, renderer는 #118 read-only facOn 전달. 실제 소유/단계/active/anchor 공통 snapshot으로 통합. 기존 원화의 장식과 구매시설 구별. 8×3 논리 외형, 기존 A58/공용 FX/도트 우선, 실제 부족만 제작 승인; 700KiB atlas/lateBakes=0 기존 계약 재측정.
- DR-P5 canonical array, stable seq, tick 순서, projectile, 유한 loss ledger, raid-only hash, 캠페인/원정/fix/legacy 불변. 부상 복귀와 예비대가 동일 손실을 두 번 복귀시키지 않게 한다. 기존 데이터/보상 정산 멱등. D8 36셀 증거는 DR 효과가 바뀌는 경로의 통계를 대체하지 못한다.

## 3. 출시 일정 제안 (KST, 목표이지 완료 보장 아님)
12/8 화: #117 최신 main 최종 정합 및 사용자 머지, #118 재현/수정/X-T5/기본 활성, #135 잔여·독립 판정 및 머지. 공유 버전·main.js·PLAN 충돌 회피, #117→#118→#135 권고(총괄 조정 가능). X-E4 및 기존 X-T4를 Chat/CI로 병렬 착수. 이전 DR 게이트 변경 없음.
12/9 수: 현 리마스터 X-E4/X-T4/X-T5 및 P0/P1 완료 확인 + 사용자 명시 승인 이후에만 DR0~2 최종 delta 감사·상세 승인, DR3 경제 실측/DR4 공통 계약/DR7 재사용 감사 병렬. 기존 연구/와이어프레임 반복하지 않음. DR5 벽 대표→나머지 5종, DR6 MG→mortar. UX는 승인된 계약/의존 브랜치에서 병행. 기존 기준/시드/표본 유지.
12/10 목: DR5~6 엔진 및 DR7~9 UX 통합·필수 CI/독립 판정, DR10 실측. 목표 저녁 코드 동결, release candidate SHA/버전 고정 및 전체 suite 실행, 이전 안전 기준선 기록. P2 미관은 backlog. 임의로 필수 시험 생략 금지.
12/11 금: Claude 최종 독립 통합 시험(Node22 전체, endgame, Playwright, offline, 저장/마이그레이션, X-E4 성장, D8/DR 관련 경제/난이도, 성능, 실제 플레이) 및 Test C 배포 검증. FAIL/HOLD/DEFERRED 구분. P0/P1 또는 필수 검증 미완료면 no-go. 안전한 이전 버전만 공개할지 연기할지는 사용자 결정; 불완전한 DR을 숨겨 공개 금지. 수정 시 새 SHA 영향 시험 및 최종 판정. 사용자만 머지/출시 결정.
금요일에 처음 X-T4를 실행하면 기존 DR 착수 게이트와 일정이 충돌한다. 기존 리마스터 X-T4는 금요일 이전 Chat/CI로 실시하고 금요일 Claude는 최종 배포 후보 전체 검증. 불가능하면 일정 조정 또는 사용자 별도 게이트 결정 필요, 현재 게이트는 유지.

## 4. 작업 분담 및 PR 단위
- 총괄 DR0~2/DR3 승인: 현재 리마스터 종결/최종 SHA 확인, 상세 효과·가격/해금·자동 계산·저장 계약 결재. DR-D1~5 재논의 없음. 중요 결정은 조건부 착수, 경보 중 건설, 경제/저장 영향 및 일정 대안만.
- 엔진 DR3~6: 경제 담당과 순수 엔진 담당 병렬; 공통 contract 이후 하나의 통합 엔진 제품 PR을 기본, 필요 시 독립 schema/contract PR만. 벽→MG 대표 내부 체크 후 전체 8종. 신규 규칙 실제 적용은 승인 이후. 사용자 머지, 버전 3곳.
- UX/아트 DR7~9: 공통 ID/앵커·snapshot 확정 뒤 기존 asset 직접 재사용, 부족한 원본만 승인. 기존 fortview/raidview/townworld/render.js 재사용; 하나의 통합 UX 제품 PR. 390×844 및 작은 폰, 작동/파손/정산, 기존 입력, 최대 병력/시설·atlas·LOD.
- Test A: exact SHA/merge checkout, save/hash/settlement/회귀, #118 자연 승리 원인/기본 활성, #135 기술 판정, DR4~6 deterministic targeting/ledger/rollback, DR10. 같은 유효 증거 재사용, 변경 영향을 시험.
- Test B: #117 기존 36셀 반복 금지, X-E4와 DR3/DR10 실제 경제 및 새로운 시설 영향의 paired/독립 시드/기존 70~85%,30~45s 검증. 가설 25~35%는 합격 기준 아님. 부품/코인/도면/정상 성장/자동 위임/실패 복구.
- Test C(Dot): 실제 배포 버전/시각 개선/조작/성장/저장/반복 재미. 기존 P2 추적. DR 시설 구매→마을 외형→전투 실제 행동→보상 체감. 코드 수정 금지.
- Claude: 금요일 후보 SHA 독립 full integration; 이전 정식 결과 재사용 근거 기록, 새 위험은 실측. FAIL/HOLD 및 재현/영향/수정 후 필요한 시험, 출시 go/no-go 보고. 도구 불가를 통과로 해석 금지.
- 기획 PR은 게임 버전 올리지 않음. 본 문서와 기존 HANDOFF/DECISIONS는 함께 사용. 구현 승인 및 선행 완료 이후에만 PLAN 작업판 DR0~10 등록. 이 문서만으로 실제 구현·생산 시작 금지.
