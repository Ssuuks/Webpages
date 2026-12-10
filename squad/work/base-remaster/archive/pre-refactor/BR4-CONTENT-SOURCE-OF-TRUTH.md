# BR4 콘텐츠 단일 원본 관리 계약 (SSOT)

**#223 D02 최신 승인:** 3년 전 축제 마지막 공연의 현실 사고(공원 폐장일 아님)→영업 재개·본사 존속→1년 전 괴현상으로 공원 폐쇄→반년 전 대침식/사회 붕괴→현재 지휘관 물리적 귀환. 진명 상실은 불완전한 과거 기억 상실(감정·습관·기술과 일부 관계 유지). 사고는 시스템과 도덕적 해이, 무능력·보신주의가 작은 사고를 참사로 키우고 최고의 행복이 절망으로 뒤집히며 최초 침식이 발생한 것. [공통 연표](TIMELINE.md) / [행적 매트릭스](BR4-THREE-YEAR-MATRIX.md) / [사고 원본](world-rules/accident.md) 우선. #222 추모비 41명·하루 별도·지휘관 별도 실종 기록. 아래 상충하는 과거 기록은 이력이며 신규 집필에 사용하지 않는다.

**서사 독립 정본 전환:** [BR4-NARRATIVE-INDEX](BR4-NARRATIVE-INDEX.md)와 [결정 원장](BR4-NARRATIVE-DECISIONS.md). bosses/ 7종, key-characters/ 3종, world-rules/ 6개가 상세 사실 소유자. 기존 WORLD/CHARACTERS 등은 조망·표현/역사 참조; SCENARIO 실제 장면, TIMELINE 시간, RELATIONSHIPS 교차 관계, CANON 공통 제약. 신규 원본과 구 문장 충돌 시 최신 사용자 결정·독립 원본 우선. 606 자동 색인 및 cast/인연은 변경하지 않는다.

**2026-12-10 P02 보스 원본 시작:** [bosses/README.md](bosses/README.md) 및 [빙수](bosses/bingsu.md). 승인된 보스 정체·동기·행동·관계·공개 가드는 보스 원본, 메인 사건/앵커·대사는 SCENARIO, 동료 이벤트는 cast, 공통 법칙은 WORLD/CANON 소유. 기존 606 이벤트 색인과 혼합하지 않는다. 보스 전원/주요 NPC/밤 방송 등 핵심 개념의 전체 SSOT 설계는 총괄 후속; 임의 정본 확장·미확정 사항 확정 금지.

**2026-12-10 #210 최신 사용자 승인:** P01 내부 L1~15만 확정, C1 전체 60 고정 폐기 및 C1/C2 길이 HOLD, 나머지 월드 일괄 15 금지. 뭉치 L1 승리, 모루 L5 발견/전투, 보리 L10 NPC 동행→L15 정착·의료→누적 별 전투(35 후보 재산정). L15 이전 정식 마을/시설/영구 강화/생활·인연/방어 없음. 첫 방어는 마을·성장 경험 뒤 P02 이후. 촌장 프롤로그 미등장, L15 일반 할머니 정착 제안, 직책·얼굴 복선 후속. 딸깍 C1+C2 실제 전체 레벨 3성 기준 유지, 고정 60 분모 폐기. 기존 보유/보상/저장 권리 보존. 전투 5~10분 집중 구간 목표, 신규 없는 판 충분히, 기존 보스 위계, 신규 해금 명확히 안내/이용·열람 비강제. 월드 시작/종료 CG, 기존 자산 우선·신규 제작은 전체 시나리오 확정 후. 이전 글로벌 L값·아트 착수·N3 재착수 지시는 이 승인으로 대체. 12월드 상세 승인 1/12, C1-P02 READY. [현재 총괄 작업판](BR4-SCENARIO-PLAN.md).

2026-12-10 사용자 방향: 캐릭터 이벤트는 캐릭터별 MD, 메인 시나리오는 시나리오 MD를 콘텐츠 원본으로 관리한다. 월드·이벤트 수정이 같은 원본에 누적되어야 한다. 기존 제품 구현과 상세 해금 승인은 별도.

## 1. 원본 소유권

| 파일 | 책임 |
|---|---|
| cast/<id>.md | 캐릭터 장면의 실제 대사·지문·연출·조건·배치. 공동 이벤트도 주관 owner 한 곳에 본문. |
| ../../lore/SCENARIO.md | 메인 사건 자체의 본문과 실제 월드 순서·앵커·공개/복선. 캐릭터 장면은 ID 참조. |
| CANON/TIMELINE/RELATIONSHIPS | 세계관 사실과 공개 제약. 별도 이벤트 본문 아님. |
| 아트 manifest | sceneID 및 원고 blob/의미 참조, 실제 승인 아트 파일. |
| BR4-REWORK-SOURCE-INDEX.json | 자동 생성 현재 출처/조건/배치 색인. 수동 편집 금지. |
| #208 EVENT-PLACEMENT/UNLOCK-DRAFT, NF 및 교차 검수 | 이전 의사결정·검수 시점의 스냅샷. 현재 원고를 덮어쓰지 않는다. |
| 제품 story.js/향후 manifest | 현재 제품은 그대로. BR-C 이후 승인 MD에서 변환할 게임용 산출물. 독립 대사 집필 금지. |

기존 cast의 join_*도 본문을 채택할 때 원본 참조. 총괄 소유로 명시된 짤랑 4개 참조 원고의 owner는 기존대로 유지. SCENARIO는 메인 스케줄, cast는 캐릭터 이벤트 조건/배치 원본이다. 캐릭터 장면을 메인에 편입하면 ID와 순서만 참조하고 같은 ID를 두 번 재생하지 않는다. 소유권 이동/대체가 필요하면 원본의 비활성/별칭·저장·다시보기까지 명시하며 원문 복제본을 두지 않는다.

## 2. 원고 YAML 확장

기존 sceneID, owner, event, condition, requiredJoins, requiredSeen, cycleLStars, lines, cue, variants, skipReplay 보존. YAML 안에 placement 1줄(JSON flow mapping)을 둔다.
```yaml
sceneID: "br_mungchi_daily_13"
placement: {"state":"draft","kind":"daily","role":"TOWN_OPTIONAL","band":"S3","anchor":"C1-P04","starCandidate":3,"starOwner":"mungchi","requiresActualCombatOwnership":true}
```
- kind=lifecycle/bond/camp/daily/pair/progress/other. role은 #208의 기능 분류, state는 draft/reference_only/approved/hold/retired. 새 원고도 최소 kind/role/state와 기존 필수 필드 유지.
- anchor/phaseFloorCandidate는 최초 배치 후보. band/publicBondCandidate/starCandidate/starOwner/actualReadRequired 등은 후보 추가 조건이며 원래 가드를 대체하지 않음. review/notes는 검수 단계 및 근거.
- flowCandidate=M/I/R/T/H는 NF 133 본문 검수 의견. #208 role과 충돌 시 원고에서 월드/EP 검토 결론을 확정. M/I도 강제 표시 승인 아님. 실제 채택 때 정확한 앵커 및 state를 원본에 갱신.
- effectiveCondition은 BR-N3 기존 사용자 승인 가드 18개를 그대로 원고에 귀속. 기존 condition과 상충하면 이 가드 우선. BR-C 전 단일 실행 가드로 정리한다. 55 인연의 원문/기존 condition/순번/점수/보상/배치는 그대로, reference_only 및 기존 승인 가드만 기록.
- 필수 메인/서비스는 소유·편성·성급·인연·선택 열람과 독립. 기존 보상/저장/실제 열람/스킵 계약 보존. TBD나 후보는 실행 가드가 아니다.

## 3. 계속 수정하는 방식

월드 작가는 SCENARIO에서 사건·순서를 구체화하고 채택·변경된 캐릭터 이벤트의 placement/대사/공개 가드를 같은 PR에서 해당 cast에 수정한다. 다른 owner 원고는 총괄과 정합 검토. EP 담당은 cast 원본에서 생활/공동/진행/성급 등 배치를 확정하며 메인 연계만 SCENARIO 참조를 갱신한다. 공동 이벤트 원문은 하나. 아트 영향은 sceneID/변경 이유/기존 CG 재검토로 인계한다. 향후 DLC 및 신규 인물도 같은 계약.

원본 수정→색인 재생성→ID·참조·공개·중복 검토→사용자 승인 및 머지.
```sh
node squad/work/base-remaster/build-content-index.mjs
node squad/work/base-remaster/build-content-index.mjs --check
```
문서 전용 도구는 현재 cast 파일의 Git blob SHA, 행 범위, 조건/placement를 읽어 색인을 생성한다. 중복/누락된 기존 ID/필수 필드 누락은 실패 처리. 새 ID 추가 가능, 기존 ID 퇴역은 별도 승인/마이그레이션. SCENARIO의 의미적 공개/참조 검증, 승인 콘텐츠의 런타임 manifest 생성, 저장·제품 테스트와 CI 연결은 BR-C 이후 별도 구현. 브라우저가 MD를 실시간 해석하지 않는다.

## 4. 최초 이전 기록

#208 머지 스냅샷 606개 및 11인 source blob 일치에서 YAML에 배치 인수. 인연 55 reference_only, 나머지 551 draft. NF 133 후보, BR-N3 기존 effectiveCondition 18건, #204 교차 검수의 기존 7장면/12줄 교정을 실제 원본 lines에 반영. 다른 대사/조건/ID/인연/CG/제품·수치 불변. 기존 273 변경 source row 집계는 최초 리워크 이력. #208 원본 파일은 역사적 스냅샷으로 유지하며 이후 현재 배치를 판정하는 원본이 아님. 12월드 상세 승인·실행 검증은 미완료. 사용자만 머지.
