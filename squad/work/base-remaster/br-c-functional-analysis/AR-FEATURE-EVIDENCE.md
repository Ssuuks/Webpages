# AR-FEATURE-EVIDENCE — T01 247개 ID 인계

제품 c8e037a9b3da520f09ee154a573154ffab7cd5df; 소유권 4bd604cee875a3cf8a8733196c7820a1a4150466. #275의 코드 앵커는 분석 SHA의 행 번호이며 현재 main의 행 번호라고 주장하지 않는다. 경로/심벌은 원문 참조, 구현 담당은 고정 main에서 위치 및 실제 호출 경로를 재확인한다. 후보 시험은 해당 기능군과 관련된 실제 존재 파일의 basename(extensions .mjs); 개별 assertion 도달성/완전성은 미확인. STATIC은 #275 정적 근거 인수이지 T01의 전수 재분석 아님. BLOCKED는 UI/표현의 실환경 미확보; 일부 단위 후보 존재. PARTIAL은 V8 실측 후 정규 Node oracle에서 재현한 표본이 해당 기능 일부를 관찰한 것이며 전체 동등성 아님. VERIFIED는 완전한 명시적 기능 주장에 대응하는 충분한 실행 증거에만 부여하며 현재 0. 모든 행 추가 검증 필요. E-CAMP/E-GATE/E-RNG/E-TAPE는 AR-BASELINE-REPORT 및 tests/ar-t01/baseline.json 참조.

{"VERIFIED":11,"PARTIAL":24,"STATIC":188,"MISSING":0,"BLOCKED":24}; ID 247/247, 중복/미배정 0, #279 AR-FEATURE-OWNERSHIP(4bd604c, c1d8352과 동일 배정)과 목표 모듈·담당 247/247 일치. 이 표는 테스트 커버리지 비율이 아니다.

**v1.2 독립 실행 검증(2026-12-11, Claude Code):** 고정 SHA worktree에서 Node v22.23.5로 기존 29개 시험 파일 전부(브라우저 3 포함) 실행, 주요 기능 표본의 assertion 본문을 읽고 기능 설명 전체를 직접 검증할 때만 VERIFIED로 승격했다(legacy 동작 검증; 신규 구현 동등성은 패키지 차등 비교). 이전 {"VERIFIED":0,"PARTIAL":19,"STATIC":199,"BLOCKED":29} → V 11(PARTIAL 5, STATIC 6에서), STATIC→PARTIAL 5, BLOCKED→PARTIAL 5. 남은 BLOCKED 24는 헤드리스 Chromium 실행은 가능하나 시각·청각·실기기 판정이 필요한 표현 기능(U01/U02/U03). 후보 bots는 helper(assertion suite 아님). F36-01/02/03의 기존 후보(run,economy,recovery,guard)에는 직접 시험이 없어 실제 근거(drfacilities, dr-mobile, town-flow, reward.mjs)로 교체했다. 파일 존재만으로 승격하지 않았다.

| 기능 ID | 목표 모듈 | #275 구현 앵커 | 실행 증거; 기존 후보 | 방식 | 상태 | 추가 검증 | 담당 | 협업 검증 책임 (후보) |
|---|---|---|---|---|---|---|---|---|
| F01-01 | B01.motion | `core.step`:4045, `main.currentInput`:180 | E-CAMP/E-TAPE; 후보: run,field-flow | Node oracle 재현 표본+후속 차등 | PARTIAL | 필요 | AR-I-B01 | B03, B04, B05, G02, G03, A01 |
| F01-02 | B01.motion | `core.step`:4045, `core.enterArena`:4201 | E-CAMP/E-TAPE; 후보: run,field-flow | Node oracle 재현 표본+후속 차등 | PARTIAL | 필요 | AR-I-B01 | B03, B04, B05, G02, G03 |
| F01-03 | B01.motion | `core.step`:4045, `core.laneBounds`:1082 | —; 후보: run,field-flow | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B01 | B03, B04, B05, G02, G03 |
| F02-01 | B01.squad | `core.newGame`:3161, `main.startLevel`:1402 | E-CAMP/E-TAPE; 후보: run,endgame | Node oracle 재현 표본+후속 차등 | PARTIAL | 필요 | AR-I-B01 | B03, B04, B05, G02, G03, A01 |
| F02-02 | B01.squad | `core.gain`:4032, `core.lose`:3802, `core.wiped`:4184 | E-CAMP/E-TAPE; 후보: run,endgame | Node oracle 재현 표본+후속 차등 | PARTIAL | 필요 | AR-I-B01 | B03, B04, B05, G02, G03 |
| F02-03 | B01.collision | `core.radius`:277, `core.touches`:112 | —; 후보: run,endgame | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B01 | B03, B04, B05, G02, G03 |
| F02-04 | B02.fire | `core.fire`:3512, `core.bulletsUpdate`:4774, `core.dps`:267 | —; 후보: run,endgame | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B02 | B01, B04, B05, G02, G03 |
| F03-01 | B03.gate | `core.applyOp`:293, `core.rowsUpdate`:4247 | E-GATE(Node); run:'게이트 계산: 덧셈·곱셈·나눗셈(올림)과 상한', run:'첫 레벨 첫 게이트는 +10 대 −5'; seam.mjs 실제 rowsUpdate→applyOp 경계; 후보: run,endgame,learn | Node 실행 assertion 직접 | VERIFIED | legacy VERIFIED; 신규 구현 차등 | AR-I-B03 | B01, B05, G01, G02 |
| F03-02 | B03.gate | `core.applyOp`:293, `core.rowsUpdate`:4247 | E-GATE(Node); run:'게이트 계산'(add 음수 −15→−5), run:'첫 레벨 첫 게이트는 +10 대 −5'; 뺄셈은 add 음수(sub opcode 없음); 후보: run,endgame,learn | Node 실행 assertion 직접 | VERIFIED | legacy VERIFIED; 신규 구현 차등 | AR-I-B03 | B01, B05, G01, G02 |
| F03-03 | B03.gate | `core.applyOp`:293, `core.UNLOCK`:183 | E-GATE; 후보: run,endgame,learn | Node oracle 재현 표본+후속 차등 | PARTIAL | 필요 | AR-I-B03 | B01, B05, G01, G02 |
| F03-04 | B03.gate | `core.applyOp`:293, `core.UNLOCK`:183 | E-GATE; 후보: run,endgame,learn | Node oracle 재현 표본+후속 차등 | PARTIAL | 필요 | AR-I-B03 | B01, B05, G01, G02 |
| F03-05 | B03.gate | `core.cellShot`:4875, `core.raiseCell`:5138 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B03 | B01, B05, G01, G02 |
| F03-06 | B03.gate | `core.pickCell`:4241, `core.makeRow`:832 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B03 | B01, B05, G01, G02 |
| F03-07 | G01.pattern | `core.ROW_MIX`:845, `core.CHUNK`:1124 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-G01 | B01, B03, K01, C01 |
| F03-08 | G01.pattern | `core.CHUNK`:1124 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-G01 | B01, B03, K01, C01 |
| F03-09 | B03.gate | `core.placeSpecials`:1589, `core.rowsUpdate`:4247 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B03 | B01, B05, G01, G02 |
| F04-01 | B03.hazard | `core.CHUNK`:1124, `core.hitProp`:5153, `core.propsUpdate`:4296 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B03 | B01, B05, G01, G02 |
| F04-02 | B03.hazard | `core.openCrate`:5418, `core.crateGive`:5383 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B03 | B01, B05, G01, G02 |
| F04-03 | B03.hazard | `core.CHUNK`:1124, `core.openCrate`:5418 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B03 | B01, B05, G01, G02 |
| F04-04 | B03.hazard | `core.CHUNK`:1124, `core.addSpecial`:4004, `core.hitProp`:5153 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B03 | B01, B05, G01, G02 |
| F04-05 | B03.hazard | `roster.OBSTACLES`:434, `core.hitProp`:5153 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B03 | B01, B05, G01, G02 |
| F04-06 | B03.hazard | `roster.OBSTACLES`:434, `core.drumBlast`:5182, `core.blastWorld`:5219 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B03 | B01, B05, G01, G02 |
| F04-07 | B03.hazard | `core.sawAt`:6919, `core.sawsUpdate`:4333 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B03 | B01, B05, G01, G02 |
| F04-08 | B03.hazard | `core.GAUNT`:1061, `core.CHUNK`:1124 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B03 | B01, B05, G01, G02 |
| F04-09 | B01.terrain | `core.PAD`:1048, `core.padsUpdate`:4162, `core.runV`:4160 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B01 | B03, B04, B05, G02, G03 |
| F04-10 | B01.terrain | `core.RUSH`:1045, `core.CHUNK`:1124 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B01 | B03, B04, B05, G02, G03 |
| F04-11 | B01.terrain | `core.divAt`:1115, `core.step`:4045, `core.CHUNK`:1124 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B01 | B03, B04, B05, G02, G03 |
| F04-12 | B01.terrain | `core.LANES`:1040, `core.laneBounds`:1082, `core.CHUNK`:1124 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B01 | B03, B04, B05, G02, G03 |
| F04-13 | B01.terrain | `core.LANES`:1040, `core.CHUNK`:1124 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B01 | B03, B04, B05, G02, G03 |
| F04-14 | B01.terrain | `core.TERRAIN`:1031, `core.CHUNK`:1124 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B01 | B03, B04, B05, G02, G03 |
| F04-15 | B01.terrain | `core.TERRAIN`:1031, `core.hideDistOf`:1033, `core.CHUNK`:1124 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B01 | B03, B04, B05, G02, G03 |
| F04-16 | B03.hazard | `core.TRAP3`:25, `core.propsUpdate`:4296 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B03 | B01, B05, G01, G02 |
| F04-17 | B03.hazard | `core.TRAP3`:25, `core.propsUpdate`:4296 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B03 | B01, B05, G01, G02 |
| F04-18 | B03.hazard | `core.TRAP3`:25, `core.roadFire`:6332, `core.flamesUpdate`:6421 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B03 | B01, B05, G01, G02 |
| F04-19 | B03.hazard | `core.TRAP3`:25, `core.rocksUpdate`:6347 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B03 | B01, B05, G01, G02 |
| F04-20 | B03.hazard | `core.TRAP3`:25, `core.minesUpdate`:6371 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B03 | B01, B05, G01, G02 |
| F04-21 | B01.terrain | `core.TRAP3`:25, `core.windsUpdate`:6385 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B01 | B03, B04, B05, G02, G03 |
| F04-22 | B03.hazard | `core.TRAP3`:25, `core.CHUNK`:1124 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B03 | B01, B05, G01, G02 |
| F04-23 | B01.collision | `core.PHYS`:44, `core.physOf`:64, `core.blastWorld`:5219 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B01 | B03, B04, B05, G02, G03 |
| F04-24 | B03.hazard | `core.fogUpdate`:2734, `roster.MUTATIONS`:510 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B03 | B01, B05, G01, G02 |
| F04-25 | B03.hazard | `core.PHYS`:44, `core.sawsUpdate`:4333 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B03 | B01, B05, G01, G02 |
| F05-01 | B04.enemy | `core.FOE_BASE`:704, `core.foesUpdate`:4366 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-02 | B04.enemy | `core.spitsUpdate`:4581, `core.foesUpdate`:4366 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-03 | B04.enemy | `core.ELITE`:1102, `core.eliteDeath`:4624, `core.poolsUpdate`:4605 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-04 | B04.enemy | `core.ELITE`:1102, `core.eliteDeath`:4624 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-05 | B04.enemy | `roster.OBSTACLES`:434, `core.hitFoe`:5316 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-06 | B04.enemy | `core.FOE2`:1066, `core.bombBlast`:4487 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-07 | B04.enemy | `core.TRAP3`:25, `core.cartBlast`:5177 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-08 | B04.enemy | `core.FOE2`:1066, `core.leapStep`:4451 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-09 | B04.enemy | `core.TRAP3`:25, `core.foesUpdate`:4366 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-10 | B04.enemy | `core.FOE2`:1066, `core.thiefDrain`:4471 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-11 | B04.enemy | `core.TRAP3`:25, `core.foesUpdate`:4366 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-12 | B04.enemy | `core.TRAP3`:25, `core.foesUpdate`:4366 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-13 | B04.enemy | `core.TRAP3`:25, `core.foesUpdate`:4366 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-14 | B04.enemy | `core.TRAP3`:25, `core.eliteDeath`:4624 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-15 | B04.boss | `roster.BIOMES`:994, `core.levelTag`:324, `core.segInfo`:1883 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-16 | B04.boss | `core.bossUpdate`:5696, `core.bossLoss`:5682 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-17 | B04.boss | `core.bossUpdate`:5696 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-18 | B04.boss | `roster.BOSS_KNOCK`:624, `core.bossUpdate`:5696 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-19 | B04.boss | `core.slamZone`:151, `core.slamHits`:5468, `core.bossUpdate`:5696 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-20 | B04.boss | `roster.BOSS_PAT`:598, `core.bossPatUpdate`:5555 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-21 | B04.boss | `roster.BOSS_PAT`:598, `core.bossPatUpdate`:5555 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-22 | B04.boss | `roster.BOSS_PAT`:598, `core.bossPatUpdate`:5555 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-23 | B04.boss | `roster.BOSS_PAT`:598, `core.bossPatUpdate`:5555 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-24 | B04.boss | `core.TRAP3`:25, `core.bossPatUpdate`:5555 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-25 | B04.boss | `core.kingPhase`:5536, `core.bossPatsAt`:5494 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-26 | B04.boss | `core.fairWarn`:146, `core.slamFairWarn`:166, `roster.BOSS_FLOOR`:615 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-27 | B04.enemy | `core.UNLOCK`:183, `core.foesUpdate`:4366 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F05-28 | B04.enemy | `core.BRUTE_X`:346, `core.foesUpdate`:4366 | —; 후보: run,endgame,bosses,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B04 | B01, B02, B05, G02, G03 |
| F06-01 | B05.skill | `core.heroUpdate`:5886, `core.castHero`:5898, `core.heroWantsAuto`:6142 | —; 후보: run,kits,endgame,mates | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B05 | B01, B02, B04, G02, M02 |
| F06-02 | B05.skill | `roster.HEROES`:82, `core.kitCast`:5987 | —; 후보: run,kits,endgame,mates | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B05 | B01, B02, B04, G02, M02 |
| F06-03 | B05.skill | `roster.PETS`:251, `core.petSnipe`:6097, `core.rallyMore`:6085 | —; 후보: run,kits,endgame,mates | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B05 | B01, B02, B04, G02, M02 |
| F06-04 | B05.special | `core.addSpecial`:4004, `core.escort`:3996, `roster.UNITS`:12 | —; 후보: run,kits,endgame,mates | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B05 | B01, B02, B04, G02, M02 |
| F06-05 | B05.special | `roster.UNITS`:12, `core.specialsUpdate`:6499 | run:'의무병: 적에게 잃은 병사의 일부가 돌아오고 게이트 손실은 돌아오지 않는다'; 후보: run,kits,endgame,mates | Node/브라우저 실행 일부 관찰 | PARTIAL | 필요: 성장 효과 미검증 | AR-I-B05 | B01, B02, B04, G02, M02 |
| F06-06 | B05.special | `core.snipe`:6213, `core.snipeTarget`:6193 | —; 후보: run,kits,endgame,mates | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B05 | B01, B02, B04, G02, M02 |
| F06-07 | B05.special | `core.rocketTarget`:6293, `core.specialsUpdate`:6499 | —; 후보: run,kits,endgame,mates | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B05 | B01, B02, B04, G02, M02 |
| F06-08 | B05.special | `core.flameTarget`:6321, `core.specialsUpdate`:6499 | —; 후보: run,kits,endgame,mates | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B05 | B01, B02, B04, G02, M02 |
| F07-01 | B02.weapon | `roster.GUNS`:785, `roster.GUN_EVO`:791, `core.fire`:4687 | —; 후보: run,endgame,kits | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B02 | B01, B04, B05, G02, G03 |
| F07-02 | B02.ammo | `roster.AMMO`:355, `core.fxHit`:5048 | —; 후보: run,endgame,kits | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B02 | B01, B04, B05, G02, G03 |
| F07-03 | B02.ammo | `core.shockChain`:4903, `roster.AMMO`:355 | —; 후보: run,endgame,kits | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B02 | B01, B04, B05, G02, G03 |
| F07-04 | B02.ammo | `core.acidAdd`:4932, `core.acidPool`:4943 | —; 후보: run,endgame,kits | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B02 | B01, B04, B05, G02, G03 |
| F07-05 | B02.ammo | `core.cureKill`:4953, `roster.AMMO`:355 | —; 후보: run,endgame,kits | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B02 | B01, B04, B05, G02, G03 |
| F07-06 | M02.loadout | `core.fxFull`:2408, `core.swapCombos`:2427, `core.fxCan`:2438 | —; 후보: run,endgame,kits | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M02 | M04, P01, A01 |
| F07-07 | B02.weapon | `roster.GUNS`:785, `roster.GUNK`:797, `core.fire`:4687 | —; 후보: run,endgame,kits | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B02 | B01, B04, B05, G02, G03 |
| F07-08 | B02.weapon | `roster.GUNS`:785, `roster.GUNK`:797, `core.gunAims`:4674 | —; 후보: run,endgame,kits | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B02 | B01, B04, B05, G02, G03 |
| F07-09 | B02.ammo | `roster.AMMO`:355, `core.fxHit`:5048 | —; 후보: run,endgame,kits | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B02 | B01, B04, B05, G02, G03 |
| F07-10 | B02.ammo | `roster.AMMO`:355, `core.fxHit`:5048 | —; 후보: run,endgame,kits | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B02 | B01, B04, B05, G02, G03 |
| F07-11 | B02.ammo | `roster.AMMO`:355, `core.fxHit`:5048 | —; 후보: run,endgame,kits | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-B02 | B01, B04, B05, G02, G03 |
| F07-12 | M02.loadout | `store.ammoOpenOf`:548, `roster.AMMO`:355, `roster.GUNS`:785 | —; 후보: run,endgame,kits | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M02 | M04, P01, A01 |
| F08-01 | G01.campaign | `store.CYCLE_LEVELS`:65, `core.buildLevel`:1737, `roster.BIOMES`:994 | E-CAMP; 후보: run,endgame,learn | Node oracle 재현 표본+후속 차등 | PARTIAL | 필요 | AR-I-G01 | B01, B03, K01, C01, P01, M04 |
| F08-02 | G01.campaign | `core.levelTag`:324, `core.levelParams`:391 | E-CAMP; 후보: run,endgame,learn | Node oracle 재현 표본+후속 차등 | PARTIAL | 필요 | AR-I-G01 | B01, B03, K01, C01 |
| F08-03 | M01.progress | `core.supportFor`:7464, `main.tryStart`:1302, `main.finishNow`:3626 | —; 후보: run,endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M01 | A01 |
| F09-01 | M01.progress | `core.physOf`:64, `store.prog`:68 | E-CAMP; 후보: endgame,learn | Node oracle 재현 표본+후속 차등 | PARTIAL | 필요 | AR-I-M01 | P01, M04 |
| F09-02 | G01.learning | `core.learnZ`:1699, `roster.LEARN`:638, `store.chapterUnlocks`:535 | —; 후보: endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-G01 | B01, B03, K01, C01, P01, M04 |
| F09-03 | G01.learning | `core.prepareCycle`:6981, `core.CYC_TOP`:6975 | —; 후보: endgame,learn | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-G01 | B01, B03, K01, C01 |
| F10-01 | G02.endless | `core.newEndless`:2207, `core.buildSegment`:1930, `core.segInfo`:1883 | E-TAPE; 후보: endgame | Node oracle 재현 표본+후속 차등 | PARTIAL | 필요 | AR-I-G02 | B01, B04, B05, M04, P01, A01 |
| F10-02 | M01.progress | `store.endlessUnlocks`:91 | —; 후보: endgame | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M01 | P01, M04 |
| F10-03 | G02.endless | `core.MOOD`:1072, `core.segMood`:1073 | —; 후보: endgame | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-G02 | B01, B04, B05, M04, P01, A01 |
| F10-04 | G02.endless | `core.startSegmentB`:3067, `core.pickCard`:2857, `roster.BUILD`:533 | —; 후보: endgame | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-G02 | B01, B04, B05, M04, P01, A01 |
| F11-01 | G02.build | `core.CARD`:2292, `core.pickCard`:2857 | —; 후보: endgame,kits | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-G02 | B01, B04, B05, M04, P01, A01 |
| F11-02 | G02.build | `core.rerollCards`:2977, `core.makeOfferB`:2971, `roster.ENH`:839 | —; 후보: endgame,kits | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-G02 | B01, B04, B05, M04, P01, A01 |
| F11-03 | G02.build | `roster.FOLD`:682, `roster.ENH`:839, `roster.BUILD`:533 | —; 후보: endgame,kits | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-G02 | B01, B04, B05, M04, P01, A01 |
| F11-04 | G02.build | `roster.COMBO_V2`:930, `core.comboK`:2457 | —; 후보: endgame,kits | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-G02 | B01, B04, B05, M04, P01, A01 |
| F11-05 | G02.build | `roster.RELICS`:464, `core.relicOn`:2656, `core.relicFits`:2803 | —; 후보: endgame,kits | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-G02 | B01, B04, B05, M04, P01, A01 |
| F11-06 | G02.mutator | `roster.MUTATIONS`:510, `core.mutRoll`:2674 | —; 후보: endgame,kits | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-G02 | B01, B04, B05, M04, P01, A01 |
| F11-07 | G02.build | `roster.SUPPLY`:616, `main.supplyNow`:1684 | —; 후보: endgame,kits | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-G02 | B01, B04, B05, M04, P01, A01 |
| F12-01 | M03.alarm | `guard.raidDue`:86, `guard.raidReached`:65, `guard.raidInfo`:69 | —; 후보: guard,defense,raidfront,recovery | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M03 | G03, M04, P01 |
| F12-02 | M03.alarm | `guard.RAID_KINDS`:40, `core.raidPlan`:3301, `core.raidTwist`:3371 | —; 후보: guard,defense,raidfront,recovery | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M03 | G03, M04, P01 |
| F12-03 | G03.raid | `core.newRaid`:3504, `main.startRaid`:1461 | E-TAPE; 후보: guard,defense,raidfront,recovery | Node oracle 재현 표본+후속 차등 | PARTIAL | 필요 | AR-I-G03 | B01, B04, M03, M04, A01 |
| F12-04 | G03.front | `core.initRaidFront`:3589, `core.advanceRaidFront`:3617, `core.step`:4045 | E-TAPE(Node) raid-fixed; raidfront:D8 #1 stationary/#3 boss fixed line/#4 deterministic+malformed/#11 36 rows; town-flow:'10-U6 fixedRaid: actual touch'; 후보: guard,defense,raidfront,recovery | Node 실행 assertion 직접 | VERIFIED | legacy VERIFIED; D8 통계 재탐색은 G03 | AR-I-G03 | B01, B04, M03, M04 |
| F12-05 | G03.raid | `core.buildRaid`:3430, `defense.repairRun`:362 | E-TAPE; 후보: guard,defense,raidfront,recovery | Node oracle 재현 표본+후속 차등 | PARTIAL | 필요 | AR-I-G03 | B01, B04, M03, M04 |
| F12-06 | M03.alarm | `defense.syncDefense`:291 | —; 후보: guard,defense,raidfront,recovery | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M03 | G03, M04, P01 |
| F13-01 | M03.auto | `defense.powerOf`:113, `defense.threatOf`:119, `defense.guardPower`:126 | —; 후보: defense,economy,recovery | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M03 | G03, M04, P01 |
| F13-02 | M03.auto | `defense.autoOpen`:190, `defense.autoCalc`:168, `defense.autoDefend`:243 | —; 후보: defense,economy,recovery | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M03 | G03, M04, P01 |
| F13-03 | M03.auto | `defense.hireOpen`:192, `defense.hireCost`:194, `defense.hireDefend`:272 | defense:'완전 위임: 1회차 엔딩 뒤에 열리고 2.5~3B'(개방·비용·승리·코인50%·부품/설계도/주민 불변·done=hire); 후보: defense,economy,recovery | Node 실행 assertion 직접 | VERIFIED | legacy VERIFIED; 신규 구현 차등 | AR-I-M03 | G03, M04, P01 |
| F13-04 | M03.auto | `defense.consCost`:155, `defense.payCons`:390, `defense.raidOpts`:368 | —; 후보: defense,economy,recovery | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M03 | G03, M04, P01 |
| F14-01 | M03.guard | `guard.guardOn`:108, `guard.guardCap`:110, `guard.syncRaid`:326 | —; 후보: guard,guard2,scar | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M03 | G03, M04, P01 |
| F14-02 | M03.guard | `guard.buyRecruit`:187, `guard.recruitCost`:156 | —; 후보: guard,guard2,scar | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M03 | G03, M04, P01 |
| F14-03 | M03.guard | `guard.buyGear`:195, `guard.gearCost`:163 | —; 후보: guard,guard2,scar | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M03 | G03, M04, P01 |
| F14-04 | M03.guard | `guard.CLASSES`:31, `guard.classOpen`:121, `guard.unitSlots`:111, `guard.formGuard`:317 | —; 후보: guard,guard2,scar | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M03 | G03, M04, P01 |
| F14-05 | M03.guard | `guard.hireUnit`:204, `guard.promoteUnit`:216, `guard.promoteCost`:172 | —; 후보: guard,guard2,scar | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M03 | G03, M04, P01 |
| F14-06 | M03.guard | `defense.KITS`:56, `defense.kitCost`:420, `defense.equipKit`:432 | —; 후보: guard,guard2,scar | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M03 | G03, M04, P01 |
| F14-07 | M03.guard | `guard.loseRaid`:288, `guard.healSortie`:303 | —; 후보: guard,guard2,scar | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M03 | G03, M04, P01 |
| F14-08 | M03.guard | `guard.hasScout`:122, `guard.raidScout`:125 | —; 후보: guard,guard2,scar | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M03 | G03, M04, P01 |
| F14-09 | M03.guard | `defense.trainUnit`:405, `defense.trainedToday`:400 | —; 후보: guard,guard2,scar | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M03 | G03, M04, P01 |
| F15-01 | M03.facility | `defense.buildFac`:330, `defense.facCost`:322, `defense.facUnlocked`:329 | —; 후보: defense,drfacilities,drgrowth,dr-mobile,scar | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M03 | G03, M04, P01 |
| F15-02 | M03.facility | `defense.facSlots`:86, `facilities.getDefenseLayout`:9 | —; 후보: defense,drfacilities,drgrowth,dr-mobile,scar | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M03 | G03, M04, P01 |
| F15-03 | G03.facility | `facilities.absorbFacilityContact`:26 | —; 후보: defense,drfacilities,drgrowth,dr-mobile,scar | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-G03 | B01, B04, M03, M04 |
| F15-04 | G03.facility | `facilities.stepRaidFacilities`:37, `defense.autoOpen`:190 | —; 후보: defense,drfacilities,drgrowth,dr-mobile,scar | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-G03 | B01, B04, M03, M04 |
| F15-05 | G03.facility | `facilities.facilityMoveRate`:32, `facilities.stepRaidFacilities`:37 | —; 후보: defense,drfacilities,drgrowth,dr-mobile,scar | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-G03 | B01, B04, M03, M04 |
| F15-06 | G03.facility | `facilities.stepRaidFacilities`:37, `defense.applyLoss`:210 | —; 후보: defense,drfacilities,drgrowth,dr-mobile,scar | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-G03 | B01, B04, M03, M04 |
| F15-07 | G03.facility | `facilities.facilitySupplyRate`:31, `defense.consCost`:155 | —; 후보: defense,drfacilities,drgrowth,dr-mobile,scar | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-G03 | B01, B04, M03, M04 |
| F15-08 | G03.facility | `facilities.stepRaidFacilities`:37, `defense.hurtLess`:206 | —; 후보: defense,drfacilities,drgrowth,dr-mobile,scar | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-G03 | B01, B04, M03, M04 |
| F15-09 | G03.facility | `facilities.FACILITY_UNLOCK`:4, `facilities.stepRaidFacilities`:37 | —; 후보: defense,drfacilities,drgrowth,dr-mobile,scar | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-G03 | B01, B04, M03, M04 |
| F15-10 | G03.facility | `facilities.FACILITY_UNLOCK`:4, `facilities.stepRaidFacilities`:37 | —; 후보: defense,drfacilities,drgrowth,dr-mobile,scar | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-G03 | B01, B04, M03, M04 |
| F15-11 | G03.facility | `facilities.initRaidFacilities`:14, `facilities.damageFacilityOnBreach`:28, `facilities.recordFacilityLoss`:30 | —; 후보: defense,drfacilities,drgrowth,dr-mobile,scar | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-G03 | B01, B04, M03, M04 |
| F15-12 | M03.repair | `defense.applyLoss`:210, `defense.needRepair`:348, `defense.repair`:351, `defense.repairRun`:362 | —; 후보: defense,drfacilities,drgrowth,dr-mobile,scar | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M03 | G03, M04, P01 |
| F15-13 | M03.facility | `defense.syncDefense`:291 | defense:'감시탑: 1회차 L30 새벽 1단계'(지급·gift·자동 개방·멱등); 후보: defense,drfacilities,drgrowth,dr-mobile,scar | Node 실행 assertion 직접 | VERIFIED | legacy VERIFIED; 신규 구현 차등 | AR-I-M03 | G03, M04, P01 |
| F16-01 | M02.growth | `store.UPGRADES`:480, `store.addUpg`:120, `store.upgCost`:490 | —; 후보: run,economy,endgame | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M02 | M04, P01, A01 |
| F16-02 | M02.growth | `store.capStage`:519, `store.upgMaxAt`:524, `store.heroMaxAt`:525 | —; 후보: run,economy,endgame | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M02 | M04, P01, A01 |
| F16-03 | M02.growth | `store.finOpenFor`:123, `store.addFin`:124, `roster.FIN`:193 | —; 후보: run,economy,endgame | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M02 | M04, P01, A01 |
| F16-04 | M02.growth | `store.addHeroLv`:129, `roster.heroCost`:222, `roster.heroCapC`:228 | —; 후보: run,economy,endgame | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M02 | M04, P01, A01 |
| F17-01 | M02.roster | `mates.joinByProgress`:176, `roster.HEROES`:82 | —; 후보: mates,kits,endgame | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M02 | M04, P01, A01 |
| F17-02 | M02.roster | `mates.callOnce`:56, `mates.callMany`:68 | —; 후보: mates,kits,endgame | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M02 | M04, P01, A01 |
| F17-03 | M02.roster | `mates.pityOf`:26, `mates.givePick`:81 | —; 후보: mates,kits,endgame | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M02 | M04, P01, A01 |
| F17-04 | M02.roster | `mates.stepUp`:36, `mates.nextStep`:29 | —; 후보: mates,kits,endgame | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M02 | M04, P01, A01 |
| F17-05 | M02.roster | `mates.buyPack`:92, `mates.packLeft`:91 | mates:'부품 꾸러미: 코인 600 → 부품 10, 출격 하루에 두 번까지'; 후보: mates,kits,endgame | Node 실행 assertion 직접 | VERIFIED | legacy VERIFIED; 신규 구현 차등 | AR-I-M02 | M04, P01, A01 |
| F17-06 | M02.loadout | `mates.setLead`:107, `mates.toggleSup`:115, `mates.isAway`:105 | —; 후보: mates,kits,endgame | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M02 | M04, P01, A01 |
| F17-07 | M02.loadout | `store.slotFloor`:546, `main.finishNow`:3626, `mates.toggleSup`:115 | —; 후보: mates,kits,endgame | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M02 | M04, P01, A01 |
| F17-08 | M02.loadout | `mates.resForRun`:132, `mates.resPct`:138 | —; 후보: mates,kits,endgame | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M02 | M04, P01, A01 |
| F18-01 | M01.settlement | `core.starsFor`:7443, `core.STARS`:7430 | run:'별과 코인: 문턱은 par의 STARS 비율'(starsFor 0~3), run:'별 기준은 출격 영웅마다 따로'; 후보: run,mates,finale,economy | Node 실행 assertion 직접 | VERIFIED | legacy VERIFIED; 신규 구현 차등 | AR-I-M01 | primary; interface owner as needed |
| F18-02 | M01.settlement | `core.coinsFor`:7452, `main.finishNow`:3626 | run:'별과 코인'(coinsFor 승>패·보급·태그 배수); 후보: run,mates,finale,economy | Node/브라우저 실행 일부 관찰 | PARTIAL | 필요: 영구 재화 반영/정산 순서 미검증 | AR-I-M01 | A01 |
| F18-03 | M01.settlement | `main.finishNow`:3626 | —; 후보: run,mates,finale,economy | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M01 | A01 |
| F18-04 | M01.settlement | `mates.campaignParts`:11, `main.finishNow`:3626 | —; 후보: run,mates,finale,economy | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M01 | A01 |
| F18-05 | M01.progress | `main.finishNow`:3626, `store.prog`:68 | —; 후보: run,mates,finale,economy | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M01 | A01, P01, M04 |
| F18-06 | M01.progress | `store.chapterUnlocks`:535, `store.endedCycles`:75 | —; 후보: run,mates,finale,economy | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M01 | P01, M04 |
| F19-01 | M01.settlement | `core.endlessCoins`:3152, `main.settleEndless`:2042 | —; 후보: endgame,guard,defense,economy,recovery | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M01 | A01 |
| F19-02 | M01.settlement | `core.MILESTONE`:3142, `main.settleEndless`:2042 | —; 후보: endgame,guard,defense,economy,recovery | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M01 | A01 |
| F19-03 | M01.progress | `main.settleEndless`:2042, `store.endlessUnlocks`:91 | —; 후보: endgame,guard,defense,economy,recovery | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M01 | A01, P01, M04 |
| F19-04 | M01.settlement | `roster.BUILD`:533, `guard.raidRecord`:243 | —; 후보: endgame,guard,defense,economy,recovery | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M01 | primary; interface owner as needed |
| F19-05 | M01.settlement | `guard.raidReward`:232, `guard.winRaid`:253 | —; 후보: endgame,guard,defense,economy,recovery | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M01 | primary; interface owner as needed |
| F19-06 | M04.wallet | `guard.BLUEPRINTS`:55, `guard.bpCount`:131, `defense.buildFac`:330 | —; 후보: endgame,guard,defense,economy,recovery | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M04 | P01, A01 |
| F19-07 | M03.auto | `guard.recordSettle`:148, `guard.baseB`:141 | —; 후보: endgame,guard,defense,economy,recovery | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M03 | G03, M04, P01 |
| F20-01 | M05.town | `town.TOWN_STAGES`:66, `town.townStageInfo`:74 | —; 후보: town,town-flow | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M05 | primary; interface owner as needed |
| F20-02 | M05.town | `town.rescueOf`:24, `town.rescueTarget`:18 | —; 후보: town,town-flow | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M05 | primary; interface owner as needed |
| F20-03 | M05.town | `town.migrantsOf`:26, `town.townPop`:62 | —; 후보: town,town-flow | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M05 | primary; interface owner as needed |
| F20-04 | M05.town | `town.townDay`:77, `town.bumpDay`:78, `town.dayPhase`:90 | —; 후보: town,town-flow | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M05 | primary; interface owner as needed |
| F20-05 | M05.town | `town.dawnLoops`:11, `town.dawnPop`:12, `deco.dawnMap`:185 | —; 후보: town,town-flow | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M05 | primary; interface owner as needed |
| F21-01 | U02.town | `town.BUILDINGS`:153, `main.openBuilding`:551 | —; 후보: town,town-flow,field-flow | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-U02 | A01 |
| F21-02 | M05.town | `village.onBegin`:24, `village.onFinish`:26, `village.onEndless`:37 | —; 후보: town,town-flow,field-flow | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M05 | primary; interface owner as needed |
| F21-03 | M05.town | `defense.facUnlocked`:329, `deco.shopOpen`:145, `quest.boardShut`:91 | —; 후보: town,town-flow,field-flow | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M05 | primary; interface owner as needed |
| F22-01 | M05.decor | `deco.decoOwned`:98, `deco.syncDeco`:218 | —; 후보: deco,town-flow | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M05 | primary; interface owner as needed |
| F22-02 | M05.decor | `deco.place`:127, `deco.unplace`:139, `deco.slotsOf`:113 | deco:'놓기: 단계별 칸 · 중복 · 빈 자리 · 잘못된 요청은 저장을 바꾸지 않음 · 빼고 다시 놓기'; 후보: deco,town-flow | Node 실행 assertion 직접 | VERIFIED | legacy VERIFIED; 신규 구현 차등 | AR-I-M05 | primary; interface owner as needed |
| F22-03 | M05.decor | `deco.buy`:146, `deco.shopOpen`:145 | —; 후보: deco,town-flow | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M05 | primary; interface owner as needed |
| F22-04 | M05.decor | `deco.LIFE`:66, `deco.lifeInfo`:164 | —; 후보: deco,town-flow | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M05 | primary; interface owner as needed |
| F22-05 | M05.decor | `deco.joyScore`:167, `deco.coinPct`:177, `village.bonusCoins`:47 | —; 후보: deco,town-flow | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M05 | primary; interface owner as needed |
| F23-01 | M05.dispatch | `send.dispatch`:54, `send.slotsOf`:22, `mates.isAway`:105 | —; 후보: town,bond,field-flow | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M05 | primary; interface owner as needed |
| F23-02 | M05.dispatch | `send.roll`:68, `send.daySend`:70 | —; 후보: town,bond,field-flow | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M05 | primary; interface owner as needed |
| F24-01 | M05.quest | `quest.QUESTS`:12, `quest.judgeQuest`:106 | —; 후보: quest,field-flow | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M05 | primary; interface owner as needed |
| F24-02 | M05.quest | `quest.notes`:90, `quest.notesInfo`:103 | —; 후보: quest,field-flow | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M05 | primary; interface owner as needed |
| F25-01 | M05.research | `lab.labOpen`:19, `lab.labPicks`:20, `lab.choose`:29 | —; 후보: lab,field-flow | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M05 | primary; interface owner as needed |
| F25-02 | M05.research | `lab.labOpt`:39, `village.js`의 labOpt 재내보내기 | —; 후보: lab,field-flow | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-M05 | primary; interface owner as needed |
| F26-01 | N01.scene | `chronicle.dueScenes`:24, `story.SCENES`:126 | —; 후보: story,finale | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-N01 | primary; interface owner as needed |
| F26-02 | N01.scene | `chronicle.firstSortie`:42, `chronicle.beginFirstSortie`:48, `chronicle.recallDue`:53 | —; 후보: story,finale | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-N01 | primary; interface owner as needed |
| F26-03 | N01.scene | `chronicle.isSeen`:15, `chronicle.markSeen`:16, `storyview.createStoryView`:13 | —; 후보: story,finale | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-N01 | primary; interface owner as needed |
| F26-04 | N01.scene | `story.TAPES`:56, `chronicle.tapeNoisy`:74 | —; 후보: story,finale | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-N01 | primary; interface owner as needed |
| F26-05 | N01.scene | `story.SCENES`:126, `main.openEnding`:964 | —; 후보: story,finale | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-N01 | A01 |
| F26-06 | N01.scene | `chronicle.recordRoll`:159, `chronicle.rollList`:222, `chronicle.gravesOf`:121 | —; 후보: story,finale | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-N01 | primary; interface owner as needed |
| F27-01 | N02.bond | `bond.addBond`:47, `bond.bondLv`:42, `bond.syncBond`:62 | —; 후보: bond,mates | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-N02 | primary; interface owner as needed |
| F27-02 | N02.bond | `bond.sortieBond`:78, `bond.raidBond`:168 | —; 후보: bond,mates | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-N02 | primary; interface owner as needed |
| F27-03 | N02.bond | `bond.plazaInfo`:98, `bond.tapPlaza`:169 | —; 후보: bond,mates | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-N02 | primary; interface owner as needed |
| F27-04 | N02.bond | `bond.campInfo`:138, `bond.answerCamp`:148 | —; 후보: bond,mates | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-N02 | primary; interface owner as needed |
| F27-05 | N02.bond | `bond.pairLine`:161, `story.PAIR_LINES`:682 | —; 후보: bond,mates | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-N02 | primary; interface owner as needed |
| F27-06 | N02.bond | `bond.winLine`:166, `bond.shoutOf`:167 | —; 후보: bond,mates | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-N02 | primary; interface owner as needed |
| F28-01 | N03.notice | `brstate.recordAcquisition`:31, `br.acquisitionCards`:27 | —; 후보: town-flow,field-flow,mates | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-N03 | primary; interface owner as needed |
| F28-02 | N03.notice | `brstate.acknowledgeAcquisition`:47, `br.confirmSettlement`:34 | —; 후보: town-flow,field-flow,mates | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-N03 | primary; interface owner as needed |
| F28-03 | N03.notice | `brstate.appendNews`:86, `brstate.newsHead`:99, `br.acknowledgeNews`:120 | —; 후보: town-flow,field-flow,mates | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-N03 | primary; interface owner as needed |
| F28-04 | N03.notice | `br.newsAction`:81, `br.alarmAction`:114 | —; 후보: town-flow,field-flow,mates | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-N03 | primary; interface owner as needed |
| F29-01 | U01.navigation | `main.renderTitle`:448, `main.openCamp`:511 | town-flow:'390×844: 새 저장은 바로 L1 … 시설에서 건물 열기/닫기'; 후보: town-flow,field-flow,dr-mobile | Node/브라우저 실행 일부 관찰 | PARTIAL | 필요: 시각 판정·나머지 허브 경로 | AR-I-U01 | A01 |
| F29-02 | U01.navigation | `main.openLevels`:547, `main.renderLevels`:1024, `main.fillCard`:1355 | —; 후보: town-flow,field-flow,dr-mobile | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-U01 | A01 |
| F29-03 | U01.navigation | `main.openLoad`:1693, `main.renderLoad`:1711 | —; 후보: town-flow,field-flow,dr-mobile | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-U01 | A01 |
| F29-04 | U01.navigation | `main.openHero`:548, `main.openUpg`:549, `main.renderUpg`:1061 | —; 후보: town-flow,field-flow,dr-mobile | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-U01 | A01 |
| F29-05 | U01.navigation | `main.renderPick`:2366, `main.renderRest`:2472 | —; 후보: town-flow,field-flow,dr-mobile | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-U01 | A01 |
| F29-06 | U01.navigation | `main.renderResultStats`:1627, `main.renderNear`:3797 | —; 후보: town-flow,field-flow,dr-mobile | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-U01 | A01 |
| F29-07 | U01.navigation | `main.openBuilding`:551, `townview.createTownView`:107 | town-flow:'390×844: … 시설에서 건물 열기/닫기'; 후보: town-flow,field-flow,dr-mobile | Node/브라우저 실행 일부 관찰 | PARTIAL | 필요: 시설별 화면 전수 | AR-I-U01 | A01 |
| F29-08 | U01.navigation | `main.show`:323, `main.armHistory`:270 | —; 후보: town-flow,field-flow,dr-mobile | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-U01 | A01 |
| F30-01 | U01.input | `main.currentInput`:180 | town-flow:'10-U6 fixedRaid: actual touch'; 후보: run,field-flow,dr-mobile | Node/브라우저 실행 일부 관찰 | PARTIAL | 필요: 키보드·끌기 전수 | AR-I-U01 | A01 |
| F30-02 | U01.input | `main.updateHeroUi`:3853, `core.heroWantsAuto`:6142 | —; 후보: run,field-flow,dr-mobile | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-U01 | A01 |
| F30-03 | A01.session | `main.pause`:2714, `main.renderPauseRestart`:2735, `main.renderPausePanes`:2797 | —; 후보: run,field-flow,dr-mobile | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-A01 | P01, M04 |
| F30-04 | A01.session | `main.resumeRun`:3048, `main.abandonRun`:1331 | town-flow:'BR5/6 real L2 same saved run'(resumeGo 이어하기); 후보: run,field-flow,dr-mobile | Node/브라우저 실행 일부 관찰 | PARTIAL | 필요: 포기 UX | AR-I-A01 | P01, M04 |
| F31-01 | U02.battle | `render.drawRow`:2025, `render.setPreview`:892 | —; 후보: art,heroines,skins,bosses,run | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-U02 | primary; interface owner as needed |
| F31-02 | U02.battle | `render.drawFoe`:2884, `render.drawBoss`:3101, `render.drawWall`:2443 | —; 후보: art,heroines,skins,bosses,run | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-U02 | primary; interface owner as needed |
| F31-03 | U02.battle | `render.formationPlan`:615, `render.drawMember`:3405, `render.drawSpecial`:3468, `render.drawHero`:3533 | —; 후보: art,heroines,skins,bosses,run | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-U02 | primary; interface owner as needed |
| F31-04 | U02.battle | `render.drawCount`:3576, `main.updateHud`:4104, `main.showHudCoins`:4100 | —; 후보: art,heroines,skins,bosses,run | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-U02 | A01 |
| F31-05 | U02.battle | `main.setBossPats`:1518, `main.updateEta`:4118, `main.updateSpChips`:3867 | —; 후보: art,heroines,skins,bosses,run | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-U02 | A01 |
| F31-06 | U02.battle | `render.drawBullets`:3647, `render.drawSpits`:3799, `render.drawDecals`:4011, `render.drawFx`:4325 | —; 후보: art,heroines,skins,bosses,run | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-U02 | primary; interface owner as needed |
| F31-07 | U02.battle | `render.renderBossTitle`:4579, `render.drawBossCut`:4643 | —; 후보: art,heroines,skins,bosses,run | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-U02 | primary; interface owner as needed |
| F31-08 | U01.tutorial | `main.showGuide`:3125, `main.watchTips`:3165, `main.gateTip`:3162 | —; 후보: art,heroines,skins,bosses,run | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-U01 | A01 |
| F31-09 | U01.demo | `main.startAttract`:494, `main.frame`:4042 | —; 후보: art,heroines,skins,bosses,run | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-U01 | A01 |
| F31-10 | U02.battle | `render.pickBuffer`:128, `render.lensOpt`:150, `render.createRenderer`:638, `render.setQuality`:890 | —; 후보: art,heroines,skins,bosses,run | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-U02 | primary; interface owner as needed |
| F32-01 | U02.town | `townview.createTownView`:107, `main.openBuilding`:551 | town-flow:'390×844: … 마을 드래그 → 전체 보기'; 후보: town-flow,story,town | Node/브라우저 실행 일부 관찰 | PARTIAL | 필요: 동료 방문·시각 판정 | AR-I-U02 | A01 |
| F32-02 | U02.scene | `storyview.startScene`:113, `storyview.setText`:47, `storyview.nextScene`:139 | —; 후보: town-flow,story,town | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-U02 | primary; interface owner as needed |
| F32-03 | U02.scene | `storyview.createStoryView`:13, `chronicle.linesOf`:59 | —; 후보: town-flow,story,town | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-U02 | primary; interface owner as needed |
| F33-01 | U03.audio | `audio.sfx`:123, `main.handleEvents`:3192, `main.vibe`:297 | —; 후보: sound,run | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-U03 | A01 |
| F33-02 | U03.audio | `music.createMusic`:225, `music.tuneOf`:214, `main.updateMusic`:4000 | —; 후보: sound,run | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-U03 | A01 |
| F33-03 | U03.settings | `main.applySettings`:1154, `main.renderSet`:1164 | —; 후보: sound,run | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-U03 | A01 |
| F33-04 | U03.settings | `main.frame`:4042, `main.requestWake`:4171, `main.releaseWake`:4179 | —; 후보: sound,run | 헤드리스 실행 가능; 시각·청각·실기기 판정 필요 | BLOCKED | 필요 | AR-I-U03 | A01 |
| F34-01 | P01.save | `store.defaults`:12, `store.normalize`:167 | —; 후보: run,endgame,town-flow | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-P01 | K01, M04, A01 |
| F34-02 | P01.save | `store.load`:423, `store.save`:438 | —; 후보: run,endgame,town-flow | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-P01 | K01, M04, A01 |
| F34-03 | P01.save | `store.storageMode`:139, `store.probe`:142, `store.load`:423, `store.save`:438 | —; 후보: run,endgame,town-flow | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-P01 | K01, M04, A01 |
| F34-04 | P01.save | `store.wipe`:454 | —; 후보: run,endgame,town-flow | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-P01 | K01, M04, A01 |
| F35-01 | A01.checkpoint | `core.snapshot`:3628, `core.restore`:3633 | E-TAPE(Node) restore@180 매틱 일치; run:'이어하기: 스냅숏에서 되살린 판은 원래 판과 매 틱 똑같이'; guard:'방어전 스냅숏'; 후보: run,endgame,recovery | Node 실행 assertion 직접 | VERIFIED | legacy VERIFIED; 신규 구현 차등 | AR-I-A01 | P01, M04 |
| F35-02 | P01.save | `save.saveRun`:11, `save.loadRun`:17, `save.clearRun`:29 | —; 후보: run,endgame,recovery | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-P01 | K01, M04, A01 |
| F35-03 | P01.backup | `save.encodeBackup`:59, `save.decodeBackup`:72, `main.applyImport`:1240 | run:'백업 코드 왕복과 오타 검사'(encode/decode/reject); 후보: run,endgame,recovery | Node/브라우저 실행 일부 관찰 | PARTIAL | 필요: 가져오기 적용 경로 미검증 | AR-I-P01 | K01, M04, A01 |
| F35-04 | P01.backup | `store.keepBackup`:463, `store.readBackup`:468, `store.dropBackup`:477 | —; 후보: run,endgame,recovery | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-P01 | K01, M04, A01 |
| F36-01 | P01.receipt | `main.finishNow`:3626, `main.settleEndless`:2042, `main.clearSettledRun`:3622 | town-flow:'BR5/6 real L2 same saved run'(두 탭 동일 판 정산 1회); reward.mjs 무한 보스 보상 재접속/포기/재정산; 후보: run,economy,recovery,guard | Node/브라우저 실행 일부 관찰 | PARTIAL | 필요: 무한 보스 즉시 보상의 하드 중단 중복(reward.mjs crash 사례) → G02/M04/P01/A01 | AR-I-P01 | K01, M04, A01 |
| F36-02 | P01.receipt | `main.finishNow`:3626 | drfacilities:'DR settlement claim exact attempt id and active alert'; dr-mobile:'DR settlement race'(브라우저); 후보: run,economy,recovery,guard | Node 실행 assertion 직접 | VERIFIED | legacy VERIFIED; 신규 구현 차등 | AR-I-P01 | K01, M04, A01 |
| F36-03 | P01.receipt | `main.finish`:3599, `main.settleSideRaid`:635 | town-flow:'BR5/6 real L2 same saved run'·'BR5/6 actual browser callbacks'(탭 직렬 정산); 후보: run,economy,recovery,guard | Node/브라우저 실행 일부 관찰 | PARTIAL | 필요: 락 실패/시간초과 미검증 | AR-I-P01 | K01, M04, A01 |
| F37-01 | P02.telemetry | `main.logRun`:3591, `main.renderLog`:1645 | —; 후보: endgame,mates,guard | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-P02 | A01 |
| F37-02 | P02.telemetry | `playlog.partsEvent`:131, `playlog.summarizeParts`:164 | —; 후보: endgame,mates,guard | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-P02 | primary; interface owner as needed |
| F37-03 | P02.telemetry | `insight.upgLimit`:34, `insight.bossEtaOf`:61, `insight.nearMiss`:136 | —; 후보: endgame,mates,guard | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-P02 | primary; interface owner as needed |
| F38-01 | K01.rng | `core.hash`:246, `core.rand`:255, `core.stateHash`:7527 | E-RNG/E-CAMP(Node); endgame:'1회차 캠페인의 stateHash'=4115398684; run:'결정성: 같은 입력이면 같은 상태'; 후보: run,endgame,bots,raidfront | Node 실행 assertion 직접 | VERIFIED | legacy VERIFIED; K01 신규 구현 차등 | AR-I-K01 | B01, P01 |
| F38-02 | T01.bot | `core.botTarget`:6664, `core.botInput`:6883 | E-CAMP; 후보: run,endgame,bots,raidfront | Node oracle 재현 표본+후속 차등 | PARTIAL | 필요 | AR-I-T01 | primary; interface owner as needed |
| F38-03 | G01.calibration | `core.expectAt`:450, `core.calibrateLevel`:7010, `core.calibrate`:7324, `core.prepareCycle`:6981 | —; 후보: run,endgame,bots,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-G01 | B01, B03, K01, C01 |
| F38-04 | G01.calibration | `core.useCal`:434, `core.useCyc`:438, `core.useRaid`:3282 | E-CAMP; 후보: run,endgame,bots,raidfront | Node oracle 재현 표본+후속 차등 | PARTIAL | 필요 | AR-I-G01 | B01, B03, K01, C01 |
| F38-05 | P03.shell | `sw.VERSION`:2 | —; 후보: run,endgame,bots,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-P03 | primary; interface owner as needed |
| F38-06 | P03.shell | `patch.PATCH`:2 | —; 후보: run,endgame,bots,raidfront | 정적 앵커/후보 시험 조사 | STATIC | 필요 | AR-I-P03 | primary; interface owner as needed |


## 추가 인수
협업 열은 후보 책임(동일 ID의 다중 담당 계약/fixture), primary ownership 및 ID는 불변. 실제 CI 28 전체 파일+endgame 1 case 성공(407 pass/23 todo/0 fail)이나 assertion-to-ID 전수 매핑은 하지 않으므로 증거 상태 분포를 임의 승격하지 않는다. AR-T01-INVENTORY의 실제 anchor 및 seam proof를 B01/B03에 연결하고 G02/M02/M04/P01/A01은 즉시 보상/체크포인트 경계를 공동 확인한다. UI BLOCKED는 개별 기능 입증 미완료라는 뜻이며 기존 브라우저 suite 전체 미실행이라는 뜻은 아니다.
