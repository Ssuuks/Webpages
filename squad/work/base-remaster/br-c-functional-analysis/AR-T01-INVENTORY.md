# AR-T01 call/state/entropy inventory — pinned AS-IS
Product c8e037a9b3da520f09ee154a573154ffab7cd5df; design #279 4bd604cee875a3cf8a8733196c7820a1a4150466. All line numbers below are pinned product file lines. This is evidence for B01 slot design, not the slot contract. Do not infer commutativity or enable inactive combinations. Provider data from roster.js / facilities.js / mode state; B01 serializes shell integration. G02 endless, G03 raid, B02 fire, B03 gate/terrain, B04 actors/boss, B05 hero/special/kit, M02 growth, M03 permanent defense, M04 economy/settlement, P01 persistence, A01 orchestration.

## Tick order (core.js 4045–4157)
| Order | Call / mutation | Conditions, rounding, event/entropy boundary | Collaborators |
|---|---|---|---|
| 0 | RCAP=capFor(s); ev.length=0 | terminal increments endT/tick/t then return; endless offer returns without advancing tick | B01,K01,G02 |
| 1 | tick++,t+=DT,lxTick; radius(q.n); spPk | R computed once before motion/gains/losses; do not recompute later in tick; peak special levels endless only | B01,B05,G02 |
| 2 | tx clamp or dir acceleration; x += vx*DT; slam barrier; edge/div/lane constraints | boots multiplier only bld+relic, boost variant; xPrev matters; fork/lane events once; ladderUse may change side | B01,B03,B04,G02 |
| 3 | advanceRaidFront OR runV,padsUpdate,boostEnd,enterArena OR arena advance | stationary front branch; run z uses boost and cap; arena enters before gates; enterArena 4201–4238 rounds HP twice as applicable, rage/bld multipliers, resets boost, records arena loss/men, charge +.5 or drum +1, cleanup, boss event | B01,B04,G02,G03,B05 |
| 4 | rowsUpdate 4247–4268 | row.done/chosen then applyOp(before,op,v,nMax(s)); add/unit, mul, ceil div, Math.min cap. gate event includes alt mapped with same op before gain/lose. endless gate accumulator; rally bonus only positive add/mul with pet, then gain; unit addSpecial iff alive. | B03,B01,B05,G02 |
| 5 | zonesUpdate; marksUpdate; propsUpdate; sawsUpdate; fogUpdate; foesUpdate | zone n0/n1 round; marks emitted once; R is pre-motion/pre-gate; prop/hazard/foe callbacks can mutate HP, loss, events; see contact below | B03,B04,B01,G02,G03 |
| 6 | fxNewUpdate only bld+fx; spitsUpdate; poolsUpdate; wiped | lose early exits, shield/ward then ceil/floor rules in helpers; wiped clears bullets, petEnd, lose event and returns before facilities/hero/fire | B03,B04,B05,G02 |
| 7 | stepRaidFacilities | only raid.facilityState; callbacks hitFoe(...facility,id), bossHit logs min(d,hp) then subtracts raw d and sets hitT, gain(...id); facility boss hit bypasses hitBossBonus | G03,B02,B04,B01 |
| 8 | heroUpdate | hero present; input skill, kit and id conditions; state and events precede bonus/fire | B05,B01 |
| 9 | boss bonus budget | sum non-medic special levels above 1, nabi cap min(5,lv), Bld BUILD.spBoss else SP_LV_CAP, bld sniper evo; base=cap*dps(q.n,q.tier,s.fireLv); min(old+base*DT,base*1.5) | B04,B02,B05,G02 |
| 10 | fire, bulletsUpdate, specialsUpdate, bossUpdate, wiped | see below; order changes kill/charge/heal/bonus/terminal outcomes | B02,B04,B05,G02,G03 |

## Cross-module boundaries (actual source)
- core 4420–4445: breach/touches → fox active counter except breach/spit (continue) → alive=false,bite event → contactCost → bomb extra max(1,round(n*hit)) + bombBlast, cartBlast side effect → mungchi bld guard round/max1 → frost slow modifier round/max1 → frost legend round/max1 + **early shatter event** → flame legend round/max1 → snapshot frostMedic synergy BEFORE loss (unit may die) → absorbFacilityContact, then damageFacilityOnBreach with resulting cost → lose(cause selected by arena/bomb/brute/foe) → second frost shatter explosion/event if qualifying → heal using **post-facility cost**, not actual losses, max(1,round(cost*comboV)), only if n>0. Dead foe pruning tick&63. Do not move early shatter to later or combine rounds. Owners B04/B05/G02/G03/B01.
- core 3802–3940 lose: early k<=0/n<=0; lab trap floor + shared lossFrac; KIT_IDS kitLoss; active soft bori floor+lossFrac; raid wall consumes/emits before armor floor; endless fin/start def then med (MED_CAUSE) separate floor; field combo one use return; pet block avg or k>40 uses floor+pet.acc else one rand(pb) per k; real=min(q.n,k), stats/lx/seg update; medic emergency transfusion gain/heal/revive can precede loss event; zero n revive medic then supply, else facility loss/cause/death; non-gate pool share (stomp excluded), bori/synergy, pet kit avg or draws per real; facility pool cap/record; relic guard before special loss. More downstream loss handling remains B05/B01 fixture scope. Owners B01,B05,G02,G03.
- core 4032–4043 gain: crate puppy round, then lab crate round, then nMax cap; actual delta stats/peak/event. No direct RNG. B01/B03/B05/G02.
- core 4687–4763 fire: heat update, rapid and flame rate multipliers, facilitySupplyRate before fireAcc; discrete volleys, pellet round/cap, heroDmg, weapon and burst, ammo/rapid and bld effects in order; hero range; pet far then wide draw per volley, crit per bullet; avg paths no draw; golden ratio spread deterministic; wide extra count 2*round(b/4) min2. B02/B05/G02/G03.
- core 4774–4874 bulletsUpdate: hit selection then gun hitFoe, noFx around overflow penetration; first hit FX/old ammo after damage; headshot only surviving qualifying foe; shield/armor/pierce conditions; boss raw/base and hitBossBonus excess (4863). B02/B04/B05/G02.
- core 5316–5366 hitFoe: mole underground early return; mark multiplier excluded for facility; ice gun modifier; fox near and rifle stack only gun; dmgLog clamped actual then raw hp decrement, hitT; death marks alive=false then cartBlast/ice slow/firez zone; kill stats/event then eliteDeath; rapid rush, marksman fireAcc or shotgun fxBoom; acid spread (cap 12) only !noFx; fxDeath/cureKill/acidPool conditional; hero charge then pet cheer avg or rand(pc) only cooldown permits; facility by/tag preserved. hitBossBonus 5368–5377 clamps d=min(dmg,b.bonus), records min(d,hp), subtracts d from both, updates hitT. B02/B04/B05/G02/G03.
- core 6499–6602 specialsUpdate: D0=dps*heroDmg, active newt multiplier; medic floor min(healAcc,pool), heal event then rare CD reduction/breath; nabi rocket synergyOf(lv), mungchi flame width synergy only active; nabi shots/snipe; chain hitFoe then zap; rocket hitBossBonus then boom, legend cluster count round and two rand(s) per cluster. No blanket integer rounding. B05/B02/B04/G02.
- core 5696–5745 bossUpdate: endless dead guard, dead flag/wait/boss count, seg log, cure gain, bld reset/mutRoll on super, bank coins, clear foes/spits, bossDead then perfect bonus (round) then segClear then bossClear; next tick wait/card generation/next segment; no permanent award inside core. G02/B04/B05/M04/A01.
- G03 facilities.js providers: absorbFacilityContact, recordFacilityLoss, facilitySupplyRate, facilityMoveRate, stepRaidFacilities, damageFacilityOnBreach imported at core:1; B01/G03 must exercise facility destruction/breach/loss pool and direct boss hit order; existing drfacilities/drgrowth/raidfront CI is supplemental evidence.

## Mutable module state (not all belongs to battle snapshot)
| Symbol / anchor | Read/write lifetime and risk | Owner / next check |
|---|---|---|
| RCAP 274,1740–43,1932–34,3432–33,4046,6665 | capFor per step; generation save/restore; bot/helper writes too; radius depends on ambient value | B01/G01/G02/G03/K01; interleaved states |
| LEARN_ON/TEACH 48–52,1741–43,1933–34 | temporary build known/teach, finally restored; branches change draws | G01/G02/C01; generation order |
| NCAP/GK/LEAKT 71,601,810,1954–55,1969,1991 | segment build sets globals, finally reset to defaults (not old nested values); applyOp default NCAP | G01/G02/B03/K01; reentrant generation |
| CALT/CYCT/RAIDT 432–438,3281–82 | mutable table injection; useCal clears cache/par/ratio, useCyc clears cache/par, useRaid assignment only | G01/G03/C01; replacement and cache invalidation |
| cache/parCache/ratioCache 6952,6963,6968,6991,7289–96,7402–21 | mutable generation/par caches; key/order/clear behavior can affect fixtures; not saved in snapshot | G01/K01; cold/warm parity |
| noFx 4773,4840–44 | temporary penetration suppression around hitFoe; reset inline, not finally | B02/B04; nested kills |
| fxChainN 5216,5251–5306 | recursion budget increment/decrement | B02/B04/G02; chain limit and order |
| hornSafe 5927,5943–45,5980 | temporary hero bomb safe flag | B05/B04; counter/horn |
| main data/s/run/mode 54–75, store memory/mode 137–138,461–462, save runMemory/runMemoryOnly 7–8 | application/save globals, permanent + checkpoint keys independent | A01/P01/M04; multi-tab and storage failure |

## RNG
core 255–263 mulberry32 mutates passed object's rs, returns unsigned / 2^32. U/chance consume even if caller supplies p=0/1 unless guarded by short circuit. Separate generator cursors, battle s.rs, pet rs, bot cursors must stay separate. Snapshot clears ev but keeps serializable cursors. Full draw-by-draw inventory below is lexical call-site index, not executed trace or exhaustive dynamic call graph; owner confirms conditional order when extracting. Representative seam records cursor + input/event replay; gate function itself consumes no RNG.
| Permanent entropy | Actual condition / draw order | Owner |
|---|---|---|
| main 1482,1545,2004–05 | raid/campaign run id 1 draw, endless seed if no existing seed then id draw; seed fallback 1 | A01/K01/P01 |
| main 3445–49 | petOpen, super short circuits (0 egg draws), other boss one Math.random vs eggP (core 2755, bag), grantBoss deterministic after draw; save then checkpoint | G02/M02/M04/P01/A01 |
| guard 253–265 | winRaid reward chance branch draws probability then missing blueprint selection if pass; guaranteed reward no draw | M03/M04 |
| defense 210–229,243–264 | auto cost refusal before draw, then won draw; loss applyLoss chooses scar random only when no engineer and no barricade and rest nonempty | M03/M04 |
| roster 322–344 | openEgg missing + no own/pity shortcut skips probability, selection draw; otherwise owned pick; openEggs repeats | M02 |
| mates 56–74,161–167 | insufficient parts no draw; spend then one id draw, pity; callMany repeats; grantBoss deterministic signal and pick | M02/M04 |

### core entropy call-site index (lexical)
- rand: 255, 262, 263
- weighted: 512
- planChunks: 545, 567
- addFoe: 711, 713
- spawnWave: 728, 735, 737, 740, 744, 747, 756
- makeShield: 766
- makeElites: 774
- placeElites: 789
- rowKind: 859
- thinkAdd: 869, 872
- jackCell: 876
- gateChoices: 885, 890, 900, 901, 905, 912, 913, 918, 920, 928, 929, 932, 935, 937, 939, 940, 944, 945, 946, 949, 955, 958
- segMood: 1075
- divAt: 1142, 1143, 1145, 1153, 1165, 1166, 1167, 1172, 1174, 1175, 1177, 1178, 1181, 1183, 1210, 1211, 1219, 1221, 1233, 1238, 1245, 1246, 1247, 1257, 1259, 1262, 1267, 1269, 1271, 1273, 1276, 1278, 1286, 1289, 1290, 1292, 1296, 1308, 1309, 1316, 1318, 1319, 1322, 1335, 1342, 1352, 1354, 1369, 1371, 1375, 1377, 1379, 1380, 1387, 1388, 1389, 1392, 1396, 1415, 1424, 1425, 1426, 1432, 1433, 1451, 1460, 1462, 1464, 1465, 1466, 1467, 1468, 1470, 1473, 1475, 1482, 1483, 1513, 1520, 1524, 1528, 1529, 1530, 1532, 1534, 1535, 1545, 1546, 1568, 1575, 1576
- placeSpecials: 1601, 1612, 1615, 1621, 1633
- buildLevel0: 1754
- buildSegment0: 1939
- terrain46: 2051, 2058, 2059, 2064, 2068, 2079, 2085, 2097, 2104
- placeDrums: 2137, 2140, 2141, 2143, 2147
- makeOffer1: 2319, 2320, 2321
- shuffle: 2476
- fxCrates: 2526
- trap78: 2532, 2533, 2535, 2541, 2547, 2548, 2551, 2553, 2560, 2566, 2569, 2571, 2573, 2575, 2578, 2582, 2585, 2587, 2592, 2596, 2601, 2604, 2606, 2608, 2611
- mutRoll: 2680
- mutSeg: 2706, 2708, 2718, 2721, 2725, 2731
- makeOffer3: 2951, 2954, 2967
- raidElite: 3315, 3326, 3335, 3342, 3343, 3356, 3357, 3364
- raidMutate: 3411, 3412, 3418, 3420, 3423, 3426
- lose: 3862, 3929
- petEnd: 3977
- fire: 4734, 4735, 4750
- hitFoe: 5363
- bossPatUpdate: 5625, 5626, 5665, 5673
- bossUpdate: 5829, 5833, 5862, 5863
- rallyMore: 6090
- petSnipe: 6106
- specialsUpdate: 6597
