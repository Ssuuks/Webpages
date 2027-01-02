// CD-E04/E05-A BR — Battle Runtime (CD-E03 §3~5, §6.1~6.10, §6.13, §10). Session create/restore, the fixed tick order
// R0..R10 with consumption barriers C1/C1b/C2/C3/follow-up rounds/R10, typed atomic commands, checkpoints.
// Owns clock/phase/epoch, rng streams, domain ids, registry/tombstones, deferred/pendingFacts, stats and the L2 handle.
// Domain modules (BS/BA/BE/BF/BD) never import each other; BR calls them in order with one ctx. Not wired into the
// product: core.js/step.js/state.js (B01~05) are untouched until E07.
import { growthV3Stage } from '../c1.js';
import { DT, ValidationError, requireUint32 } from '../kernel/contracts.js';
import { EDGE, ROAD } from './geometry.js';
import { hash } from '../kernel/hash.js';
import { keyedRng } from '../kernel/rng.js';
import { createL2Session, restoreL2Session, MAX_MAGNITUDE, MAX_RATE } from './l2/engine.js';
import { MAX_SHAPE_CIRCLES } from './l2/contracts.js';
import { eventShape, BATTLE_RULES_VERSION, variantId, requiredAhead, profileTemplate, specialLevel, specialMaxLv, kitActions, kitForMode, kitModLevel, kitTroopGrant, usesReferenceTroops, MOD_POINTS, MOD_OWNERS, finiteProduct } from './content.js';
import * as BS from './squad.js';
import * as BA from './forces.js';
import * as BE from './foes.js';
import { chapterFight, verifyDuel, bodySize } from './boss-duel.js';
import * as BF from './field.js';
import * as BD from './facilities.js';
import { buildView, freezeCues } from './projection.js';

import { createGrowth, crossedTroopPromotion, troopPromotionTier, distanceMm, crowdBonusPct, growthFacts, growthPace, heroGrowthRole, growthStep, nextGrowthSegment } from './growth.js';

export const BATTLE_STATE_VERSION = 6;
const PRE_GROWTH_STATE_VERSION = 5;
/** Follow-up rounds per tick after C3 (§5 R8, provisional). Remaining follow-ups go to deferred[]. */
export const FOLLOW_MAX = 4;
/** Event activations per tick (deferred at R6a + follow-up rounds; §6.13 budget, provisional). */
export const EVENT_BUDGET = 16;
/** deferred[] bound; overflow is dropped and counted (diagnostics), never grows without bound. */
export const MAX_DEFERRED = 256;
const PHASES = ['run', 'arena', 'offer', 'won', 'lost', 'aborted'];
const TERMINAL = new Set(['won', 'lost', 'aborted']);
const FACT_ORDER = ['rewardEarned', 'arenaEnter', 'segmentEnd', 'bossDown', 'offerOpen'];
const REWARD_COMMANDS = new Set(['raiseRank','trapLoss','retireTroops','grantTroops', 'setWeapon', 'setMods', 'addSpecial', 'levelSpecial']);
/** Event types whose source is attributed through registry/tombstone (§6.5). */
const ATTRIBUTED = new Set(['damage', 'heal', 'kill', 'port']);
const GROWTH_ALLIES = new Set(['body', 'special', 'hero', 'support', 'facility']);
const COMMANDS = {
  choose: ['offer'], grantTroops: ['run', 'arena', 'offer'], setWeapon: ['run', 'arena', 'offer'], addSpecial: ['run', 'arena', 'offer'],
  raiseRank:['run','arena','offer'],trapLoss:['run','arena','offer'],
  retireTroops:['run','arena','offer'],setSpecialCap:['run','arena','offer'],
  beginSegment: ['run', 'offer', 'arena'], enterArena: ['run', 'offer'], abort: ['run', 'arena', 'offer'], openOffer: ['run', 'arena'],
  growthCard: ['offer'], setMods: ['run', 'arena', 'offer'], levelSpecial: ['run', 'arena', 'offer'], claimReward: ['run', 'arena', 'offer'],
  // E05-B/C Runtime boundaries only (§8): setFront{hold} is the defence front input (G03 owns the defence policy);
  // reroll{offerId, choices} replaces the open offer's choices with the typed commands a mode policy returned (G02 owns
  // cards/economy); facility{index, active} switches a facility READY <-> INACTIVE (G03/M03 own repair/records).
  setFront: ['run', 'offer'], reroll: ['offer'], facility: ['run', 'arena', 'offer'],
};
const bad = (f, m) => { throw new ValidationError(f, m); };
const STATE_KEYS = ['clock', 'squad', 'field', 'foes', 'forces', 'raidFac', 'mods', 'mode', 'stats', 'rng', 'nextId', 'deferred', 'pendingFacts', 'registry', 'tombstones', 'diagnostics', 'growth'].sort().join(',');
class Reject extends Error { constructor(reason) { super(reason); this.reason = reason; } }
const reject = r => { throw new Reject(r); };
/** Modifier source id: the granting relic/research/kit id (1..64 chars). */
const isSrc = v => typeof v === 'string' && v.length >= 1 && v.length <= 64;

function canonical(v) {
  if (Array.isArray(v)) return '[' + v.map(canonical).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canonical(v[k])).join(',') + '}';
  return JSON.stringify(v);
}
function assertFinite(v, path) {
  if (typeof v === 'number') { if (!Number.isFinite(v)) bad(path, 'non-finite value'); return; }
  if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) assertFinite(x, path + '.' + k);
}
const clone = v => JSON.parse(JSON.stringify(v));
// Same result as freezing every own enumerable value recursively (Object.values), without the per-node array
// allocation: arrays walk indices, other objects their Object.keys. Already-frozen shared nodes are not re-walked.
const deepFreeze = v => {
  if (v === null || typeof v !== 'object' || Object.isFrozen(v)) return v;
  Object.freeze(v);
  if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) { const x = v[i]; if (x !== null && typeof x === 'object') deepFreeze(x); } }
  else { const ks = Object.keys(v); for (let i = 0; i < ks.length; i++) { const x = v[ks[i]]; if (x !== null && typeof x === 'object') deepFreeze(x); } }
  return v;
};

// ---------------- config admission ----------------
function defOf(content, id, ns) {
  if (typeof id !== 'string' || !id.startsWith(ns + ':')) bad('config', 'expected ' + ns + ' id, got ' + id);
  const d = content.battle.get(ns, id);
  if (!d) bad('config', 'unknown ' + id);
  return d.data;
}
// Instance values come from the mode generator, not another Catalog.
const initialSquad = (cfg, content) => ({...defOf(content, cfg.squad, 'bsquad'),
  ...(cfg.initial?.troops === undefined ? {} : {start: cfg.initial.troops}),
  ...(cfg.initial?.cap === undefined ? {} : {nMax: cfg.initial.cap}),
  ...(cfg.initial?.weapon === undefined ? {} : {weapon: cfg.initial.weapon})});
const bounded = (value, min, max, field) => {
  if (!Number.isFinite(value) || value < min || value > max) bad(field, 'number outside bounds');
};
function admitEncounter(row, field, speed = false) {
  if (row.hp !== undefined) bounded(row.hp, Number.MIN_VALUE, MAX_MAGNITUDE, field + '.hp');
  if (row.attack !== undefined) bounded(row.attack, 0, MAX_MAGNITUDE, field + '.attack');
  if (speed && row.bodies !== undefined && !bodySize(row.bodies)) bad(field + '.bodies', 'body size outside bounds');
  if (speed && row.speed !== undefined) bounded(row.speed, 0, MAX_RATE, field + '.speed');
}
// Only multi-circle bodies consume L2's shape budget. Foes (including wave/child
// spawns), companions, facilities and event/zone sources use a single radius.
// Reserve the squad's maximum shape, regardless of starting troop count.
const SQUAD_SHAPE_RESERVE = 3;
const BOSS_SHAPE_RESERVE = 4;
function stageShapes(s, content, propNext = 0, gateNext = 0) {
  const rows = [];
  for (const p of s.props.slice(propNext)) {
    const d = defOf(content, p.def, 'bprop');
    const n = BF.fieldShape(p.halfX ?? d.halfX, d.halfZ).circles?.length ?? 0;
    if (n) rows.push({ z: p.z, n, prop: true });
  }
  for (const r of s.rows.slice(gateNext)) for (const c of r.cells) {
    if (!c.shot) continue;
    const n = BF.gateShape(c).circles?.length ?? 0;
    if (n) rows.push({ z: r.z, n, prop: false });
  }
  return rows.sort((a,b) => a.z-b.z);
}
function checkShapeCount(n, field, reserve = SQUAD_SHAPE_RESERVE) {
  if (n + reserve > MAX_SHAPE_CIRCLES)
    bad(field, 'shape budget: simultaneous sub-circles exceed ' + MAX_SHAPE_CIRCLES);
}
function maxStageAdvance(s) {
  // R2 advances by speed * overlapping forward pads * DT; the lateral
  // move modifier does not affect z. Conservatively multiply all speedups.
  return s.speed * (s.pads ?? []).reduce((m,p) => m*Math.max(1,p.mul),1) * DT;
}
function admitStageShapes(s, content, field) {
  const rows = stageShapes(s, content);
  // R3 spawns before C1 culls. A prop retained from the previous tick may
  // still occupy shape capacity, so cover one maximum forward step too.
  // Rolling props only move toward the squad: original z is an upper bound.
  const span = s.window.ahead + s.window.back + maxStageAdvance(s);
  let left=0, total=0;
  for (let right=0;right<rows.length;right++) {
    while (left<right && rows[right].z-rows[left].z > span+1e-8) total-=rows[left++].n;
    total+=rows[right].n;
    checkShapeCount(total, field);
  }
}
function admitInitialShapes(s, content, field, z, advancing = false) {
  // Initial propWindow consumes every earlier prop row, including rows behind
  // the squad, before the first cull. beginSegment first spawns on R3.
  const end = z + s.window.ahead + (advancing ? maxStageAdvance(s) : 0);
  const n = stageShapes(s,content).filter(r=>r.z<=end+1e-8 && (r.prop || r.z>=z-s.window.back-1e-8)).reduce((a,r)=>a+r.n,0);
  checkShapeCount(n,field);
}
function admitArenaShapes(s, content, field, z, fd) {
  // enterArena clears all current field bodies but retains dormant cursors.
  // No further z advance in arena; budget the pending bodies plus the
  // maximum boss phase geometry (including later shape changes).
  const n = stageShapes(s,content,fd.propNext,fd.gateNext).filter(r=>r.z<=z+s.window.ahead+1e-8 && (r.prop || r.z>=z-s.window.back-1e-8)).reduce((a,r)=>a+r.n,0);
  checkShapeCount(n,field,SQUAD_SHAPE_RESERVE+BOSS_SHAPE_RESERVE);
}

/** StageSpec (config.stage and beginSegment{stage}): sorted rows/foes/props, gate cells, window, speed, arenaZ. */
function admitStage(s, content, f) {
  if (!s || typeof s !== 'object') bad(f, 'object required');
  for (const k of Object.keys(s)) if (!['speed', 'rows', 'foes', 'props', 'window', 'arenaZ', 'walls', 'pads', 'winds', 'zones', 'recoveryFloor', 'referenceTroops', 'star3Troops'].includes(k)) bad(f + '.' + k, 'unknown');
  if (!(s.speed >= 0) || !Number.isFinite(s.speed)) bad(f + '.speed', 'nonnegative');
  const sorted = (list, g) => { if (!Array.isArray(list)) bad(g, 'array'); list.forEach((x, i) => { if (!x || !Number.isFinite(x.z) || (i && x.z < list[i - 1].z)) bad(g, 'sorted by z'); }); };
  sorted(s.rows, f + '.rows'); sorted(s.foes, f + '.foes'); sorted(s.props, f + '.props');
  for (const r of s.rows) {
    if (!Array.isArray(r.cells) || !r.cells.length) bad(f + '.rows', 'cells');
    for (const cell of r.cells) {
      if (!['add', 'mul', 'div', 'unit'].includes(cell.op) || !Number.isFinite(cell.value) || !(cell.x1 >= cell.x0) || (cell.op === 'div' && !(cell.value > 0)) || (cell.op === 'mul' && !(cell.value >= 0))) bad(f + '.rows', 'gate cell');
      if (cell.special !== undefined) { if (cell.op !== 'unit') bad(f + '.rows', 'special requires unit gate'); defOf(content, cell.special, 'bspecial'); }
      // E05-B shot-changed cell: every `per` damage moves the value by `step` toward `cap` (add/mul only).
      const sh = cell.shot;
      if (sh !== undefined && (!sh || !['add', 'mul'].includes(cell.op) || Object.keys(sh).sort().join(',') !== 'cap,per,step' || !(sh.per > 0) || !Number.isFinite(sh.per)
        || !Number.isFinite(sh.step) || sh.step === 0 || !Number.isFinite(sh.cap) || (sh.step > 0 ? sh.cap < cell.value : sh.cap > cell.value) || (cell.op === 'mul' && sh.cap < 0))) bad(f + '.rows', 'shot cell');
    }
  }
  for (const x of s.foes) { admitEncounter(x, f + '.foes', true); defOf(content, x.def, 'bfoe'); if (!Number.isFinite(x.x)) bad(f + '.foes', 'x'); if (x.at !== undefined && !(x.at >= 0 && Number.isFinite(x.at))) bad(f + '.foes', 'at >= 0'); }
  const band = (list, g, extra) => {
    if (list === undefined) return;
    if (!Array.isArray(list)) bad(g, 'array');
    list.forEach((x, i) => { if (!x || !Number.isFinite(x.z0) || !Number.isFinite(x.z1) || x.z1 < x.z0 || (i && x.z0 < list[i - 1].z0)) bad(g, 'z0 <= z1, sorted by z0'); extra(x); });
  };
  band(s.walls, f + '.walls', w => { if (!(Math.abs(w.x) < EDGE)) bad(f + '.walls', 'x inside the road'); });
  band(s.pads, f + '.pads', w => {
    if (!Number.isFinite(w.mul) || w.mul < 0 || w.mul > 10) bad(f + '.pads', 'mul in [0, 10]');
    if (Object.keys(w).some(k => !['x0','x1','z0','z1','mul'].includes(k))) bad(f + '.pads', 'unknown pad field');
    if (w.x0 !== undefined || w.x1 !== undefined) {
      if (!Number.isFinite(w.x0) || !Number.isFinite(w.x1) || w.x0 < -ROAD || w.x1 > ROAD || w.x0 > w.x1) bad(f + '.pads', 'both x bounds required inside road, x0 <= x1');
    }
  });
  band(s.winds, f + '.winds', w => { if (!(Math.abs(w.vx) <= 20)) bad(f + '.winds', '|vx| <= 20'); });
  band(s.zones, f + '.zones', w => { defOf(content, w.def, 'bzone'); if (!Number.isFinite(w.x0) || !Number.isFinite(w.x1) || w.x1 < w.x0) bad(f + '.zones', 'x0 <= x1'); });
  for (const x of s.props) { admitEncounter(x, f + '.props'); if (x.halfX !== undefined) bounded(x.halfX, 0.05, 8, f + '.props.halfX'); const d = defOf(content, x.def, 'bprop'); if (!Number.isFinite(x.x)) bad(f + '.props', 'x'); if (x.group !== undefined && (typeof x.group !== 'string' || !x.group || x.group.length > 64)) bad(f + '.props', 'group id'); if (x.rewardKey !== undefined && (d.reward?.kind !== 'external' || !isSrc(x.rewardKey))) bad(f + '.props', 'external reward key'); }
  if (!s.window || !(s.window.ahead >= 0) || !(s.window.back >= 0)) bad(f + '.window', 'ahead/back >= 0');
  if (s.arenaZ !== undefined && !Number.isFinite(s.arenaZ)) bad(f + '.arenaZ', 'finite');
  if(s.recoveryFloor!==undefined&&(!Number.isSafeInteger(s.recoveryFloor)||s.recoveryFloor<1))bad(f+'.recoveryFloor','positive integer');
  if(s.referenceTroops!==undefined&&(!Number.isSafeInteger(s.referenceTroops)||s.referenceTroops<1))bad(f+'.referenceTroops','positive integer');
  if(s.star3Troops!==undefined&&(!Number.isSafeInteger(s.star3Troops)||s.star3Troops<1||s.star3Troops>MAX_MAGNITUDE))bad(f+'.star3Troops','positive safe stage reference');
  admitStageShapes(s,content,f);
  return s;
}
function admitConfig(c, content) {
  if (!c || typeof c !== 'object') bad('config', 'object required');
  if (typeof c.runId !== 'string' || !c.runId) bad('config.runId', 'nonempty string');
  requireUint32(c.seed, 'config.seed');
  const start = c.initial;
  if (start !== undefined) {
    if (!start || typeof start !== 'object' || Array.isArray(start) ||
        Object.keys(start).some(k => !['troops','cap','weapon','attackMul','lossMul','heroCharge'].includes(k))) bad('config.initial', 'unknown initial fields');
    if (start.lossMul !== undefined) bounded(start.lossMul,Number.MIN_VALUE,40,'config.initial.lossMul');
    if (start.attackMul !== undefined) bounded(start.attackMul, Number.MIN_VALUE, MAX_MAGNITUDE, 'config.initial.attackMul');
  }
  const sq = initialSquad(c, content);
  if (!Number.isSafeInteger(sq.start) || !Number.isSafeInteger(sq.nMax) || sq.start < 1 || sq.start > sq.nMax) bad('config.initial', 'troops and cap');
  defOf(content, sq.weapon, 'bweapon');
  const s = admitStage(c.stage, content, 'config.stage');
  if(s.recoveryFloor>sq.nMax)bad('config.stage.recoveryFloor','exceeds troop cap');
  if(s.referenceTroops>sq.nMax)bad('config.stage.referenceTroops','exceeds troop cap');
  admitInitialShapes(s,content,'config.stage',0);
  const m = c.mode;
  if (!m || !['boss', 'distance', 'none'].includes(m.win) || (m.win === 'distance' && !Number.isFinite(m.endZ))) bad('config.mode', 'win boss|distance(endZ)|none');
  if (m.troopPromotion !== undefined && (m.troopPromotion!==true || !['campaign','endless'].includes(m.kind)))
    bad('config.mode.troopPromotion', 'campaign or endless trial only');
  if (m.pursuit !== undefined && !(Number.isFinite(m.pursuit) && m.pursuit >= 0 && m.pursuit <= 1.5)) bad('config.mode.pursuit', 'lateral pursuit scale 0..1.5');
  // Defence line: `limit` foes walking `depth` m behind the squad without touching it lose the battle.
  if (m.breach !== undefined && (m.kind !== 'defense' || !m.breach || Object.keys(m.breach).sort().join(',') !== 'depth,limit' ||
    !Number.isSafeInteger(m.breach.limit) || m.breach.limit < 1 || !(m.breach.depth > 0 && m.breach.depth <= s.window.back)))
    bad('config.mode.breach', 'defense only: {limit} positive integer, {depth} inside the window');
  const l = c.loadout;
  if (!l || !Array.isArray(l.specials) || !Array.isArray(l.facilities) || !Number.isSafeInteger(l.specialCap) || l.specialCap < 0) bad('config.loadout', 'specials/facilities/specialCap');
  if(l.startSpecialCap!==undefined&&(!Number.isSafeInteger(l.startSpecialCap)||l.startSpecialCap<l.specials.length||l.startSpecialCap>l.specialCap))bad('config.loadout.startSpecialCap','initial slot cap');
  if (l.specials.length > l.specialCap) bad('config.loadout.specials', 'exceeds specialCap');
  l.specials.forEach(k => defOf(content, k, 'bspecial'));
  l.facilities.forEach(f => {
    defOf(content, f.def, 'bfacility');
    if (!Number.isFinite(f.x) || !Number.isFinite(f.z)) bad('config.loadout.facilities', 'x/z');
    if (Object.keys(f).some(k => !['def', 'x', 'z', 'level', 'active', 'durability'].includes(k))) bad('config.loadout.facilities', 'def/x/z/level/active/durability');
    if(f.durability!==undefined && (!Number.isSafeInteger(f.durability)||f.durability<1)) bad('config.loadout.facilities','positive whole durability');
    if (f.level !== undefined && !(Number.isSafeInteger(f.level) && f.level >= 1 && f.level <= BD.MAX_FAC_LEVEL)) bad('config.loadout.facilities', 'level 1..' + BD.MAX_FAC_LEVEL);
    if (f.active !== undefined && typeof f.active !== 'boolean') bad('config.loadout.facilities', 'active boolean');
  });
  if (new Set(l.specials).size !== l.specials.length) bad('config.loadout.specials', 'one roster entry per special kind (levels, not copies)');
  if (l.hero !== undefined) defOf(content, l.hero, 'bhero');
  if (start?.heroCharge !== undefined) {
    if (l.hero === undefined) bad('config.initial.heroCharge', 'hero required');
    bounded(start.heroCharge, 0, kitForMode(defOf(content, l.hero, 'bhero'), l.kitMode).chargeMax, 'config.initial.heroCharge');
  }
  if (l.specialLevels !== undefined && (!l.specialLevels || typeof l.specialLevels !== 'object' || Array.isArray(l.specialLevels) ||
      Object.entries(l.specialLevels).some(([id, lv]) => !l.specials.includes(id) || !Number.isSafeInteger(lv) ||
        lv < 1 || lv > specialMaxLv(defOf(content, id, 'bspecial'))))) bad('config.loadout.specialLevels', 'equipped specials and Catalog level bounds required');
  if (l.supports !== undefined && (!Array.isArray(l.supports) || l.supports.length > 4 || new Set(l.supports).size !== l.supports.length)) bad('config.loadout.supports', 'up to 4 distinct supports');
  (l.supports ?? []).forEach(k => defOf(content, k, 'bsupport'));
  const ids = [...(l.hero ? [l.hero] : []), ...(l.supports ?? [])];
  if (l.kitMode !== undefined && !['attack','defense'].includes(l.kitMode)) bad('config.loadout.kitMode', 'attack|defense');
  if (l.kitLevels !== undefined && (!l.kitLevels || typeof l.kitLevels !== 'object' || Array.isArray(l.kitLevels) || Object.entries(l.kitLevels).some(([id, lv]) => !ids.includes(id) || !Number.isSafeInteger(lv) || lv < 1 || lv > 10))) bad('config.loadout.kitLevels', 'equipped kit IDs with level 1..10');
  if (l.referenceTroops !== undefined && (!Number.isSafeInteger(l.referenceTroops) || l.referenceTroops < 1 || l.referenceTroops > sq.nMax)) bad('config.loadout.referenceTroops', 'positive reference troops within nMax');
  if (l.referenceTroops === undefined && ids.some(id => kitActions(kitForMode(defOf(content, id, id.split(':')[0]), l.kitMode)).some(usesReferenceTroops))) bad('config.loadout.referenceTroops', 'required by ratio troop grant');
  if (m.growthV3 !== undefined && (!Number.isSafeInteger(m.growthV3) || m.growthV3 < 1 || m.growthV3 > 1000000 ||
    !(m.kind==='endless' && m.win==='none' ||
      m.kind==='campaign' && m.win==='boss' && growthV3Stage(m.level,m.cycle??1))))
    bad('config.mode.growthV3', 'chapter 1–2 campaign or endless with fixed stage reference required');
  if (m.spitLead !== undefined && (m.spitLead!==true || !['campaign','endless'].includes(m.kind)))
    bad('config.mode.spitLead','new campaign and endless only');
  if (m.gateClear !== undefined && (m.gateClear!==true || m.kind!=='campaign')) bad('config.mode.gateClear','campaign only');
  if (m.growthV3 !== undefined && l.hero) {
    const kit = kitForMode(defOf(content,l.hero,'bhero'),l.kitMode);
    if (!kit.basic || kitActions(kit).some(a => a.kind === 'l2Activate' && a.ability === kit.basic.ability))
      bad('config.mode.growthV3','a distinct hero basic slot is required');
  }
  // §6.1 / V1-04: the activation window covers the longest allied reach so a dormant body never hides a hittable target.
  const need = requiredAhead(content, s, { weapon: sq.weapon, specials: l.specials, hero: l.hero, supports: l.supports, facilities: l.facilities }, 0);
  if (!(s.window.ahead >= need)) bad('config.stage.window', 'ahead ' + s.window.ahead + ' < required ' + need);
  return deepFreeze(clone(c));
}
function admitContent(content) {
  if (!content || !content.identity || !content.l2 || !content.battle) bad('content', 'assembled BattleContent with identity required (assembleBattleContent)');
  if (content.l2.profile !== 'product' || content.battle.profile !== 'product') bad('content.profile', 'product profile required');
}

// ---------------- session ----------------
export function createBattle({ config, content, ports = {} }) {
  admitContent(content);
  const cfg = admitConfig(config, content);
  const sqDef = initialSquad(cfg, content);
  const rng = name => ({ rs: keyedRng(cfg.seed, 'battle:' + name).rs });
  const st = {
    clock: { tick: 0, t: 0, phase: 'run', endT: 0, cause: null, epoch: 0 },
    squad: BS.createSquad(sqDef, 0, 0), growth: createGrowth(),
    field: BF.createField(), foes: BE.createFoes(), forces: { body: null, hero: null, supports: [], sources: [] }, raidFac: BD.createRaidFac(),
    mods: [], mode: { offer: null, reached: false, front: null, rerolls: 0, ...(cfg.mode.kind==='endless' && cfg.mode.growthV3!==undefined?{growthCards:{body:0,hero:0}}:{}), ...(cfg.loadout.startSpecialCap===undefined?{}:{specialCap:cfg.loadout.startSpecialCap}), ...(cfg.mode.breach===undefined?{}:{breach:0}) }, stats: { damage: {}, kills: {}, healing: {}, events: 0, activity:{gates:0,flips:0,spGot:0,spUp:0,spLost:0,spPk:{},down:{}} },
    rng: { ai: rng('ai'), field: rng('field'), squad: rng('squad') }, nextId: 1, deferred: [], pendingFacts: [], registry: {}, tombstones: {},
    diagnostics: { droppedDeferred: 0, saturated: 0, ignoredTerminalCmds: 0, hookRejected: 0, rootFallback: 0 },
  };
  const l2 = createL2Session({ catalog: content.l2, affinity: content.affinity, seed: keyedRng(cfg.seed, 'battle:l2').rs });
  const rt = runtime(cfg, content, st, l2, ports);
  rt.init();
  return rt.api;
}
/** 저장한 전투를 규칙 · 콘텐츠 판과 맞는지 검사한 뒤 되살린다. */
export function restoreBattle({ checkpoint: cp, content, ports = {} }) {
  admitContent(content);
  if (!cp || (cp.v !== PRE_GROWTH_STATE_VERSION && cp.v !== BATTLE_STATE_VERSION) || cp.battleRules !== BATTLE_RULES_VERSION) bad('checkpoint.v', 'unsupported battle checkpoint/rules version');
  if (canonical(cp.contentIdentity) !== canonical(JSON.parse(JSON.stringify(content.identity)))) bad('checkpoint.contentIdentity', 'content identity mismatch; not restorable');
  assertFinite(cp, 'checkpoint');
  const cfg = admitConfig(cp.config, content);
  const { v, battleRules, contentIdentity, config, l2: snap, ...rest } = clone(cp);
  // A v5 active run can resume without inventing prior eligible kills or distance.
  // Already active enemies had no provenance; do not count them retroactively.
  if (v === PRE_GROWTH_STATE_VERSION) {
    if (Object.hasOwn(rest, 'growth') || !Number.isFinite(rest.squad?.z) || !Array.isArray(rest.foes?.active) ||
        !rest.foes.active.every(f => f && typeof f === 'object' && !Object.hasOwn(f, 'origin')))
      bad('checkpoint.growth', 'invalid pre-growth state');
    rest.growth = createGrowth(rest.squad.z);
    for (const f of rest.foes.active) f.origin = 'legacy';
  }
  const keys = Object.keys(rest).sort().join(',');
  if (keys !== STATE_KEYS) bad('checkpoint', 'state keys ' + keys);
  // V1-03: the L2 affinity table is part of the battle content, not a free snapshot choice.
  if (snap?.affinity !== content.affinity) bad('checkpoint.l2.affinity', 'L2 affinity differs from the battle content affinity');
  // Pre-change active campaign checkpoints already have gate port IDs in the
  // field ledger. Make those old live gates pass projectiles too; reject a
  // projectile-through policy on any other battle body.
  const gateIds=new Set((rest.field?.gates??[]).map(g=>g.l2));
  for(const e of snap.entities??[]){
    if(gateIds.has(e.id) && e.projectileThrough===undefined)e.projectileThrough=true;
    if(e.projectileThrough === true && !gateIds.has(e.id))bad('checkpoint.l2.projectileThrough','gate port required');
  }
  const l2 = restoreL2Session({ catalog: content.l2, snapshot: snap });
  const rt = runtime(cfg, content, rest, l2, ports);
  rt.verify();
  // Validate legacy saves first. Finish a visible march, discard only unstarted beats.
  const boss = rest.foes.boss;
  if (boss?.rhythm && boss.rhythm.at === undefined && !chapterFight(cfg.mode, boss.def)?.beat) delete boss.rhythm;
  return rt.api;
}

function runtime(cfg, content, st0, l20, ports) {
  const S = { st: st0, l2: l20 };
  let busy = false, broken = null, cues = [], tickFacts = [], followups = [], eventsThisTick = 0, result = null;
  const sqDef = initialSquad(cfg, content);
  // CD-BAL: V3 never makes foes/props/gates tankier than their authored values (GROWTH_ENCOUNTER_MAX). A stage whose reference is far above
  // its starting troops (P01 L13: 20 → 2,249) otherwise leaves the linear-N body ~9× weaker than legacy in its early fights.
  const encounterHpScale = cfg.mode.growthV3 === undefined ? 1 : Math.min(BA.GROWTH_ENCOUNTER_MAX, BA.growthEncounterScale(content, cfg.mode.growthV3, defOf(content,cfg.squad,'bsquad').weapon));
  const nsOf = id => id.slice(0, id.indexOf(':'));
  const ctx = {
    get st() { return S.st; }, get l2() { return S.l2; }, cfg, content, sqDef, encounterHpScale,
    /** Current segment StageSpec: config.stage until beginSegment{stage} replaces it (saved in field.stage). */
    get stage() { return S.st.field.stage ?? cfg.stage; },
    def: id => content.battle.require(nsOf(id), id).data,
    kit: id => kitForMode(content.battle.require(nsOf(id), id).data, cfg.loadout.kitMode),
    kitLevel: id => cfg.loadout.kitLevels?.[id] ?? 1,
    newId: () => S.st.nextId++,
    link: (l2id, rec) => { S.st.registry[l2id] = rec; },
    drop: l2id => { S.l2.remove(l2id); tomb(l2id); },
    cue: c => cues.push(c),
    // Headless diagnostic only; no new facts, saved state, or product cues.
    traceFoe: ports.traceFoes === true ? (reason, f, extra) => cues.push({
      kind:'foeTrace', reason, origin:f.origin, def:f.def, ...extra,
    }) : null,
    at: point => contributions(point),
    get assemblyRevision() { modIndex(); return modRevision; },
    kitAction: (a, k, d, durationMul) => kitAction(a, k, d, durationMul),
    fieldCheck: a => BF.fieldAction(ctx, a, true),
  };
  // ---------- modifiers (§7.6): instances {mod, owner, src, lv, left, uses} in BR `mods`; pipelines are derived per read ----------
  // The effect id (mod) and the granting source (src) are separate: one instance per (mod, owner, src). The same mod from
  // two sources is two instances and both contribute (each point's fixed composition rule applies: multipliers multiply,
  // reductions multiply their residuals, absolute rates add). owner (kit | cmd | skill) is the source class, not its id.
  const modDef = id => content.battle.require('bmod', id).data;
  const ownerIx = o => MOD_OWNERS.indexOf(o);
  const srcCmp = (a, b) => (a.src < b.src ? -1 : a.src > b.src ? 1 : 0);
  const findMod = (mod, owner, src) => S.st.mods.find(x => x.mod === mod && x.owner === owner && x.src === src);
  // Derived index only: ordering keys and effect definitions never change.
  // Rebuild on replacement (including rollback/restore) or push; read live
  // level/timer/use values on each call. No checkpoint or RNG changes.
  let modArray=null,modCount=-1,modRevision=0,orderedMods=[],effectsByPoint=new Map();
  const pointCache=new Map(), noContributors=Object.freeze([]);
  function modValuesChanged(){modRevision++;pointCache.clear();}
  function setModLevel(inst,lv){if(inst.lv!==lv){inst.lv=lv;modValuesChanged();}}
  function modIndex(){
    const src=S.st.mods;
    if(src===modArray&&src.length===modCount)return;
    modArray=src;modCount=src.length;modValuesChanged();
    orderedMods=[...src].sort((a,b)=>content.modOrder[a.mod]-content.modOrder[b.mod]||ownerIx(a.owner)-ownerIx(b.owner)||srcCmp(a,b));
    effectsByPoint=new Map();
    for(const inst of orderedMods)for(const e of modDef(inst.mod).effects){
      if(!effectsByPoint.has(e.kind))effectsByPoint.set(e.kind,[]);
      effectsByPoint.get(e.kind).push({inst,e});
    }
  }
  const supportMultipliers = ['attack.mul','attack.speed','heal.mul','gain.mul','facility.attack','kit.charge','kit.duration'];
  const supportAbsolute = ['heal.periodic','gate.bonus','loss.reduce','loss.contact','gate.reduce'];
  /** Contributions of a point in the fixed order: bmod declaration order, owner order, source id, then effect order. */
  function contributions(point) {
    modIndex();
    const effects=effectsByPoint.get(point);
    if(!effects)return noContributors;
    // Numeric contributions depend on indexed modifier levels, not their remaining time/uses.
    const cached=pointCache.get(point);
    if(cached)return cached;
    const out = [];
    for (const {inst,e} of effects) {
      let v = e.kind === 'attack.rider' ? e.ids[inst.lv - 1] : e.kind === 'attack.profile' ? null : e.value[inst.lv - 1];
      // Only original numeric support contributions are amplified, once. Never recurse or amplify the amplifier itself.
      if (['kit','skill'].includes(inst.owner) && inst.src.startsWith('bsupport:') && (supportMultipliers.includes(point) || supportAbsolute.includes(point))) {
        const amp = finiteProduct((effectsByPoint.get('support.amp')??[]).filter(x=>x.inst.src!==inst.src&&['kit','skill'].includes(x.inst.owner)&&x.inst.src.startsWith('bsupport:')).map(x=>x.e.value[x.inst.lv-1]),4);
        if (amp !== 1) { const origin = supportMultipliers.includes(point) ? 1 : 0; const p = MOD_POINTS[point]; v = Math.max(p.min, Math.min(p.max, origin + (v - origin) * amp)); }
      }
      out.push({ inst, e, v });
    }
    pointCache.set(point,out);
    return out;
  }
  /** A count-limited contribution fired: one use; the instance ends at zero. */
  function useMod(inst) {
    inst.uses--;
    if (inst.uses <= 0) { S.st.mods = S.st.mods.filter(x => x !== inst); cues.push({ kind: 'modEnd', mod: inst.mod, owner: inst.owner, src: inst.src, why: 'uses' }); }
  }
  function upsertMod(mod, owner, src, lv, left, uses) {
    const cur = findMod(mod, owner, src);
    // The SAME source re-granting refreshes its timer and count and keeps the higher level; other sources are untouched.
    if (cur) { setModLevel(cur,Math.max(cur.lv,lv)); cur.left = left; cur.uses = uses; return cur; }
    const inst = { mod, owner, src, lv, left, uses };
    S.st.mods.push(inst);
    return inst;
  }
  /** R5 domain timers of timed modifiers (§6.6: not L2 statuses). */
  function tickMods() {
    for (const inst of [...S.st.mods]) {
      if (inst.left === null) continue;
      inst.left = Math.max(0, inst.left - DT);
      if (inst.left <= 1e-9) { S.st.mods = S.st.mods.filter(x => x !== inst); cues.push({ kind: 'modEnd', mod: inst.mod, owner: inst.owner, src: inst.src, why: 'time' }); }
    }
  }
  /** BS stage pipe: contributions + BD loss links (§7.1 stages 4/5). */
  const pipe = () => ({ at: contributions, use: useMod, tick: S.st.clock.tick, recoveryFloor:ctx.stage.recoveryFloor, absorb: (u, k) => BD.absorbLoss(ctx, u, k), onLoss: () => {} });
  // ---------- kit actions (§7.2) ----------
  // A timed modifier from a cast is owned by the casting kit (src = its def id): a second cast of the same kit refreshes
  // it, another kit granting the same mod is a separate instance.
  function kitAction(a, k, d, durationMul) {
    if (a.kind === 'timedModifier') {
      const m = modDef(a.mod);
      upsertMod(a.mod, 'skill', k.def, kitModLevel(a, ctx.kitLevel(k.def), m.maxLv), BA.kitDuration(a.duration ?? (d.duration || null) ?? m.duration ?? null, durationMul, 3600), m.uses ?? null);
      cues.push({ kind: 'modOn', mod: a.mod, owner: 'skill', src: k.def });
    } else if (a.kind === 'grantTroops') BS.applyGain(S.st.squad, kitTroopGrant(a, ctx.kitLevel(k.def), BA.troopReference(ctx), S.st.squad.n), 'skill', sqDef, pipe());
    else if (a.kind === 'fieldAction') {
      // The cast pre-check (fieldCheck) already admitted it; nothing changed between the check and here.
      const why = BF.fieldAction(ctx, a, false);
      if (why) fault('fieldAction changed between its pre-check and its apply: ' + why);
    } else if (a.kind === 'recruitSpecial') {
      // A recruit that cannot add, level or fall back is skipped (the cast already happened); nothing is half-applied.
      try { acquire(a.special); } catch (e) { if (!(e instanceof Reject)) throw e; cues.push({ kind: 'recruit', special: a.special, ok: false, reason: e.reason }); }
    }
  }
  /** Special acquisition (§7.2, F06-04): same kind -> level up; max level or full roster -> the special's troop fallback,
   *  else refused; a new kind is admitted against the cap and the window contract. Pre-checks before any write. */
  function acquire(kind) {
    const d = defOf(content, kind, 'bspecial'), sq = S.st.squad, have = sq.sp.find(x => x.kind === kind);
    if (have && have.lv < specialMaxLv(d)) return levelUp(have);
    if (have || sq.sp.length >= (S.st.mode.specialCap??cfg.loadout.specialCap)) {
      if (d.fallback === undefined) reject(have ? 'max-level' : 'special-cap');
      BS.applyGain(sq, d.fallback, 'special', sqDef, pipe());
      cues.push({ kind: 'specialFallback', special: kind, n: d.fallback });
      return;
    }
    windowCheck(ctx.stage, { specials: [...sq.sp.map(x => x.kind), kind] });
    const order = BS.addSpecial(sq, kind);
    delete S.st.stats.activity.down[kind];
    BA.spawnSpecial(ctx, order, kind);
    S.st.stats.activity.spGot++;
    S.st.stats.activity.spPk[kind] = Math.max(1,S.st.stats.activity.spPk[kind]??0);
    BA.sync(ctx);
  }
  function levelUp(entry) {
    entry.lv++;
    S.st.stats.activity.spUp++;
    S.st.stats.activity.spPk[entry.kind]=Math.max(entry.lv,S.st.stats.activity.spPk[entry.kind]??0);
    BA.sync(ctx);
    cues.push({ kind: 'specialLevel', order: entry.order, lv: entry.lv });
  }
  function tomb(l2id) { const r = S.st.registry[l2id]; if (r) { S.st.tombstones[l2id] = r; delete S.st.registry[l2id]; } }
  const roleRec = id => S.st.registry[id] ?? S.st.tombstones[id] ?? fault('attribution: unknown source ' + id);
  function fault(msg) { broken = msg; throw new Error('battle runtime fault: ' + msg); }
  const policyOf = ab => content.policies[ab];
  /** V1-04: the same window contract as admission, for the live loadout (create/beginSegment/setWeapon/addSpecial). */
  function windowCheck(stage, { weapon = S.st.forces.body.weapon, specials = S.st.squad.sp.map(x => x.kind) } = {}) {
    const need = requiredAhead(content, stage, { weapon, specials, hero: cfg.loadout.hero, supports: cfg.loadout.supports, facilities: cfg.loadout.facilities }, S.st.squad.z);
    if (!(stage.window.ahead >= need)) reject('window');
  }

  // ---------- barrier: drain -> distribute -> domain removals -> drain again (exactly once per event) ----------
  function barrier(post) {
    let first = true;
    for (let guard = 0; guard < 64; guard++) {
      const evs = S.l2.drainEvents();
      if (evs.length) distribute(evs);
      if (first && post) { first = false; post(); continue; }
      if (!evs.length) { BD.pruneMarks(ctx); return S.st.squad.wiped; }
    }
    fault('barrier did not settle');
  }
  function distribute(evs) {
    const st = S.st, body = st.forces.body, sq = st.squad;
    const abOf = new Map(), roles = [];
    // Pass 1: attribution in event order (registry, else tombstone) and the local act -> ability map.
    for (const ev of evs) {
      if (ev.type === 'shapeFx') { roles.push(null); continue; } // presentation only; never attribute a rule event from this cue
      if (ev.act != null && ev.ab) abOf.set(ev.act, ev.ab);
      roles.push(ATTRIBUTED.has(ev.type) ? roleRec(ev.src) : null);
    }
    // Loss units (§7.1): squad port damage grouped inside this barrier only, ordered by first event.
    const units = new Map();
    evs.forEach((ev, i) => {
      if (ev.type !== 'port' || ev.mode !== 'damage' || !body || ev.tgt !== body.l2) return;
      let key, pol, polAb;
      if (ev.hitId === null && ev.act === null) { key = 's:' + i; pol = policyOf(ev.ab); polAb = ev.ab; }
      else {
        let rootAb = ev.root === ev.act ? ev.ab : abOf.get(ev.root);
        // A delayed follow-up (its root activated in an earlier barrier) falls back to its own policy (recorded).
        if (rootAb === undefined) { st.diagnostics.rootFallback++; rootAb = ev.ab; }
        const rp = policyOf(rootAb), fp = ev.root !== ev.act ? policyOf(ev.ab) : null;
        if (fp && fp.lossUnit === 'own') { key = 'a:' + ev.act; pol = fp; polAb = ev.ab; }
        else { pol = rp; polAb = rootAb; key = (rp?.lossUnit === 'activation') ? 'r:' + ev.root : ev.hitId !== null ? 'h:' + ev.hitId : 'a:' + ev.act; }
      }
      const once = pol?.share && !pol.each;
      if (once) key = 'p:' + polAb;
      const u = units.get(key);
      if (u) u.amount = once ? Math.max(u.amount, ev.amount) : u.amount + ev.amount;
      else units.set(key, { ...(pol?.share ? { share: pol.share } : {}), unitKey: key, amount: ev.amount, cause: pol?.cause ?? 'foe', threat: pol?.threat ?? 'normal', role: roles[i].role, contact: content.contacts.includes(polAb),
        x: S.l2.body(ev.src)?.x ?? sq.x });
    });
    const before = new Map(sq.sp.map(x=>[x.order,x]));
    const drop = (o,kind) => {
      const x=before.get(o);
      if(x) st.stats.activity.down[x.kind]=x.lv;
      BA.dropSpecial(ctx,o);st.stats.activity.spLost++;
      cues.push({kind,order:o});
    };
    for (const u of units.values()) {
      if (sq.wiped) break;
      if (u.share) u.amount = Math.max(u.amount, u.share * sq.n);
      const r = BS.applyLossUnit(sq, u, sqDef, st.rng.squad, pipe(), cfg.initial?.lossMul ?? 1);
      cues.push({ kind: 'loss', amount: r.real, raw: u.amount, cause: u.cause, threat: u.threat, role: u.role, unit: u.unitKey, ...(r.revived ? { revived: r.revived } : {}) });
      for (const o of r.deaths) drop(o,'specialLost');
    }
    if (!sq.wiped) for (const o of BS.escortCheck(sq, sqDef)) drop(o,'specialLeft');
    evs.forEach((ev, i) => {
      const who = roles[i];
      if(ev.type==='shapeFx'&&ev.phase==='pulse'&&ev.ab==='l2ability:c-cannon'){
        cues.push({kind:'foeCannonImpact',act:ev.act,x:ev.x,z:ev.z,
          hit:evs.some(e=>e.type==='hit'&&e.act===ev.act&&e.tgt===body?.l2)});
      }
      if (st.forces.hero?.l2 === ev.src && (ev.type === 'shapeFx' || ev.type === 'hit')) {
        const basic = ctx.kit(st.forces.hero.def).basic;
        if (basic?.visualKey && basic.ability === ev.ab)
          cues.push({kind:'heroBasicVfx', visualKey:basic.visualKey, phase:ev.phase??'hit',
            source:'hero', sourceDef:st.forces.hero.def, ability:ev.ab, act:ev.act,
            x:ev.x, z:ev.z, dx:ev.dx, dz:ev.dz, pulse:ev.pulse});
        // Presentation cue for the hero's own activated ability (same read-only contract as the basic cue).
        if (ctx.kit(st.forces.hero.def).actions?.some(a => a.kind === 'l2Activate' && a.ability === ev.ab))
          cues.push({kind:'heroSkillVfx', phase:ev.phase??'hit', ability:ev.ab, act:ev.act, x:ev.x, z:ev.z, pulse:ev.pulse});
      }
      // Presentation cue: which ally projectile really touched which foe/boss, and where. Read-only; no rule consumes it.
      if (ev.type === 'hit' && ev.proj !== undefined) {
        const rec = id => st.registry[id] ?? st.tombstones[id]; // no attribution fault from a drawing cue
        const shooter = rec(ev.src), tgt = rec(ev.tgt);
        if (GROWTH_ALLIES.has(shooter?.kind) && (tgt?.kind === 'foe' || tgt?.kind === 'boss'))
          cues.push({ kind: 'shotHit', proj: ev.proj, source: shooter.kind, sourceDef: shooter.def, target: tgt.kind, tgt: tgt.id, x: ev.cx, z: ev.cz });
      }
      if (ev.type === 'port' && ev.mode === 'heal' && body && ev.tgt === body.l2) {
        const back = sq.wiped ? 0 : BS.applyHeal(sq, ev.amount, sqDef, pipe());
        if (back > 0) { const m = st.stats.healing[who.creditRole ?? who.role] ??= {}; m.squad = (m.squad ?? 0) + back; }   // soldiers really brought back, by whoever healed
      }
      else if (ev.type === 'port' && ev.mode === 'damage' && (!body || ev.tgt !== body.l2)) BF.onPort(ctx, ev);
      else if (ev.type === 'damage') {
        const k = who.creditRole ?? who.role, d = roleRec(ev.tgt).def; const m = st.stats.damage[k] ??= {}; m[d] = (m[d] ?? 0) + ev.amount;
        if (who.kind === 'facility') BD.credit(ctx, who, ev.amount);
        if (roleRec(ev.tgt).kind === 'boss') BE.onBossDamage(ctx, ev.amount);
      }
      else if (ev.type === 'heal') { const k = who.creditRole ?? who.role, d = roleRec(ev.tgt).def; const m = st.stats.healing[k] ??= {}; m[d] = (m[d] ?? 0) + ev.amount; }
      else if (ev.type === 'kill') {
        const k = who.creditRole ?? who.role, tgt = roleRec(ev.tgt);
        const m = st.stats.kills[k] ??= {}; m[tgt.def] = (m[tgt.def] ?? 0) + 1;
        tomb(ev.tgt);
        // E05-B: death behaviour reads the kill point (L2 kill x/z, captured before R7 removal) and the killer role.
        const fe = BE.onKill(ctx, ev, k);
        const growthCredit = !!fe?.growthEligible && (GROWTH_ALLIES.has(who.kind) ||
            (who.kind === 'event' && who.team === 'ally'));
        if (growthCredit) st.growth.eligibleKills++;
        if (fe && ctx.traceFoe) {
          const src = who.kind === 'hero' ? S.l2.body(ev.src) : null;
          const heroKillDistance = src && Number.isFinite(ev.x) && Number.isFinite(ev.z)
            ? Math.hypot(src.x - ev.x, src.z - ev.z) : null;
          ctx.traceFoe('kill', {origin:fe.origin, def:tgt.def}, {role:k,growthCredit,heroKillDistance});
        }
        if (fe?.boss) tickFacts.push({ kind: 'bossDown', def: tgt.def });
        if (fe && !sq.wiped) followups.push(...fe.payloads);
        const pf = BF.onKill(ctx, ev, k);
        if (pf && !sq.wiped) followups.push(...pf.payloads);
        if (pf?.reward && !sq.wiped) reward(pf.reward, tgt);
        cues.push({ kind: 'kill', tgt: ev.tgt, def:tgt.def, role: k, x: ev.x, z: ev.z });
      } else if (ev.type === 'retire') { delete st.tombstones[ev.src]; delete st.registry[ev.src]; }
      else if (ev.type === 'saturated') st.diagnostics.saturated++;
    });
  }

  /** Crate / cage reward (BF data): troops through the gain path, a special through the acquisition rules (a refused
   *  acquisition is skipped and reported). */
  function reward(r, source) {
    if (r.kind === 'external') {
      const list = S.st.stats.rewards ??= [];
      if (list.some(x => x.id === source.id)) return;
      const receipt = { id: source.id, key: r.key, def: source.def, epoch: S.st.clock.epoch, claimed: false };
      list.push(receipt);
      tickFacts.push({ kind: 'rewardEarned', receipt: clone(receipt) });
      BA.crateCharge(ctx);
      cues.push({ kind: 'reward', what: r.kind, id: receipt.id, key: r.key });
      return;
    }
    if (r.kind === 'troops') BS.applyGain(S.st.squad, r.n, 'crate', sqDef, pipe());
    else if (r.kind === 'lose') BS.applyGate(S.st.squad, 'add', -r.n, sqDef, pipe());
    else if (r.kind === 'none') { /* empty box */ }
    else try { acquire(r.special); } catch (e) { if (!(e instanceof Reject)) throw e; cues.push({ kind: 'recruit', special: r.special, ok: false, reason: e.reason }); }
    cues.push({ kind: 'reward', what: r.kind });
  }
  // ---------- event activation (§6.13): temporary typed source -> activate -> remove, attribution via registry ----------
  // A spawn payload (death split / boss summon) has no source: BE spawns its children at the payload point.
  function runEvent(p) {
    if (p.kind === 'spawn') {
      const n = BE.spawnChildren(ctx, p);
      S.st.stats.events++; eventsThisTick++;
      cues.push({ kind: 'event', what: 'spawn', x: p.x, z: p.z, ok: true, n });
      return;
    }
    const l2id = S.l2.spawn({ label: p.role, team: p.team, defense: 'human', vitals: 'port', portAffinity: 'none', x: p.x, z: p.z, r: 0.1,
      attack: p.attack, attackSpeed: 1, moveSpeed: 0, killable: false, displaceable: false, hittable: false, guidance: 'none',
      abilities: [{ ability: p.ability, auto: false }], reactions: [] });
    S.st.registry[l2id] = { role: p.role, def: p.def, kind: 'event', id: ctx.newId(), creditRole: p.creditRole, team: p.team };
    const mode = content.l2.require('l2ability', p.ability).data.targeting.mode;
    const r = S.l2.activate(l2id, p.ability, mode === 'self' || mode === 'forward' ? undefined : { x: p.x, z: p.z });
    ctx.drop(l2id);
    S.st.stats.events++; eventsThisTick++;
    cues.push({ kind: 'event', what: p.kind, x: p.x, z: p.z, ok: r.ok });
  }
  function pushDeferred(list) {
    for (const p of list) {
      if (S.st.deferred.length >= MAX_DEFERRED) { S.st.diagnostics.droppedDeferred++; continue; }
      S.st.deferred.push({ epoch: S.st.clock.epoch, payload: p });
    }
  }
  function dropDeferred() { S.st.diagnostics.droppedDeferred += S.st.deferred.length; S.st.deferred = []; }

  // ---------- tick ----------
  function admitInput(input) {
    if (input === undefined || input === null) return {};
    if (typeof input !== 'object') bad('input', 'object');
    for (const k of Object.keys(input)) if (!['dir', 'tx', 'skill', 'autoSkill'].includes(k)) bad('input.' + k, 'unknown');
    if (input.dir !== undefined && ![-1, 0, 1].includes(input.dir)) bad('input.dir', '-1|0|1');
    if (input.tx !== undefined && !Number.isFinite(input.tx)) bad('input.tx', 'finite');
    if (input.skill !== undefined && typeof input.skill !== 'boolean') bad('input.skill', 'boolean');
    if (input.autoSkill !== undefined && typeof input.autoSkill !== 'boolean') bad('input.autoSkill', 'boolean');
    return input;
  }
  function step(inputIn) {
    const input = admitInput(inputIn);
    const st = S.st, c = st.clock;
    cues = [];
    if (TERMINAL.has(c.phase)) { c.tick++; c.t += DT; c.endT += DT; return; } // R0 (L2 frozen)
    if (c.phase === 'offer') return;
    c.tick++; c.t += DT; // R1
    tickFacts = []; followups = []; eventsThisTick = 0;
    const sq = st.squad, prevZ = sq.z, prevX = sq.x;
    // R2 squad: move (pads scale the forward speed; a held defence front stops it), wind and dividers (BF), R once per
    // tick, shape only when it changes (S1), companions follow.
    const fwd = c.phase === 'arena' || st.mode.front?.hold ? 0 : ctx.stage.speed * BF.forwardMul(ctx);
    BS.moveSquad(sq, input, fwd, BE.bossGroundSpeed(ctx), BF.windAt(ctx, sq.z));
    for (const k of BF.constrainSquad(ctx, prevX)) cues.push(k);
    if (fwd > 0 && sq.z > st.growth.highZ) st.growth.highZ = sq.z;
    const R = BS.radiusOf(sq.n), shape = BS.shapeOf(R);
    if (!BS.sameShape(shape, S.l2.body(st.forces.body.l2))) { S.l2.setShape(st.forces.body.l2, shape); cues.push({ kind: 'shape', n: sq.n }); }
    sq.shapeN = sq.n;
    BA.followSquad(ctx);
    const az = ctx.stage.arenaZ;
    if (!st.mode.reached && az !== undefined && sq.z >= az) { st.mode.reached = true; tickFacts.push({ kind: 'segmentEnd', z: az }); }
    return live(input, R, prevZ);
  }
  function promoteTroops(previousPeak){
    const {clock,growth,squad}=S.st;
    if(!cfg.mode.troopPromotion||squad.wiped)return false;
    const tier=crossedTroopPromotion(previousPeak,squad.peak);
    if(!tier)return false;
    // A later gain on the same tick replaces the earlier cue and buff.
    growth.promotion={threshold:tier.threshold,untilTick:clock.tick+Math.round(tier.seconds/DT)};
    modValuesChanged();
    const cue={kind:'troopPromotion',...tier,tick:clock.tick};
    const prior=cues.findIndex(x=>x.kind==='troopPromotion'&&x.tick===clock.tick);
    if(prior>=0)cues[prior]=cue;else cues.push(cue);
    return true;
  }
  // Only the near, uncrossed rows that can display a preview are projected.
  // All predictions use the current squad independently, never hypothetical earlier crossings.
  function gatePreviews() {
    const st=S.st, sq=st.squad, out=[];
    if(st.clock.phase!=='run')return out;
    const rows=ctx.stage.rows, p=pipe();
    for(let ri=st.field.row;ri<rows.length&&rows[ri].z-sq.z<40;ri++){
      if(rows[ri].z<=sq.z)continue;
      for(let ci=0;ci<rows[ri].cells.length;ci++){
        const g=BF.gateCell(ctx,ri,ci);
        let specialAfter=sq.n;
        if(g.special!==undefined){
          const d=defOf(content,g.special,'bspecial'), have=sq.sp.find(x=>x.kind===g.special);
          if(!(have&&have.lv<specialMaxLv(d))&&(have||sq.sp.length>=(st.mode.specialCap??cfg.loadout.specialCap)))
            specialAfter+=BS.gainAmount(sq,d.fallback,'special',sqDef,p);
        }
        out.push({row:ri,cell:ci,value:g.value,n:BS.previewGateTroops(sq,g,sqDef,p,specialAfter)});
      }
    }
    return out;
  }
  function live(input, R, prevZ) {
    const st = S.st, sq = st.squad;
    let previousPeak=sq.peak;
    if(st.growth.promotion?.untilTick<=st.clock.tick){delete st.growth.promotion;modValuesChanged();}
    // R3 field: number gates (BS 'gate' path; gate.bonus through the gain path), windows, prop motion and triggers.
    for (const g of BF.crossGates(ctx, prevZ)) {
      const before=sq.n;
      if (g.special !== undefined) {
        try { acquire(g.special); } catch (e) { if (!(e instanceof Reject)) throw e; cues.push({kind:'recruit',special:g.special,ok:false,reason:e.reason}); }
      } else BS.applyGate(sq, g.op, g.value, sqDef, pipe());
      const bonus = BS.gateBonusAmount(g, before, sq.n);
      if (bonus > 0) BS.applyGain(sq, bonus, 'rally', sqDef, pipe());
      st.stats.activity.gates++;
      cues.push({ kind: 'gate', op:g.op, value:g.value, n:sq.n, before, row:g.row, cell:g.cell, z:g.z });
    }
    if (sq.wiped) {
      // Crossing a shot gate removes its L2 bodies. Settle those events at
      // the existing barrier before terminal R10, without running R4-R9.
      barrier();
      return end();
    }
    BF.gateWindow(ctx); BF.propWindow(ctx); BF.zoneWindow(ctx);
    followups.push(...BF.moveProps(ctx));
    // R4 foes: window, move, boss phase/telegraphs, contact detection (BE + BF).
    BE.spawnWindow(ctx);
    const forwardSpeed = cfg.mode.spitLead ? Math.max(0, (sq.z - prevZ) / DT) : 0;
    for (const k of BE.moveFoes(ctx, z => BF.windAt(ctx, z), cfg.mode.pursuit ?? 1, forwardSpeed, BD.roadWalls(ctx), (f, power, x) => BD.tearWall(ctx, f, power, x))) cues.push(k);
    for (const f of BE.drainers(ctx)) BF.drainNear(ctx, f.x, f.z, f.reach, f.frac);
    const bossContact = BE.bossUpdate(ctx);
    if (cfg.mode.breach) BD.bossAtWalls(ctx);
    const contacts = [...BE.detectContacts(ctx, R), ...BF.detectContacts(ctx, R), ...(bossContact ? [bossContact] : [])];
    // R5 domain timers and periodic recovery (§7.1: pool -> N, never after a wipe), then queues only (role slots,
    // targets); no resource spent.
    tickMods();
    BS.periodicHeal(sq, sqDef, pipe(), DT);
    for (const k of BD.restoreTick(ctx, (n, exclude) => BS.restoreLosses(sq, n, 'facility', sqDef, exclude))) cues.push(k);
    const fq = BD.queueFacilities(ctx), aq = BA.queueAllied(ctx, input);
    // R6a threat: deferred (current epoch) then contacts.
    runDeferredNow();
    const contactEvents = [];
    for (const k of contacts) {
      const source = st.registry[k.src], at = S.l2.body(k.src);
      const r = S.l2.activate(k.src, k.ability, { targetId: st.forces.body.l2 });
      cues.push({ kind: 'contact', owner: k.owner, ok: r.ok, reason: r.reason,
        ...(r.ok && source && at ? {def:source.def,x:at.x,z:at.z} : {}) });
      if (r.ok && k.payloads?.length) contactEvents.push(...k.payloads);
    }
    // C1: distribute bites with their live source coordinates; then consume without kill credit before
    // collateral events, which are still drained in this barrier. Separate death payloads cannot double-fire.
    if (barrier(() => {
      BE.consumeAndCull(ctx); BF.consumeAndCull(ctx);
      if (cfg.mode.breach) for (const f of BE.crossLine(ctx, cfg.mode.breach.depth)) cues.push({ kind: 'breach', n: ++st.mode.breach, limit: cfg.mode.breach.limit, ...f });
      // The direct contact loss has already settled, including revive/wipe. No new effects after a wipe.
      if (sq.wiped) return;
      for (const p of contactEvents) { if (eventsThisTick >= EVENT_BUDGET) followups.push(p); else runEvent(p); }
    })) return end();
    promoteTroops(previousPeak);
    previousPeak=sq.peak;
    BA.sync(ctx); // R9'
    // R6b allied: facilities -> skill -> targeted (C1 results re-filtered inside; refusals spend nothing).
    for (const r of [...BD.runFacilities(ctx, fq), ...BA.runAllied(ctx, aq)]) {
      const special=st.forces.sources.find(s=>s.id===r.src);
      const hero=st.forces.hero?.id===r.src?st.forces.hero:null;
      const source=special?'special':hero?'hero':null;
      cues.push({ kind: 'allied', what: r.kind, ok: r.ok, reason: r.reason, ability: r.ability,
        ...(source?{source,sourceId:r.src,sourceDef:(special??hero).def,sourceOrder:special?.order??null}:{}),
        ...(r.kind==='facility'?{facility:st.raidFac.list.findIndex(f=>f.id===r.src),...(Number.isFinite(r.x)?{x:r.x,z:r.z}:{})}:{}) });
    }
    if (barrier()) return end(); // C1b
    // R7 l2: exactly one step per live tick.
    const t0 = S.l2.tick;
    // New spit activations aim only forward; committed impacts remain fixed.
    // Only lead-enabled spit fights predict movement. Cannon uses the same
    // mobile-damage compensation; stationary defense retains its original damage.
    const forward=Math.max(0,(sq.z-prevZ)/DT);
    S.l2.step([{id:st.forces.body.l2,ability:'l2ability:c-spit',frontOnly:true,
      vz:cfg.mode.spitLead?forward:0,scale:0.3},
      {id:st.forces.body.l2,ability:'l2ability:c-cannon',frontOnly:true,vz:forward,scale:0.21}]);
    if (S.l2.tick !== t0 + 1) fault('l2 tick');
    if (barrier()) return end(); // C2
    // R8 patterns -> C3, then follow-up rounds (<= FOLLOW_MAX), remaining -> deferred.
    const pr = BE.resolvePatterns(ctx);
    for (const r of pr.results) cues.push({ kind: 'pattern', pat: r.pat, ok: r.ok, ...(r.ok ? {} : { reason: r.reason }) });
    followups.push(...pr.payloads);
    if (barrier()) return end(); // C3
    for (let round = 0; round < FOLLOW_MAX && followups.length; round++) {
      const batch = followups.splice(0);
      for (const p of batch) { if (eventsThisTick >= EVENT_BUDGET) followups.push(p); else runEvent(p); }
      if (barrier()) return end();
      if (eventsThisTick >= EVENT_BUDGET) break;
    }
    pushDeferred(followups.splice(0));
    promoteTroops(previousPeak);
    BA.sync(ctx); // R9
    return end();
  }
  function runDeferredNow() {
    const st = S.st, keep = [];
    for (const d of st.deferred) {
      if (d.epoch !== st.clock.epoch) { st.diagnostics.droppedDeferred++; continue; }
      if (eventsThisTick >= EVENT_BUDGET) keep.push(d); else runEvent(d.payload);
    }
    st.deferred = keep;
  }
  const breached = st => cfg.mode.breach !== undefined && st.mode.breach >= cfg.mode.breach.limit;
  // R10
  function end() {
    const st = S.st;
    if (st.squad.wiped) return finish('lost', 'wipe');
    if ((cfg.mode.win === 'boss' && tickFacts.some(f => f.kind === 'bossDown')) || (cfg.mode.win === 'distance' && st.squad.z >= cfg.mode.endZ)) return finish('won', cfg.mode.win);
    if (breached(st)) return finish('lost', 'breach');
    const facts = [...st.pendingFacts, ...tickFacts.sort((a, b) => FACT_ORDER.indexOf(a.kind) - FACT_ORDER.indexOf(b.kind))];
    st.pendingFacts = [];
    const cmds = [];
    for (const f of facts) for (const x of ports.onFact?.(f, facts_()) ?? []) cmds.push(x);
    if (cmds.length) {
      const r = transact(cmds, 'hook');
      if (!r.ok) S.st.diagnostics.hookRejected++;
      if (S.st.squad.wiped) return finish('lost', 'wipe');
    }
  }
  function finish(outcome, cause) {
    const st = S.st, facts = [...st.pendingFacts, ...tickFacts];
    st.clock.phase = outcome; st.clock.cause = cause;
    dropDeferred(); st.pendingFacts = [];
    // Terminal facts are reported for records only; commands returned here are ignored.
    for (const f of [...facts, ...(outcome === 'lost' && st.squad.wiped ? [{ kind: 'wipe' }] : [])]) if ((ports.onFact?.(f, facts_()) ?? []).length) st.diagnostics.ignoredTerminalCmds++;
    cues.push({ kind: 'end', outcome });
  }

  // ---------- commands (§4.3): pre-check, savepoint, sequential sub-commands, commit or full rollback ----------
  function expand(cmd) {
    if (cmd.kind !== 'choose') return [cmd];
    const o = S.st.mode.offer;
    if (!o || o.id !== cmd.offerId) reject('unknown-offer');
    if (!Number.isSafeInteger(cmd.pick) || cmd.pick < 0 || cmd.pick >= o.choices.length) reject('bad-pick');
    const planned=ports.planChoice?.(cmd.offerId,cmd.pick);
    if (planned === undefined) return [...clone(o.choices[cmd.pick]), {kind:'closeOffer'}];
    if (!Array.isArray(planned.commands)||planned.commands.length>64||
        planned.commands.some(c=>!c||!Object.hasOwn(COMMANDS,c.kind)||['choose','openOffer','abort','reroll'].includes(c.kind))) reject('bad-mode-choice');
    if (planned.followup&&planned.commands.some(c=>c.kind==='beginSegment'||c.kind==='enterArena')) reject('bad-followup-choice');
    return [...clone(planned.commands),...(planned.followup?[{kind:'advanceOffer',...clone(planned.followup)}]:[{kind:'closeOffer'}])];
  }
  function precheck(cmd) {
    if (!cmd || typeof cmd !== 'object' || typeof cmd.kind !== 'string' || (!Object.hasOwn(COMMANDS, cmd.kind) && !['advanceOffer','closeOffer'].includes(cmd.kind))) reject('unknown-command');
    if (TERMINAL.has(S.st.clock.phase)) reject('terminal');
    if (!['advanceOffer','closeOffer'].includes(cmd.kind) && !COMMANDS[cmd.kind].includes(S.st.clock.phase)) reject(COMMANDS[cmd.kind].length ? 'phase' : 'unsupported-e05');
  }
  function apply(cmd) {
    precheck(cmd);
    const st = S.st, sq = st.squad;
    switch (cmd.kind) {
      case 'claimReward': {
        if (Object.keys(cmd).sort().join(',') !== 'commands,id,kind' || !Number.isSafeInteger(cmd.id) || !Array.isArray(cmd.commands) || !cmd.commands.length || cmd.commands.length > 8 || cmd.commands.some(c => !c || !REWARD_COMMANDS.has(c.kind))) reject('bad-reward-claim');
        const receipt = st.stats.rewards?.find(r => r.id === cmd.id);
        if (!receipt || receipt.claimed) reject('reward-not-available');
        // Same outer command transaction: a failed subcommand rolls back every grant and the claim flag.
        const before=sq.n;
        let rank;
        for (const c of cmd.commands) {
          const oldRank=c.kind==='raiseRank'?(findMod(c.mod,'cmd',c.src)?.lv??0):null;
          apply(c);
          if(oldRank!==null){
            const newRank=findMod(c.mod,'cmd',c.src)?.lv??0;
            if(newRank>oldRank)rank=newRank;
          }
        }
        receipt.claimed = true;
        // Frame-local committed outcome; transact removes this cue on rollback.
        cues.push({kind:'rewardClaimed',id:receipt.id,troops:sq.n-before,...(rank!==undefined?{rank}:{})});
        return;
      }
      case 'grantTroops':
        if (!Number.isSafeInteger(cmd.n) || cmd.n < 0) reject('bad-n');
        BS.applyGain(sq, cmd.n, typeof cmd.why === 'string' ? cmd.why : 'command', sqDef, pipe()); return;
      case 'raiseRank': {
        if(!isSrc(cmd.src)||!Number.isSafeInteger(cmd.fallback)||cmd.fallback<0)reject('bad-rank');
        const d=defOf(content,cmd.mod,'bmod');
        if(d.kitOnly||d.uses!==undefined||d.duration!==undefined)reject('bad-rank-mod');
        const lv=findMod(cmd.mod,'cmd',cmd.src)?.lv??0;
        if(lv===d.maxLv)BS.applyGain(sq,cmd.fallback,'crate',sqDef,pipe());
        else upsertMod(cmd.mod,'cmd',cmd.src,lv+1,null,null);
        BA.sync(ctx);return;
      }
      case 'trapLoss': {
        if(!Number.isSafeInteger(cmd.n)||cmd.n<1)reject('bad-trap-loss');
        BS.applyGate(sq,'add',-cmd.n,sqDef,pipe());BA.sync(ctx);return;
      }
      case 'setSpecialCap': {
        if(cfg.mode.kind!=='endless'||!Number.isSafeInteger(cmd.cap)||cmd.cap<sq.sp.length||cmd.cap>cfg.loadout.specialCap)
          reject('bad-special-cap');
        st.mode.specialCap=cmd.cap;return;
      }
      case 'retireTroops': {
        if(cfg.mode.kind!=='endless'||!Number.isSafeInteger(cmd.n)||cmd.n<1||cmd.n>=sq.n)reject('bad-retirement');
        BS.retireTroops(sq,cmd.n);
        BA.sync(ctx);return;
      }
      case 'addSpecial': acquire(cmd.special); return;
      case 'levelSpecial': {
        const d = defOf(content, cmd.special, 'bspecial'), have = sq.sp.find(x => x.kind === cmd.special);
        if (!have) reject('not-in-roster');
        if (have.lv >= specialMaxLv(d)) reject('max-level');
        levelUp(have); return;
      }
      case 'setMods': {
        for (const k of Object.keys(cmd)) if (!['kind', 'add', 'remove', 'levels'].includes(k)) reject('bad-mods');
        const list = (v, f) => { if (v === undefined) return []; if (!Array.isArray(v)) reject('bad-mods'); return v.map(f); };
        const remove = list(cmd.remove, x => x), add = list(cmd.add, x => x), levels = list(cmd.levels, x => x);
        if (!remove.length && !add.length && !levels.length) reject('bad-mods');
        const lvOk = (id, lv) => Number.isSafeInteger(lv) && lv >= 1 && lv <= modDef(id).maxLv;
        // Every entry names the granting source (src: the caller's relic/research/mode id); (mod, src) is one instance.
        const shape = (x, keys) => { if (!x || typeof x !== 'object' || Object.keys(x).some(k => !keys.includes(k)) || !isSrc(x.src)) reject('bad-mods'); defOf(content, x.mod, 'bmod'); return x; };
        const mine = x => findMod(x.mod, 'cmd', x.src) ?? reject('unknown-mod');
        // remove -> add -> levels; each step sees the previous one (§4.3 sequential sub-commands).
        for (const x of remove) { shape(x, ['mod', 'src']); const m = mine(x); st.mods = st.mods.filter(y => y !== m); }
        for (const a of add) {
          shape(a, ['mod', 'src', 'lv', 'duration', 'uses']);
          const m = modDef(a.mod), lv = a.lv ?? 1;
          if (m.kitOnly) reject('kit-only-mod');
          if (!lvOk(a.mod, lv)) reject('bad-level');
          if (a.duration !== undefined && !(Number.isFinite(a.duration) && a.duration > 0 && a.duration <= 3600)) reject('bad-duration');
          if (a.uses !== undefined && !(Number.isSafeInteger(a.uses) && a.uses >= 1)) reject('bad-uses');
          upsertMod(a.mod, 'cmd', a.src, lv, a.duration ?? m.duration ?? null, a.uses ?? m.uses ?? null);
        }
        for (const x of levels) {
          shape(x, ['mod', 'src', 'lv']);
          const m = mine(x);
          if (!lvOk(x.mod, x.lv)) reject('bad-level');
          setModLevel(m,x.lv);
        }
        BA.sync(ctx); return;
      }
      case 'setWeapon': {
        // Same role only; sync swaps the installed variant with `from` (S2 keeps the cooldown) and re-injects the per-shot
        // attack from the new curve. Flying shots keep their activation snapshot.
        const w = defOf(content, cmd.weapon, 'bweapon'), body = st.forces.body, old = ctx.def(body.weapon);
        if (w.role !== old.role) reject('role-mismatch');
        windowCheck(ctx.stage, { weapon: cmd.weapon });
        body.weapon = cmd.weapon;
        BA.sync(ctx); return;
      }
      case 'growthCard': {
        const gc=st.mode.growthCards, a=cmd.axis;
        if (!gc || !['body','hero'].includes(a) || Object.keys(cmd).sort().join(',')!=='axis,kind' ||
            (a==='hero' && !heroGrowthRole(st.forces.hero?.def)) || gc[a]>=Number.MAX_SAFE_INTEGER)
          reject('growth-card');
        gc[a]++;
        return;
      }
      case 'beginSegment': case 'enterArena': {
        // Epoch boundary (§4.3/§6.13): previous-epoch deferred dropped and counted; previous-segment bodies removed by
        // BF/BE in this transaction. beginSegment{stage} (required, V1-01) installs a new StageSpec admitted like
        // config.stage (z is absolute road z; dormant lists restart) and returns the run to 'run' (from an offer: back).
        let stage = null;
        if (cmd.kind === 'beginSegment') {
          if(st.clock.phase==='arena'&&!st.foes.boss?.down)reject('boss-still-alive');
          if (cmd.stage === undefined) reject('stage-required');
          stage = clone(admitStage(cmd.stage, content, 'beginSegment.stage'));
          if(stage.recoveryFloor>sqDef.nMax)reject('recovery-floor-cap');
          if(stage.referenceTroops>sqDef.nMax)reject('reference-troops-cap');
          if(sq.n<1)reject('segment-empty-squad');
          admitInitialShapes(stage,content,'beginSegment.stage',sq.z,true);
          windowCheck(stage);
        } else {
          defOf(content, cmd.boss, 'bboss'); admitEncounter(cmd, 'enterArena', true);
          admitArenaShapes(ctx.stage,content,'enterArena.stage',sq.z,st.field);
        }
        st.clock.epoch++;
        dropDeferred();
        // Defense is a continuous wave: entering the boss arena must not delete surviving foes.
        const keepFoes=cmd.kind==='enterArena'&&cfg.mode.kind==='defense';
        if(!keepFoes){
          for (const f of st.foes.active) {
            ctx.traceFoe?.(cmd.kind === 'enterArena' ? 'arenaClear' : 'segmentClear', f);
            ctx.drop(f.l2);
          }
          st.foes.active = [];
        }
        BF.clearSegment(ctx);
        if (st.foes.boss && !st.foes.boss.down && S.l2.body(st.foes.boss.l2)) ctx.drop(st.foes.boss.l2);
        st.foes.boss = null;
        if (stage) {
          BS.beginRecoverySegment(sq);
          st.growth = nextGrowthSegment(st.growth, sq.z);
          st.stats.activity.down={};
          st.field = { ...BF.createField(st.clock.t), stage }; st.foes = BE.createFoes(); st.mode.reached = false;
          if (st.clock.phase === 'offer') st.mode.back = 'run'; else st.clock.phase = 'run';
        }
        if (cmd.kind === 'enterArena') {
          BE.enterArena(ctx, cmd.boss, Number.isFinite(cmd.x) ? cmd.x : 0, sq.z + (Number.isFinite(cmd.dz) ? cmd.dz : 12), cmd);
          if (st.clock.phase === 'run') st.clock.phase = 'arena'; else st.mode.back = 'arena';
          pendingNew.push({ kind: 'arenaEnter', boss: cmd.boss });
        }
        return;
      }
      case 'advanceOffer':
      case 'openOffer':
        if(cmd.kind==='advanceOffer'&&st.clock.phase!=='offer')reject('phase');
        if (typeof cmd.offerId !== 'string' || !Array.isArray(cmd.choices) || !cmd.choices.length || !cmd.choices.every(Array.isArray)) reject('bad-offer');
        for (const ch of cmd.choices) for (const x of ch) if (!x || !Object.hasOwn(COMMANDS, x.kind) || ['choose', 'openOffer', 'abort', 'reroll'].includes(x.kind)) reject('bad-offer-choice');
        st.mode.offer = { id: cmd.offerId, choices: clone(cmd.choices) };
        if(cmd.kind==='openOffer')st.mode.back=st.clock.phase;
        st.clock.phase='offer';
        pendingNew.push({ kind: 'offerOpen', id: cmd.offerId });
        return;
      case 'setFront':
        if (Object.keys(cmd).some(k => k !== 'kind' && k !== 'hold') || typeof cmd.hold !== 'boolean') reject('bad-front');
        st.mode.front = { hold: cmd.hold }; return;
      case 'reroll':
        if (Object.keys(cmd).some(k => !['kind', 'offerId', 'choices'].includes(k)) || !st.mode.offer || st.mode.offer.id !== cmd.offerId) reject('unknown-offer');
        if (!Array.isArray(cmd.choices) || !cmd.choices.length || !cmd.choices.every(Array.isArray)) reject('bad-offer');
        for (const ch of cmd.choices) for (const x of ch) if (!x || !Object.hasOwn(COMMANDS, x.kind) || ['choose', 'openOffer', 'abort', 'reroll'].includes(x.kind)) reject('bad-offer-choice');
        st.mode.offer.choices = clone(cmd.choices); st.mode.rerolls++; return;
      case 'facility': {
        if (Object.keys(cmd).some(k => !['kind', 'index', 'active'].includes(k)) || !Number.isSafeInteger(cmd.index) || typeof cmd.active !== 'boolean') reject('bad-facility');
        const why = BD.setActive(ctx, cmd.index, cmd.active);
        if (why) reject(why);
        return;
      }
      case 'closeOffer':
        if (st.clock.phase !== 'offer') reject('phase');
        st.clock.phase = st.mode.back ?? 'run'; st.mode.offer = null; delete st.mode.back; return;
      case 'abort':
        // Terminal contract (V2-01): an abort from an offer closes it, so no offer/back survives into the terminal state.
        st.clock.phase = 'aborted'; st.clock.cause = 'abort'; st.mode.offer = null; delete st.mode.back;
        dropDeferred(); st.pendingFacts = []; pendingNew = []; return;
    }
  }
  let pendingNew = [];
  function transact(cmds, origin) {
    if (S.l2.drainEvents().length) fault('events at a command boundary');
    const save = { st: JSON.stringify(S.st), l2: S.l2.snapshot() };
    const savedFollow = followups, savedCueCount = cues.length, previousPeak=S.st.squad.peak;
    pendingNew = []; followups = [];
    let index = -1;
    try {
      const flat = [];
      cmds.forEach(c => { precheck(c); for (const x of expand(c)) flat.push(x); });
      for (index = 0; index < flat.length; index++) apply(flat[index]);
      barrier();
      // Rest/offer rewards can raise segmentPeak without another tick before autosave.
      // In V3, finalize the assembly after the full atomic batch, before a save/offer.
      if(!TERMINAL.has(S.st.clock.phase)&&!S.st.squad.wiped){
        const promoted=promoteTroops(previousPeak);
        if(promoted||cfg.mode.growthV3!==undefined)BA.sync(ctx);
      }
      pushDeferred(followups);
      if (S.st.clock.phase !== 'aborted') S.st.pendingFacts.push(...pendingNew);
      followups = savedFollow; pendingNew = [];
      return { ok: true };
    } catch (e) {
      if (!(e instanceof Reject) && !(e instanceof ValidationError)) throw e;
      S.st = JSON.parse(save.st);
      cues.length = savedCueCount;
      S.l2 = restoreL2Session({ catalog: content.l2, snapshot: save.l2 });
      followups = savedFollow; pendingNew = [];
      return { ok: false, reason: e instanceof Reject ? e.reason : 'invalid:' + e.message, index: Math.max(0, index), origin };
    }
  }

  // ---------- queries ----------
  /** Live crowd bonus of the captain's kit (V3 only) and the troops its skill would add now — read-only display facts. */
  function crowdNow() {
    const crowd = cfg.mode.growthV3 !== undefined && S.st.forces.hero ? ctx.kit(S.st.forces.hero.def).crowd : null;
    return crowd ? { pct: crowdBonusPct(crowd, S.st.squad.n, BA.troopReference(ctx)), max: crowd.bonusPct } : null;
  }
  function skillGain() {
    const k = S.st.forces.hero, grant = k && kitActions(ctx.kit(k.def)).find(a => a.kind === 'grantTroops');
    return grant ? BS.gainAmount(S.st.squad, kitTroopGrant(grant, ctx.kitLevel(k.def), BA.troopReference(ctx), S.st.squad.n), 'skill', sqDef, pipe()) : 0;
  }
  function facts_() {
    const st = S.st, b = st.foes.boss, be = b && S.l2.body(b.l2);
    return deepFreeze({ tick: st.clock.tick, phase: st.clock.phase, epoch: st.clock.epoch, n: st.squad.n, specials: st.squad.sp.length,hookRejected:st.diagnostics.hookRejected,
      boss: b ? { def: b.def, phase: b.phase, down: b.down, hp: be ? be.hp / be.maxHp : 0 } : null, offer: st.mode.offer ? st.mode.offer.id : null,
      hero: st.forces.hero ? { charge: st.forces.hero.charge, ready: BA.ready(st.forces.hero, ctx.kit(st.forces.hero.def)) } : null });
  }
  function buildResult() {
    const st = S.st, sq = st.squad, byDef = {};
    for (const m of Object.values(st.stats.kills)) for (const [d, n] of Object.entries(m)) byDef[d] = (byDef[d] ?? 0) + n;
    return deepFreeze(clone({ runId: cfg.runId, mode: cfg.mode, outcome: st.clock.phase, cause: st.clock.cause,
      troops: { start: sqDef.start, end: sq.n, peak: sq.peak, lost: sq.ledger.lost, gained: sq.ledger.gained, healed: sq.ledger.healed, byCause: sq.ledger.byCause },
      kills: { byDef }, contributions: { byRole: st.stats.damage }, specials: sq.sp, stats: st.stats, diagnostics: st.diagnostics,
      facilities: BD.resultOf(ctx), rerolls: st.mode.rerolls, ...(st.mode.breach === undefined ? {} : { breach: st.mode.breach }) }));
  }
  const domainDigest = () => hash(canonical(S.st)).toString(16).padStart(8, '0');
  function guard(fn) {
    return (...a) => {
      if (broken) throw new Error('battle runtime is blocked: ' + broken);
      if (busy) throw new Error('re-entrant battle call');
      busy = true;
      try { return fn(...a); } finally { busy = false; }
    };
  }
  const api = Object.freeze({
    step: guard(input=>{
      if (cfg.mode.growthV3===undefined) return step(input);
      const read=()=>{const st=S.st,g=st.growth,role=heroGrowthRole(st.forces.hero?.def);
        return growthStep(role,g.eligibleKills,role==='defense'?distanceMm(g):0,growthPace(cfg.mode.kind));};
      const before=read(),result=step(input),after=read();
      if(after>before)cues.push({kind:'growthStep',step:after});
      return result;
    }),
    command: guard(cmd => {
      if (S.l2.drainEvents().length) fault('events at a command boundary');
      if (['openOffer','advanceOffer','closeOffer','growthCard'].includes(cmd?.kind)) return { ok: false, reason: 'hook-only', index: 0 };
      try { precheck(cmd); } catch (e) { if (e instanceof Reject) return { ok: false, reason: e.reason, index: 0 }; throw e; }
      cues = [];
      return transact([cmd], 'command');
    }),
    activeModifiers:()=>deepFreeze(clone(S.st.mods)),
    view: () => buildView(S.st, S.l2, content, sqDef.start,
      ['run','arena'].includes(S.st.clock.phase) ? BS.periodicHealRate(S.st.squad, sqDef, pipe()) : 0, ctx.kit, ctx.stage.star3Troops, encounterHpScale, cfg.mode.growthV3!==undefined&&growthPace(cfg.mode.kind), cfg.mode.troopPromotion===true, crowdNow(), skillGain(), contributions, ['run','arena'].includes(S.st.clock.phase)?BA.autoHealPulseRate(ctx):0, gatePreviews(), cfg.mode),
    cues: () => freezeCues(cues),
    facts: () => facts_(),
    growth: () => Object.freeze(growthFacts(S.st.growth, S.st.squad, S.st.forces.hero?.def, growthPace(cfg.mode.kind), crowdNow())),
    result: () => (TERMINAL.has(S.st.clock.phase) ? (result ??= buildResult()) : null),
    /** Tick-boundary checkpoint (§4.4/§10): not re-entrant, no unconsumed L2 event (else the session is blocked). */
    checkpoint: guard(() => {
      const left = S.l2.drainEvents();
      if (left.length) fault('unconsumed L2 events at checkpoint (' + left.length + ')');
      const cp = { v: BATTLE_STATE_VERSION, battleRules: BATTLE_RULES_VERSION, contentIdentity: clone(content.identity), config: clone(cfg), ...clone(S.st), l2: S.l2.snapshot() };
      assertFinite(cp, 'checkpoint');
      return cp;
    }),
    digest: () => domainDigest() + S.l2.digest(),
    /** Test/diagnostic read access: L2 query handle (read-only by convention; never used by the product). */
    l2view: () => S.l2,
    state: () => deepFreeze(clone(S.st)),
  });

  function init() {
    const st = S.st, sq = st.squad;
    BA.spawnBody(ctx, BS.shapeOf(BS.radiusOf(sq.n)));
    if (cfg.loadout.hero) { BA.spawnHero(ctx, cfg.loadout.hero); st.forces.hero.charge = cfg.initial?.heroCharge ?? 0; }
    for (const k of cfg.loadout.supports ?? []) BA.spawnSupport(ctx, k);
    for (const k of cfg.loadout.specials) { const order = BS.addSpecial(sq, k); sq.sp.at(-1).lv = cfg.loadout.specialLevels?.[k] ?? 1; st.stats.activity.spPk[k]=sq.sp.at(-1).lv; BA.spawnSpecial(ctx, order, k); }
    // Kit passives (§7.2): permanent 'kit' instances; a count-limited one ends when its uses run out.
    for (const [, k] of kitDefs()) for (const p of ctx.kit(k).passive ?? []) upsertMod(p.mod, 'kit', k, kitModLevel(p, ctx.kitLevel(k), modDef(p.mod).maxLv), null, modDef(p.mod).uses ?? null);
    BA.sync(ctx);
    BD.spawnFacilities(ctx);
    BF.gateWindow(ctx); BF.propWindow(ctx); BF.zoneWindow(ctx); BE.spawnWindow(ctx);
    if (S.l2.drainEvents().length) fault('events at creation');
  }
  const kitDefs = () => [...(cfg.loadout.hero ? [['bhero', cfg.loadout.hero]] : []), ...(cfg.loadout.supports ?? []).map(k => ['bsupport', k])];
  /** Restore cross checks (§10, V1-03): domain invariants of every state owner, references, links, derived shape and
   *  installed tier against the L2 snapshot. Allowed differences: squad.shapeN may lag N until the next R2, and a
   *  terminal session's L2 tick stops while the clock keeps counting (R0). */
  function verify() {
    const st = S.st, l2 = S.l2, c = st.clock, sq = st.squad;
    const int = (v, min, max, f) => { if (!Number.isSafeInteger(v) || v < min || v > max) bad('checkpoint.' + f, 'integer in [' + min + ', ' + max + '] required'); };
    const unit = (v, f) => { if (!(typeof v === 'number' && v >= 0 && v < 1)) bad('checkpoint.' + f, 'value in [0, 1) required'); };
    const need = (ok, f, m) => { if (!ok) bad('checkpoint.' + f, m); };
    const known = (ns, id, f) => need(typeof id === 'string' && id.startsWith(ns + ':') && !!content.battle.get(ns, id), f, 'unknown ' + ns + ' ' + id);
    // clock / phase / terminal
    need(PHASES.includes(c.phase), 'clock.phase', 'unknown phase');
    int(c.tick, 0, Number.MAX_SAFE_INTEGER, 'clock.tick'); int(c.epoch, 0, Number.MAX_SAFE_INTEGER, 'clock.epoch');
    need(Math.abs(c.t - c.tick * DT) <= 1e-6 * Math.max(1, c.tick * DT), 'clock.t', 't differs from tick * DT');
    const terminal = TERMINAL.has(c.phase);
    need(terminal ? typeof c.cause === 'string' && c.endT >= 0 : c.cause === null && c.endT === 0, 'clock.cause', 'cause/endT iff terminal');
    need(terminal ? l2.tick <= c.tick : l2.tick === c.tick, 'clock.tick', 'L2 tick differs from the battle tick');
    const limit = cfg.mode.breach?.limit;
    need((st.mode.breach === undefined) === (limit === undefined), 'mode.breach', 'only with a defence line');
    if (limit !== undefined) int(st.mode.breach, 0, Number.MAX_SAFE_INTEGER, 'mode.breach');
    need(c.phase === 'lost' ? sq.wiped || c.cause === 'breach' && st.mode.breach >= limit : !sq.wiped, 'clock.phase', 'lost iff the squad is wiped or the line is breached');
    if (terminal) need(!st.deferred.length && !st.pendingFacts.length && !st.mode.offer, 'clock.phase', 'terminal keeps no deferred/pending/offer');
    // Growth holds only irreducible counters/coordinates; derived role and step never persist.
    const g = st.growth;
    need(g && Object.keys(g).filter(k=>k!=='promotion').sort().join(',') === 'eligibleKills,highZ,originZ,priorMm', 'growth', 'state fields');
    if(g.promotion!==undefined){
      const p=g.promotion, tier=p&&troopPromotionTier(p.threshold);
      need(cfg.mode.troopPromotion===true&&tier&&Object.keys(p).sort().join(',')==='threshold,untilTick'&&
        sqDef.start<tier.threshold&&sq.peak>=tier.threshold,'growth.promotion','crossed lifetime troop milestone');
      int(p.untilTick,1,Math.min(Number.MAX_SAFE_INTEGER,c.tick+Math.round(tier.seconds/DT)),'growth.promotion.untilTick');
      need(TERMINAL.has(c.phase)||p.untilTick>c.tick,'growth.promotion.untilTick','only active on live snapshots');
    }
    int(g.eligibleKills, 0, Number.MAX_SAFE_INTEGER, 'growth.eligibleKills');
    int(g.priorMm, 0, Number.MAX_SAFE_INTEGER, 'growth.priorMm');
    need(Number.isFinite(g.originZ) && g.originZ >= 0 && Number.isFinite(g.highZ) && g.highZ >= g.originZ &&
      g.highZ >= sq.z, 'growth.highZ', 'forward record must cover the origin and current position');
    int(distanceMm(g), g.priorMm, Number.MAX_SAFE_INTEGER, 'growth.distanceMm');
    // squad (BS)
    int(sq.n, 0, sqDef.nMax, 'squad.n'); int(sq.peak, Math.max(sq.n, sqDef.start), sqDef.nMax, 'squad.peak'); int(sq.shapeN, 1, sqDef.nMax, 'squad.shapeN');
    int(sq.pool, 0, sq.ledger.lost, 'squad.pool'); unit(sq.lossFrac, 'squad.lossFrac'); unit(sq.healAcc, 'squad.healAcc'); unit(sq.evadeAcc, 'squad.evadeAcc');
    int(sq.reviveTick, -1, c.tick, 'squad.reviveTick');
    int(sq.segmentStart,1,sq.peak,'squad.segmentStart');int(sq.segmentPeak,Math.max(sq.segmentStart,sq.n),sq.peak,'squad.segmentPeak');
    if(st.field.stage===null)need(sq.segmentStart===sqDef.start&&sq.segmentPeak===sq.peak,'squad.segmentStart','initial segment references');
    need(sq.wiped === (sq.n === 0), 'squad.wiped', 'wiped iff N = 0');
    need(Math.abs(sq.x) <= EDGE && Number.isFinite(sq.vx) && sq.z >= 0, 'squad.x', 'position');
    const tot = { lost: 0, gained: 0, healed: 0 };
    for (const [k, v] of Object.entries(sq.ledger.byCause)) for (const f of Object.keys(tot)) { int(v[f], 0, Number.MAX_SAFE_INTEGER, 'squad.ledger.byCause.' + k + '.' + f); tot[f] += v[f]; }
    for (const f of Object.keys(tot)) need(sq.ledger[f] === tot[f], 'squad.ledger.' + f, 'ledger total differs from byCause');
    need(sq.n === sqDef.start + tot.gained + tot.healed - tot.lost, 'squad.ledger', 'N differs from start + gained + healed - lost');
    need(sq.recoveryByCause && typeof sq.recoveryByCause === 'object' && !Array.isArray(sq.recoveryByCause), 'squad.recoveryByCause', 'cause ledger');
    for (const [cause, n] of Object.entries(sq.recoveryByCause)) int(n, 1, sq.ledger.byCause[cause]?.lost ?? 0, 'squad.recoveryByCause.' + cause);
    need(BS.recoverable(sq) === tot.lost - (sq.ledger.byCause.gate?.lost ?? 0) - (sq.ledger.byCause.settled?.lost??0) - tot.healed, 'squad.recoveryByCause', 'combat loss ledger does not close');
    need(sq.pool === BS.recoverable(sq, sqDef.pool?.exclude), 'squad.pool', 'derived ordinary heal subtotal');
    if(st.mode.specialCap!==undefined)int(st.mode.specialCap,sq.sp.length,cfg.loadout.specialCap,'mode.specialCap');
    if(cfg.loadout.startSpecialCap!==undefined)need(st.mode.specialCap!==undefined,'mode.specialCap','missing configured limit');
    need(sq.sp.length <= cfg.loadout.specialCap, 'squad.sp', 'exceeds specialCap');
    int(sq.nextOrder, 1, Number.MAX_SAFE_INTEGER, 'squad.nextOrder');
    const orders = new Set();
    for (const x of sq.sp) {
      known('bspecial', x.kind, 'squad.sp'); int(x.order, 1, sq.nextOrder - 1, 'squad.sp.order'); need(!orders.has(x.order), 'squad.sp', 'duplicate order'); orders.add(x.order);
      int(x.lv, 1, specialMaxLv(defOf(content, x.kind, 'bspecial')), 'squad.sp.lv');
    }
    need(new Set(sq.sp.map(x => x.kind)).size === sq.sp.length, 'squad.sp', 'one roster entry per kind');
    // modifiers (BR mods): known, owner, source, level, timer, count, one instance per (mod, owner, src); kit instances are
    // the loadout kit's own passives, skill instances belong to a loadout kit that grants that mod
    need(Array.isArray(st.mods), 'mods', 'array');
    const kitMods = pick => {
      const out = new Map();
      for (const [, k] of kitDefs()) for (const a of pick(ctx.kit(k))) {
        const key = k + '|' + a.mod, lv = kitModLevel(a, ctx.kitLevel(k), modDef(a.mod).maxLv);
        out.set(key, Math.max(out.get(key) ?? 0, lv));
      }
      return out;
    };
    const passives = kitMods(d => d.passive ?? []);
    const casts = kitMods(d => kitActions(d).filter(a => a.kind === 'timedModifier'));
    const keys = new Set();
    for (const m of st.mods) {
      need(m && Object.keys(m).sort().join(',') === 'left,lv,mod,owner,src,uses', 'mods', 'instance fields');
      need(isSrc(m.src), 'mods.src', 'source id');
      known('bmod', m.mod, 'mods.mod');
      need(MOD_OWNERS.includes(m.owner), 'mods.owner', 'unknown owner');
      int(m.lv, 1, defOf(content, m.mod, 'bmod').maxLv, 'mods.lv');
      need(m.left === null || (typeof m.left === 'number' && m.left > 0 && m.left <= 3600), 'mods.left', 'timer');
      if (m.uses !== null) int(m.uses, 1, Number.MAX_SAFE_INTEGER, 'mods.uses');
      const key = m.mod + '|' + m.owner + '|' + m.src;
      need(!keys.has(key), 'mods', 'one instance per (mod, owner, src)'); keys.add(key);
      if (m.owner === 'cmd') need(!modDef(m.mod).kitOnly, 'mods', 'kit-only modifier cannot be command owned');
      if (m.owner === 'kit') need(passives.get(m.src + '|' + m.mod) === m.lv && m.left === null, 'mods', 'kit instance or level not from the loadout');
      if (m.owner === 'skill') need(casts.get(m.src + '|' + m.mod) === m.lv, 'mods', 'skill instance or level not from a loadout kit');
    }
    // offer / mode
    need((c.phase === 'offer') === !!st.mode.offer, 'mode.offer', 'offer iff phase offer');
    need(c.phase === 'offer' ? ['run', 'arena'].includes(st.mode.back) : st.mode.back === undefined, 'mode.back', 'back run|arena only during an offer');
    need(typeof st.mode.reached === 'boolean', 'mode.reached', 'boolean');
    need(st.mode.front === null || (Object.keys(st.mode.front).join(',') === 'hold' && typeof st.mode.front.hold === 'boolean'), 'mode.front', 'null or {hold}');
    int(st.mode.rerolls, 0, Number.MAX_SAFE_INTEGER, 'mode.rerolls');
    const cards=st.mode.growthCards;
    if(cfg.mode.kind==='endless' && cfg.mode.growthV3!==undefined){
      need(cards && Object.keys(cards).sort().join(',')==='body,hero','mode.growthCards','two card counters');
      int(cards.body,0,Number.MAX_SAFE_INTEGER,'mode.growthCards.body');
      int(cards.hero,0,heroGrowthRole(st.forces.hero?.def)?Number.MAX_SAFE_INTEGER:0,'mode.growthCards.hero');
    }else need(cards===undefined,'mode.growthCards','only in an endless pilot');
    if (st.mode.offer) {
      const o = st.mode.offer;
      need(typeof o.id === 'string' && Array.isArray(o.choices) && o.choices.length > 0, 'mode.offer', 'id/choices');
      for (const ch of o.choices) need(Array.isArray(ch) && ch.every(x => x && Object.hasOwn(COMMANDS, x.kind) && !['choose', 'openOffer', 'abort', 'reroll'].includes(x.kind)), 'mode.offer.choices', 'choice commands');
    }
    for (const f of st.pendingFacts) need(FACT_ORDER.includes(f?.kind), 'pendingFacts', 'unknown fact ' + f?.kind);
    const activity=st.stats.activity;
    need(activity && Object.keys(activity).sort().join(',')==='down,flips,gates,spGot,spLost,spPk,spUp', 'stats.activity', 'keys');
    for(const k of ['flips','gates','spGot','spLost','spUp'])int(activity[k],0,Number.MAX_SAFE_INTEGER,'stats.activity.'+k);
    need(activity.spPk && typeof activity.spPk==='object' && !Array.isArray(activity.spPk),'stats.activity.spPk','shape');
    for(const [id,lv] of Object.entries(activity.spPk))int(lv,1,specialMaxLv(defOf(content,id,'bspecial')),'stats.activity.spPk.level');
    need(activity.down && typeof activity.down==='object' && !Array.isArray(activity.down),'stats.activity.down','shape');
    for(const [id,lv] of Object.entries(activity.down))int(lv,1,specialMaxLv(defOf(content,id,'bspecial')),'stats.activity.down.level');
    if (st.stats.rewards !== undefined) {
      need(Array.isArray(st.stats.rewards), 'stats.rewards', 'receipt array');
      const receiptIds = new Set();
      for (const r of st.stats.rewards) {
        need(r && Object.keys(r).sort().join(',') === 'claimed,def,epoch,id,key', 'stats.rewards', 'receipt fields');
        int(r.id, 1, st.nextId - 1, 'stats.rewards.id'); int(r.epoch, 0, c.epoch, 'stats.rewards.epoch');
        need(!receiptIds.has(r.id) && isSrc(r.key) && typeof r.claimed === 'boolean', 'stats.rewards', 'unique receipt, key, claim');
        receiptIds.add(r.id);
        known('bprop', r.def, 'stats.rewards.def');
        need(defOf(content, r.def, 'bprop').reward?.kind === 'external', 'stats.rewards.def', 'external prop');
      }
    }
    // stage cursors (BF / BE)
    if (st.field.stage !== null) {admitStage(st.field.stage, content, 'checkpoint.field.stage');need(!(st.field.stage.recoveryFloor>sqDef.nMax),'field.stage.recoveryFloor','exceeds troop cap');need(!(st.field.stage.referenceTroops>sqDef.nMax),'field.stage.referenceTroops','exceeds troop cap');}
    int(st.field.row, 0, ctx.stage.rows.length, 'field.row'); int(st.field.propNext, 0, ctx.stage.props.length, 'field.propNext'); int(st.foes.next, 0, ctx.stage.foes.length, 'foes.next');
    int(st.field.gateNext, 0, ctx.stage.rows.length, 'field.gateNext'); int(st.field.zoneNext, 0, (ctx.stage.zones ?? []).length, 'field.zoneNext');
    need(Number.isFinite(st.field.t0) && st.field.t0 >= 0 && st.field.t0 <= c.t + 1e-9, 'field.t0', 'segment start time');
    for (const [k, v] of Object.entries(st.field.cross)) { need(!!(ctx.stage.walls ?? [])[k], 'field.cross', 'unknown divider ' + k); int(v, 1, 1e6, 'field.cross.' + k); }
    for (const k of ['ai', 'field', 'squad']) requireUint32(st.rng?.[k]?.rs, 'checkpoint.rng.' + k);
    // registry / tombstones
    int(st.nextId, 1, Number.MAX_SAFE_INTEGER, 'nextId');
    const KINDS = ['body', 'special', 'hero', 'support', 'foe', 'prop', 'boss', 'facility', 'event', 'gate', 'zone'];
    for (const [id, r] of [...Object.entries(st.registry), ...Object.entries(st.tombstones)]) {
      need(r && KINDS.includes(r.kind) && typeof r.role === 'string' && Number.isSafeInteger(r.id) && r.id < st.nextId, 'registry', 'record ' + id);
    }
    for (const id of Object.keys(st.tombstones)) {
      need(!st.registry[id], 'tombstones', 'id ' + id + ' is both live and a tombstone');
      const e = l2.entity(Number(id)); need(!e || !e.alive, 'tombstones', 'tombstone ' + id + ' is alive in L2');
    }
    for (const [id, r] of Object.entries(st.registry)) {
      const e = l2.entity(Number(id));
      if (!e) bad('checkpoint.registry', 'registry id ' + id + ' not in L2');
      if (['foe','boss','prop'].includes(r.kind)) {
        const d = ctx.def(r.def), label = r.kind === 'foe' ? d.targetLabel ?? 'foe' : r.kind;
        const meta = { definitionId: r.def, ...(d.tags ? { tags: d.tags } : {}), ...(d.tier !== undefined ? { tier: d.tier } : {}) };
        need(e.label === label && canonical(e.targetMeta) === canonical(meta), 'registry', 'target metadata differs from catalog: ' + id);
      }
    }
    // A body killed this tick stays in L2 (not alive) until the next step's cleanup; its record is already a tombstone.
    for (const id of l2.ids()) if (!(l2.entity(id).alive ? st.registry[id] : st.registry[id] ?? st.tombstones[id])) bad('checkpoint.registry', 'L2 entity ' + id + ' has no registry record');
    const linked = (x, kind, f) => need(x && st.registry[x.l2]?.kind === kind && st.registry[x.l2].id === x.id, f, kind + ' link');
    // forces (BA): body, specials <-> roster, hero <-> loadout
    const b = st.forces.body;
    linked(b, 'body', 'forces.body');
    const w = defOf(content, b.weapon, 'bweapon');
    need(w.role === defOf(content, sqDef.weapon, 'bweapon').role, 'forces.body.weapon', 'role differs from the squad weapon');
    need(b.profile === null || !!w.profiles?.some(p => p.key === b.profile), 'forces.body.profile', 'unknown profile key');
    if (!Number.isSafeInteger(b.tier) || !w.shotTable[b.tier] || !l2.slots(b.l2).some(x => x.ability === variantId(profileTemplate(w, b.profile), w.shotTable[b.tier].shots))) bad('checkpoint.forces.body.tier', 'installed tier differs from L2 slot');
    const shape = BS.shapeOf(BS.radiusOf(sq.shapeN));
    if (!BS.sameShape(shape, l2.entity(b.l2))) bad('checkpoint.squad', 'squad shape differs from (N, cap)');
    need(st.forces.sources.length === sq.sp.length && st.forces.sources.every(x => sq.sp.some(p => p.order === x.order && p.kind === x.def)), 'forces.sources', 'sources differ from the special roster');
    for (const x of st.forces.sources) {
      linked(x, 'special', 'forces.sources');
      const lv = sq.sp.find(p => p.order === x.order).lv;
      need(l2.slots(x.l2).length === 1 && l2.slots(x.l2)[0].ability === specialLevel(defOf(content, x.def, 'bspecial'), lv).ability, 'forces.sources', 'installed ability differs from the special level');
    }
    // Window contract (V1-04) for the live stage and loadout: every admitted change kept it, so a violation is tampering.
    const ahead = requiredAhead(content, ctx.stage, { weapon: b.weapon, specials: sq.sp.map(x => x.kind), hero: cfg.loadout.hero, supports: cfg.loadout.supports, facilities: cfg.loadout.facilities }, sq.z);
    need(ctx.stage.window.ahead >= ahead, 'field.stage.window', 'ahead below the live loadout requirement ' + ahead);
    const h = st.forces.hero, hid = cfg.loadout.hero, sup = st.forces.supports, sids = cfg.loadout.supports ?? [];
    need((h === null) === (hid === undefined), 'forces.hero', 'hero iff the loadout has one');
    need(Array.isArray(sup) && sup.length === sids.length && sup.every((x, i) => x.def === sids[i]), 'forces.supports', 'supports differ from the loadout');
    for (const [k, ns, kind] of [...(h ? [[h, 'bhero', 'hero']] : []), ...sup.map(x => [x, 'bsupport', 'support'])]) {
      const d = ctx.kit(k.def);
      need(k.charge >= 0 && k.charge <= d.chargeMax && k.cd >= 0 && k.cd <= d.cd && k.act >= 0 && k.act <= (d.duration ? 600 : 0) && Number.isSafeInteger(k.uses) && k.uses >= 0 && (d.uses === undefined || k.uses <= d.uses), 'forces.' + kind, kind + ' state');
      linked(k, kind, 'forces.' + kind);
    }
    if (h) need(h.def === hid, 'forces.hero', 'hero def differs from the loadout');
    // Installed riders/profile are derived from the active mods (sync after every change point); a terminal session may
    // have stopped before its R9.
    // V1-05: the whole derived assembly is compared, not only its keys: tier/profile, every slot (ability, auto, riders),
    // the BA caches (atk, spd) and the raw L2 base they were written to. A changed raw base with an unchanged cache would
    // never be corrected by writeBase, so it is tampering.
    if (!terminal) {
      // N may move after the last assembly point (a troop command between ticks swaps at the next R9', E04-31b), so the
      // assembly is re-derived from the N it was made for (body.n); mods and roster changes always re-assemble at once.
      int(b.n, 1, sqDef.nMax, 'forces.body.n');
      const d = BA.desired(ctx, b.n), raw = new Map(l2.snapshot().entities.map(e => [e.id, e.base]));
      need(b.tier === d.body.tier && b.profile === d.body.key, 'forces.body.profile', 'tier/profile differ from (N, active modifiers)');
      const pairs = [[b, d.body], ...st.forces.sources.map((x, i) => [x, d.sources[i]]), ...BA.kitsOf(st.forces).map(([x], i) => [x, d.kits[i]])];
      for (const [x, want] of pairs) {
        need(BA.sameSlots(l2.slots(x.l2), want.slots), 'forces.slots', 'installed slots differ from the assembly');
        need(x.atk === want.atk && x.spd === want.spd, 'forces.base', 'cached attack/attackSpeed differ from the assembly');
        const r = raw.get(x.l2);
        need(!!r && r.attack === x.atk && r.attackSpeed === x.spd, 'forces.base', 'L2 base differs from the assembly');
      }
    }
    // facilities (BD): loadout order, state, durability ledger, L2 source iff READY with an ability, heal ledgers
    const rf = st.raidFac, start = sqDef.start;
    need(Object.keys(rf).sort().join(',') === 'list,marks', 'raidFac', 'keys');
    need(rf.list.length === cfg.loadout.facilities.length && rf.list.every((f, i) => f.def === cfg.loadout.facilities[i].def && f.lv === (cfg.loadout.facilities[i].level ?? 1)
      && f.x === cfg.loadout.facilities[i].x && f.z === cfg.loadout.facilities[i].z), 'raidFac', 'facilities differ from the loadout');
    for (const [id, until] of Object.entries(rf.marks)) need(Number.isFinite(until) && until > 0 && !!l2.entity(Number(id))?.alive, 'raidFac.marks', 'mark ' + id);
    for (const f of rf.list) {
      const d = defOf(content, f.def, 'bfacility'), k = d.behavior?.kind ?? 'attack';
      need(['READY', 'INACTIVE', 'BROKEN'].includes(f.state), 'raidFac.state', 'state');
      int(f.durMax, 0, Number.MAX_SAFE_INTEGER, 'raidFac.durMax'); int(f.dur, 0, f.durMax, 'raidFac.dur');
      need(f.wear === undefined || Number.isFinite(f.wear) && f.wear >= 0 && f.wear < 1, 'raidFac.wear', 'part of a point');
      need((f.durMax > 0) === !!d.dur, 'raidFac.durMax', 'durability iff the facility has dur');
      need(f.state !== 'BROKEN' || (f.dur === 0 && f.broke && Number.isFinite(f.broke.t)), 'raidFac.broke', 'broken record');
      need(f.state === 'BROKEN' || f.broke === null, 'raidFac.broke', 'broke only when BROKEN');
      if (f.state === 'READY' && d.ability !== undefined) linked(f, 'facility', 'raidFac'); else need(f.l2 === null, 'raidFac.l2', 'no L2 source unless READY');
      // damage is an L2 amount (fractional); soldier counts and activations are whole.
      for (const [k, x] of Object.entries(f.c)) if (k === 'damage') need(Number.isFinite(x) && x >= 0, 'raidFac.c', 'damage'); else int(x, 0, Number.MAX_SAFE_INTEGER, 'raidFac.c');
      need(Object.keys(f.c).sort().join(',') === 'absorbed,acts,breach,damage,healed', 'raidFac.c', 'contribution keys');
      need(f.atk > 0 || d.attack === 0 || f.l2 === null, 'raidFac.atk', 'attack');
      need(typeof f.used === 'boolean' && (f.next === null || Number.isFinite(f.next)), 'raidFac.next', 'clock');
      if (d.behavior?.rebuild !== undefined) need((f.state === 'BROKEN') === (f.next !== null), 'raidFac.next', 'rebuild clock only while broken');
      if (k === 'restore' && d.behavior.budget !== undefined) int(f.budget, 0, Math.ceil(d.behavior.budget * start * BD.powerScale(f.lv)), 'raidFac.budget'); else need(f.budget === null, 'raidFac.budget', 'budget only for budgeted restore');
    }
    // foes / props / gates / zones / boss (BE / BF)
    for (const f of st.foes.active) {
      known('bfoe', f.def, 'foes.active'); linked(f, 'foe', 'foes.active');
      need(['stage', 'split', 'summon', 'legacy'].includes(f.origin), 'foes.active.origin', 'enemy provenance');
      const d = defOf(content, f.def, 'bfoe'), m = f.mv;
      need(typeof f.used === 'boolean' && (f.ev === null) === !d.evade, 'foes.active', 'movement record');
      need(m === null || (f.used && ['charge', 'leap', 'burrow'].includes(m.k) && m.k === d.move?.kind && Number.isFinite(m.at)), 'foes.active.mv', 'movement act');
      if (m?.k === 'burrow' && ('x' in m || 'z' in m)) need(Number.isFinite(m.x)&&Number.isFinite(m.z),'foes.active.mv','fixed emergence point');
      if (m?.k === 'burrow') need(l2.entity(f.l2).defense === 'building', 'foes.active.mv', 'burrowed foe is S8 building');
      BE.verifyFoeExtras(need, ctx, f, l2.entity(f.l2), d);
    }
    for (const p of st.field.props) {
      known('bprop', p.def, 'field.props'); linked(p, 'prop', 'field.props');
      if (p.rewardKey !== undefined) need(isSrc(p.rewardKey) && defOf(content, p.def, 'bprop').reward?.kind === 'external' && ctx.stage.props.some(x => x.def === p.def && x.rewardKey === p.rewardKey), 'field.props.rewardKey', 'supplied external key');
      if (p.halfX !== undefined) {
        need(Number.isFinite(p.halfX) && p.halfX >= 0.05 && p.halfX <= 8 && ctx.stage.props.some(x => x.def === p.def && x.x === p.x0 && x.halfX === p.halfX && x.rewardKey === p.rewardKey), 'field.props.halfX', 'stage half-width');
        need(BS.sameShape(BF.fieldShape(p.halfX, defOf(content,p.def,'bprop').halfZ), l2.entity(p.l2)), 'field.props.halfX', 'body matches width');
      }
      need(p.trig === null || (!!defOf(content, p.def, 'bprop').trigger && Number.isFinite(p.trig.at)), 'field.props.trig', 'trigger');
    }
    for (const g of st.field.gates) { linked(g, 'gate', 'field.gates'); need(!!ctx.stage.rows[g.row]?.cells[g.cell]?.shot && g.row >= st.field.row && Number.isFinite(g.v) && g.acc >= 0, 'field.gates', 'gate cell'); }
    for (const z of st.field.zones) { known('bzone', z.def, 'field.zones'); linked(z, 'zone', 'field.zones'); }
    const groups = new Set(ctx.stage.props.filter(x => x.group !== undefined).map(x => x.group));
    need(Array.isArray(st.field.opened) && st.field.opened.every(g => groups.has(g)) && new Set(st.field.opened).size === st.field.opened.length, 'field.opened', 'opened prop groups');
    for (const p of st.field.props) need(p.group === null || (groups.has(p.group) && (!st.field.opened.includes(p.group) || p.bit)), 'field.props.group', 'group');
    for (const [k, v] of Object.entries(st.field.drain ?? {})) {
      const [ri, ci] = k.split(':').map(Number);
      need(ctx.stage.rows[ri]?.cells[ci]?.op === 'add' && ri >= st.field.row && Number.isFinite(v) && v >= 0, 'field.drain', 'drained add cell');
    }
    const boss = st.foes.boss, inArena = c.phase === 'arena' || (c.phase === 'offer' && st.mode.back === 'arena');
    if (inArena) need(!!boss, 'foes.boss', 'arena needs a boss');
    if (boss) {
      known('bboss', boss.def, 'foes.boss');
      const d = defOf(content, boss.def, 'bboss');
      int(boss.phase, 0, d.phases.length, 'foes.boss.phase');
      const slots = boss.phase === 0 ? d.slots : d.phases[boss.phase - 1].slots;
      need(canonical(boss.slots) === canonical(Object.fromEntries(slots.map(x => [x.role, x.ability]))), 'foes.boss.slots', 'slots differ from the boss phase');
      need(Array.isArray(boss.pats) && boss.pats.length === d.patterns.length, 'foes.boss.pats', 'pattern clocks');
      for (const t of boss.tele) need(Object.values(boss.slots).includes(t.ability) && d.patterns[t.pat]?.role === t.role && (t.kind === (d.patterns[t.pat].kind ?? 'strike') || (d.patterns[t.pat].kind === 'combo' && ['lane', 'light', 'charge'].includes(t.kind))), 'foes.boss.tele', 'telegraph ability not installed');
      for (const t of boss.tele) need(t.quick === (d.patterns[t.pat].quick !== undefined ? true : undefined), 'foes.boss.tele', 'quick throw');
      verifyDuel(need, d, boss, c.t, cfg.mode);
      need(boss.rep === null || (!!d.patterns[boss.rep.pat]?.repeat && Number.isSafeInteger(boss.rep.left) && boss.rep.left >= 1), 'foes.boss.rep', 'repeat');
      need(Number.isFinite(boss.gapT), 'foes.boss.gapT', 'gap clock');
      need(Number.isFinite(boss.acc) && boss.acc >= 0 && (!d.stagger ? boss.acc === 0 : boss.acc < Math.max(boss.duel?.need ?? 0, BE.bossStaggerNeed(d,ctx.stage.star3Troops,encounterHpScale,boss.tele.some(t=>t.kind==='charge'),cfg.mode))) && Number.isFinite(boss.stun) && boss.stun <= c.t + (d.stagger?.time ?? 0) + 1e-9, 'foes.boss.stagger', 'stagger state');
      if(d.move?.sweep){
        const q=boss.sweep;
        need(q && [-1,1].includes(q.dir) && Number.isFinite(q.next) && q.next<=c.t+.25+1e-9 &&
          Array.isArray(q.zones) && q.zones.length<=6 && q.zones.every(z=>
            ['x0','x1','z0','z1','until'].every(k=>Number.isFinite(z[k]))&&z.x0>=-4.4&&z.x1<=4.4&&
            z.x1>z.x0&&z.x1-z.x0<=2*d.move.sweep.halfX+1e-9&&z.z1>z.z0&&
            z.z1-z.z0<=2*d.move.sweep.halfZ+1e-9&&z.until<=c.t+d.move.sweep.life+1e-9),
          'foes.boss.sweep','bounded corrosion trail');
      }else need(boss.sweep===undefined,'foes.boss.sweep','boss does not have sweep');
      if (!boss.down) {
        linked(boss, 'boss', 'foes.boss');
        // The boss holds still while a telegraph is pending: the drawn origin is the judged origin.
        const be = l2.entity(boss.l2);
        // Combo lanes start at the lane, not at the body.
        for (const t of boss.tele) if (t.kind !== 'lane' && t.kind !== 'light' && t.kind !== 'pounce' && !t.quick) need(t.ox === be.x && t.oz === be.z, 'foes.boss.tele', 'telegraph origin differs from the boss position');
      } else need(!boss.tele.length && boss.rep === null, 'foes.boss', 'a downed boss keeps no telegraph');
    }
    // deferred / diagnostics
    need(st.deferred.length <= MAX_DEFERRED, 'deferred', 'bound');
    for (const d of st.deferred) {
      const p = d.payload;
      if (!(d.epoch <= c.epoch)) bad('checkpoint.deferred', 'future epoch');
      need(Number.isFinite(p.x) && Number.isFinite(p.z) && typeof p.role === 'string', 'deferred', 'payload');
      if (p.kind === 'spawn') {
        known('bfoe', p.foe, 'deferred.foe'); int(p.count, 1, 8, 'deferred.count'); need(p.spread >= 0 && p.spread <= 4, 'deferred', 'spread');
        if (p.rows !== undefined || p.skip !== undefined || p.dz !== undefined) {
          int(p.rows, 1, 3, 'deferred.rows'); need(p.dz >= 0 && p.dz <= 4, 'deferred', 'dz');
          need(Array.isArray(p.skip) && p.skip.length === p.rows && p.skip.every(r => Array.isArray(r) && r.length < p.count && new Set(r).size === r.length && r.every(i => Number.isInteger(i) && i >= 0 && i < p.count)), 'deferred.skip', 'gap slots');
        }
      }
      else { const a = content.l2.require('l2ability', p.ability).data; need(typeof p.kind === 'string' && p.kind.length > 0 && eventShape(a) && p.attack >= 0 && ['ally', 'enemy'].includes(p.team), 'deferred', 'payload'); }
      need(typeof p.def === 'string' && !!content.battle.get(nsOf(p.def), p.def), 'deferred', 'payload def');
    }
    need(Object.keys(st.diagnostics).sort().join(',') === 'droppedDeferred,hookRejected,ignoredTerminalCmds,rootFallback,saturated', 'diagnostics', 'keys');
    for (const [k, v] of Object.entries(st.diagnostics)) int(v, 0, Number.MAX_SAFE_INTEGER, 'diagnostics.' + k);
    if (l2.drainEvents().length) bad('checkpoint.l2', 'events');
  }
  return { api, init, verify };
}
