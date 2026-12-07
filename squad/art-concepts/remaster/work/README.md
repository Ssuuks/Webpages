# 아트 생산 작업판

2026-12-08: A01~A59 1차 후보 순회 종료. #106/#107 머지. [PLAN](../../../PLAN.md) 및 [UX 통합 실행 지침](../../../work/UX-INTEGRATION.md)이 실제 채택 정본이다. 아래 생산 상태에서 HOLD-CANDIDATE-PREPARED는 후보 확보/실제 적용 미완료를 뜻하며, 신규 생산 대기가 아니다. 기술 게이트는 유지하되 AR3~7 착수 추가 승인 불필요. A49~A54 신규 제작 제외 확정; X-U8에서 구형 펫 표시 정리. P0/P1 실제 결손만 후속 생산.

기준 99a20acd70fc37771de30e437478efad1c0a16ac. 제작 지시서는 ID별로 독립 실행한다. READY/REVIEW만 직접 시작; AFTER-PILOT은 선행 통과 후; HOLD는 승인 전 금지. 초기 상태이며 후속 작업자는 최신 main/batches와 대조해 중복 방지. A ID는 PLAN 구현 ID가 아니다.

| ID | 작업 | 상태 | 선행 |
|---|---|---|---|
| [A01](A01.md) | 화염병 투척병 외형 정합 및 공격 (a~d) | CANDIDATE-DONE ([v04 후보](../batches/A01/manifest-v04.json); UX 적용 대기; #92 보존) | — |
| [A02](A02.md) | 구조 저격병 | CANDIDATE-DONE ([3프레임 후보](../batches/A02/manifest.json); UX 적용 대기) | — |
| [A03](A03.md) | 구조 로켓병 | CANDIDATE-DONE ([3프레임 후보](../batches/A03/manifest.json); UX 적용 대기) | — |
| [A04](A04.md) | 구조 화염병 투척병 | CANDIDATE-DONE ([3프레임 후보](../batches/A04/manifest.json); UX 적용 대기) | A01a 외형 마스터 검수 통과 |
| [A05](A05.md) | 로켓병 공격 연결 | CANDIDATE-DONE ([후보](../batches/A05/manifest.json)) | — |
| [A06](A06.md) | 뭉치 전투 애니메이션 | CANDIDATE-DONE ([15프레임/GIF](../batches/A06/manifest.json)) | — |
| [A07](A07.md) | 보리 전투 애니메이션 | CANDIDATE-DONE ([15프레임 후보](../batches/A07/manifest-v03.json); UX 적용 검수 대기) | A08 후보 파일럿 통과 |
| [A08](A08.md) | 나비 전투 애니메이션 | CANDIDATE-DONE ([15프레임 후보](../batches/A08/manifest-v03.json); UX 적용 검수 대기) | — |
| [A09](A09.md) | 여우 전투 애니메이션 | CANDIDATE-DONE ([15프레임 후보](../batches/A09/manifest-v03.json); UX 적용 검수 대기) | A08 후보 파일럿 통과 |
| [A10](A10.md) | 펭귄 전투 애니메이션 | CANDIDATE-DONE ([15프레임 후보](../batches/A10/manifest-v03.json); UX 적용 검수 대기) | A08 후보 파일럿 통과 |
| [A11](A11.md) | 고양이 전투 애니메이션 | CANDIDATE-DONE ([15프레임 후보](../batches/A11/manifest-v03.json); UX 적용 검수 대기) | A08 후보 파일럿 통과 |
| [A12](A12.md) | 스프라이트 전투 애니메이션 | CANDIDATE-DONE ([15프레임 후보](../batches/A12/manifest-v03.json); UX 적용 검수 대기) | A08 후보 파일럿 통과 |
| [A13](A13.md) | 뉴트 전투 애니메이션 | CANDIDATE-DONE ([15프레임 후보](../batches/A13/manifest-v03.json); UX 적용 검수 대기) | A08 후보 파일럿 통과 |
| [A14](A14.md) | 퍼피 전투 애니메이션 | CANDIDATE-DONE ([15프레임 후보](../batches/A14/manifest-v03.json); UX 적용 검수 대기) | A08 후보 파일럿 통과 |
| [A15](A15.md) | 모래 고개 원경 | CANDIDATE-DONE ([후보](../batches/A15/manifest.json); X-U5 검증 대기) | — |
| [A16](A16.md) | 모래 고개 중경 | CANDIDATE-DONE ([후보](../batches/A16/manifest.json); X-U5 검증 대기) | — |
| [A17](A17.md) | 모래 고개 도로 | CANDIDATE-DONE ([후보](../batches/A17/manifest.json); X-U5 검증 대기) | — |
| [A18](A18.md) | 모래 고개 지면 | CANDIDATE-DONE ([후보](../batches/A18/manifest.json); X-U5 검증 대기) | — |
| [A19](A19.md) | 모래 고개 기존 소품 | CANDIDATE-DONE ([검수](../batches/A19/manifest.json)) | — |
| [A20](A20.md) | 일반병 기존 후보 검수 | NO-NEW-ART ([검수](../batches/A20/manifest.json)) | — |
| [A21](A21.md) | 분대장 기존 후보 검수 | NO-NEW-ART ([검수](../batches/A21/manifest.json)) | — |
| [A22](A22.md) | 중장갑병 기존 후보 검수 | NO-NEW-ART ([검수](../batches/A22/manifest.json)) | — |
| [A23](A23.md) | 전차 기존 후보 검수 | NO-NEW-ART ([검수](../batches/A23/manifest.json)) | — |
| [A24](A24.md) | 의무병 기존 후보 검수 | NO-NEW-ART ([검수](../batches/A24/manifest.json)) | — |
| [A25](A25.md) | 저격병 기존 후보 검수 | NO-NEW-ART ([검수](../batches/A25/manifest.json)) | — |
| [A26](A26.md) | 구조 의무병 기존 후보 검수 | NO-NEW-ART ([검수](../batches/A26/manifest.json)) | — |
| [A27](A27.md) | 일반 좀비 기존 후보 검수 | NO-NEW-ART ([검수](../batches/A27/manifest.json)) | — |
| [A28](A28.md) | 질주 좀비 기존 후보 검수 | NO-NEW-ART ([검수](../batches/A28/manifest.json)) | — |
| [A29](A29.md) | 독침 좀비 기존 후보 검수 | CANDIDATE-DONE ([검수](../batches/A29/manifest.json)) | — |
| [A30](A30.md) | 거구 좀비 기존 후보 검수 | NO-NEW-ART ([검수](../batches/A30/manifest.json)) | — |
| [A31](A31.md) | 눈보라 기지 환경 | CANDIDATE-PREPARED · 7개 준비 후보 ([manifest](../batches/A31/manifest.json)); 실제 적용 대기 | X-U5 기술 검증 + X-U7 적용 |
| [A32](A32.md) | 도시 환경 | CANDIDATE-PREPARED · 9개 준비 후보 ([manifest](../batches/A32/manifest.json)); 실제 적용 대기 | X-U5 기술 검증 + X-U7 적용 |
| [A33](A33.md) | 숲 환경 | CANDIDATE-PREPARED · 9개 준비 후보 ([manifest](../batches/A33/manifest.json)); 실제 적용 대기 | X-U5 기술 검증 + X-U7 적용 |
| [A34](A34.md) | 협곡 환경 | CANDIDATE-PREPARED · 9개 준비 후보 ([manifest](../batches/A34/manifest.json)); 실제 적용 대기 | X-U5 기술 검증 + X-U7 적용 |
| [A35](A35.md) | 놀이공원 환경 | CANDIDATE-PREPARED · 9개 준비 후보 ([manifest](../batches/A35/manifest.json)); 실제 적용 대기 | X-U5 기술 검증 + X-U7 적용 |
| [A36](A36.md) | 눈보라 좀비 변형 | CANDIDATE-PREPARED · 4종 21프레임 준비 후보 ([manifest](../batches/A36/manifest.json)); 실제 적용 대기 | X-U5 기술 검증 + 10-U3 적용 |
| [A37](A37.md) | 도시 좀비 변형 | CANDIDATE-PREPARED · 4종 21프레임 준비 후보 ([manifest](../batches/A37/manifest.json)); 실제 적용 대기 | X-U5 기술 검증 + 10-U3 적용 |
| [A38](A38.md) | 숲 좀비 변형 | CANDIDATE-PREPARED · 4종 21프레임 준비 후보 ([manifest](../batches/A38/manifest.json)); 실제 적용 대기 | X-U5 기술 검증 + 10-U3 적용 |
| [A39](A39.md) | 협곡 좀비 변형 | CANDIDATE-PREPARED · 4종 21프레임 준비 후보 ([manifest](../batches/A39/manifest.json)); 실제 적용 대기 | X-U5 기술 검증 + 10-U3 적용 |
| [A40](A40.md) | 놀이공원 좀비 변형 | CANDIDATE-PREPARED · 4종 21프레임 준비 후보 ([manifest](../batches/A40/manifest.json)); 실제 적용 대기 | X-U5 기술 검증 + 10-U3 적용 |
| [A41](A41.md) | 우락이 보스 | CANDIDATE-PREPARED · 일반/격노 2시트 22프레임 준비 후보 ([manifest](../batches/A41/manifest.json)); 실제 적용 대기 | X-U5 기술 검증 + 10-U4 적용 |
| [A42](A42.md) | 빙수 보스 | CANDIDATE-PREPARED · 일반/격노 2시트 22프레임 준비 후보 ([manifest](../batches/A42/manifest.json)); 실제 적용 대기 | X-U5 기술 검증 + 10-U4 적용 |
| [A43](A43.md) | 와장창 보스 | CANDIDATE-PREPARED · 일반/격노 2시트 22프레임 준비 후보 ([manifest](../batches/A43/manifest.json)); 실제 적용 대기 | X-U5 기술 검증 + 10-U4 적용 |
| [A44](A44.md) | 뽀글이 보스 | CANDIDATE-PREPARED · 일반/격노 2시트 22프레임 준비 후보 ([manifest](../batches/A44/manifest.json)); 실제 적용 대기 | X-U5 기술 검증 + 10-U4 적용 |
| [A45](A45.md) | 화르륵 보스 | CANDIDATE-PREPARED · 일반/격노 2시트 22프레임 준비 후보 ([manifest](../batches/A45/manifest.json)); 실제 적용 대기 | X-U5 기술 검증 + 10-U4 적용 |
| [A46](A46.md) | 곰곰이 보스 | CANDIDATE-PREPARED · 일반/격노 2시트 22프레임 준비 후보 ([manifest](../batches/A46/manifest.json)); 실제 적용 대기 | X-U5 기술 검증 + 10-U4 적용 |
| [A47](A47.md) | 전투 장애물 및 구조물 | CANDIDATE-PREPARED · 6시트 준비 후보 ([manifest](../batches/A47/manifest.json)); 동적 실제 화면 검수 대기 | X-U5 기술 검증 + 10-U4 적용 |
| [A48](A48.md) | 전투 FX 및 투사체 | CANDIDATE-PREPARED · 4시트 준비 후보 ([manifest](../batches/A48/manifest.json)); 동적 실제 화면 검수 대기 | X-U5 기술 검증 + 10-U4 적용 |
| [A49](A49.md) | 펫 fox | NO-NEW-ART · 구형 펫 신규 제작 제외 (동료·지원 통합) ([manifest](../batches/A49/manifest.json)) | X-U8 표시 정리 |
| [A50](A50.md) | 펫 penguin | NO-NEW-ART · 구형 펫 신규 제작 제외 (동료·지원 통합) ([manifest](../batches/A50/manifest.json)) | X-U8 표시 정리 |
| [A51](A51.md) | 펫 cat | NO-NEW-ART · 구형 펫 신규 제작 제외 (동료·지원 통합) ([manifest](../batches/A51/manifest.json)) | X-U8 표시 정리 |
| [A52](A52.md) | 펫 sprite | NO-NEW-ART · 구형 펫 신규 제작 제외 (동료·지원 통합) ([manifest](../batches/A52/manifest.json)) | X-U8 표시 정리 |
| [A53](A53.md) | 펫 newt | NO-NEW-ART · 구형 펫 신규 제작 제외 (동료·지원 통합) ([manifest](../batches/A53/manifest.json)) | X-U8 표시 정리 |
| [A54](A54.md) | 펫 puppy | NO-NEW-ART · 구형 펫 신규 제작 제외 (동료·지원 통합) ([manifest](../batches/A54/manifest.json)) | X-U8 표시 정리 |
| [A55](A55.md) | 동료 전투용 얼굴 9인 | CANDIDATE-PREPARED · 얼굴 5시트 보정·4인 재사용; 실제 적용 대기 ([manifest](../batches/A55/manifest.json)) | 10-U3/10-U5 적용 |
| [A56](A56.md) | 전투 HUD 및 아이콘 | CANDIDATE-PREPARED · 기존 HUD 원화·코드 아이콘 재사용 검토; 실화면 선별 대기 ([manifest](../batches/A56/manifest.json)) | 10-U5 적용 |
| [A57](A57.md) | 정산·성장·획득 화면 | CANDIDATE-PREPARED · 실화면 결손 선별 대기 (기존 원화 재사용 우선) ([manifest](../batches/A57/manifest.json)) | 10-U5 적용 |
| [A58](A58.md) | 마을 시설·장식·주민·fallback | CANDIDATE-PREPARED · 기존 atlas·원화 재사용 검토; 실제 활성 슬롯/배경 검수 대기 ([manifest](../batches/A58/manifest.json)) | 7-U3 적용 |
| [A59](A59.md) | 기존 고품질 자산 보존 검증 | NO-NEW-ART ([보존 검증](../batches/A59/manifest.json); 실화면 미검증) | — |

## 시작 방법
**사용자 결정(2026-12-07):** 전반적 리마스터와 P1 결손 보완 범위는 유지한다. PRODUCTION_RULES.md 6절의 충분한 개선 기준(30→80 비유)을 적용하고 90~100을 위한 반복 제작은 하지 않는다. 작업판을 전체 순회하며 기존 후보 재사용과 결손 제작을 묶어서 실행한다. 실제 적용 승인과 진짜 선행 의존성은 유지하되, 승인된 범위의 독립 후보 준비와 런타임 적용 HOLD는 구분한다.
[PRODUCTION_RULES.md](PRODUCTION_RULES.md)를 우선 적용. ID 하나 선택 → 단독 참조 확인 → 현재 세션에서 격리 가능한 경우 후보 제작, 아니면 단독 PNG와 이미지 전용 프롬프트 제공 또는 단순 대상의 텍스트/코드 기반 후보 제작. 동일 ID는 연속 제작 및 검수 가능. 첫 작업 A01a(마스터), 동료 파일럿 A08(걷기만). AFTER-MASTER는 A01a 통과 후 시작.

비차단 품질 문제와 개선 아이디어는 [IMPROVEMENT_BACKLOG.md](IMPROVEMENT_BACKLOG.md)에 기록만 하고 다음 작업으로 진행한다(P1 결손은 별도 보완).

## 상태 갱신
READY → IN-PROGRESS → INPUT-READY / PARTIAL / CANDIDATE-DONE / BLOCKED. INPUT-READY와 PARTIAL은 실질 결손 위주로 재개하되, 반복 실패 시 fallback/미해결 사유를 기록하고 다음 독립 ID로 진행한다. REVIEW는 NO-NEW-ART(근거 필요) 가능. 후보 완료는 UX 채택이 아니다. 사용자가 직접 머지한다. 사용자 결정(2026-12-07): 같은 세션의 신규 아트 후보는 작업별 batches 기록을 유지하면서 단일 누적 PR로 묶는다.

## 작업 종료 (필수)
모든 작업은 [HANDOFF.md](HANDOFF.md)에 따라 결과 검토, 상태 기록, 다음 ID 선택, 현재/새 세션 판단 및 다음 실행 프롬프트 출력까지 수행해야 종료된다. 이미지 생성 채팅에는 이 규칙 자체를 입력하지 않는다. PARTIAL은 결손을 기록하고 다음 실행에서 이어서 처리한다.
