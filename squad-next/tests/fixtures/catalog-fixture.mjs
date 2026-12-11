// Synthetic contract fixture. Never copied into a release bundle; ids/text/numbers are not product data.
export const src = {path:"fixtures/synthetic.md", anchor:"fixture", approvalRef:"fixture-only", status:"approved"};
export const T = {kind:"always"};
export const fact = (kind, id) => ({kind:"fact", fact: id === undefined ? {kind} : {kind, id}});
export const semantic = (subjectId, extra = {}) => ({subjectId, actorId:null, sceneId:null, regionId:null, variant:null,
  expression:null, outfit:null, pose:null, facing:null, tier:null, state:null, level:null, ...extra});
export const render = (extra = {}) => ({fit:null, cropRect:null, anchor:null, focalPoint:null, textSafeArea:null,
  worldSize:null, hitArea:null, layer:null, alpha:null, filter:null, ...extra});
// registry entry = one approved art-delivery slot (id = assetKey). use: asset | alias | built-in | omit
export const asset = (id, kind, use = {}) => ({
  id, kind, demand:{demandId:`demand.${id}`, scope:"V0", priority:"P0", required:false},
  use: use.kind && use.kind !== "asset" ? use : {kind:"asset", renditionId:`fx-${id}-v1`,
    file:{uri:`assets/fx/${id}.webp`, mime:"image/webp", bytes:1, sha256:"0".repeat(64), width:8, height:8},
    render:render(), animation:null, semantic:semantic(id), ...use},
  reveal:T, source:src,
});
export const say = (speakerId, text, portraitId = null) => ({kind:"say", speakerId, portraitId, expression:null, text});
export function makeCatalog() {
  return {
    schemaVersion:1, catalogId:"fx_catalog", sourceDigest:"fixture", profile:"release",
    features:[{id:"town", unlock:fact("milestone","m_two"), source:src}],
    milestones:[{id:"m_one", source:src}, {id:"m_two", source:src}],
    worlds:[{id:"w_one", cycle:1, order:0, name:"Synthetic world", source:src}],
    stages:[
      {id:"s_one", worldId:"w_one", cycle:1, localIndex:1, mode:"campaign", encounterId:"enc_one", unlock:T,
        par:30, starRuleId:"sr", maxTicks:7200, troopCap:999, winMilestones:["m_one"],
        firstWinGrants:[{kind:"actor", actorId:"hero"}], rewardTableId:"rt", hintIds:[], source:src},
      {id:"s_two", worldId:"w_one", cycle:1, localIndex:2, mode:"campaign", encounterId:"enc_one",
        unlock:fact("stage-cleared","s_one"), par:30, starRuleId:"sr", maxTicks:7200, troopCap:999,
        winMilestones:["m_two"], firstWinGrants:[], rewardTableId:"rt", hintIds:[], source:src},
    ],
    stageSets:[{id:"set_all", stageIds:["s_one","s_two"], complete:true, source:src}],
    encounters:[{kind:"authored", id:"enc_one", lengthM:100, speed:8, edge:4.4, soldierHp:1,
      rows:[{z:20, cells:[{kind:"gate", op:"add", value:5}, {kind:"gate", op:"div", value:2}]}],
      hazards:[], spawns:[{z:40, enemyId:"e_walk", count:3, x:"spread"}], arenaZ:90, bossId:"b_one",
      backgroundId:null, source:src}],
    enemies:[{id:"e_walk", tier:"basic", behavior:"walker", hp:10, speed:1, radius:0.5, armor:0, params:{home:0.9, homeDist:24}, spriteId:null, source:src}],
    bosses:[{id:"b_one", name:"Synthetic boss", hp:100, radius:1, hitHalfWidth:1, walkSpeed:1.3,
      phases:[{belowHpFrac:1, patterns:[]}], crownBreak:false, spriteId:null, source:src}],
    kits:[{id:"k_hero", maxLevel:5, passive:[], supportPassive:[], source:src,
      active:{name:"Synthetic skill", cooldownSec:16, durationSec:5,
        effects:[{kind:"damage-mul", value:{lerp:[1.1, 1.3]}, includeGateFire:false}]}}],
    actors:[{id:"hero", name:"Synthetic hero", kitId:"k_hero", npc:null, portraitId:"p_hero",
      artAlias:null, castPath:"fixtures/hero.md", source:src}],
    speakers:[{id:"cmd", name:"Commander", portraitId:null, faceless:true, source:src}],
    growth:{baseTroops:10, heroLevel:{cost:{steps:[]}, caps:[{when:T, value:1}], rankCap:[1]},
      heroRank:{cost:{steps:[]}, caps:[{when:T, value:1}]}, supportSlots:[], upgradeTracks:[], source:src},
    starRules:[{id:"sr", twoFrac:0.55, threeFrac:0.9}],
    currencies:[{id:"coin", name:"Coin", iconId:null, source:src}],
    rewardTables:[{id:"rt", source:src,
      win:[{currencyId:"coin", base:10, perStar:5, perKills:1, killDiv:10, addCollected:true, perSpecial:3}],
      loss:[{currencyId:"coin", base:2, perKills:1, killDiv:10, addCollected:true}]}],
    scenes:[{id:"sc_join", source:src, system:"scenario", tag:"lifecycle",
      trigger:{kind:"after-win", stageId:"s_one"}, condition:{kind:"fact", fact:{kind:"context-outcome", value:"win"}},
      startGuard:T, required:true, repeat:"once", latePolicy:"defer", stale:null, priority:0,
      skipPolicy:"finish", allowFormalReread:true, castActorIds:["hero"],
      variants:[{id:"main", when:T, steps:[
        {kind:"background", assetId:"bg_one"},
        say("hero", "Synthetic line", "p_hero"), say("cmd", "Synthetic reply")]}],
      recallVariantId:null, unlocksCgIds:[], estimatedSeconds:10}],
    audioCues:[{id:"cue_hit", kind:"sound", synth:"hit", assetKey:null, source:src}],
    assets:[asset("p_hero","portrait",{semantic:semantic("hero",{actorId:"hero"})}), asset("bg_one","background"), asset("cg_one","cg")],
  };
}
