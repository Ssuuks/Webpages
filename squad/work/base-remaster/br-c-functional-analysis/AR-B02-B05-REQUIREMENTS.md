# B02–B05 requirements audit

Sources: AS-IS L3, AR-ARCHITECTURE AR-P1-01/03 and R02–R07, 247-ID ownership/evidence, T01 inventory and B01 post-review gates. Original anchors are frozen AS-IS locations. A sampled replay does not prove every branch. Targeted proof below concerns rule behavior, not whole-package architectural acceptance.

| ID / owner | Original requirement and anchor | Active replacement | Evidence and judgment |
|---|---|---|---|
| F02-04 / B02.fire | 자동 일제사격 · `core.fire`:3512, `core.bulletsUpdate`:4774, `core.dps`:267 | projectiles.js: fire/bulletsUpdate/dps | targeted: live unit, boundaries or selected weapon replay |
| F03-01 / B03.gate | 덧셈 게이트 · `core.applyOp`:293, `core.rowsUpdate`:4247 | hazards.js: rowsUpdate/applyGateOperation | targeted: live unit, boundaries or selected weapon replay |
| F03-02 / B03.gate | 뺄셈 게이트 · `core.applyOp`:293, `core.rowsUpdate`:4247 | hazards.js: rowsUpdate/applyGateOperation | targeted: live unit, boundaries or selected weapon replay |
| F03-03 / B03.gate | 곱셈 게이트 · `core.applyOp`:293, `core.UNLOCK`:183 | hazards.js: rowsUpdate/applyGateOperation | targeted: live unit, boundaries or selected weapon replay |
| F03-04 / B03.gate | 나눗셈 게이트 · `core.applyOp`:293, `core.UNLOCK`:183 | hazards.js: rowsUpdate/applyGateOperation | targeted: live unit, boundaries or selected weapon replay |
| F03-05 / B03.gate | 게이트 사격·역전 · `core.cellShot`:4875, `core.raiseCell`:5138 | hazards.js: cellShot/raiseCell | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F03-06 / B03.gate | 선택 칸·세 칸 게이트 · `core.pickCell`:4241, `core.makeRow`:832 | hazards.js: pickCell | targeted: live unit, boundaries or selected weapon replay |
| F03-09 / B03.gate | 특수병 게이트 · `core.placeSpecials`:1589, `core.rowsUpdate`:4247 | hazards.js: rowsUpdate → addSpecial(B05) | targeted: live unit, boundaries or selected weapon replay |
| F04-01 / B03.hazard | 벽 · `core.CHUNK`:1124, `core.hitProp`:5153, `core.propsUpdate`:4296 | hazards.js: propsUpdate/hitProp | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F04-02 / B03.hazard | 보급 상자 · `core.openCrate`:5418, `core.crateGive`:5383 | hazards.js: openCrate/crateGive | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F04-03 / B03.hazard | 열쇠 상자 선택 · `core.CHUNK`:1124, `core.openCrate`:5418 | hazards.js: openCrate + mode layout | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F04-04 / B03.hazard | 철창 구출 · `core.CHUNK`:1124, `core.addSpecial`:4004, `core.hitProp`:5153 | hazards.js: hitProp → addSpecial | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F04-05 / B03.hazard | 장갑문 · `roster.OBSTACLES`:434, `core.hitProp`:5153 | hazards.js: hitProp + B02 doorMul | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F04-06 / B03.hazard | 폭발 드럼통 · `roster.OBSTACLES`:434, `core.drumBlast`:5182, `core.blastWorld`:5219 | hazards.js: drumBlast/blastWorld | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F04-07 / B03.hazard | 왕복 톱날 · `core.sawAt`:6919, `core.sawsUpdate`:4333 | hazards.js: sawsUpdate | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F04-08 / B03.hazard | 함정 길 · `core.GAUNT`:1061, `core.CHUNK`:1124 | hazards.js: marksUpdate/sawsUpdate + mode layout | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F04-16 / B03.hazard | 굴러오는 드럼통 · `core.TRAP3`:25, `core.propsUpdate`:4296 | hazards.js: pushedDrums/drumBlast | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F04-17 / B03.hazard | 셔터 · `core.TRAP3`:25, `core.propsUpdate`:4296 | hazards.js: propsUpdate/shutOpen | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F04-18 / B03.hazard | 불 구역 · `core.TRAP3`:25, `core.roadFire`:6332, `core.flamesUpdate`:6421 | hazards.js: roadFire + B05 flamesUpdate | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F04-19 / B03.hazard | 낙석 · `core.TRAP3`:25, `core.rocksUpdate`:6347 | hazards.js: rocksUpdate | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F04-20 / B03.hazard | 지뢰 · `core.TRAP3`:25, `core.minesUpdate`:6371 | hazards.js: mineBoom/minesUpdate | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F04-22 / B03.hazard | 복합 함정 · `core.TRAP3`:25, `core.CHUNK`:1124 | hazards.js: hazard handlers + G01/G02 composition | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F04-24 / B03.hazard | 독안개 · `core.fogUpdate`:2734, `roster.MUTATIONS`:510 | hazards.js: fogTick + G02 mutation facts | targeted: fractional fog tick; G02 retains mutation levels |
| F04-25 / B03.hazard | 무리 앞 톱날 · `core.PHYS`:44, `core.sawsUpdate`:4333 | hazards.js: sawsUpdate + G02 layout | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-01 / B04.enemy | 기본 적(졸개) · `core.FOE_BASE`:704, `core.foesUpdate`:4366 | opponents.js: foesUpdate/contact | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-02 / B04.enemy | 독침 적 · `core.spitsUpdate`:4581, `core.foesUpdate`:4366 | opponents.js: foesUpdate/spitsUpdate/spitEscape | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-03 / B04.enemy | 오염 정예 · `core.ELITE`:1102, `core.eliteDeath`:4624, `core.poolsUpdate`:4605 | opponents.js: eliteDeath → B03 poolsUpdate | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-04 / B04.enemy | 분열 정예 · `core.ELITE`:1102, `core.eliteDeath`:4624 | opponents.js: eliteDeath | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-05 / B04.enemy | 방패 정예 · `roster.OBSTACLES`:434, `core.hitFoe`:5316 | opponents.js: hitFoe + B02 shield | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-06 / B04.enemy | 자폭 적 · `core.FOE2`:1066, `core.bombBlast`:4487 | opponents.js: bombBlast/contact | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-07 / B04.enemy | 수레 적 · `core.TRAP3`:25, `core.cartBlast`:5177 | opponents.js: cartBlast | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-08 / B04.enemy | 도약 적 · `core.FOE2`:1066, `core.leapStep`:4451 | opponents.js: leapStep | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-09 / B04.enemy | 치유 적 · `core.TRAP3`:25, `core.foesUpdate`:4366 | opponents.js: elites81 | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-10 / B04.enemy | 게이트 도둑 · `core.FOE2`:1066, `core.thiefDrain`:4471 | opponents.js: thiefDrain | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-11 / B04.enemy | 불 적 · `core.TRAP3`:25, `core.foesUpdate`:4366 | opponents.js: elites81/hitFoe | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-12 / B04.enemy | 땅굴 적 · `core.TRAP3`:25, `core.foesUpdate`:4366 | opponents.js: foesUpdate/hitFoe | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-13 / B04.enemy | 대포 적 · `core.TRAP3`:25, `core.foesUpdate`:4366 | opponents.js: foesUpdate/spitsUpdate | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-14 / B04.enemy | 얼음 적 · `core.TRAP3`:25, `core.eliteDeath`:4624 | opponents.js: hitFoe + B02 blastFoe | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-15 / B04.boss | 지역 보스·등급 · `roster.BIOMES`:994, `core.levelTag`:324, `core.segInfo`:1883 | opponents.js: G01/G02 boss choice + U02 display | transferred: G01/G02 selection and U02 presentation |
| F05-16 / B04.boss | 보스 접근·접촉 · `core.bossUpdate`:5696, `core.bossLoss`:5682 | opponents.js: enterArena/bossUpdate | targeted: live unit, boundaries or selected weapon replay |
| F05-17 / B04.boss | 보스 분노 · `core.bossUpdate`:5696 | opponents.js: bossUpdate | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-18 / B04.boss | 보스 넉백 · `roster.BOSS_KNOCK`:624, `core.bossUpdate`:5696 | opponents.js: bossUpdate | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-19 / B04.boss | 내려찍기 · `core.slamZone`:151, `core.slamHits`:5468, `core.bossUpdate`:5696 | opponents.js: bossUpdate/bossLoss | targeted: live unit, boundaries or selected weapon replay |
| F05-20 / B04.boss | 독침 세례 · `roster.BOSS_PAT`:598, `core.bossPatUpdate`:5555 | opponents.js: bossPatUpdate | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-21 / B04.boss | 돌진 · `roster.BOSS_PAT`:598, `core.bossPatUpdate`:5555 | opponents.js: bossPatUpdate | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-22 / B04.boss | 좀비 장벽 · `roster.BOSS_PAT`:598, `core.bossPatUpdate`:5555 | opponents.js: bossPatUpdate | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-23 / B04.boss | 광역·연속 내려찍기 · `roster.BOSS_PAT`:598, `core.bossPatUpdate`:5555 | opponents.js: bossUpdate/bossPatUpdate | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-24 / B04.boss | 드럼통·불 패턴 · `core.TRAP3`:25, `core.bossPatUpdate`:5555 | opponents.js: bossPatUpdate | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-25 / B04.boss | 대왕 페이즈·패턴 배정 · `core.kingPhase`:5536, `core.bossPatsAt`:5494 | opponents.js: kingPhase/kingPats + mode bossPats | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-26 / B04.boss | 공정 예고·피해 제한 · `core.fairWarn`:146, `core.slamFairWarn`:166, `roster.BOSS_FLOOR`:615 | opponents.js: bossLoss + B01 warning geometry | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-27 / B04.enemy | 질주 적 · `core.UNLOCK`:183, `core.foesUpdate`:4366 | opponents.js: foesUpdate + mode generation | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F05-28 / B04.enemy | 거구 적 · `core.BRUTE_X`:346, `core.foesUpdate`:4366 | opponents.js: foesUpdate + mode generation | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F06-01 / B05.skill | 대장 스킬 · `core.heroUpdate`:5886, `core.castHero`:5898, `core.heroWantsAuto`:6142 | kits.js: heroUpdate/castHero/heroWantsAuto | targeted: live unit, boundaries or selected weapon replay |
| F06-02 / B05.skill | 대장별 키트 · `roster.HEROES`:82, `core.kitCast`:5987 | kits.js: kitCast/kitLoss/battleBehaviors | targeted: live unit, boundaries or selected weapon replay |
| F06-03 / B05.skill | 지원 솜씨 · `roster.PETS`:251, `core.petSnipe`:6097, `core.rallyMore`:6085 | kits.js: petSnipe/petPr/rallyMore | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F06-04 / B05.special | 특수병 구출·성장 · `core.addSpecial`:4004, `core.escort`:3996, `roster.UNITS`:12 | kits.js: addSpecial/escort | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F06-05 / B05.special | 의무병 · `roster.UNITS`:12, `core.specialsUpdate`:6499 | kits.js: specialsUpdate medic | targeted: live unit, boundaries or selected weapon replay |
| F06-06 / B05.special | 저격수 · `core.snipe`:6213, `core.snipeTarget`:6193 | kits.js: snipe/snipeTarget/snipeThru | targeted: live unit, boundaries or selected weapon replay |
| F06-07 / B05.special | 로켓병 · `core.rocketTarget`:6293, `core.specialsUpdate`:6499 | kits.js: specialsUpdate/rocketTarget | targeted: live unit, boundaries or selected weapon replay |
| F06-08 / B05.special | 화염병 · `core.flameTarget`:6321, `core.specialsUpdate`:6499 | kits.js: specialsUpdate/flameTarget/flamesUpdate | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F07-01 / B02.weapon | 소총 · `roster.GUNS`:785, `roster.GUN_EVO`:791, `core.fire`:4687 | projectiles.js: gunOf/fire/bulletsUpdate | targeted: live unit, boundaries or selected weapon replay |
| F07-02 / B02.ammo | 관통탄 · `roster.AMMO`:355, `core.fxHit`:5048 | projectiles.js: fxHit2/wallThru | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F07-03 / B02.ammo | 전격 · `core.shockChain`:4903, `roster.AMMO`:355 | projectiles.js: shockChain | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F07-04 / B02.ammo | 부식 · `core.acidAdd`:4932, `core.acidPool`:4943 | projectiles.js: acidAdd/acidPool/fxNewUpdate | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F07-05 / B02.ammo | 치료탄 · `core.cureKill`:4953, `roster.AMMO`:355 | projectiles.js: cureKill | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F07-07 / B02.weapon | 산탄총 · `roster.GUNS`:785, `roster.GUNK`:797, `core.fire`:4687 | projectiles.js: gunOf/fire/bulletsUpdate | targeted: live unit, boundaries or selected weapon replay |
| F07-08 / B02.weapon | 저격총 · `roster.GUNS`:785, `roster.GUNK`:797, `core.gunAims`:4674 | projectiles.js: gunOf/gunAims/fire/bulletsUpdate | targeted: live unit, boundaries or selected weapon replay |
| F07-09 / B02.ammo | 작렬탄 · `roster.AMMO`:355, `core.fxHit`:5048 | projectiles.js: fxHit2/fxSplash/fxDeath | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F07-10 / B02.ammo | 속사탄 · `roster.AMMO`:355, `core.fxHit`:5048 | projectiles.js: fxHit2/fxNewUpdate | partial: source/implementation mapped; per-branch runtime evidence outstanding |
| F07-11 / B02.ammo | 빙결탄 · `roster.AMMO`:355, `core.fxHit`:5048 | projectiles.js: fire/fxNewUpdate + legacy combo providers | partial: source/implementation mapped; per-branch runtime evidence outstanding |

Counts: targeted=18, partial=51, transferred=1. No aggregate PASS.
