# AR 재개 작업판 및 인수팩 — 2026-12-13

## 0. 기준 / 판정의 의미

main `2b172c105fef861780c8305669b109a77236194c`: #343 merged 확인. v2.102.1, BR rules 10/state 4, L2 rules 11; E08 GO, P0/P1/P2=0, 451/451은 기존 정확한 수정 HEAD의 실행 증거 인수(본 문서 PR에서 재실행하지 않음). [CD-AR-HANDOFF](../../combat-design/CD-AR-HANDOFF.md), [E08 결과](../../combat-design/CD-E08-RESULT.md), [E07 결과](../../combat-design/CD-E07-RESULT.md)가 전투 정본. B01~05 실행 구현은 대체 완료; 옛 기능 ID, oracle, 승인 차이 대장은 보존한다.

[AR-ARCHITECTURE](AR-ARCHITECTURE.md), [247 ID 소유권](AR-FEATURE-OWNERSHIP.md), [검증 규약](AR-VERIFICATION-PROTOCOL.md)이 잔여 요구 정본. 이 작업판은 새 기능 명세/제2 SSOT가 아니다. 실제 main의 assets, domain/kernel/persistence/battle 디렉터리 및 주요 소스의 import/export/호출부를 대조한 구조 수준의 정적 조사다. 전체 247 ID 재검증이나 제품 시험은 수행하지 않았다. '부분'은 기존 제품 동작이 없다는 뜻이 아니라 목표 모듈/통합이 미완료라는 뜻. 각 전담은 요구사항-first 추적 및 해당 동작의 증거로 닫는다. 없는 모듈과 없는 게임 기능을 혼동하지 않는다.

열린 PR 검색: AP1 인수/매력 보강 및 과거 분석·BR-C·시험·UX 브랜치 존재. 현행 G/M/N/P02/A/U 중복 활성 구현은 검색 결과에서 확인되지 않음. 과거 PR은 자동 머지/폐쇄하지 않는다. #276 동결 분석, #280 oracle `c8e037a9b3da520f09ee154a573154ffab7cd5df`, squad-next 선택 재사용. 착수 시 최신 열린 PR과 main 재확인. 아트·서사 정본은 소유자와 협의하며 원화 본문을 읽지 않는다.

## 1. 잔여 범위 및 실제 코드 인수

경로는 squad/assets/ 상대. 상태: 완료(해당 모듈 인수), 부분(제품/모듈 일부 인수), 미구현(목표 모듈), 변경 필요(신규 BR 계약), 이관(정상 후속). 여러 상태가 같이 적용될 수 있다.

| 패키지 | 판정 | 현재 확보 / 실제 경로 | 남은 구현 및 종료 증거 |
|---|---|---|---|
| K01/C01 | 모듈 완료, 재사용 | kernel/{contracts,math,rng,hash}.js, catalog/; [K01](AR-K01-HANDOFF.md), [C01](AR-C01-HANDOFF.md) | 중복 추출 금지. 소유 모듈 연결 및 production identity 검증 |
| B01~05 / CD | 대체 완료 | battle/{runtime,product,projection}.js 및 l2/, #340/#343 | 실제 연결 결함 외 재설계 금지. 기존 B 기능 ID를 CD 증거/승인 차이로 AR-EQ 추적 |
| G01 | S1 완료 (#348) | battle/campaign-session.js: projectCampaignStage/createCampaignSession/restoreCampaignSession/campaignSettlementFacts; campaign-view.js: syncCampaignView; main.js: campaignScreen/startAttract/prepareRun; core.js 생성 정책, caltable/cyctable | 기존 생성·등급·학습·시연·순찰 정책 소유 경계 정리; BR session 재사용, progression facts 계약. L1~60 생성/학습·attempt/cycle/fallback 및 mode 입력/결과, E08 대표 증거 재사용 |
| G02 | 부분 + 변경 필요 | battle/endless-{session,product,ledger,loadout}.js: makeEndlessProduct/createEndlessSession/recordEndlessBoss/planEndlessLoadout; core.js: buildSegment/newEndless/finishEndlessModePolicy/applyEndlessCratePolicy; main.js: endlessScreen/prepareEndless/choosePick/rerollPick/settleEndless | 구간·카드·유물·변이·reroll·보급/offer/stamp 정책 분리, mode result/ledger 정본, 보스별 결정론 보상 및 종료 단일 정산 인수. G02-FUT 두 건 명시 결정, 실제 동작 변경은 승인 범위로 제한. 여러 시드·pause/restore·재선택·재공급 반례 |
| G03 | S1 완료 (#348) | battle/raid-session.js:createRaidSession; core.js: buildRaid/newRaid/raidPlan/raidRow; raidtable.js; main.js:startRaid; defense.js:applyRaidSettlement; raidview/fortview | 직접/복구 StageSpec, 시간표·고정 전선·8시설 ledger 모드 소유; 영구 정산 M03/A01에 포트. 일반 이어하기 금지, 공병 run-only, S04 종료 journal 보존. D8 36행의 기존 조건/생성 계약을 비교하고 승인 차이 분리 |
| M02 | 모듈 완료 / 제품 부분 | domain/{roster,loadout}.js, store.js:upgCost 위임; mates.js, main.js 및 BR launch 기존 입력; [M02](AR-M02-HANDOFF.md) | projectLoadout 및 reduceRoster 실제 소비/소유·호출·성장·편성 연결. G가 launch projection 경계 준비, A01이 revision/CAS/일반 cmdId 재전달 조립. 기존 저장 migration 없음 |
| M04 | 모듈 완료 / 제품 부분 | domain/wallet.js; [M04](AR-M04-HANDOFF.md) | M01/M03/M05/M02가 비용/보상 계획을 사용하고 A01 commit. blueprint 지식은 소모 금지, 비용/지급 순서와 정수 반올림 보존 |
| M01 | 부분 / 목표 모듈 미구현 | main.js:finishNow/settleEndless/finishEndless, core.js:starsFor/coinsFor, store.js:prog/endedCycles, mates.js:campaignParts/runSig/lapPick/grantBoss, village.js:onFinish/onEndless | 결과→별/진행/학습/권리/Wallet/M02/M05 이벤트의 순수 정산 계획, 승패/포기/기지 보상, first-time 및 끝에서 1회 지급. 기존 영구 mutation과 대체 경계 명확화. 전 모드 reward vectors·재시도 |
| M03 | 부분 / 목표 모듈 미구현 | guard.js:raidDue/claimDirectRaidSettlement/raidReward, defense.js:autoDefend/hireDefend/applyRaidSettlement 및 시설, facilities.js; main.js:commitRaidResult/settleSideRaid | 경보·자동/위임·수비대·시설 구매/설치/영구 파손·수리·비용/설계도. G03 판내 원장과 분리, 기존 난수/확률/실패 비용 및 S04 보호. M01/A01과 단일 receipt |
| M05 | 부분 / 목표 모듈 미구현 | town.js:townPop/townDay/bumpDay, village.js:onBegin/onFinish/onRaid, deco.js/send.js/quest.js/lab.js | 인구·시간·축제/파견/의뢰/연구/꾸미기·소득, M04/M02/M03 query 및 owner event. 기존 행동·보상 순서와 일수 보존, fixture 검증 |
| N01 | 기존 기능 있음 / 목표 모듈 미구현 | chronicle.js:dueScenes/markSeen/recallDue/linesOf; story.js, storyview.js, main.js | occurrence/queue/choice/continuation/recall/녹음·묘비/재열람, 거절 시 불변·stale omit, C01/M01 query. 승인 원고 변경 금지 |
| N02 | 기존 기능 있음 / 목표 모듈 미구현 | bond.js:syncBond/sortieBond/initCamp/answerCamp/pairLine; village.js, story.js | 인연 점수·레벨/모닥불·광장·공동 대사, M02/M05 facts/event 분리, 단계·재시도 검증 |
| N03 | 부분 / 목표 모듈 미구현 | brstate.js:recordAcquisition/acknowledgeAcquisition/acknowledgeSettlement/appendNews/takeNews, br.js/village.js, main.js:showTownNews/closeJoin | 획득/정착/영수증 projection 및 읽음 command, 중복/순서. 보상 재지급 금지 |
| P01 | 모듈 완료 / 제품 부분 | persistence/{envelope,idb,repository}.js:createRepository; 현재 제품 store.js/save.js와 main writer; [P01](AR-P01-HANDOFF.md) | A01에서 production identity, repository CAS/epoch/lineage/receipt 및 pending/backup의 제품 단일 통합. 현재 E08 Web Lock/저장 장애 보호를 보존 |
| P02 | 부분 + 변경 필요 | playlog.js:entryOf/addLog/partsEvent/setPartsObserver, insight.js; main.js: finish 부근 로그 호출 | BR result.stats/이벤트 → 안정된 기록·부품 delta/조언; commit 후만 publish, 기존 포맷/기록 품질 유지, 기록 실패 비권위·RNG 불변 |
| A01 | S7 #363 머지 완료 | app/{app,commands,owners,game,catalog,writer,product,backup,memory}.js, persistence/{envelope,repository}.js(receipt·schema 2), main.js와 각 view의 명령 연결; [A01 작업판](AR-A01-WORKBOARD.md), [A01 인수](AR-A01-HANDOFF.md) | 단일 P01 정본·명령당 CAS 1회·cmdId receipt·stale tab 차단·takeover·pending settlement·백업 코드·부팅 맞추기 완료. 실제 Chromium 증거 인수; Galaxy 및 제품 동등성은 S9 |
| U01 | 부분 + 변경 필요 | main.js:show/open*/applySettings 및 실제 touch/skill/pause; index.html/view.js | A01 projection/command 전환, 화면 흐름/튜토리얼/시연/뒤로가기/입력 중복 방지, 실제 모바일 |
| U02 | 부분 + 변경 필요 | battle/campaign-view.js/telegraph-view.js/projection.js, render.js, *view.js, townworld.js/townscene.js | 신규 BR cue·경고 표시 인수, 마을/장면/시설/효과·카피 정합, 승인 ART-DELIVERY만 연결, fallback/모바일 성능. 전수 원화 재조사 금지 |
| U03 | 기존 기능 있음 / 통합 필요 | audio.js/music.js/main.js:applySettings | 설정 owner와 명령 연결, 음향/진동/저사양/hold 제어; UI 시간/설정이 판정 변경하지 않음 |
| P03 | 기존 기능 있음 / 통합 필요 | sw.js/patch.js/index.html/manifest.webmanifest | AR 상세 P03 누락된 작업판 행 복원. 새 모듈 SW 등록·offline/cache/version, 버전 3곳. U/A 최종 연결과 같은 세션 또는 해당 owner 수행 |
| AR-EQ | 미실행, 기존 증거 부분 인수 | AR-FEATURE-EVIDENCE, #280 oracle, E08 결과, CD-DIFF-LEDGER | 247 ID 전수 추적, 승인 변경과 동일 기능 분리, 실기/통합 검증 및 P0/P1 닫기 |
| CD-BAL | 정상 이관 | CD-PROVISIONAL 및 E06/E08 이관 | 구조와 실제 콘텐츠 통합 후 별도 승인/실측. 기존 전투 기술 최적화 재개 금지 |

## 2. 세션 계획 (권장 실행 묶음)

구조 우선, 기계적으로 패키지당 PR을 만들지 않는다. 아래 S는 운영 묶음이지 신규 설계 ID가 아니다. PLAN에 있는 착수/승인 상태와 최신 파일 소유권 우선.

| 순서 | 세션 / 범위 | 선행 / 병렬 및 머지 제약 |
|---|---|---|
| S1 완료 #348 | G01+G03: 기존 생성·직접 방어 계약 정리 | E08. 공유 projectCampaignStage와 core 생성부 때문에 한 세션 권장. G02의 공용 호출을 깨지 말고 façade 유지 |
| S2 다음 착수 | G02: 무한모드 잔여 정책/ledger 및 FUT 결정 | E08. S1과 독립 파일 설계/시험 가능, 단 core/main 공용 쓰기·공유 생성 추출은 S1 머지 후. 사용자가 승인한 기존 효과 유지, FUT 실질 변경은 결정 요청 |
| S3 | M01+M03: 진행/정산·방어경제 | S1/G02 result contract, M02/M04. 기존 main/defense의 정산과 receipt 공유라 통합 세션; 신규 owner 모듈 중심, UI 직접 수정 최소 |
| S4 | M05 마을·서비스 | M02/M04/M03 query 및 M01 event 확정. S3가 계약을 먼저 내면 독립 owner 작업 가능, village.js 변경은 N과 직렬 |
| S5 | N01~03 장면·인연·알림 | C01/M01/M02/M05 facts/event. 원고 공급과 병렬 가능, M05와 village/brstate 공유 변경 직렬. 승인된 기존 기능만 |
| S6 | P02 기록·분석 | G result/M04 event 확정 후 S4/S5와 병렬 가능. playlog/insight 모듈 위주, main 연결은 A01로 이관 |
| S7 | A01 + M02/M04/P01 실제 통합 | S1~6 owner contracts. main/store/save/shared lifecycle 전담, 실제 저장/경제/출격/정산/장면 cmd 통합. 다른 세션은 해당 공유 파일 변경 금지 |
| S8 | U01~03 + P03 (#366 후보) | [통합 인수](AR-U01-U03-P03-HANDOFF.md). A01 계약과 승인 ART-DELIVERY. 필요시 U02 아트 binding/표현과 U01/U03 화면·설정 분리, main/index/sw 충돌은 단일 통합 owner. P03 최종 cache 검증 |
| S9 | AR-EQ (#366 Draft/HOLD) | [247행 추적](AR-EQ-TRACE.tsv) · [증거/잔여](AR-EQ-RESULTS.md). 전 모듈 연결 뒤 247 ID 검증 및 기존 oracle/승인 변경, 실제 모바일·저장/경제·실기 경계. 최종 독립 검증 1회 원칙 |
| S10 | ST-03R → ST-04/06 → BR10 → CD-BAL → BR11 | TO-BE 재매핑, 잉여/부족·승인 신 콘텐츠/서사/아트 실제 통합, 그 후 밸런싱 및 출시. 기존 승인/ S-DONE/A-DONE/G1/G2 게이트 유지 |

병렬 효율: S1/S2의 전체 구현을 무조건 동시 시작하지 않는다. main/core는 단일 소유 세션, 소유 신규 모듈/시험만 병렬. P02는 결과/이벤트 계약이 고정된 시점에 조기 병렬. 서사·아트 제작은 기존 총괄 독립, U02/BR10 연결 시 납품 gate만 사용. 각 PR의 patch/sw/RULES는 통합 직전 동기화. 총괄만 공통 PLAN 작업판 정리. 기존 미결 PR은 참조/보류이며 재활성화하지 않는다.

## 3. 명시 이관 / 의사결정

- G02-FUT-REVIVE / G02-FUT-RESONATOR: [E06 T 결과의 미래 할 일](../../combat-design/CD-E06-T-RESULT.md#미래-할-일--ar-i-g02-무한모드-설계-착수-시-필수-인수) 필수 인수. 불굴/마지막 응급/응급 수혈 기준과 명부, 공명기 원천 증폭의 역할을 실제 빌드 가치 관점에서 결정. 진격 북/폭약 배낭/사다리(ENDLESS_DEFERRED_RELICS) 권리와 공급 제외 사유 보존; 임의 복원/삭제하지 않음. 새 공통 규칙은 필수 연결 결함 아닌 경우 별도 사용자 승인.
- [FOE-BOARD §5/5.2](../FOE-BOARD.md#5-미결-콘텐츠-인계--신규-기능배치중간보스): 12행 컴파일 등록/재사용과 실제 배치·납품 분리. bfoe:officer/mycelium 및 6 중간보스 후보, 기존 healer/cannon/mole/thief. G 세션은 관련 후보에 배치/보류·근거·다음 owner 기록, SCENARIO/FOE 변경은 해당 소유자 협업. 승인 없는 레벨 배치 금지.
- A01: P01 identity에 버전 변경 시 낡은 탭 쓰기 거절·reload; M02 소환 CAS 및 cmdId replay, S04 raid 종료 전용 journal과 campaign/endless active 분리, S05/S06 내구 checkpoint 및 출격 비용. 현행 보호와 repository 보호를 이중 정본으로 두지 않음.
- AR-EQ/BR11: Galaxy 실기, 실제 BFCache/OS 강제 종료/물리 용량, 전체 GUI, 전체 기능 동등성은 E08의 브라우저/대표 실행으로 합격 처리하지 않음. 양쪽 durable write 실패 후 강제 종료의 본질적 한계 명시.
- K01 P2-04 U02 clamp, N01 chronicle hash 독자 의미, P01/M02 P2 및 기존 PLAN §0.2 이관은 해당 owner에서 확인. 승인된 DIF 및 provisional 수치는 CD-BAL에 보존.
- 사용자 실질 결정만 질문. 이번 계획은 G 실행 방식/게임성의 새로운 변경을 승인하지 않음. 모든 신규 구현은 개별 착수 지시를 따름.

## 4. 첫 개발 세션 전달 프롬프트 — S1 (AR-I-G01/G03)

```text
숫자부대 돌격 — AR-I-G01/G03 캠페인·직접 방어 모드 잔여 구현

너는 Ssuuks/Webpages의 게임 모드 구현 담당자다.
AR 재개 계획 PR의 머지된 main에서 시작. AGENTS.md, squad/PLAN.md §0,
AR-RESUME-WORKBOARD.md §1 G01/G03·§2~3, CD-AR-HANDOFF.md,
AR-ARCHITECTURE.md G01/G03 및 AR-FEATURE-OWNERSHIP 해당 ID를 읽는다.
기준 전투 #343 merge 2b172c1, v2.102.1, BR rules 10/L2 rules 11.
최신 main과 열린 PR 확인. 기존 E01~08 연구/구현/전수 검증 금지.
한 PR, branch chat/engine-ar-g01-g03. G02 전체, 영구 정산, UX 재개발 제외.

1. 제품에 이미 연결된 다음 모듈을 그대로 인수한다.
- battle/campaign-session.js: projectCampaignStage/createCampaignSession/restoreCampaignSession/campaignSettlementFacts
- battle/campaign-view.js: syncCampaignView, main.js: campaignScreen/startAttract/prepareRun
- battle/raid-session.js: createRaidSession, main.js:startRaid
- core.js의 기존 레벨/회차/학습 및 buildRaid/newRaid/raidPlan/raidRow, caltable/cyctable/raidtable
- defense.js:applyRaidSettlement, save.js raid journal은 현재 보존.
- G02 endless-product와 raid-session도 projectCampaignStage 공유. 공용 API 호환 유지.

2. 목표 모드 소유권에 남은 생성/선택/입장 정책을 정리.
기존 레벨·회차·학습/순찰·시연·보스 등급·fallback 및 방어 시간표·전선·8시설을 보존.
BR/L2의 실행/표적/충돌/수치 재설계 금지. 모드 생성과 BR 실행을 구분하되
이미 있는 adapter를 다시 만들지 말고 필요 최소 추출/명시 포트로 정리.
신규 파일이 꼭 필요할 때만 생성, 중복 정본 제거 및 SW SHELL 등록.
M02 projectLoadout과 기존 launch projection 사이 실제 소비 누락을 확인하고
G01/G03 입력 계약을 확정하되 영구 성장/호출 및 P01 연결은 A01로 명시 이관.

3. M01/M03/A01에 전달할 result 계약.
campaignSettlementFacts 및 BR terminal result에서 현재 지급 사실/등급/학습 입력을
안정적으로 읽고, 직접/복구 시설 파손 ledger와 공병 run-only 구분.
모드가 영구 저장/보상 계산을 직접 소유하지 않도록 다음 owner용 계약을 명시.
S04 journal/receipt 및 직접 방어 일반 이어하기 금지 유지.
새 정산 엔진이나 임시 지급 경로 만들지 않는다.

4. FOE-BOARD §5/5.2의 관련 후보를 확인하고 배치/보류 사유와 담당·다음 게이트 기록.
이미 컴파일된 후보를 신규 등록하거나 미승인 배치를 확정하지 않는다.
SCENARIO/아트 owner와 충돌 시 총괄에 이관.

5. 인수 증거: #261 Runner 관련 계약/시험만, #280 고정 oracle,
#130/#145/#146 D8/시설/파손/복구 증거, #289 loadout 인수 문서.
구 PR 전체 머지 금지. E08 대표 실행/저장/성능 결과는 변화 없는 범위에서 재사용.
AR-FEATURE-OWNERSHIP G01/G03 ID와 상세 Work packages에서 요구를 먼저 추출한다.
- L1~60 생성/배치/등급·learned/attempt/cycle/fallback 및 시연 진입 정상·경계.
- D8 36행 생성/전선·시설 8종·ledger 및 공병/침식 경계; 승인 CD 차이와 legacy 구분.
- 실제 신규 모드 실행/정상 결과 1회씩, checkpoint JSON 복원(캠페인), 방어 일반 재개 금지.
- 기존 G02 공유 생성 회귀, BR rules/catalog 및 runtime의 비변경 확인.
- node --test squad/tests/ar-*/unit.mjs; 관련 기존 테스트/비교 스크립트 선별.
변경으로 영향받은 저장/정산/성능만 추가 검증. 미실행 PASS 금지.
PR에 요구 ID→파일/심벌→명령/실제 증거→판정, 남은 owner·게이트,
변경 사항/검증/요청/직접 확인 기록. G01/G03 인수 문서 한 장으로 작성.
PLAN 자기 행만 갱신. P0/P1 해결, P2 이관, 30→80. 독립 검토 후 사용자만 머지.
실질적인 게임성 변경만 의사결정 요청. 완료 후 G02 담당에게 공용 계약을 전달.
```

## 4.1 S1 종료 및 S2 실행 프롬프트 (2026-12-13)

#348 merged `c8fe8e7fed45791e384075fcf1ce944b64d9b903`, v2.103.0. 검증된 제품 HEAD `834b4990051938f937c7aec44304580d054af97d`, CI 457/457, 독립 GO P0/P1/P2=0. 기존 증거 인수, 본 총괄 PR에서 재실행하지 않음. [S1 인수](AR-G01-G03-HANDOFF.md)가 모드 입력·terminal 결과·시설 ledger 및 후속 책임 정본. §1의 S1 초기 잔여 설명은 착수 당시 기준이며 완료 범위는 S1 인수 문서를 우선한다.

```text
# 숫자부대 돌격 — AR-I-G02 무한모드 구현 (S2)

너는 Ssuuks/Webpages의 무한모드 전담 개발자다.
#348 머지 완료, 기준 main c8fe8e7, v2.103.0, BR rules 10/L2 rules 11.
최신 main 및 열린 PR 확인. AGENTS.md, squad/PLAN.md §0,
AR-RESUME-WORKBOARD §1 G02·§3·§4.1, AR-G01-G03-HANDOFF의 G02 인수,
CD-AR-HANDOFF G02, AR-ARCHITECTURE/AR-FEATURE-OWNERSHIP G02 해당 범위,
CD-E06-T-RESULT의 G02-FUT-REVIVE/RESONATOR 절만 인수.
한 PR(chat/engine-ar-g02). 기존 전투 엔진/캠페인/방어전의 재설계 금지.

1. 이미 제품에 연결된 battle/endless-{session,product,ledger,loadout}.js,
makeEndlessProduct/createEndlessSession/recordEndlessBoss/planEndlessLoadout,
core.buildSegment/newEndless/finishEndlessModePolicy/applyEndlessCratePolicy,
main.prepareEndless/choosePick/rerollPick/settleEndless 인수.
S1 mode/campaign.js 및 mode/defense.js의 공용 생성 façade,
projectCampaignStage, core.buildSegment/planChunks 계약 보존.
구간 생성·카드/유물·변이·offer/reroll·보급 정책의 남은 모드 소유권만 정리.
기존 BR 실행·RNG·등록 카탈로그 효과 및 실제 출격/복구/정산 보호를 재사용.

2. FUT-REVIVE/FUT-RESONATOR 필수 검토:
불굴/마지막 응급/응급 수혈의 기준 병력·명부·재설정·동시 조건,
공명기의 시너지/원천별 강화 역할을 비교한다.
현재 동작과 대안 및 실질 게임성 영향, 권고안을 사용자에게 전달하고
사용자 결정 없는 신규 효과/수치 변경은 보류한다.
진격 북·폭약 배낭·사다리의 보류 이유 및 기존 소유/해금 권리 유지.
승인된 변경도 기존 규칙 조합을 우선하고 엔진 확장 필요 시 별도 승인.
최종 밸런싱은 CD-BAL로 이관. 미결 게임성 검토를 구조 재편 전체의 반복으로 만들지 않는다.

3. M01/M03/A01/P02 인수용 terminal result/ledger 계약 확정:
논리적 구간과 arena epoch 구분, 보스 reward roll은 처치 시 1회,
offer ID/후보·reroll·choose 및 supply stamp는 checkpoint와 함께,
승리/패배/포기 시 영구 보상은 기존 종료 단일 정산 보존.
출격 비용·무료권·최신 권리와 S05/S06 보호 유지.
영구 지급 모듈은 S3/A01 책임. G02는 결과·판내 원장 정본만 소유.
M02 snapshot 소비 포트는 S1 방식 재사용하고 영구 상태 연결 A01로 이관.
FOE-BOARD §5.3 관련 배치/보류/다음 owner 기록, 미승인 등장 확정 금지.

4. #262 loss/aborted 보상 결정 및 기존 증거, #280 고정 oracle,
E07/E08 실제 원정 실행과 저장/경쟁 탭 증거, #348 공용 생성 계약 재사용.
AR-FEATURE-OWNERSHIP G02 요구를 먼저 추출.
다중 시드 생성, 구간/카드/유물/변이 및 보스 보상 결정론, pause/restore,
offer stale/중복 선택·reroll·같은 구간 공급 재시도, arena 재진입,
loss/aborted 및 이전 보상 원장 보존, 기존 캠페인/방어 생성 회귀.
변경 영향에 따른 실제 제품/저장 시험 및 node --test squad/tests/ar-*/unit.mjs.
정확한 HEAD의 요구→구현→증거→판정과 이관 기록.
P0/P1 해결, P2 이관, 30→80. 독립 검토 후 사용자 머지.
완료 시 AR-G02-HANDOFF에 S3/P02/A01 결과 계약·미결·검증을 기록한다.
```

## 4.2 고급 모델 투입 알림 게이트 (사용자 요청)

총괄은 다음 두 시점에 일반적인 다음 세션 프롬프트와 구분하여 사용자에게 고급 모델 투입을 명시적으로 안내한다. 자동 모델 전환 또는 외부 서비스 호출을 가정하지 않는다.
- **S7 착수 전:** A01 구현을 고급 모델로 이관할지 안내. 검증 2회 방식을 택하면 일반 구현 뒤 S7 정확 HEAD의 독립 교차검증을 머지 전에 안내한다. 상태 소유권, 단일 writer, P01/CAS/epoch, 일반 cmdId와 run receipt, 경제/복구/동시 탭 중심.
- **S9 종료 직전:** AR-EQ 247 ID 및 통합 결과의 외부 Claude 또는 고급 모델 독립 교차검증 안내. S7에서 검증한 구조를 무조건 재검증하지 않고 실제 기능 누락/승인 변경/제품 통합에 집중한다.
- S1~S6 및 S8은 기존 경량 CI와 범위별 독립 검토를 적용. 실제 신규 P0/P1 또는 예외적인 고위험 결정만 별도 상향 요청. 고급 모델 사용 방식/외부 실행은 해당 시점 사용자 선택에 따른다.

## 5. 종료 체크

이번 총괄 문서 PR은 E08 행정 종료/작업판/인수 프롬프트만 수정한다. 제품 코드·버전·승인 콘텐츠·실행 테스트 기대값 변경 없음. 실제 잔여 패키지의 정확한 기능별 동등성은 담당 PR 및 AR-EQ에서 확인한다. 문서의 상태/링크/경로와 main 관계를 확인하고 사용자만 머지한다.
