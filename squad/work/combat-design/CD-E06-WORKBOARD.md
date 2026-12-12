# CD-E06 작업판 — 기존 237개 정적 행

기준 main 9d926451077acb64c3234c78fb5d74e49284e8ee. E03 인벤토리 원본에서 ID/종류/출처만 추출한 할당표(237 unique). 이 표는 실행 증거 또는 실제 등록 ID를 의미하지 않는다. 원본의 효과 및 GAP/DL은 해당 행을 참조한다. 담당은 자신의 CD-E06-{AB,C,D1,D2}-RESULT.md에 각 행의 처리 결과를 작성하고 T가 집계한다. 병렬 담당은 이 공통 표를 편집하지 않는다.

처리 분류: registered / alias / tuning / external / inactive / hold. registered 및 alias는 실제 namespace:id 참조 필수, tuning은 정의의 필드 경로, external은 owner와 인수 명령/게이트, inactive는 원본 활성 근거·보류 또는 등록 비활성, hold는 사유·사용자 결정·owner/게이트. 비활성은 처리 분류와 별도로 activation 상태를 명시할 수 있다. 한 행에 여러 참조 가능. 모든 행의 상태는 현재 PENDING.

| 인벤토리 ID | 담당 | 기존 출처 | 착수 상태 |
|---|---|---|---|
| weapon:rifle | A | roster.js:787 #GUNS/GUNK | PENDING |
| weapon:shotgun | A | roster.js:788 #GUNS/GUNK | PENDING |
| weapon:marksman | A | roster.js:789 #GUNS/GUNK | PENDING |
| ammo:pierce | A | roster.js:357 #AMMO/AMMO_NUM | PENDING |
| ammo:burst | A | roster.js:358 #AMMO/AMMO_NUM | PENDING |
| ammo:rapid | A | roster.js:359 #AMMO/AMMO_NUM | PENDING |
| ammo:frost | A | roster.js:360 #AMMO/AMMO_NUM | PENDING |
| ammo:shock | A | roster.js:362 #AMMO/AMMO_NUM | PENDING |
| ammo:acid | A | roster.js:363 #AMMO/AMMO_NUM | PENDING |
| ammo:cure | A | roster.js:364 #AMMO/AMMO_NUM | PENDING |
| kit:mungchi | B | roster.js:84 #HEROES/heroVal | PENDING |
| kit:bori | B | roster.js:97 #HEROES/heroVal | PENDING |
| kit:nabi | B | roster.js:108 #HEROES/heroVal | PENDING |
| kit:fox | B | roster.js:119 #HEROES/heroVal | PENDING |
| kit:penguin | B | roster.js:128 #HEROES/heroVal | PENDING |
| kit:cat | B | roster.js:137 #HEROES/heroVal | PENDING |
| kit:sprite | B | roster.js:146 #HEROES/heroVal | PENDING |
| kit:newt | B | roster.js:155 #HEROES/heroVal | PENDING |
| kit:puppy | B | roster.js:164 #HEROES/heroVal | PENDING |
| support:fox | B | roster.js:253 #PETS/MATES | PENDING |
| support:penguin | B | roster.js:258 #PETS/MATES | PENDING |
| support:cat | B | roster.js:263 #PETS/MATES | PENDING |
| support:sprite | B | roster.js:268 #PETS/MATES | PENDING |
| support:newt | B | roster.js:273 #PETS/MATES | PENDING |
| support:puppy | B | roster.js:278 #PETS/MATES | PENDING |
| support:mungchi | B | roster.js:284 #PETS/MATES | PENDING |
| support:bori | B | roster.js:289 #PETS/MATES | PENDING |
| support:nabi | B | roster.js:294 #PETS/MATES | PENDING |
| special:medic | A | roster.js:14 #UNITS/unitVal | PENDING |
| special:sniper | A | roster.js:24 #UNITS/unitVal | PENDING |
| special:rocket | A | roster.js:34 #UNITS/unitVal | PENDING |
| special:flame | A | roster.js:48 #UNITS/unitVal | PENDING |
| foe:grunt | C | catalog/combat-tuning.js:27 #FOE_BASE | PENDING |
| foe:runner | C | catalog/combat-tuning.js:28 #FOE_BASE | PENDING |
| foe:brute | C | catalog/combat-tuning.js:29 #FOE_BASE | PENDING |
| foe:spit | C | catalog/combat-tuning.js:30 #FOE_BASE | PENDING |
| elite:toxic | C | catalog/combat-data.js:14 #eliteProfiles | PENDING |
| elite:split | C | catalog/combat-data.js:15 #eliteProfiles | PENDING |
| elite:shield | C | catalog/combat-data.js:15 #eliteProfiles | PENDING |
| elite:bomb | C | catalog/combat-data.js:15 #eliteProfiles | PENDING |
| elite:cart | C | catalog/combat-data.js:15 #eliteProfiles | PENDING |
| elite:leap | C | catalog/combat-data.js:15 #eliteProfiles | PENDING |
| elite:healer | C | catalog/combat-data.js:15 #eliteProfiles | PENDING |
| elite:thief | C | catalog/combat-data.js:16 #eliteProfiles | PENDING |
| elite:firez | C | catalog/combat-data.js:16 #eliteProfiles | PENDING |
| elite:mole | C | catalog/combat-data.js:16 #eliteProfiles | PENDING |
| elite:cannon | C | catalog/combat-data.js:16 #eliteProfiles | PENDING |
| elite:ice | C | catalog/combat-data.js:16 #eliteProfiles | PENDING |
| pattern:slam | C | roster.js:600 #BOSS_PAT | PENDING |
| pattern:volley | C | roster.js:601 #BOSS_PAT | PENDING |
| pattern:line | C | roster.js:602 #BOSS_PAT | PENDING |
| pattern:charge | C | roster.js:603 #BOSS_PAT | PENDING |
| pattern:wide | C | roster.js:605 #BOSS_PAT | PENDING |
| pattern:double | C | roster.js:606 #BOSS_PAT | PENDING |
| pattern:drumroll | C | roster.js:608 #BOSS_PAT | PENDING |
| pattern:firespray | C | roster.js:609 #BOSS_PAT | PENDING |
| boss:desert | C | roster.js:999 #BIOMES | PENDING |
| boss:snow | C | roster.js:1000 #BIOMES | PENDING |
| boss:city | C | roster.js:1001 #BIOMES | PENDING |
| boss:forest | C | roster.js:1002 #BIOMES | PENDING |
| boss:lava | C | roster.js:1003 #BIOMES | PENDING |
| boss:park | C | roster.js:1004 #BIOMES | PENDING |
| obstacle:door | C | roster.js:436 #OBSTACLES | PENDING |
| obstacle:drum | C | roster.js:437 #OBSTACLES | PENDING |
| obstacle:shield | C | roster.js:438 #OBSTACLES | PENDING |
| trap:roll | C | catalog/combat-tuning.js:3 #TRAP3 | PENDING |
| trap:cart | C | catalog/combat-tuning.js:4 #TRAP3 | PENDING |
| trap:fire | C | catalog/combat-tuning.js:5 #TRAP3 | PENDING |
| trap:rock | C | catalog/combat-tuning.js:6 #TRAP3 | PENDING |
| trap:heal | C | catalog/combat-tuning.js:8 #TRAP3 | PENDING |
| trap:firez | C | catalog/combat-tuning.js:9 #TRAP3 | PENDING |
| trap:mine | C | catalog/combat-tuning.js:10 #TRAP3 | PENDING |
| trap:wind | C | catalog/combat-tuning.js:11 #TRAP3 | PENDING |
| trap:cannon | C | catalog/combat-tuning.js:12 #TRAP3 | PENDING |
| trap:ice | C | catalog/combat-tuning.js:13 #TRAP3 | PENDING |
| trap:overlap | C | catalog/combat-tuning.js:14 #TRAP3 | PENDING |
| trap:shutter | C | catalog/combat-tuning.js:16 #TRAP3 | PENDING |
| trap:mole | C | catalog/combat-tuning.js:17 #TRAP3 | PENDING |
| trap:bossRoll | C | catalog/combat-tuning.js:18 #TRAP3 | PENDING |
| trap:bossFire | C | catalog/combat-tuning.js:19 #TRAP3 | PENDING |
| facility:barricade | D1 | defense.js:45 #FACS / facilities.js FACILITY_TRIAL | PENDING |
| facility:tower | D1 | defense.js:46 #FACS / facilities.js FACILITY_TRIAL | PENDING |
| facility:lamp | D1 | defense.js:47 #FACS / facilities.js FACILITY_TRIAL | PENDING |
| facility:bell | D1 | defense.js:48 #FACS / facilities.js FACILITY_TRIAL | PENDING |
| facility:magazine | D1 | defense.js:49 #FACS / facilities.js FACILITY_TRIAL | PENDING |
| facility:infirmary | D1 | defense.js:50 #FACS / facilities.js FACILITY_TRIAL | PENDING |
| facility:mg_tower | D1 | defense.js:51 #FACS / facilities.js FACILITY_TRIAL | PENDING |
| facility:mortar | D1 | defense.js:52 #FACS / facilities.js FACILITY_TRIAL | PENDING |
| relic:compass | D1 | roster.js:466 #RELICS/RELIC_CUT/RELIC_REGION | PENDING |
| relic:dice | D1 | roster.js:467 #RELICS/RELIC_CUT/RELIC_REGION | PENDING |
| relic:megaphone | D1 | roster.js:468 #RELICS/RELIC_CUT/RELIC_REGION | PENDING |
| relic:coil | D1 | roster.js:469 #RELICS/RELIC_CUT/RELIC_REGION | PENDING |
| relic:loot | D1 | roster.js:470 #RELICS/RELIC_CUT/RELIC_REGION | PENDING |
| relic:scope | D1 | roster.js:471 #RELICS/RELIC_CUT/RELIC_REGION | PENDING |
| relic:fourth | D1 | roster.js:472 #RELICS/RELIC_CUT/RELIC_REGION | PENDING |
| relic:resonator | D1 | roster.js:473 #RELICS/RELIC_CUT/RELIC_REGION | PENDING |
| relic:pledge | D1 | roster.js:474 #RELICS/RELIC_CUT/RELIC_REGION | PENDING |
| relic:drum | D1 | roster.js:475 #RELICS/RELIC_CUT/RELIC_REGION | PENDING |
| relic:bag | D1 | roster.js:476 #RELICS/RELIC_CUT/RELIC_REGION | PENDING |
| relic:charge | D1 | roster.js:477 #RELICS/RELIC_CUT/RELIC_REGION | PENDING |
| relic:ladder | D1 | roster.js:478 #RELICS/RELIC_CUT/RELIC_REGION | PENDING |
| relic:pouch | D1 | roster.js:479 #RELICS/RELIC_CUT/RELIC_REGION | PENDING |
| relic:ward | D1 | roster.js:480 #RELICS/RELIC_CUT/RELIC_REGION | PENDING |
| relic:lucky | D1 | roster.js:481 #RELICS/RELIC_CUT/RELIC_REGION | PENDING |
| relic:guard | D1 | roster.js:483 #RELICS/RELIC_CUT/RELIC_REGION | PENDING |
| relic:hoard | D1 | roster.js:484 #RELICS/RELIC_CUT/RELIC_REGION | PENDING |
| relic:boots | D1 | roster.js:485 #RELICS/RELIC_CUT/RELIC_REGION | PENDING |
| relic:cryo | D1 | roster.js:486 #RELICS/RELIC_CUT/RELIC_REGION | PENDING |
| relic:powder | D1 | roster.js:487 #RELICS/RELIC_CUT/RELIC_REGION | PENDING |
| relic:ap | D1 | roster.js:488 #RELICS/RELIC_CUT/RELIC_REGION | PENDING |
| relic:manual | D1 | roster.js:489 #RELICS/RELIC_CUT/RELIC_REGION | PENDING |
| mutation:armor | D1 | roster.js:512 #MUTATIONS | PENDING |
| mutation:swarm | D1 | roster.js:513 #MUTATIONS | PENDING |
| mutation:rush | D1 | roster.js:514 #MUTATIONS | PENDING |
| mutation:rage | D1 | roster.js:515 #MUTATIONS | PENDING |
| mutation:thick | D1 | roster.js:516 #MUTATIONS | PENDING |
| mutation:fog | D1 | roster.js:517 #MUTATIONS | PENDING |
| mutation:sawroad | D1 | roster.js:518 #MUTATIONS | PENDING |
| mutation:hurry | D1 | roster.js:519 #MUTATIONS | PENDING |
| mutation:night | D1 | roster.js:520 #MUTATIONS | PENDING |
| mutation:thieves | D1 | roster.js:521 #MUTATIONS | PENDING |
| mutation:rollroad | D1 | roster.js:522 #MUTATIONS | PENDING |
| mutation:fireroad | D1 | roster.js:523 #MUTATIONS | PENDING |
| mutation:minefield | D1 | roster.js:524 #MUTATIONS | PENDING |
| mutation:tunnel | D1 | roster.js:525 #MUTATIONS | PENDING |
| combo:pierceBurst | D2 | roster.js:419 #COMBOS + Object.assign / COMBO_IDS2 | PENDING |
| combo:frostSniper | D2 | roster.js:420 #COMBOS + Object.assign / COMBO_IDS2 | PENDING |
| combo:burstRocket | D2 | roster.js:421 #COMBOS + Object.assign / COMBO_IDS2 | PENDING |
| combo:pierceSniper | D2 | roster.js:422 #COMBOS + Object.assign / COMBO_IDS2 | PENDING |
| combo:rapidMungchi | D2 | roster.js:423 #COMBOS + Object.assign / COMBO_IDS2 | PENDING |
| combo:frostFlame | D2 | roster.js:425 #COMBOS + Object.assign / COMBO_IDS2 | PENDING |
| combo:rapidRocket | D2 | roster.js:923 #COMBOS + Object.assign / COMBO_IDS2 | PENDING |
| combo:burstFlame | D2 | roster.js:924 #COMBOS + Object.assign / COMBO_IDS2 | PENDING |
| combo:frostMedic | D2 | roster.js:925 #COMBOS + Object.assign / COMBO_IDS2 | PENDING |
| combo:shockRocket | D2 | roster.js:927 #COMBOS + Object.assign / COMBO_IDS2 | PENDING |
| combo:acidSniper | D2 | roster.js:928 #COMBOS + Object.assign / COMBO_IDS2 | PENDING |
| combo:cureMedic | D2 | roster.js:929 #COMBOS + Object.assign / COMBO_IDS2 | PENDING |
| supply:men | D1 | roster.js:618 #SUPPLY/SUPPLY_IDS | PENDING |
| supply:legend | D1 | roster.js:619 #SUPPLY/SUPPLY_IDS | PENDING |
| supply:revive | D1 | roster.js:620 #SUPPLY/SUPPLY_IDS | PENDING |
| supply:relic | D1 | roster.js:621 #SUPPLY/SUPPLY_IDS | PENDING |
| upgrade:start | D1 | store.js:482 #UPGRADES | PENDING |
| upgrade:fire | D1 | store.js:483 #UPGRADES | PENDING |
| upgrade:coin | D1 | store.js:484 #UPGRADES | PENDING |
| final:start | D1 | roster.js:199 #FINALS/FIN | PENDING |
| final:fire | D1 | roster.js:200 #FINALS/FIN | PENDING |
| final:coin | D1 | roster.js:201 #FINALS/FIN | PENDING |
| lab:card4 | D1 | lab.js:10 #LAB_ROWS/LAB_RUN | PENDING |
| lab:rr | D1 | lab.js:10 #LAB_ROWS/LAB_RUN | PENDING |
| lab:crate | D1 | lab.js:11 #LAB_ROWS/LAB_RUN | PENDING |
| lab:trap | D1 | lab.js:11 #LAB_ROWS/LAB_RUN | PENDING |
| lab:sp2 | D1 | lab.js:12 #LAB_ROWS/LAB_RUN | PENDING |
| lab:fx1 | D1 | lab.js:12 #LAB_ROWS/LAB_RUN | PENDING |
| lab:men | D1 | lab.js:13 #LAB_ROWS/LAB_RUN | PENDING |
| lab:gun2 | D1 | lab.js:13 #LAB_ROWS/LAB_RUN | PENDING |
| lab:tier | D1 | lab.js:14 #LAB_ROWS/LAB_RUN | PENDING |
| lab:rr2 | D1 | lab.js:14 #LAB_ROWS/LAB_RUN | PENDING |
| lab:coin | D1 | lab.js:15 #LAB_ROWS/LAB_RUN | PENDING |
| lab:sig | D1 | lab.js:15 #LAB_ROWS/LAB_RUN | PENDING |
| equipment:sandbag | D1 | defense.js:57 #KITS/raidOpts | PENDING |
| equipment:scope | D1 | defense.js:58 #KITS/raidOpts | PENDING |
| equipment:flare | D1 | defense.js:59 #KITS/raidOpts | PENDING |
| equipment:ammo | D1 | defense.js:60 #KITS/raidOpts | PENDING |
| equipment:kit | D1 | defense.js:61 #KITS/raidOpts | PENDING |
| equipment:megaphone | D1 | defense.js:62 #KITS/raidOpts | PENDING |
| guardclass:sniper | D1 | guard.js:32 #CLASSES | PENDING |
| guardclass:heavy | D1 | guard.js:33 #CLASSES | PENDING |
| guardclass:engineer | D1 | guard.js:34 #CLASSES | PENDING |
| guardclass:medic | D1 | guard.js:35 #CLASSES | PENDING |
| guardclass:scout | D1 | guard.js:36 #CLASSES | PENDING |
| evo1:pierce | D2 | roster.js:759 #FX_EVO | PENDING |
| evo1:burst | D2 | roster.js:759 #FX_EVO | PENDING |
| evo1:rapid | D2 | roster.js:759 #FX_EVO | PENDING |
| evo1:frost | D2 | roster.js:759 #FX_EVO | PENDING |
| evo1:shock | D2 | roster.js:759 #FX_EVO | PENDING |
| evo1:acid | D2 | roster.js:759 #FX_EVO | PENDING |
| evo1:cure | D2 | roster.js:759 #FX_EVO | PENDING |
| evo2:pierce | D2 | roster.js:760 #FX_EVO2 | PENDING |
| evo2:burst | D2 | roster.js:760 #FX_EVO2 | PENDING |
| evo2:rapid | D2 | roster.js:760 #FX_EVO2 | PENDING |
| evo2:frost | D2 | roster.js:760 #FX_EVO2 | PENDING |
| evo2:shock | D2 | roster.js:760 #FX_EVO2 | PENDING |
| evo2:acid | D2 | roster.js:760 #FX_EVO2 | PENDING |
| evo2:cure | D2 | roster.js:760 #FX_EVO2 | PENDING |
| gunevo1:rifle | D2 | roster.js:792 #GUN_EVO | PENDING |
| gunevo1:shotgun | D2 | roster.js:792 #GUN_EVO | PENDING |
| gunevo1:marksman | D2 | roster.js:792 #GUN_EVO | PENDING |
| gunevo2:rifle | D2 | roster.js:795 #GUN_EVO2 | PENDING |
| gunevo2:shotgun | D2 | roster.js:795 #GUN_EVO2 | PENDING |
| gunevo2:marksman | D2 | roster.js:795 #GUN_EVO2 | PENDING |
| spevo1:sniper | D2 | roster.js:916 #SP_EVO | PENDING |
| spevo1:rocket | D2 | roster.js:917 #SP_EVO | PENDING |
| spevo1:flame | D2 | roster.js:918 #SP_EVO | PENDING |
| spevo1:medic | D2 | roster.js:919 #SP_EVO | PENDING |
| spevo2:sniper | D2 | roster.js:910 #SP_EVO2 | PENDING |
| spevo2:rocket | D2 | roster.js:911 #SP_EVO2 | PENDING |
| spevo2:flame | D2 | roster.js:912 #SP_EVO2 | PENDING |
| spevo2:medic | D2 | roster.js:913 #SP_EVO2 | PENDING |
| enh:pierce.rare | D2 | roster.js:845 #ENH | PENDING |
| enh:pierce.legend | D2 | roster.js:846 #ENH | PENDING |
| enh:burst.rare | D2 | roster.js:849 #ENH | PENDING |
| enh:burst.legend | D2 | roster.js:850 #ENH | PENDING |
| enh:rapid.rare | D2 | roster.js:853 #ENH | PENDING |
| enh:rapid.legend | D2 | roster.js:854 #ENH | PENDING |
| enh:frost.rare | D2 | roster.js:857 #ENH | PENDING |
| enh:frost.legend | D2 | roster.js:858 #ENH | PENDING |
| enh:sniper.rare | D2 | roster.js:861 #ENH | PENDING |
| enh:sniper.legend | D2 | roster.js:862 #ENH | PENDING |
| enh:rocket.rare | D2 | roster.js:865 #ENH | PENDING |
| enh:rocket.legend | D2 | roster.js:866 #ENH | PENDING |
| enh:flame.rare | D2 | roster.js:869 #ENH | PENDING |
| enh:flame.legend | D2 | roster.js:870 #ENH | PENDING |
| enh:shock.rare | D2 | roster.js:873 #ENH | PENDING |
| enh:shock.legend | D2 | roster.js:874 #ENH | PENDING |
| enh:acid.rare | D2 | roster.js:877 #ENH | PENDING |
| enh:acid.legend | D2 | roster.js:878 #ENH | PENDING |
| enh:cure.rare | D2 | roster.js:881 #ENH | PENDING |
| enh:cure.legend | D2 | roster.js:882 #ENH | PENDING |
| enh:rifle.rare | D2 | roster.js:885 #ENH | PENDING |
| enh:rifle.legend | D2 | roster.js:886 #ENH | PENDING |
| enh:shotgun.rare | D2 | roster.js:889 #ENH | PENDING |
| enh:shotgun.legend | D2 | roster.js:890 #ENH | PENDING |
| enh:marksman.rare | D2 | roster.js:893 #ENH | PENDING |
| enh:marksman.legend | D2 | roster.js:894 #ENH | PENDING |
| enh:medic.rare | D2 | roster.js:897 #ENH | PENDING |
| enh:medic.legend | D2 | roster.js:898 #ENH | PENDING |
| card:gun | D1 | core.js:2167 #CARD/makeOffer*/pickCard* | PENDING |
| card:curse | D1 | core.js:2168 #CARD/makeOffer*/pickCard* | PENDING |
| card:gunlv | D1 | core.js:2169 #CARD/makeOffer*/pickCard* | PENDING |
| card:unit | D1 | core.js:2170 #CARD/makeOffer*/pickCard* | PENDING |
| card:fx | D1 | core.js:2177 #CARD/makeOffer*/pickCard* | PENDING |
| card:relic | D1 | core.js:2183 #CARD/makeOffer*/pickCard* | PENDING |
| card:men | D1 | core.js:2187 #CARD/makeOffer*/pickCard* | PENDING |
| card:ammo | D1 | core.js:2196 #CARD/makeOffer*/pickCard* | PENDING |
| cons:guard | D1 | defense.js:28 #DEF.cons | PENDING |
| cons:ammo | D1 | defense.js:29 #DEF.cons | PENDING |
| cons:flare | D1 | defense.js:30 #DEF.cons | PENDING |

집계: {"A":14,"B":18,"C":48,"D1":89,"D2":68}. FOE-BOARD §5 신규 10행은 별도 C 결과에 기록하며 237에는 더하지 않는다. 동적 생성 체크리스트(인벤토리 §2)는 C/D1/G 담당으로 분배하고 기존 공급 정책 보존을 확인한다.
