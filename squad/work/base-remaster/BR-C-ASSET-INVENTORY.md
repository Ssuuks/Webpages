# BR-C — 개발 자산 인벤토리 및 이식 계약 (C00 선행)

기준 main `fa8268b35577bc80f5b61aa62bfe13baa26eb003`. 신규 제품 개발, 구 제품의 하위호환/마이그레이션 없음. [요구사항](BR-C-REQUIREMENTS.md)과 [목표 설계](BR-C-IMPLEMENTATION.md)가 우선한다. 이 표는 기존 파일/함수 및 일부 테스트 본문을 조사한 이식 후보 평가이며 코드 이식 완료나 전수 의존성 감사가 아니다. 경로는 squad/ 기준, 줄 번호는 고정 SHA의 참고 위치. 승인된 정책과 충돌하는 기존 수치/해금은 이식하지 않는다.

## 1. 이식 인벤토리

P=계산/데이터/표시 자산 선별 이식; R=새 계약으로 재설계하고 기존 동작 참고; X=신규 제품에 포함하지 않음; H=승인·정밀 검사 후 판단. 각 행의 이식 결과는 신규 인터페이스로 테스트하며 과거 ID/해시/구 저장을 맞추지 않는다.

| ID | 자산/원본 경로 | 판단 | 이식 단위와 제약 | 신규 검증 |
|---|---|---|---|---|
| A01 | assets/core.js:112 touches, 129/136 moveTime, 146 fairWarn, 246 hash,255 rand,293 applyOp | P | 접촉/이동/게이트·공정 예고 및 시드 RNG. 현재 applyOp는 add/unit/mul/나눗셈 fallback; 신규 명시적 op 검증 및 승인된 뺄셈/올림/상하한. 미지 op·0 제수 거부 | 경계값/난수 재현/동시 세션 독립 |
| A02 | core.js:4045 step 및 내부 이동/충돌/공격/적 AI | P/R | 기존 step 통째 이식 금지. 틱·이동/충돌/투사체/피해/보스 상태 단위 추출. 모드 조건과 전역 mutable 값 제거 | 매 틱 입력 재현, 유효 숫자, 독립 세션, 자연 승패 |
| A03 | core.js:1737 buildLevel,450 expectAt; caltable.js,cyctable.js | H | 기존 절차 생성·정량 보정은 출발점. 전역 L/회차 60/장10, 기존 시드 테이블에 종속 금지. 새 스테이지 catalog/적 예산·난이도 확정 후 재보정 | 월드별 길이, 공정 예고, 실제 완주/난이도 |
| A04 | core.js:1930 buildSegment,2207 newEndless; roster.js BUILD,RELICS,COMBOS | P/R | 무한 성장·카드·유물·구간/보스·시너지. 레거시 무한모드와 최신 빌드 중 승인 목표만 선택. 빌드 강화 정책을 신규 mode rule로 | 구간 전이/정지 선택/이어가기/성장 상한 및 메모리 |
| A05 | core.js:3285 raidRow,3295 raidMix,3301 raidPlan,3504 newRaid; raidtable.js | P/R | D8 고정 방어선·웨이브·보스·타임아웃/난이도, legacy 이동형 raid 제외 | 수비대 기준 36셀(현행 재현 표본), 자연 종료, 방어선·시설 효과 |
| A06 | facilities.js:2 FACILITY_IDS,6 FACILITY_TRIAL,14 initRaidFacilities,26 absorbFacilityContact,30 recordFacilityLoss,37 stepRaidFacilities | P/R | 8시설 스펙·공격/지원·피해·분배 ledger. 전체 sim 객체 직접 접근을 새 facility state/target API로 교체. L30/45 구 해금은 제외, 승인 C2 규칙 | 시설8×Lv1~3, 피해·회복 중복0, 판별 파손·다음 판 복구 |
| A07 | defense.js:168 autoCalc,210 applyLoss,243 autoDefend,272 hireDefend,291 syncDefense; guard.js:86 raidDue,95 claimDirectRaidSettlement,253 winRaid,288 loseRaid,317 formGuard | P/R | 자동/위임 확률·비용/손실·병과·보상·재시도 정책 이식. 직접 영구 상태 변경/Math.random 기본값 제거. 공통 정산으로 연결 | 직접/자동/위임 경합, 신규 id/seed, 자원부족 거부, 경보/부상/복구 |
| A08 | roster.js:12 UNITS,63 unitVal,82 HEROES,215 heroVal,251 PETS,355 AMMO,394 fxVal,417 COMBOS,598 BOSS_PAT,785 GUNS,952 MATES,979 CALL | P/H | 병종/총기/탄종/스킬/지원 효과/시너지 수치 및 성장비용. HEROES/PETS/MATES 구 저장 구조는 제외; 신규 actor/kit 정의로 통합. 최종 11인 키트/수치 미승인 HOLD | 스킬별 효과·편성·미소유·탄종 공개, 신규 밸런스 |
| A09 | core.js:7443 starsFor,7452 coinsFor; mates.js:11 campaignParts,138 resPct,153 runSig,161 grantBoss | P/R | 별·코인·부품·신호·지원 효과의 승인 산식만 정산 정책으로 추출. 첫 클리어/반복·대왕/회차 구분은 새 catalog | 실제 승패/별·보상, 재정산/중복 0 |
| A10 | mates.js:56 callOnce,68 callMany,81 givePick,92 buyPack; roster.js CALL; lab.js,send.js,quest.js,deco.js | P/R | 호출/성장/연구/파견/장식/상점의 승인 경제 규칙·비용만 이식. 신규 inventory command 및 서비스 자격. 펫 알/조각이 목표에 없으면 폐기 | 원자적 지출·획득, hidden 우회0, 시간/확률 주입 |
| A11 | bond.js:14 BOND,47 addBond,55 lineOpen,78 sortieBond,138 campInfo,148 answerCamp; br.js:52 storyGuard,67 bondEpisode | P/R | 인연 점수/순서·모닥불 답변/보상과 발생 조건 사례. 새 공통 scene scheduler와 relationship owner, 기존 q/s/t 저장 제외 | 순번/답변 1회, 현장/경보/선택 가드, read-only replay |
| A12 | chronicle.js,story.js,storyview.js; brstate.js,village.js | R/X | 대사/UX 동작 사례만 참고. 최신 MD 정본에서 runtime 생성; 구 SCENES/tape/firstSortie/seen/획득 alias/뉴스 저장 보정은 새 코드에 포함하지 않음 | sceneId 원본 추적, 읽기/스킵/사건 분리, 프롤로그 |
| A13 | town.js, townworld.js:360 graphOf,370 route,443 bakeGround,616 layoutTownDecor,662 createTownWorld; townscene.js,townart.js,settlementart.js | P/R | 마을 지형·그래프/동선·외형·소품·캐시 이식. 기존 등장·capStage·잠금과 표시가 결합된 부분은 새 query로 | 길찾기/시설·NPC 실제 접근/부재, 외형/성장 독립 |
| A14 | render.js:128 pickBuffer,334 composeSquad,517 formArrange,615 formationPlan,638 createRenderer; view.js; assets/pix/* | P/R | 투영, 병력 시각화/애니메이션, 래스터·아틀라스·캐시·보스/병과/아이콘/시설 시트. render.js 전체의 구 sim/roster 의존 복사 금지. frame projection 소비 | 읽기 전용 렌더, 그림-충돌 일치, 저사양 프레임/메모리 |
| A15 | pix/atlas.js:412 directBossRaster,429 sourceRaster,464 combatIconRaster,498 createAtlas,741 createBiomeCache; pix/boss-direct.js,bosses.js,art.js,ground.js,heroines.js,townprops.js | P | 시트 및 생성 이미지/팔레트/프레임 재사용. 신규 asset registry로 참조; 기존 JS inline raster의 추출 비용 대비 그대로 독립 모듈 사용 평가 | 시트 유효성, 모든 참조 실물, 누락 fallback, 사이즈/로드 예산 |
| A16 | audio.js:123 sfx; music.js:49 SONGS,214 tuneOf,225 createMusic | P | 기존 작곡/신스/효과음 코드, 오디오 unlock 및 중단/재개 기능. 화면/전투 RNG와 격리 | 자동재생 제한·무음·재개·중복 오디오 |
| A17 | index.html,settlement.css,*view.js,assets/fonts,icons,manifest.webmanifest,sw.js | P/R | UI 구성/스타일/터치·접근성·폰트/아이콘 참고; 신규 shell/DOM 계약. 새 배포 캐시/경로·PWA id 충돌 검증 | 터치/리사이즈/오프라인·구 앱 캐시 격리 |
| A18 | art-concepts/br-character/manifest.json, ART-DIRECTOR-BOARD.md, ART-GALLERY.md, 하위 캐릭터 폴더; art-src/ | H/P | 실제 파일 목록 및 manifest 존재 확인. 채택/라이선스/원본/리워크·공개 기준은 아트 총괄 확인. 현재 manifest 모든 항목/실물 검증하지 않음 | 승인 상태, 실제 해시·crop·표정·공개·대체 |
| A19 | store.js:10 SAVE_V,167 normalize,387 migrateMates,423 load,438 save; save.js:11 saveRun,59 encodeBackup | X/R | 구 schema/normalize/migrate/ID 보정·구 키와 백업 호환 제외. 저장 오류/체크섬/백업/저장 금지 상황의 방어 패턴만 참고, 신규 저장 구현 | 새 저장/중단/경합/오류, 구 저장 미접근 |
| A20 | main.js:243 settleIfOver,635 settleSideRaid,1536 prepareRun,1938 startEndless,2042 settleEndless,3037 saveRunNow | R | 호출 흐름과 예외/정산 경합만 참고. 신규 app flow, command, commit 인터페이스. 새 제품에서 main.js 전체 import 금지 | 출격/정산/취소/재시도/재접속 수직 통합 |
| A21 | tests/*,tools/benchlib.mjs,tools/dr3-runner.mjs,tools/dr3-config.json,tools/recovery.mjs | P/R | 의미 있는 테스트·자동 봇·측정표·시드 및 성장 pilot 선별 이식, legacy 고정 해시·마이그레이션·파일 문자열 assertion 제외 | §3 및 신규 exact head |

## 1.1 독립 기술검토 인수 (D08)

21개 ID 유지. 우선 이식 A01/A15/A16(3); 선별 추출 A02/A04~A11/A13/A14/A17/A21(13); 신규 작성·참고 A12/A19/A20(3); 정밀 인수 대기 A03/A18(2). 16/21은 재사용 후보 자산군 수이지 코드 복사율 또는 실제 이식 완료율이 아니다. A03은 stage/난이도 재보정 후, A18은 총괄의 채택 manifest/실물 검수 후 인수. 동일 산식과 입력·결과 사례를 보존하되 신규 도메인 계약 및 승인 콘텐츠가 우선한다. 이전 제품의 버전/검증 pin과 최신 소스 버전이 다르면 이식별 실제 source SHA/테스트 증거를 C00에서 고정한다.

## 2. 실제 코드에서 추가 확인한 구조 위험

- core.step(4045)에서 모듈 전역 RCAP을 capFor(s)로 바꾸고 radius(277) 등이 이를 사용한다. 서로 다른 두 세션을 교대로 진행하거나 렌더/조회가 개입할 때 전역 상태 의존 위험. 신규 계산은 context 또는 명시 매개변수; 동일한 A/B 독립 실행 결과와 interleave 결과 비교.
- core.applyOp(293)는 add/unit/mul 이외를 나눗셈으로 처리한다. 이는 기존 데이터 범위에서는 의도된 동작일 수 있다. 새 catalog는 지원 op/피연산자 validation, unknown fail closed; 현재 음수 덧셈 등 표현은 목표 게이트 계약에 맞춰 명시.
- defense.applyLoss/autoDefend(210/243), roster.openEgg(s)(322/339)는 rnd=Math.random 기본 인자, main 일부 보상/seed/runId 경로는 Math.random 사용. 전투 RNG와 영구 경제 RNG를 분리하고, 경제 명령 id/seed는 원자적 transaction 안에서 재시도해도 동일한 결과. 구 알 시스템은 제외 여부 확정.
- facilities.js의 runtime 함수는 s.raid/s.squad/s.foes를 직접 변경하며 callback으로 damage/gain 연계. 효과 자체는 검증 가치 높고 API는 새 모드 상태에 맞춰 추출. 무조건 공통 entity framework로 만들 필요 없음.
- render.js가 core/roster/insight 및 pix 여러 모듈 import. 그대로 복사 시 신규 엔진이 구 상태와 키에 종속. projection 형식 고정 후 렌더 자산 부분 이식.
- guard.js/defense.js가 core/store/town/roster를 import해 진행·경제·전투가 결합되어 있다. 경보/정산·시설/병과 소유와 전투 상태 분리. 기존 코드의 실제 결함률/성능 저하를 입증한 것은 아님.

- 기존 sw.js activate는 squad- 접두사의 다른 캐시를 삭제한다. 신규 앱은 해당 접두사 금지, 별도 IndexedDB 이름/SW scope/manifest identity, V0 SW 미등록. 실제 격리 검증은 Q06.

## 3. 검증 자산 인수 기준

| 원본 | 유지할 검증 의미 | 제외/재작성 |
|---|---|---|
| tests/run.mjs | gate 산식·접촉·결정론·입력 불변/완주 | 레벨 번호가 유일한 배치 key라는 계약, 구 hash 상수 |
| tests/endgame.mjs | 카드 선택 정지·구간 성장·동일 seed·이어하기·상태 크기 | L1~60 SIM11 고정 hash 및 구 펫/호환 |
| tests/raidfront.mjs | D8 고정 방어선, 돌파 피해, 업그레이드와 적예산 독립 | legacy raid control 호환 통과 |
| tests/drfacilities.mjs | 8시설·파손/복구, ledger disjoint, 신규 snapshot replay | normalize 구 save 및 기존 L30/45 lock |
| tests/drgrowth.mjs, tools/dr3-runner.mjs | 초기 상태부터 실제 성장, paired checkpoint, 재시도 회복·투자 비교 | 구 C/L 번호 및 구 저장 형식 |
| tests/recovery.mjs, economy.mjs | 지불 불능 무변경, 자동/직접 경제·부상·경보, stale 중복 | 구 legacy 보정/구 ID/과거 지급권 |
| tests/dr-mobile.mjs | 실제 8×3 화면, 자연 파손/복구, 구매/정산 stale-tab 경쟁 | old DOM ID·구 store fixture |
| tests/art.mjs, sound.mjs, skins.mjs | 시트/프레임/음향·자산 누락 검증 | 구 roster/API/특정 소스 문자열 가정 |
| tests/bots.mjs, tools/benchlib.mjs | 숙련/초보 대리 정책 및 동일 시드 실측, 사람 아님을 명시 | 봇이 거대 core의 전체 상태를 직접 참조하는 구조 |
| tests/story.mjs,bond.mjs,mates.mjs,town-flow.mjs | 사건 순서·인연·현장·소유·마을 서비스 | 구 tape/seen/legacy ID 및 구 소유 모델 |

D8/DR 승인 실측 기준(기존 대표 수비대 70~85%, 30~45초, 성장에 따른 높은 승률 허용)은 비교 기준으로 유지한다. 새 캠페인 stage/투자·시설 가용성이 달라지므로 표본을 새 정책과 일치시킨 후 새 baseline을 등록한다. 기존 수치에 억지 보정하지 않는다. 필수 신규 테스트: 동시 sim 독립, 렌더/프레임률 무관, commit 실패 재시도, 동일 결과 중복, 신규 저장 격리, 미승인 콘텐츠 배제. 현재 테스트 정의 확인만 했으며 신규 실행 0.

## 4. 코딩 세션의 이식 기록 형식

각 asset ID별 source SHA/path/symbol, decision PORT/REWRITE/DROP/HOLD, 목표 모듈, 선행 의존성, 변경 산식과 이유, 기존 fixture와 신규 기대 결과, 테스트/실측 evidence, 리뷰 상태를 기록. 기존 코드 복사량/파일 수는 KPI가 아니다. 이식 가능한 순수 함수 단위부터 수용하며, 원본 제품 수정이나 legacy shim으로 신제품을 연결하지 않는다. 이식 후보의 출처와 경계는 C00에서 고정. 실제 채택/승인은 아트 총괄 소유이며 승인된 슬라이스별 인수, 전량 확인은 A-DONE/전체 통합 완료 선행. 코드 검증과 사용자 구현 승인은 별도.
