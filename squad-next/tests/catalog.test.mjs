import test from "node:test";
import assert from "node:assert/strict";
import { parseCatalog, scalarAt, ENEMY_PARAM_KEYS } from "../src/contracts/catalog.ts";
import { makeCatalog, src, T, fact, say } from "./fixtures/catalog-fixture.mjs";

const rejects = (mutate, pattern) => {
  const c = makeCatalog(); mutate(c);
  assert.throws(() => parseCatalog(c), pattern);
};

test("DT01: catalog is parsed, defaulted and deeply immutable", () => {
  const input = makeCatalog(), c = parseCatalog(input);
  assert.equal(c.stages[0].firstWinGrants[0].actorId, "hero");
  assert.deepEqual(c.alarms, []);           // unused sections default to empty, not undefined
  assert.equal(c.endless, null);
  assert.ok(Object.isFrozen(c.stages[0].firstWinGrants));
  assert.throws(() => { c.scenes[0].variants[0].steps[1].text = "changed"; });
  input.scenes[0].variants[0].steps[1].text = "other";
  assert.equal(c.scenes[0].variants[0].steps[1].text, "Synthetic line");
});

test("EV01/DT01/SV03: duplicates, unapproved sources and unknown fields rejected", () => {
  rejects(c => c.scenes.push(structuredClone(c.scenes[0])), /duplicate scene: sc_join/);
  rejects(c => c.speakers.push({...c.speakers[0], id:"hero"}), /duplicate speaker: hero/); // actor & speaker share a namespace
  for (const status of ["draft", "reference_only", "hold", "retired"])
    rejects(c => { c.scenes[0].source = {...src, status}; });
  rejects(c => { c.scenes[0].source = {...src, status:"provisional"}; }, /provisional source in release catalog/);
  const dev = makeCatalog(); dev.profile = "dev"; dev.stages[0].source = {...src, status:"provisional"};
  assert.equal(parseCatalog(dev).profile, "dev");
  rejects(c => { c.scenes[0].variants[0].steps[1].reward = 100; });
  rejects(c => { c.stages[0].stars = 3; });
  rejects(c => { c.schemaVersion = 2; });
});

test("VN01/AS01/DT01: dangling or wrong-kind references and path traversal rejected", () => {
  rejects(c => { c.actors[0].portraitId = "missing"; }, /asset:portrait reference: missing/);
  rejects(c => { c.scenes[0].startGuard = fact("stage-cleared", "missing"); }, /stage reference: missing/);
  rejects(c => { c.stages[0].firstWinGrants = [{kind:"actor", actorId:"missing"}]; }, /actor reference: missing/);
  rejects(c => { c.assets[0].use.file.uri = "../other.webp"; });
  rejects(c => { c.assets[0].use.file.uri = "/abs.webp"; });
  rejects(c => { c.scenes[0].variants[0].steps = [{kind:"cg", assetId:"p_hero"}]; }, /asset:cg reference: p_hero/);
  rejects(c => { c.scenes[0].variants[0].steps = [{kind:"sound", cueId:"missing"}]; }, /audio-cue reference: missing/);
  rejects(c => { c.audioCues[0].assetKey = "bg_one"; }, /exactly one of synth\/assetKey/);
  rejects(c => { c.scenes[0].variants[0].steps = [say("nobody", "x")]; }, /speaker reference: nobody/);
});

test("EV02: trigger-context facts only inside scene trigger conditions", () => {
  rejects(c => { c.stages[1].unlock = {kind:"fact", fact:{kind:"context-outcome", value:"win"}}; }, /context fact/);
  rejects(c => { c.scenes[0].startGuard = {kind:"fact", fact:{kind:"context-stage", id:"s_one"}}; }, /context fact/);
  const ok = makeCatalog();
  ok.scenes[0].variants.unshift({id:"alt", when:{kind:"fact", fact:{kind:"context-participant", id:"hero"}}, steps:[say("hero","alt")]});
  assert.equal(parseCatalog(ok).scenes[0].variants.length, 2);
});

test("ST01/GR04: actor grants need a kit, NPC grants need an NPC definition", () => {
  rejects(c => { c.actors[0].kitId = null; }, /grant reference: hero/);
  rejects(c => { c.stages[0].firstWinGrants = [{kind:"npc-stage", actorId:"hero", stage:"settled"}]; }, /npc grant without npc def/);
});

test("EV01/EV05/ST03: scene policy invariants", () => {
  rejects(c => { c.scenes[0].variants[0].when = fact("stage-cleared","s_one"); }, /default variant must be last/);
  rejects(c => { c.scenes[0].repeat = "repeat"; }, /required scene must be once/);
  rejects(c => { c.scenes[0].skipPolicy = "dismiss"; }, /required scene must be once/);
  rejects(c => { c.scenes[0].latePolicy = "recall"; }, /recall policy without recall variant/);
  rejects(c => { c.scenes[0].recallVariantId = "missing"; }, /recall variant reference/);
  rejects(c => { c.scenes[0].trigger = {kind:"camp", actorId:"hero", index:0}; }, /camp trigger outside camp system/);
  rejects(c => { c.scenes[0].trigger = {kind:"town-pool"}; }, /town-pool scene cannot be required/);
  rejects(c => { c.scenes[0].required = false; c.scenes[0].repeat = "repeat"; c.scenes[0].trigger = {kind:"milestone", milestoneId:"m_one"}; }, /repeat scene needs a per-event trigger/);
  rejects(c => { c.scenes[0].variants[0].steps.push({kind:"choice", options:[
    {id:"a", text:"A", big:false, effects:[]}, {id:"a", text:"B", big:true, effects:[]}]}); }, /duplicate choice option/);
  rejects(c => { c.scenes[0].variants[0].steps.push({kind:"choice", options:[{id:"a", text:"A", big:false, effects:[]}]}); });
});

test("AS01: registry slots follow the art delivery contract (alias kinds, cycles, rects, clips, hitbox not art data)", () => {
  // approved fallback: a CG slot may alias a background slot; a background may not alias a portrait
  const ok = makeCatalog(); ok.assets[2] = {...ok.assets[2], use:{kind:"alias", key:"bg_one"}};
  assert.equal(parseCatalog(ok).assets[2].use.kind, "alias");
  rejects(c => { c.assets[1].use = {kind:"alias", key:"p_hero"}; }, /asset alias reference: bg_one/);
  rejects(c => { c.assets[1].use = {kind:"alias", key:"nope"}; }, /asset alias reference: bg_one/);
  rejects(c => { c.assets.push({...c.assets[2], id:"cg_two", use:{kind:"alias", key:"cg_one"}}); c.assets[2].use = {kind:"alias", key:"cg_two"}; }, /asset alias cycle/);
  // built-in presentations carry no file
  const bi = makeCatalog(); bi.assets[0].use = {kind:"portrait_text"};
  assert.equal(parseCatalog(bi).assets[0].use.kind, "portrait_text");
  rejects(c => { c.assets[0].use.render.cropRect = [4, 4, 8, 8]; }, /crop outside image: p_hero/);
  rejects(c => { c.assets[0].use.file.width = null; }, /image dimensions: p_hero/);
  rejects(c => { c.assets[0].use.render.anchor = [0.5, 1.2]; });
  rejects(c => { c.assets[0].use.render.hitbox = [0, 0, 1, 1]; });   // unknown field (strict)
  const ha = makeCatalog(); ha.assets[0].use.render.hitArea = [0.25, 0.5, 0.5, 0.5];   // alignment only
  assert.deepEqual(parseCatalog(ha).assets[0].use.render.hitArea, [0.25, 0.5, 0.5, 0.5]);
  rejects(c => { c.assets[0].use.render.hitArea = [0, 0, 1.5, 1]; });
  const anim = (clips) => ({frames:[{id:"f0", rect:[0,0,4,4], anchor:[0.5,1], durationMs:100}], clips});
  rejects(c => { c.assets[0].use.animation = anim([{id:"walk", sequence:["f9"], loop:true, facing:null, pose:null}]); }, /clip frame reference/);
  rejects(c => { c.assets[0].use.animation = {...anim([{id:"walk", sequence:["f0"], loop:true, facing:null, pose:null}]),
    frames:[{id:"f0", rect:[6,0,4,4], anchor:[0.5,1], durationMs:100}]}; }, /frame outside image/);
  rejects(c => { c.assets[0].use.animation = {...anim([{id:"w", sequence:["f0"], loop:true, facing:null, pose:null}]),
    frames:[{id:"f0", rect:[0,0,4,4], anchor:[0.5,1], durationMs:0}]}; });
  rejects(c => { c.assets[0].demand.scope = "V4"; });
  rejects(c => { c.assets[0].use.semantic = {}; });
});

test("GR03/GR04: shops cannot grant ownership; shards only in rank costs; development never costs notes", () => {
  rejects(c => { c.services = [{id:"svc", kind:"shop", providerActorId:null, buildingId:null, available:T, requiresPresence:false, actions:[], source:src}];
    c.shops = [{id:"sh", serviceId:"svc", source:src, offers:[{id:"o", grant:{kind:"actor", actorId:"hero"}, price:[], unlock:T, limit:{kind:"none"}}]}]; }, /shop grants ownership/);
  rejects(c => { c.growth.heroLevel.cost.steps = [[{kind:"shards", amount:5}]]; }, /shards price outside hero rank cost/);
  const ok = makeCatalog(); ok.growth.heroRank.cost.steps = [[{kind:"shards", amount:5}]];
  assert.equal(parseCatalog(ok).growth.heroRank.cost.steps[0][0].kind, "shards");
  rejects(c => { c.items = [{id:"note_a", name:"Note", kind:"note", reveal:T, iconId:null, source:src}];
    c.ammo = [{id:"am", name:"Ammo", effect:{kind:"none"}, acquire:{kind:"development", developmentId:"dv"}, reveal:T, iconId:null, source:src}];
    c.developments = [{id:"dv", ammoId:"am", providerActorId:"hero", unlock:T, reveal:T, cost:[{kind:"item", id:"note_a", amount:1}], source:src}]; }, /development costs a note/);
  rejects(c => { c.ammo = [{id:"am", name:"Ammo", effect:{kind:"none"}, acquire:{kind:"development", developmentId:"dv"}, reveal:T, iconId:null, source:src}];
    c.developments = [{id:"dv", ammoId:"am", providerActorId:"hero", unlock:fact("actor-owned","hero"), reveal:T, cost:[], source:src}]; }, /development gated by ownership or bond/);
});

test("ST02/BT01: stage positions unique, world cycle consistent, features acyclic", () => {
  rejects(c => { c.stages[1].localIndex = 1; }, /duplicate stage position/);
  rejects(c => { c.stages[1].cycle = 2; }, /stage cycle\/world mismatch/);
  rejects(c => { c.features.push({id:"guard", unlock:fact("feature","town"), source:src});
    c.features[0].unlock = fact("feature","guard"); }, /feature cycle/);
  rejects(c => { c.features.push({id:"not-a-feature", unlock:T, source:src}); });
  rejects(c => { c.stageSets[0].stageIds = ["s_one","s_one"]; }, /duplicate stage in set/);
});

test("HL01: level scalars resolve deterministically and clamp", () => {
  assert.equal(scalarAt(2, 3, 5), 2);
  assert.equal(scalarAt({lerp:[1, 2]}, 1, 5), 1);
  assert.equal(scalarAt({lerp:[1, 2]}, 5, 5), 2);
  assert.equal(scalarAt({lerp:[1, 2]}, 99, 5), 2);
  assert.equal(scalarAt({lerp:[1, 2]}, 3, 5), 1.5);
  assert.equal(scalarAt({lerp:[1, 2]}, 1, 1), 1);
  assert.equal(scalarAt({table:[1, 4, 9]}, 2, 9), 4);
  assert.equal(scalarAt({table:[1, 4, 9]}, 7, 9), 9);
});

test("DF04: auto-defense odds curve (legacy defense.js raidOdds shape)", async () => {
  const { oddsAt } = await import("../src/contracts/catalog.ts");
  const curve = [{r:0.6, p:0.2}, {r:0.8, p:0.45}, {r:1.0, p:0.7}, {r:1.2, p:0.9}, {r:1.3, p:0.98}];
  assert.equal(oddsAt(curve, 0), 0);
  assert.equal(oddsAt(curve, -1), 0);
  assert.ok(Math.abs(oddsAt(curve, 0.3) - 0.1) < 1e-12);
  assert.equal(oddsAt(curve, 0.6), 0.2);
  assert.ok(Math.abs(oddsAt(curve, 0.9) - 0.575) < 1e-12);
  assert.equal(oddsAt(curve, 5), 0.98);
  assert.equal(oddsAt([], 1), 0);
});

test("GR01/GR02/BT06: growth is required with stages, star rules are top-level, bond thresholds start at 0", () => {
  rejects(c => { c.growth = null; }, /stages require growth rules/);
  const v0 = makeCatalog(); v0.growth.heroLevel = null; v0.growth.heroRank = null; v0.growth.supportSlots = [];
  const parsed = parseCatalog(v0);                 // a V0 catalog needs no hero growth costs or caps
  assert.equal(parsed.growth.heroLevel, null);
  assert.equal(parsed.starRules[0].id, "sr");
  rejects(c => { c.starRules = []; }, /star-rule reference: sr/);
  const rel = (thresholds) => ({ thresholds, sortieLead:2, sortieSupport:1, plazaTap:1, defenseLead:2, campSmall:3,
    campBig:5, campEveryDays:5, plazaPerDay:[{when:T, value:1}], source:src });
  const ok = makeCatalog(); ok.relationship = rel([0, 10, 30, 60, 100]);
  assert.equal(parseCatalog(ok).relationship.thresholds.length, 5);
  rejects(c => { c.relationship = rel([10, 30]); }, /thresholds start at 0/);
  rejects(c => { c.relationship = rel([0, 30, 30]); }, /thresholds start at 0/);
});

test("DF01/UD-02: a mandatory alarm is blocking, never expires and allows retry", () => {
  const withAlarm = (patch = {}) => c => {
    c.defenseEncounters = [{id:"de_one", lineZ:0, spawnZ:40, edge:4.4, soldierHp:1, timeLimitSec:60, maxTicks:3600,
      breachLimit:5, startTroops:10, waves:[{atSec:0, spawns:[{enemyId:"e_walk", count:3, x:"spread"}]}],
      bossId:null, bossAtSec:null, slotIds:[], backgroundId:null, source:src}];
    c.alarms = [{id:"al_first", trigger:{kind:"milestone", milestoneId:"m_one"}, encounterId:"de_one", blocking:true,
      expireAfterDays:null, mandatory:true, onExpire:"pass", retryAfterFailure:true, threat:10,
      successGrants:[], successMilestones:[], failureEffects:[], source:src, ...patch}];
  };
  const ok = makeCatalog(); withAlarm()(ok);
  assert.equal(parseCatalog(ok).alarms[0].mandatory, true);
  rejects(withAlarm({blocking:false}), /mandatory alarm must be blocking/);
  rejects(withAlarm({expireAfterDays:3}), /mandatory alarm must be blocking/);
  rejects(withAlarm({retryAfterFailure:false}), /mandatory alarm must be blocking/);
  rejects(c => { withAlarm()(c); delete c.alarms[0].mandatory; });   // explicit in data, never defaulted
});

test("EV01/EV02: feature-unlocked trigger references a feature and is once-only", () => {
  const ok = makeCatalog();
  Object.assign(ok.scenes[0], {required:false, trigger:{kind:"feature-unlocked", featureId:"town"}, condition:T});
  assert.deepEqual(parseCatalog(ok).scenes[0].trigger, {kind:"feature-unlocked", featureId:"town"});
  rejects(c => { c.scenes[0].trigger = {kind:"feature-unlocked", featureId:"missing"}; }, /feature reference: missing/);
  rejects(c => { Object.assign(c.scenes[0], {required:false, repeat:"repeat", trigger:{kind:"feature-unlocked", featureId:"town"}}); },
    /repeat scene needs a per-event trigger/);
});

test("BT02/BT03: later-world mechanics (cart, burner, shutter, lucky) are closed shapes", () => {
  const ok = makeCatalog(); const enc = ok.encounters[0];
  ok.enemies.push({id:"e_cart", tier:"elite", behavior:"cart", hp:30, speed:1, radius:0.6, armor:0, params:{home:0.9, homeDist:24}, spriteId:null, source:src},
    {id:"e_burn", tier:"elite", behavior:"burner", hp:30, speed:1, radius:0.6, armor:0, spriteId:null, source:src,
      params:{home:0.9, homeDist:24, nearM:40, everySec:0.6, patchWidth:1.4, patchLength:1.6, patchSec:2, patchLossPerSec:0.2}});
  enc.hazards.push({kind:"shutter", z:50, x:0, width:3, hp:40, periodSec:3, openSec:1.2, phase:0.5});
  enc.rows.push({z:60, cells:[{kind:"lucky", hp:8, size:3, group:"lg_a"}, {kind:"lucky", hp:8, size:0, group:"lg_a"}]});
  const c = parseCatalog(ok);
  assert.deepEqual(c.enemies.map(e => e.behavior), ["walker", "cart", "burner"]);
  assert.equal(c.encounters[0].hazards[0].kind, "shutter");
  const bad = [
    c => { c.encounters[0].rows[0].cells[0] = {kind:"lucky", hp:8, size:4, group:null}; },
    c => { c.encounters[0].rows[0].cells[0] = {kind:"lucky", hp:8, size:1, group:null, coins:10}; },  // payout is rules, not cell data
    c => { c.encounters[0].hazards = [{kind:"shutter", z:50, x:0, width:3, hp:40, periodSec:0, openSec:1, phase:0}]; },
    c => { c.encounters[0].hazards = [{kind:"shutter", z:50, x:0, width:3, hp:40, periodSec:3, openSec:1, phase:1.5}]; },
  ];
  for (const m of bad) rejects(m);
  // behavior params are an exact key set (DIP-04 §4.1): no guessed defaults, no stray keys
  rejects(c => { c.enemies[0].params = {home:0.9}; }, /enemy params for walker must be exactly \[home,homeDist\]/);
  rejects(c => { c.enemies[0].params.speedMul = 2; }, /enemy params for walker/);
  for (const [b, keys] of Object.entries(ENEMY_PARAM_KEYS)) {
    const c = makeCatalog(); c.enemies[0].behavior = b; c.enemies[0].params = Object.fromEntries(keys.map(k => [k, 1]));
    assert.equal(parseCatalog(c).enemies[0].behavior, b);
  }
});

test("BT04 (사용자 확인 2026-12-11, PR #261): boss walkSpeed, charge.speed and barrage shape (DIP-04 §5)", () => {
  const withBoss = (over, patterns = []) => c => { c.bosses[0] = { ...c.bosses[0], ...over, phases: [{ belowHpFrac: 1, patterns }] }; };
  const ok = makeCatalog(); withBoss({}, [
    { kind: "charge", warnSec: 1, speed: 20, cost: 2, everySec: 5 },
    { kind: "barrage", shots: 3, gapSec: 0.7, radius: 1.2, cost: 1, warnSec: 1.2, everySec: 6 }])(ok);
  const boss = parseCatalog(ok).bosses[0];
  assert.equal(boss.walkSpeed, 1.3);
  assert.deepEqual(boss.phases[0].patterns.map(p => p.kind), ["charge", "barrage"]);
  const still = makeCatalog(); withBoss({ walkSpeed: 0 })(still);
  assert.equal(parseCatalog(still).bosses[0].walkSpeed, 0);          // a boss that stands still is allowed
  rejects(c => { delete c.bosses[0].walkSpeed; });                    // required: no hidden default
  rejects(withBoss({ walkSpeed: -1 }));
  rejects(withBoss({}, [{ kind: "charge", warnSec: 1, speed: 0, cost: 2, everySec: 5 }]));
  rejects(withBoss({}, [{ kind: "barrage", shots: 3, cost: 1, warnSec: 1, everySec: 3 }]));          // old shape without gapSec/radius
  rejects(withBoss({}, [{ kind: "barrage", shots: 3, gapSec: 0, radius: 1.2, cost: 1, warnSec: 1, everySec: 3 }]));
  rejects(withBoss({}, [{ kind: "barrage", shots: 3, gapSec: 0.7, radius: 0, cost: 1, warnSec: 1, everySec: 3 }]));
});


test("BT02: authored Runner rows end at arenaZ (inclusive)", () => {
  const ok = makeCatalog();
  ok.encounters[0].rows[0].z = ok.encounters[0].arenaZ;
  assert.equal(parseCatalog(ok).encounters[0].rows[0].z, 90);
  rejects(c => { c.encounters[0].rows[0].z = 90.01; }, /row beyond arenaZ/);
  rejects(c => { c.encounters[0].arenaZ = c.encounters[0].lengthM; }, /0 < arenaZ < lengthM/);
  rejects(c => { c.encounters[0].arenaZ = 0; }, /0 < arenaZ < lengthM/);
});
