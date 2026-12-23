// Numeric/ID-only extraction. See AR-M02-HANDOFF.md for source symbols.
export const PROGRESS_ONLY_JOIN_KINDS = Object.freeze(['c02-clear','c02-ending','c01-c02-perfect']);
/** 호출이 아니라 이야기 진행으로만 합류하는 방식인지 본다. */
export const progressOnlyJoin = kind => PROGRESS_ONLY_JOIN_KINDS.includes(kind);
export const MATES_DATA = [
  {"key":"mungchi","name":"뭉치","order":0,"joinKind":"clear","joinAt":1,"lead":true,"support":true,"weight":1,"stats":[{"key":"pump","atOne":1.2,"atFive":1.4,"scaled":true},{"key":"dmg","atOne":1.12,"atFive":1.25,"scaled":true},{"key":"guard","atOne":0.1,"atFive":0.2,"scaled":true}],"skillCd":16,"skillDuration":5,"match":"flame","variantPassive":true,"variantSkill":true,"supportEffect":"rally","supportChance":[0.12,0.6],"supportParams":[{"key":"mul","value":1.3}]},
  {"key":"fox","name":"모루","order":1,"joinKind":"clear","joinAt":5,"lead":true,"support":true,"weight":1,"stats":[{"key":"near","atOne":1.3,"atFive":1.5,"scaled":true},{"key":"reach","atOne":8,"atFive":8,"scaled":false},{"key":"push","atOne":3.5,"atFive":3.5,"scaled":false},{"key":"stun","atOne":1.2,"atFive":1.2,"scaled":false},{"key":"boss","atOne":0.8,"atFive":0.8,"scaled":false}],"skillCd":15,"skillDuration":3,"variantPassive":false,"variantSkill":false,"supportEffect":"crit","supportChance":[0.02,0.1],"supportParams":[]},
  {"key":"bori","name":"보리","order":2,"joinKind":"stars","joinAt":50,"lead":true,"support":true,"weight":1,"stats":[{"key":"share","atOne":0.08,"atFive":0.18,"scaled":true},{"key":"heal","atOne":0.4,"atFive":0.55,"scaled":true},{"key":"guard","atOne":0.5,"atFive":0.5,"scaled":false},{"key":"shareB","atOne":0.25,"atFive":0.4,"scaled":true}],"skillCd":20,"skillDuration":2.5,"match":"medic","variantPassive":true,"variantSkill":true,"supportEffect":"kit","supportChance":[0.04,0.2],"supportParams":[]},
  {"key":"penguin","name":"방울","order":3,"joinKind":"clear","joinAt":30,"lead":true,"support":true,"weight":1,"stats":[{"key":"range","atOne":1.15,"atFive":1.3,"scaled":true},{"key":"shell","atOne":0.5,"atFive":0.75,"scaled":true},{"key":"shells","atOne":6,"atFive":6,"scaled":false},{"key":"r","atOne":2.4,"atFive":2.4,"scaled":false},{"key":"delay","atOne":1,"atFive":1,"scaled":false}],"skillCd":16,"skillDuration":1.5,"variantPassive":false,"variantSkill":false,"supportEffect":"far","supportChance":[0.07,0.35],"supportParams":[]},
  {"key":"nabi","name":"나비","order":4,"joinKind":"clear","joinAt":25,"lead":true,"support":true,"weight":1,"stats":[{"key":"snipe","atOne":0.08,"atFive":0.13,"scaled":true},{"key":"every","atOne":1.8,"atFive":1.8,"scaled":false},{"key":"boost","atOne":0.15,"atFive":0.3,"scaled":true},{"key":"shot","atOne":0.25,"atFive":0.35,"scaled":true},{"key":"shots","atOne":8,"atFive":8,"scaled":false}],"skillCd":15,"skillDuration":3,"match":"sniper","variantPassive":false,"variantSkill":false,"supportEffect":"snipe","supportChance":[0.15,0.6],"supportParams":[{"key":"every","value":2},{"key":"dmg","value":0.8}]},
  {"key":"cat","name":"쪽지","order":5,"joinKind":"clear","joinAt":45,"lead":true,"support":true,"weight":1,"stats":[{"key":"paper","atOne":0.2,"atFive":0.35,"scaled":true}],"skillCd":16,"skillDuration":0.5,"variantPassive":false,"variantSkill":false,"supportEffect":"wide","supportChance":[0.06,0.3],"supportParams":[]},
  {"key":"sprite","name":"이슬","order":6,"joinKind":"clear","joinAt":65,"lead":true,"support":true,"weight":1,"stats":[{"key":"rope","atOne":0.42,"atFive":0.5,"scaled":true},{"key":"pull","atOne":0.5,"atFive":0.6,"scaled":true}],"skillCd":16,"skillDuration":2,"variantPassive":false,"variantSkill":false,"supportEffect":"block","supportChance":[0.04,0.18],"supportParams":[]},
  {"key":"newt","name":"영차","order":7,"joinKind":"clear","joinAt":80,"lead":true,"support":true,"weight":1,"stats":[{"key":"song","atOne":0.5,"atFive":0.7,"scaled":true},{"key":"fire","atOne":1.6,"atFive":1.9,"scaled":true},{"key":"cut","atOne":0.5,"atFive":0.5,"scaled":false}],"skillCd":16,"skillDuration":4,"variantPassive":false,"variantSkill":false,"supportEffect":"cheer","supportChance":[0.1,0.5],"supportParams":[]},
  {"key":"puppy","name":"짤랑","order":8,"joinKind":"c02-clear","joinAt":15,"lead":true,"support":true,"weight":1,"stats":[{"key":"deal","atOne":0.2,"atFive":0.3,"scaled":true},{"key":"sale","atOne":0.08,"atFive":0.12,"scaled":true},{"key":"ahead","atOne":22,"atFive":22,"scaled":false}],"skillCd":16,"skillDuration":0.5,"variantPassive":false,"variantSkill":false,"supportEffect":"coin","supportChance":[0.05,0.25],"supportParams":[]},
  {"key":"eutteum","name":"으뜸","order":9,"joinKind":"c02-ending","joinAt":90,"lead":true,"support":true,"weight":1,"stats":[],"skillCd":17,"skillDuration":5,"variantPassive":false,"variantSkill":false,"supportEffect":"knockback-sniper","supportChance":[0.1,0.19],"supportParams":[]},
  {"key":"click","name":"딸깍","order":10,"joinKind":"c01-c02-perfect","joinAt":90,"lead":true,"support":true,"weight":1,"stats":[],"skillCd":22,"variantPassive":false,"variantSkill":false,"supportEffect":"stay","supportChance":[0.05,0.1],"supportParams":[]},
];
export const AMMO_DATA = [
  {"key":"pierce","order":0,"stars":0,"endlessOnly":false,"chapter":0},
  {"key":"burst","order":1,"stars":40,"endlessOnly":false,"chapter":0},
  {"key":"rapid","order":2,"stars":70,"endlessOnly":false,"chapter":0},
  {"key":"frost","order":3,"stars":100,"endlessOnly":false,"chapter":0},
  {"key":"shock","order":4,"stars":130,"endlessOnly":true,"chapter":2},
  {"key":"acid","order":5,"stars":0,"endlessOnly":true,"chapter":4},
  {"key":"cure","order":6,"stars":190,"endlessOnly":true,"chapter":5}
];
export const GUN_DATA = [
  {"key":"rifle","order":0,"stars":0,"default":true},
  {"key":"shotgun","order":1,"stars":50,"default":false},
  {"key":"marksman","order":2,"stars":90,"default":false}
];
export const COMBO_DATA = [
  {"key":"pierceBurst","order":0,"campaignRules":true,"endlessRules":false,"need":["ammo:pierce","ammo:burst"]},
  {"key":"frostSniper","order":1,"campaignRules":true,"endlessRules":false,"need":["ammo:frost","special:sniper"]},
  {"key":"burstRocket","order":2,"campaignRules":true,"endlessRules":false,"need":["ammo:burst","special:rocket"]},
  {"key":"pierceSniper","order":3,"campaignRules":true,"endlessRules":true,"need":["ammo:pierce","special:sniper"]},
  {"key":"rapidMungchi","order":4,"campaignRules":true,"endlessRules":true,"need":["ammo:rapid","mate:mungchi"]},
  {"key":"frostFlame","order":5,"campaignRules":true,"endlessRules":false,"need":["ammo:frost","special:flame"]},
  {"key":"rapidRocket","order":6,"campaignRules":false,"endlessRules":true,"need":["ammo:rapid","special:rocket"]},
  {"key":"burstFlame","order":7,"campaignRules":false,"endlessRules":true,"need":["ammo:burst","special:flame"]},
  {"key":"frostMedic","order":8,"campaignRules":false,"endlessRules":true,"need":["ammo:frost","special:medic"]},
  {"key":"shockRocket","order":9,"campaignRules":false,"endlessRules":true,"need":["ammo:shock","special:rocket"]},
  {"key":"acidSniper","order":10,"campaignRules":false,"endlessRules":true,"need":["ammo:acid","special:sniper"]},
  {"key":"cureMedic","order":11,"campaignRules":false,"endlessRules":true,"need":["ammo:cure","special:medic"]}
];
// store.upgCost is still a live legacy caller. Share this plain data with C01
// without compiling a catalog from the legacy pricing query.
export const BASIC_UPGRADE_PRICE = Object.freeze({base:40,grow:1.5,levelsPerBand:10,bandGain:0.7});
export const ROSTER_RULES = {
  basicUpgradePrice: BASIC_UPGRADE_PRICE,
  leaderAfterTable: {base:200,perLevel:200},
  resonancePrice: {base:10,perStep:2},
  radioPity: {decorRequired:2,discount:1},
  sortie: {startPerLevel:2,coinPctPerLevel:10},
  "slotCost": [
    0,
    3000,
    8000
  ],
  "chapters": [
    2,
    0,
    0,
    0,
    3
  ],
  "starCost": [
    5,
    9,
    13,
    17
  ],
  "heroCost": [
    0,
    150,
    300,
    500,
    800
  ],
  "stageUpg": [
    10,
    20,
    25,
    30
  ],
  "stageHero": [
    5,
    7,
    8,
    9
  ],
  "upgCapByLevel": [
    1,
    2,
    2,
    3,
    3,
    4,
    4,
    4,
    4,
    5,
    5,
    5,
    5,
    5,
    5,
    6,
    6,
    6,
    6,
    6,
    6,
    7,
    7,
    7,
    7,
    7,
    7,
    7,
    8,
    8,
    8,
    8,
    8,
    8,
    8,
    8,
    8,
    9,
    9,
    9,
    9,
    9,
    9,
    9,
    9,
    9,
    9,
    9,
    10,
    10,
    10,
    10,
    10,
    10,
    10,
    10,
    10,
    10,
    10,
    10,
    10
  ],
  "start": 12,
  "heroFrom": 3,
  "starFirst": 3,
  "starQuick": 5,
  "charge": 0.5,
  "cd": 0.85,
  "parts": 10,
  "signal": 3,
  "pity": 10,
  "pick": 5,
  "packCoins": 600,
  "packParts": 10,
  "packLimit": 2,
  "fin": {
    "fire": 1.02,
    "def": 0.03,
    "coin": 5,
    "base": 5000,
    "grow": 1.2
  },
  "res": {
    "sup": 0.1,
    "lead": 0.1,
    "cut": 0.9
  },
  "fxSlots": 2,
  "fxPouch": 3,
  "fxClassicPouch": 3,
  "fxEvo": 5,
  "fxAwake": 7,
  "fxKeep": 0,
  "comboEndlessOrder": [
    "pierceSniper",
    "rapidRocket",
    "burstFlame",
    "frostMedic",
    "rapidMungchi",
    "shockRocket",
    "acidSniper",
    "cureMedic"
  ]
};
