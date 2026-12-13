# AR-N01/N02/N03 — S5 인수 계약 (후보)

기준 main 0343c4aa7601970e9d01803b967200406e730d49 / #355 / v2.105.0. S6 P02 #356 병렬, 공유 저장과 전투 및 원고 변경 없음. 독립 검증 및 최종 CI 전 HOLD.

## 1. 상태 소유권 및 API

| 소유자 | 상태 | API |
|---|---|---|
| N01 | scene.seen, queue, history; active scene checkpoint 후보 | createScene, sceneQuery, reduceScene |
| N02 | relationship.members (mate: stable ID, p/s/t/q), campDay | createRelationship, relationshipQuery, relationshipLines, relationshipEpisode, bondProjection, reduceRelationship |
| N03 | acquisitions, news/newsIds/newsSerial, results, projectedReceipts | createNotice, noticeQuery, reduceNotice |
| M01 | 진행, 별, 주민 roll, 엔딩 정산 | 기존 계약 유지 |
| M02/M03/M05 | 로스터/편성, 방어/경보, 마을/일수/의뢰/파견 | 기존 계약 유지 |
| A01/P01 | 명령 접수, active, 저장 CAS, 명령/정산 receipt, 재시도 | 단일 영구 commit |

narrative-context.js는 기존 정책 호출에 필요한 분리된 owner snapshot의 복사본을 만든다. ctx={progress,roster,defense,village,relationship,scene,active,wallet,receipt,internal}. wallet.balance는 실제 M04 읽기 포트를 제공해야 한다(꾸미기/신호 포함); 조회는 owner state를 변경하지 않는다. receipt/internal은 UI에서 받지 않고 A01이 설정한다. 결과 ok:true 후보는 깊은 복사 및 freeze; reject는 원본 불변.

## 2. N01

enqueue-scenes 내부 명령: where first/card(cycle,L)/after/ending(cycle)/event(event). 기존 dueScenes 순서 보존, C01 priority 순서 추가. reconcile-scenes 내부 명령으로 오래된 큐를 정리한 뒤 commit; stale omit/defer/recall 정책, 실패 명령에서 정리 상태까지 몰래 저장하지 않는다. P1 보완: runnable(ready/recall)과 deferred를 안정 순서로 분리한다. sceneQuery.queue.status 및 nextId로 실행 대상을 선택하며 queue.length를 복귀/재생 가능 여부로 사용하지 않는다. start-scene은 첫 runnable만 허용, deferred 대상은 LOCKED. 보류 항목은 원래 trigger/identity를 보존하되 foreground continuation은 runnable에만 연결한다. 마지막 runnable 완료 또는 모두 보류/생략된 reconcile에서 continuation을 한 번 반환하고 보류 항목의 route를 제거한다. 보류 항목만 남으면 새로운 trigger 및 재열람을 허용하며, 재활성화 시 이미 반환된 route를 되살리지 않는다. 다른 foreground route가 충돌하면 CONTINUATION_PENDING으로 원본을 보존하므로 A01은 기존 reconcile/continuation을 먼저 확정한다. 기존 active/실행 중인 다른 foreground batch는 여전히 보호한다. start-scene/replay-scene: id, A01 발급 sessionId. advance-scene/choose-scene(option)/skip-scene/complete-scene: id, sessionId, cursor 일치 필수. 선택 효과는 N02 scene-points 계획으로만 반환. 미응답 선택 앞 skip 정지. 이후 장면은 중복 없이 queue에 추가. 기존 장면은 최초 표시 시 seen, 선언적 장면은 완료 시 seen, 재열람은 seen/선택/보상 변경 없음. 기존 기록된 선택은 그대로 따라가며 재선택 금지. active checkpoint에 cursor, choices, frames, followups, continuation 포함; A01은 active 소유권 및 같은 revision 검증. 마지막 줄에서 advance 후 complete 호출. 첫 회상 완료 후 hub, 엔딩 큐 종료 후 ending-ack continuation으로 M01 planEnding 실행; N01은 엔딩 선물 지급 금지. firstSortie 조회는 M05 advance-day 전 실행. M01이 roll을 기록하고 N01은 rollList/gravesListed/lastLine/tapeNoisy를 조회한다.

C01 narrativeContracts 등록은 BR10에서 기존 registry에 합성; narrative-scene 조건/우선순위/frame/선택지/후속/late 정책의 공통 실행만 제공. 미등록 fact/metric은 fail closed, max-cleared-level=maxL-1. 기존 SCENES와 승인 대사 원본 수정 없음. 신규 콘텐츠 공급/화면은 BR10/U02. #265 기존 TS 전체 머지 없이 세션의 skip/선택/재열람/실패 불변/continuation 원칙 인수.

## 3. N02

M05 내부 명령 init-camp, village-day(runId,day), sortie-completed(runId,mode,lead,supports), quest-completed(runId,lead,level), defense-completed(runId,lead), sync-relationship. lead/supports는 안정 ID, 출격 lead null 허용. quest는 완료 상태가 반영된 M05 후보 확인 후 실행. init-camp는 기존 해금 정책, village-day는 기존 일수 읽기 및 검증만. tap-plaza(id,day), answer-camp(id,day,index,choice)는 표시한 날짜/대상/회차로 stale 거절. scene-points(id,points) 내부 전용. syncBond는 기존 단계/조건 및 VillageNotice 생성; M05에는 bondProjection(legacy id → p/s/t/q)만 제공. 대화 후 M05 after-talk 계획. 전투 승리/공동 대사 및 일상 대사 기존 함수 재사용. 모닥불 날짜는 N02 단독 소유; legacy town.camp는 읽기 어댑터의 임시 필드.

## 4. N03

project-events 내부 명령: receiptId, events=[{owner,event,reason?,meta?}]. A01에서 한 admitted transaction의 순서 그대로 수집, 각 항목 identity=(receiptId,event index). M02 MemberAcquired/FirstSignal, M01 RunEnded/RunAbandoned/FirstEndingGift, M03 DefenseResolved/DefenseTerminal, M05/N02 VillageNotice를 소비. 기존 news FIFO 16 및 별도 result FIFO 16, 획득은 보유자당 한 번, receipt batch 중복 방지. N03 projectedReceipts는 표시용 dedup이며 경제 정산 권위가 아니다. ack-acquisition(token,chooseLead?) 및 ack-settlement(token,presented) 분리; 명시 선택만 M02 set-lead 계획, 정착 확인은 실제 actor focus 성공 및 현재 조건 확인 필수. ack-news(token,action) exact head/route, ack-result(token), ack-defense-news(expected JSON) M03 take-news 계획. 경보/방어 news 원본은 M03. 알림에서 M04 지급 명령 생성 금지. #173/#174의 focus/경보/중복/현재 조건 확인 계약 재사용; UI 적용 증거로 오인하지 않는다.

## 5. A01 적용 순서

1. lineage/epoch/revision, command ID, active/session, receipt 검사; 이미 확정한 명령은 원 receipt 반환. 사용자 입력을 내부 owner 명령으로 위조할 수 없게 한다.
2. M01/M02/M03/M05 정산 계획과 N01/N02 후보를 순서대로 작업 복사본에 합성. M05가 반환한 N02 step에는 앞선 M05 후보 상태 전달. 각 내부 step은 top-level cmdId+index 또는 runId+type으로 구별. N01 choice 및 N02 점수, M05 대화 후속, M02 편성은 같은 transaction에서 성공/실패한다.
3. 모든 owner event를 순서대로 모아 N03 project-events 후보 합성. 동일 batch 전체를 한 번만 호출. N03 알림 receipt 및 owner state/active/P01 receipt를 같은 CAS에 commit. 실패/충돌이면 아무 후보도 공개하지 않음. 재시도 시 이미 확정된 scene choice/인연 증가/보상 재실행 금지.
4. commit 성공 뒤 query/event 공개. P02 #356의 기록은 post-commit에 별도 호출하며 N03과 경제 정산 중복 소유 금지. continuation 실행도 A01 admitted 명령과 receipt로 처리; 엔딩 정산은 M01, N01이 지급하지 않음. resume은 저장된 active 및 선택을 복원하고 새로운 session ID로 중복 시작하지 않는다.
5. 실제 저장, 화면, actor focus/route 성공, active admission/cancel 및 전체 product oracle 검증은 A01/AR-EQ 책임. N03 dedup 기록의 장기 압축은 P01에서 재생 가능한 receipt가 없음을 증명한 뒤에만 검토.

## 6. 요구사항 추적 (16/16 배정)

| ID | 기존 근거 | 후보/시험 |
|---|---|---|
| F26-01 | chronicle.dueScenes, story.SCENES | queue/priority/조건/순서 |
| F26-02 | firstSortie, beginFirstSortie, recallDue | 첫 출격/회상 hub |
| F26-03 | isSeen, markSeen, storyview | 최초/재열람/선택/실패 |
| F26-04 | TAPES, tapeNoisy | 녹음 noise 조회 |
| F26-05 | SCENES, main.openEnding | ending-ack; M01 정산 |
| F26-06 | recordRoll, rollList, gravesOf | M01 roll + N01 명부/묘비 |
| F27-01 | addBond, bondLv, syncBond | 점수/단계/읽기 projection |
| F27-02 | sortieBond, raidBond | 출격/의뢰/방어/receipt |
| F27-03 | plazaInfo, tapPlaza | 날짜/방문 조회/중복 |
| F27-04 | campInfo, answerCamp | 해금/주기/오답/stale |
| F27-05 | pairLine | 공동 대사 조건 |
| F27-06 | winLine, shoutOf | 단계별 대사 |
| F28-01 | recordAcquisition, acquisitionCards | 획득/확정 event |
| F28-02 | acknowledgeAcquisition, confirmSettlement | 명시 편성/정착 확인 |
| F28-03 | appendNews, newsHead, acknowledgeNews | FIFO/중복/확인 |
| F28-04 | newsAction, alarmAction | 정확 대상/이동/경보 조회 |

시험: squad/tests/ar-n01-n03/unit.mjs, node --experimental-default-type=module --test squad/tests/ar-n01-n03/unit.mjs. #280 고정 oracle c8e037a9b3da520f09ee154a573154ffab7cd5df와 비교하여 chronicle.js/bond.js/brstate.js/br.js blob 동일 확인; story.js 차이는 #355 의뢰 문구 구간. 이는 정적 근거이며 oracle 직접 실행 PASS가 아니다. 신규 후보를 기존 함수와 비교하는 단위 테스트와 독립 검증을 구별한다. 로컬 checkout DNS 제한으로 로컬 Node 실행 미확인. 최신 CI 및 독립 검증 전 Draft/HOLD. P0/P1 발견 시 수정; P2만 이관. S6 병렬 반영 후 main/공유 SW 등록/버전 및 최종 CI 재정합화 필요. 원고, 화면, 전투 엔진, 실제 영구 저장, P02 변경 없음.

## 7. S6 머지 후 정합
#356 merged main `23e6e3fc5fee6499a461d2480d8f05f08caa6e3d`. S5 후보 기존 HEAD `bd2b506220e9bde2a2ffad0c4bc0839cb43bde27` 경량 CI 495/495 성공(새 HEAD 증거와 구별). S6 telemetry.js를 SW SHELL에 등록, PLAN #356 완료, 버전 2.106.0 3곳 동기화. 실제 제품 연결·독립 검증 및 새 HEAD CI 전 HOLD. S6의 로그·경제 기록은 수정하지 않는다.

## 8. 독립검증 P1 보완
8c494606의 독립검증: deferred A가 runnable B, 신규 trigger 및 hub 복귀를 막는 문제(P1). 위 queue/continuation 계약으로 수정. 회귀 시험은 A→B→hub→신규 event→A 재활성화, 직접 start 및 all-deferred reconcile, 다른 continuation 충돌과 불변을 포함한다. 재검증 전 HOLD. A01은 commit된 nextId와 continuation만 사용하며 반환된 route의 실행/receipt를 단일 CAS 계약으로 유지한다.
