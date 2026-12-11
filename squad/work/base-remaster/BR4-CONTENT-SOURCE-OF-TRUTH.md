# BR4 콘텐츠 단일 원본 관리 계약 (SSOT)

[정본 진입점](BR4-NARRATIVE-INDEX.md)으로 시작한다. 과거 기록은 집필 입력이 아니다. archive/는 과거 자료 보존용이며 새 집필 시 읽지 않는다. 신규 제품의 구 저장·런타임 ID 호환/마이그레이션 의무는 [BR-C 제품 경계](BR-C-REQUIREMENTS.md#제품-경계--최신-사용자-결정-우선)에 따라 제외하며, 현재 승인 원고 ID/출처 추적 및 단일 소유권은 유지한다.

## 1. 원본 소유권

| 파일 | 책임 |
|---|---|
| cast/<id>.md | 캐릭터 장면의 실제 대사·지문·연출·조건·배치. 공동 이벤트도 주관 owner 한 곳에 본문. |
| ../../lore/SCENARIO.md | 메인 사건 자체의 본문과 실제 월드 순서·앵커·공개/복선. 캐릭터 장면은 ID 참조. |
| CANON.md | 작품 정체성·공통 서사 제약·세계 규칙 원본 지도. 개별 규칙을 독립적으로 재정의하지 않는다. |
| world-rules/accident.md · records.md · erosion.md · mirror-world.md · last-parade.md · reality-anchor.md | 각각 사고 인과·책임, 추모·기록, 침식, 경계·미러 진입 원리, 밤 방송·최초 핵, 이름·정체성의 소유 원본. |
| TIMELINE.md | 세계 공통 시간축. 개인 연령·행적은 해당 인물 원본, 플레이어 공개는 SCENARIO 소유. |
| cast/<id>.md · key-characters/ · bosses/ | 해당 인물의 과거·나이·성격·행동·정체·관계·생사 및 개인 지식. 다른 인물의 설정을 독자 변경하지 않는다. |
| RELATIONSHIPS.md | 공동 사건의 owner/교차 검수와 관계 소재 참조. 독립 설정 원본 아님. |
| BR4-CONTENT-PROGRESSION.md | 공통 성장·해금 정책 CP01~13, 기술 설계. 월드 상세의 확정 판 수·사건 앵커는 SCENARIO, 개별 이벤트 자격은 cast에 귀속. |
| BR4-SCENARIO-PLAN.md · BR4-CONTENT-DIRECTORS.md | 집필·납품·검수 운영 계약. 성장 정책·현재 사건·개별 인물 사실을 재정의하지 않는다. |
| BR4-NARRATIVE-INDEX.md · ROADMAP · DLC-ROADMAP | 현재 탐색 경로와 다음 작업, 미결·확장 후보. 후보를 본편 확정 사실로 승격하지 않는다. |
| lore/WORLD.md · CHARACTERS.md · GLOSSARY.md · FIELD.md · SYSTEMS.md · STORY.md | 정본 탐색·화면 표현·기존 제품 이행 참고. 서사 법칙·캐릭터·판 수·생사를 재정의하지 않는다. |
| 아트 manifest | sceneID 및 원고 blob/의미 참조, 실제 승인 아트 파일. |
| BR4-REWORK-SOURCE-INDEX.json | 자동 생성 현재 출처/조건/배치 색인. 수동 편집 금지. |
| #208 EVENT-PLACEMENT/UNLOCK-DRAFT, NF 및 교차 검수 | 이전 의사결정·검수 시점의 스냅샷. 현재 원고를 덮어쓰지 않는다. |
| 제품 story.js/향후 manifest | 현재 제품은 그대로. BR-C 이후 승인 MD에서 변환할 게임용 산출물. 독립 대사 집필 금지. |

기존 cast의 join_*도 본문을 채택할 때 원본 참조. 총괄 소유로 명시된 짤랑 4개 참조 원고의 owner는 기존대로 유지. SCENARIO는 메인 스케줄, cast는 캐릭터 이벤트 조건/배치 원본이다. 캐릭터 장면을 메인에 편입하면 ID와 순서만 참조하고 같은 ID를 두 번 재생하지 않는다. 소유권 이동/대체가 필요하면 원본의 비활성/별칭·저장·다시보기까지 명시하며 원문 복제본을 두지 않는다.

### 정본 수정 및 충돌 처리

- 같은 사실은 한 소유 문서에서만 승인·변경한다. 다른 문서의 필요한 맥락·사례·대사는 삭제하지 않되 인용·참조로 구분하고 독립 승인 대상으로 취급하지 않는다. 공통 정책과 실제 월드 앵커, 인물 사실과 플레이어 공개, 서사 자격과 기존 제품 실행 가드를 구분한다.
- 충돌이 발견되면 소유 원본 및 최신 **해당 항목** 사용자 결정으로 판단한다. 확인된 구설정은 활성 설명에서 제거하고, 미결 사항은 후보/HOLD로 되돌린다. 새로운 사실을 추론해 채우지 않는다. 승인 원문과 후보의 근거는 아카이브에 보존한다.
- 정본 변경 PR은 변경 사실·소유 원본·영향받는 참조·수정 또는 HOLD 근거를 기록한다. 원본과 파생 색인을 함께 갱신하고, 관계나 이벤트가 다른 인물·월드와 연결되면 해당 참조를 검수한다. 동일 사실의 복제 문서를 추가하지 않는다.
- 아카이브 및 제품 비교 자료는 현재 집필의 근거가 아니다. 기존 ID/가드·저장권리·비교용 원문은 서사에서 폐기된 의미와 분리하여 보존한다. 자동 검증은 ID/경로/색인 정합을 확인하며, 문장 의미·승인 상태·인과는 별도로 검토한다.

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

원본 수정→색인 재생성→ID·참조·공개·중복 검토→사용자 승인 및 머지. `originalLine`은 변경 전 비교용 원문이므로 설정 폐기 시에도 역사 비교용으로 보존한다. 현재 표시 후보는 `lines`/`compactFallback`이며 원문 비교용 필드를 신규 표시 원고로 자동 승격하지 않는다. 폐기된 설정과 충돌하는 원문은 BR-C에서 표시 경로 제외를 확인한다.
```sh
node squad/work/base-remaster/build-content-index.mjs
node squad/work/base-remaster/build-content-index.mjs --check
```
문서 전용 도구는 현재 cast 파일의 Git blob SHA, 행 범위, 조건/placement를 읽어 색인을 생성한다. 중복/누락된 기존 ID/필수 필드 누락은 실패 처리. 새 ID 추가 가능, 기존 원고 ID 퇴역은 소유 원본과 참조 변경 승인 필요(구 제품 저장 이행 불필요). SCENARIO의 의미적 공개/참조 검증, 승인 콘텐츠의 런타임 manifest 생성, 저장·제품 테스트와 CI 연결은 BR-C 이후 별도 구현. 브라우저가 MD를 실시간 해석하지 않는다.


## 마을 이벤트의 현재 배치 계약
기본 일상(정착/현장/시설 충족), 월드 진행(실제 사건), 에피소드 진행(내용 의존 시 실제 열람), 성급 달성(스테이지 클리어 별과 구분), 인연 달성(기존 자격 및 실제 열람)을 병행한다. 모든 장면에 복합 조건을 추가하지 않는다. 기존 일상·공동 이벤트는 마을 중심, 메인 발견과 실제 전투 소유 및 정착을 분리한다. 으뜸·딸깍 개인 인연/모닥불은 실제 전투 소유 이후만; NPC 기본 생활·공동·필수 서비스는 독립. 기본 생활을 충분히 제공하되 초반 과밀을 피하고 후반 성급/관계 콘텐츠 비축. 장면 조건과 추천 노출·실제 열람·미열람 이월을 분리. 정확한 발생 빈도·쿨다운·추가 성급 문턱·UI는 BR-C/EP 승인 전 미결.

마을 배치의 개별 sceneID와 내용은 cast placement/condition, 메인 연결은 SCENARIO만 소유한다. 한 귀환 여러 선택 장면 강제 표시 금지; 기존 인연 순서·점수·보상·실제 소유·저장·정산·스킵·다시보기·파견·경보·현장·공개 가드를 보존한다. 과거 녹음 관련 condition/effectiveCondition/requiredSeen 등의 저장·실행 계약은 이전 제품의 참고 자료다. 해당 장면에 현재 승인 서사 공개 앵커를 명시하고 BR-C에서 신규 조건으로 검증한다. 구 데이터/가드 마이그레이션은 없다. 폐기된 녹음 수집/해독은 신규 서사 또는 필수 시스템이 아니다.

## 아트 요구사항 인계
[아트 요구사항 인계 계약](BR4-ART-REQUIREMENTS.md) 및 [생성 색인](BR4-ART-REQUIREMENTS.json)는 SCENARIO ART_REQ 및 cast cue에서 생성; 직접 편집 금지. 원고 변경 PR에서 build-art-requirements.mjs 및 --check 실행. 아트 제작 상태/채택은 실제 manifest 소유.
