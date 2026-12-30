// CD-E04/E05-A BA — attack sources (body gun, specials, hero, supports), ability assembly (profile x shot tier + S3
// riders + setBase), target queues and kit casts (CD-E03 §6.3, §6.4, §6.9, §6.15, §7.2). Owns `state.forces` only;
// never writes N (kit troop/recruit actions go back through BR -> BS). L2 is reached through the BR handle.
// Assembly is one function, sync(): the desired (ability, riders, attack, attackSpeed) of every source is derived from
// N, the roster levels and the active modifiers, and only differences are written (S2 `from` keeps the cooldown, flying
// shots keep their activation snapshot). BR calls it once at R9' and R9 and after a command, so a body tier swaps at
// most once per point. Queue items name a ROLE slot, resolved at R6b (v4.3). No content-ID branches.
import { activeTroopPromotion, attackForDps, bodyDps, bodyWeaponTuning, distanceMm, growthPace, growthStep, heroDamageCoefficient, crowdBonusPct, heroDps, heroGrowthRole, specialDps } from './growth.js';
import { DT } from '../kernel/contracts.js';
import { heroDepthOffset, radiusWithCap } from './geometry.js';
import { shotAttackOf, shotTierOf, variantId, admitSwap, profileTemplate, specialLevel, kitAbilities, kitActions, riderApplies, finiteProduct, attackSourceMatches, SQUAD_R_CAP, peakHealFactor, recoveryPeak } from './content.js';
import { MAX_RIDERS } from './l2/contracts.js';
import { MAX_MAGNITUDE, MAX_RATE } from './l2/engine.js';
import { inTargetRange, leadPool, pickTarget, targetMetadata } from './targeting.js';
import { inCone } from './l2/geometry.js';
import { shouldAutoActivateHero } from './hero-auto.js';
import { bossExposed } from './boss-duel.js';

const companion = { team: 'ally', defense: 'human', vitals: 'port', portAffinity: 'none', attackSpeed: 1, moveSpeed: 0,
  killable: false, displaceable: false, guidance: 'none', reactions: [] };

/** Installed body ability for (weapon, profile key, N). */
export function bodyAbility(weapon, n, key = null) { return variantId(profileTemplate(weapon, key), weapon.shotTable[shotTierOf(weapon, n)].shots); }
/** Troop reference of this stage: the launch count, or the segment's own reference once it is larger (endless). Fraction
 *  grants and the crowd bonus read this one value; it never follows the live troops, so a grant cannot compound. */
export const troopReference = ctx => Math.max(ctx.stage?.referenceTroops ?? 0, ctx.cfg.loadout.referenceTroops ?? ctx.sqDef.start);
/** CD-BAL: upper bound of the V3 encounter conversion (runtime applies min(this, growthEncounterScale)). */
export const GROWTH_ENCOUNTER_MAX = 1;
/** 전투 성장 화력에 맞춰 적 체력 기준을 옮기는 배수. */
export function growthEncounterScale(content, reference, catalogWeapon) {
  const w = content.battle.require('bweapon',catalogWeapon).data;
  const a = content.l2.require('l2ability',bodyAbility(w,reference)).data;
  return attackForDps(bodyDps(reference),a) / shotAttackOf(w,reference);
}


// ---------- modifier reads (BA contribution points; BR supplies ctx.at(point) in declaration order) ----------
const forKind = (ctx, point, kind, defId) => ctx.at(point).filter(c => attackSourceMatches(c.e, kind, defId));
/** Composed multiplier of one point for a source kind, times `base` last (finite, V2-01; saturated by base()). */
// An exposed boss (boss-duel.js) takes more from every source: one shared base-attack multiplier, 1 outside the window.
const mul = (ctx, point, kind, base = 1, defId) => finiteProduct([...forKind(ctx, point, kind, defId).map(c => c.v), base, ...(point === 'attack.mul' ? [bossExposed(ctx)] : [])]);
/** 스킬 지속 시간에 배수를 곱하고 상한으로 자른다. */
export const kitDuration = (value, multiplier, cap = 600) => value == null ? value : finiteProduct([value, multiplier], cap);
const kitPower = (ctx, d, k, shotAtk) => d.power ? d.power.attackScale[Math.min(ctx.kitLevel(k.def), d.power.attackScale.length) - 1] * (1 + d.power.troopInfluence * (shotAtk - 1)) : 1;
// Peak healing retains explicit source attack multipliers/speed and the port's heal.mul.
// Boss exhaustion is a damage multiplier, not an increase in friendly recovery.
const peakRecoveryPower = (ctx,rule,ability,grade,kind,defId) => {
  const amount=Math.max(rule.minimum,recoveryPeak(ctx.st.squad.segmentPeak)*rule.fraction)*grade;
  return finiteProduct([...forKind(ctx,'attack.mul',kind,defId).map(c=>c.v),amount/peakHealFactor(ctx.content.l2,ability)]);
};
const basicAuto = (ctx, d, a) => d.basic?.ability === a && ['self','forward'].includes(ctx.content.l2.require('l2ability', a).data.targeting.mode);
/** Technical saturation (V1-04): a composed base is clamped to what L2 admits (attack <= MAX_MAGNITUDE, attackSpeed <=
 *  MAX_RATE) and riders to the first MAX_RIDERS in the fixed order. These are L2 technical limits, not balance caps:
 *  growth past them keeps the limit instead of stopping the step or half-applying an assembly. */
const LIMIT = { atk: MAX_MAGNITUDE, spd: MAX_RATE };
function base(atk, spd, slots) {
  const sat = !(atk <= LIMIT.atk) || !(spd <= LIMIT.spd) || slots.some(s => s.over);
  for (const s of slots) delete s.over;
  return { slots, atk: Math.min(atk, LIMIT.atk), spd: Math.min(spd, LIMIT.spd), sat };
}
const slot = (ctx, kind, ability, auto, defId) => { const all = ridersFor(ctx, kind, ability, defId); return { ability, auto, riders: all.slice(0, MAX_RIDERS), over: all.length > MAX_RIDERS }; };
/** attack.profile: the first contribution in declaration order whose key the weapon has (else the base template). */
export function profileKey(ctx, weapon) {
  for (const c of ctx.at('attack.profile')) if (weapon.profiles?.some(p => p.key === c.e.key)) return c.e.key;
  return null;
}
/** attack.rider ids for a slot ability of a source kind, declaration order, no duplicate, BC-probed applicability. */
export function ridersFor(ctx, kind, ability, defId) {
  const out = [];
  for (const c of forKind(ctx, 'attack.rider', kind, defId)) if (!out.includes(c.v) && riderApplies(ctx.content.l2, ability, c.v)) out.push(c.v);
  return out;
}

// ---------- spawn ----------
/** Body source. shape = BS squad shape for the current R. */
export function spawnBody(ctx, shape) {
  const sq = ctx.st.squad, sqDef = ctx.sqDef, w = ctx.def(sqDef.weapon), n = sq.n;
  const ability = bodyAbility(w, n);
  const l2 = ctx.l2.spawn({ label: 'squad', targetMeta: { definitionId: ctx.cfg.squad }, ...companion, hittable: true, x: sq.x, z: sq.z, ...shape, attack: Math.min(shotAttackOf(w, n), LIMIT.atk),
    abilities: [{ ability, auto: w.aim === undefined }] });
  const id = ctx.newId();
  ctx.link(l2, { role: 'squad', def: sqDef.weapon, kind: 'body', id });
  ctx.st.forces.body = { id, l2, weapon: sqDef.weapon, tier: shotTierOf(w, n), profile: null, n, atk: Math.min(shotAttackOf(w, n), LIMIT.atk), spd: 1 };
}
/** Special source at its roster level (§6.3: attack = levelScale x shotAttack(N), re-injected by sync). */
export function spawnSpecial(ctx, order, kind) {
  const d = ctx.def(kind), sq = ctx.st.squad, lv = sq.sp.find(x => x.order === order)?.lv ?? 1, L = specialLevel(d, lv);
  const w = ctx.def(ctx.st.forces.body?.weapon ?? ctx.sqDef.weapon), atk = Math.min(L.attackScale * shotAttackOf(w, sq.n), LIMIT.atk);
  const l2 = ctx.l2.spawn({ label: 'special', targetMeta: { definitionId: kind }, ...companion, hittable: false, x: sq.x, z: sq.z, r: 0.3, attack: atk,
    abilities: [{ ability: L.ability, auto: d.policy === 'auto' }] });
  const id = ctx.newId();
  ctx.link(l2, { role: 'special:' + d.label, def: kind, kind: 'special', id });
  ctx.st.forces.sources.push({ id, l2, def: kind, order, atk, spd: 1 });
  return id;
}
/** Hero (kind 'hero') or support (kind 'support') kit body: one slot per kit ability, all domain-driven (grade C). */
function kitZ(sq, d, kind) {
  return sq.z + (kind === 'hero' ? heroDepthOffset(d.formation, radiusWithCap(sq.shapeN, SQUAD_R_CAP)) : 0);
}
function spawnKit(ctx, def, kind) {
  const d = ctx.kit(def), sq = ctx.st.squad;
  const l2 = ctx.l2.spawn({ label: kind, targetMeta: { definitionId: def }, ...companion, hittable: false, x: sq.x, z: kitZ(sq,d,kind), r: 0.3, attack: 1, abilities: kitAbilities(d).map(ability => ({ ability, auto: basicAuto(ctx, d, ability) })) });
  const id = ctx.newId();
  ctx.link(l2, { role: kind + ':' + d.label, def, kind, id });
  return { id, l2, def, charge: 0, cd: 0, act: 0, uses: 0, atk: 1, spd: 1 };
}
/** 출격 영웅을 전장에 세운다. */
export function spawnHero(ctx, def) { ctx.st.forces.hero = spawnKit(ctx, def, 'hero'); }
/** 지원 동료를 전장에 세운다. */
export function spawnSupport(ctx, def) { ctx.st.forces.supports.push(spawnKit(ctx, def, 'support')); }
/** R2: companions follow the squad (BS is the position owner; one-way move). */
export function followSquad(ctx) {
  const sq = ctx.st.squad, { x, z } = sq, f = ctx.st.forces;
  for (const s of [f.body, ...f.supports, ...f.sources]) if (s) ctx.l2.move(s.l2, x, z);
  if (f.hero) ctx.l2.move(f.hero.l2, x, kitZ(sq,ctx.kit(f.hero.def),'hero'));
}
/** Special died/left: remove its source in the same barrier (tombstone keeps attribution, §6.5). */
export function dropSpecial(ctx, order) {
  const f = ctx.st.forces, s = f.sources.find(x => x.order === order);
  if (!s) return;
  f.sources = f.sources.filter(x => x !== s);
  ctx.drop(s.l2);
}

// ---------- assembly ----------
/** Desired assembly of every source from (N, roster levels, mods). Pure read; n defaults to the live N. */
export function desired(ctx, n = ctx.st.squad.n) {
  const f = ctx.st.forces, sq = ctx.st.squad, w = ctx.def(f.body.weapon), shotAtk = shotAttackOf(w, n) * (ctx.cfg.initial?.attackMul ?? 1);
  const key = profileKey(ctx, w), tier = shotTierOf(w, n), ability = bodyAbility(w, n, key);
  const growthOn = ctx.cfg.mode.growthV3 !== undefined, cards=ctx.st.mode.growthCards;
  const abilityDef = id => ctx.content.l2.require('l2ability', id).data;
  // Normalize the ordinary tier, not the ammo profile: profile coefficient, pierce and riders retain their quirks.
  const bodyAtk = growthOn ? attackForDps(bodyDps(n,(cards?.body??0)/10) * (ctx.cfg.initial?.attackMul ?? 1), abilityDef(bodyAbility(w,n))) : shotAtk;
  const promotion=activeTroopPromotion(ctx.st.growth,ctx.st.clock?.tick);
  const gun=bodyWeaponTuning(f.body.weapon);
  const promotedBodyAtk=(promotion?bodyAtk*(1+promotion.pct/100):bodyAtk)*gun.power/gun.bodies;
  const out = { body: { tier, key, ...base(mul(ctx, 'attack.mul', 'body', promotedBodyAtk, f.body.weapon), mul(ctx, 'attack.speed', 'body', gun.rate, f.body.weapon), [slot(ctx, 'body', ability, w.aim === undefined, f.body.weapon)]) }, sources: [], kits: [] };
  for (const s of f.sources) {
    const d = ctx.def(s.def), level = sq.sp.find(x => x.order === s.order).lv, L = specialLevel(d, level);
    const specialAtk = growthOn && abilityDef(L.ability).filter === 'hostile'
      ? attackForDps(specialDps({n,peak:sq.segmentPeak,level,id:s.def}),abilityDef(L.ability)) : L.attackScale * shotAtk;
    const raw = mul(ctx,'attack.mul','special',specialAtk,s.def);
    const specialSlot=slot(ctx,'special',L.ability,d.policy==='auto',s.def);
    if(d.peakHeal){
      const recovery=peakRecoveryPower(ctx,d.peakHeal,L.ability,L.attackScale*(ctx.cfg.initial?.attackMul??1),'special',s.def);
      specialSlot.recoveryPower=Math.min(recovery,LIMIT.atk);specialSlot.over ||= recovery>LIMIT.atk;
    }
    out.sources.push(base(raw, mul(ctx, 'attack.speed', 'special', 1, s.def), [specialSlot]));
  }
  for (const [k, kind] of kitsOf(f)) {
    const d = ctx.kit(k.def);
    const slots = kitAbilities(d).map(a => slot(ctx, kind, a, basicAuto(ctx, d, a), k.def));
    // The direct defence has no growth, but its captain fights with the troops as on the road.
    if ((growthOn || ctx.cfg.mode.kind === 'defense') && kind === 'hero') {
      const lv = ctx.kitLevel(k.def), curve = d.power?.attackScale;
      // The existing permanent grade contributes once, relative to its Lv1 value. The active slot still uses kitPower.
      const grade = curve?.[0] > 0 ? curve[Math.min(lv,curve.length)-1] / curve[0] : 1;
      const target = heroDps({n,peak:sq.segmentPeak,captain:k.def,kills:ctx.st.growth?.eligibleKills??0,mm:ctx.st.growth?distanceMm(ctx.st.growth):0,cards:cards?.hero??0,pace:growthPace(ctx.cfg.mode.kind)}) * grade * heroDamageCoefficient(k.def) * (100 + crowdBonusPct(d.crowd,n,troopReference(ctx))) / 100;
      const basic = slots.find(x => x.ability === d.basic.ability);
      const raw = mul(ctx,'attack.mul',kind,attackForDps(target,abilityDef(basic.ability)),k.def);
      basic.attack = Math.min(raw,LIMIT.atk);
      basic.over ||= raw > LIMIT.atk;
    }
    for(const a of kitActions(d))if(a.kind==='l2Activate'&&a.peakHeal){
      const curve=d.power?.attackScale, lv=ctx.kitLevel(k.def);
      const grade=curve?.[0]>0?curve[Math.min(lv,curve.length)-1]/curve[0]:1;
      // Keep kit-specific gear influence, now independent of casualty-driven shot attack.
      const gear=1+(d.power?.troopInfluence??0)*((ctx.cfg.initial?.attackMul??1)-1);
      const heal=slots.find(x=>x.ability===a.ability), raw=peakRecoveryPower(ctx,a.peakHeal,a.ability,grade*gear,kind,k.def);
      heal.recoveryPower=Math.min(raw,LIMIT.atk);heal.over ||= raw>LIMIT.atk;
    }
    out.kits.push(base(mul(ctx, 'attack.mul', kind, kitPower(ctx, d, k, shotAtk), k.def), mul(ctx, 'attack.speed', kind, 1, k.def), slots));
  }
  return out;
}
/** 영웅과 지원 동료를 역할과 함께 한 줄로 늘어놓는다. */
export const kitsOf = f => [...(f.hero ? [[f.hero, 'hero']] : []), ...f.supports.map(s => [s, 'support'])];
const sameRiders = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
/** Installed slots equal the desired ones (ability, auto policy and riders). */
export const sameSlots = (cur, want) => cur.length === want.length && cur.every((c, i) => c.ability === want[i].ability && c.auto === want[i].auto && c.attack === want[i].attack && c.recoveryPower===want[i].recoveryPower && sameRiders(c.riders, want[i].riders));
/** Write the desired slots of one source: a changed single-slot ability swaps with `from` (cooldown kept); riders or
 *  auto policy only -> same abilities rewritten. */
function writeSlots(ctx, l2, want, roleOf) {
  const cur = ctx.l2.slots(l2);
  if (sameSlots(cur, want)) return false;
  const next = want.map((x, i) => {
    const s = { ability: x.ability, auto: x.auto, riders: x.riders, ...(x.attack === undefined ? {} : { attack: x.attack }), ...(x.recoveryPower===undefined?{}:{recoveryPower:x.recoveryPower}) };
    if (want.length === 1 && cur.length === 1 && cur[0].ability !== x.ability) s.from = cur[0].ability;
    return s;
  });
  if (roleOf) admitSwap(roleOf, cur.map(c => c.ability), next);
  ctx.l2.setAbilities(l2, { abilities: next, reactions: [] });
  return true;
}
function writeBase(ctx, rec, want) {
  if (rec.atk !== want.atk) { ctx.l2.setBase(rec.l2, { attack: want.atk }); rec.atk = want.atk; }
  if (rec.spd !== want.spd) { ctx.l2.setBase(rec.l2, { attackSpeed: want.spd }); rec.spd = want.spd; }
}
/** One source: slots then base; a write of a saturated assembly is reported once per write (cue, not an error). */
function write(ctx, rec, want, roleOf) {
  const a = rec.atk, sp = rec.spd, w = writeSlots(ctx, rec.l2, want.slots, roleOf);
  writeBase(ctx, rec, want);
  if (want.sat && (w || a !== rec.atk || sp !== rec.spd)) ctx.cue({ kind: 'assemblySaturated', src: rec.id });
}
/** Role of a body ability across every weapon table (a weapon change swaps from the old weapon's ability). */
function roleOfAny(ctx, a) {
  for (const t of Object.values(ctx.content.roleTables)) if (t[a] !== undefined) return t[a];
  return undefined;
}
/** R9' / R9 / after a command: re-inject the assembly. Body tier swap at most once per call (compared to the installed
 *  tier); per-shot attack follows the final N of this point. */
// A context-owned memo, never serialized. R9′ and R9 still see a change
// at their original barriers; repeated, identical assembly does no L2 writes.
const syncedAssembly = new WeakMap();
/** 병력 · 총 · 효과가 달라졌을 때만 아군 전투력을 다시 계산해 적용한다. */
export function sync(ctx) {
  const st=ctx.st,f=st.forces,n=st.squad.n,rev=ctx.assemblyRevision,sp=st.squad.sp;
  // The modifier revision already represents deployed modifier/card changes.
  // Only whole growth steps enter the key, never the raw distance or kill count.
  const peak=st.squad.segmentPeak, g=st.growth, role=heroGrowthRole(f.hero?.def);
  const bodyCards=st.mode.growthCards?.body,heroCards=st.mode.growthCards?.hero;
  const reference=troopReference(ctx);
  const step=g ? growthStep(role,g.eligibleKills,role==='defense'?distanceMm(g):0,growthPace(ctx.cfg.mode.kind)) : 0;
  const prior=rev===undefined?null:syncedAssembly.get(ctx);
  const exposed=bossExposed(ctx);
  if(prior?.exposed===exposed&&prior.st===st&&prior.rev===rev&&prior.n===n&&prior.peak===peak&&prior.step===step&&prior.reference===reference&&prior.bodyCards===bodyCards&&prior.heroCards===heroCards&&prior.body===f.body&&prior.weapon===f.body.weapon&&
     prior.hero===f.hero&&prior.supports.length===f.supports.length&&prior.sources.length===f.sources.length&&
     prior.sp.length===sp.length&&prior.supports.every((x,i)=>x===f.supports[i])&&
     prior.sources.every((x,i)=>x===f.sources[i])&&prior.sp.every(([o,lv],i)=>o===sp[i].order&&lv===sp[i].lv)) return;
  const d=desired(ctx,n);
  const b = f.body, tierChanged = d.body.tier !== b.tier;
  write(ctx, b, d.body, a => roleOfAny(ctx, a));
  if (tierChanged) { const w = ctx.def(b.weapon); ctx.cue({ kind: 'swap', tier: d.body.tier, shots: w.shotTable[d.body.tier].shots, n: ctx.st.squad.n }); }
  b.tier = d.body.tier; b.profile = d.body.key; b.n = ctx.st.squad.n;
  f.sources.forEach((s, i) => write(ctx, s, d.sources[i]));
  kitsOf(f).forEach(([k], i) => write(ctx, k, d.kits[i]));
  if(rev!==undefined)syncedAssembly.set(ctx,{exposed,st,rev,n,peak,step,reference,bodyCards,heroCards,body:f.body,weapon:f.body.weapon,hero:f.hero,supports:[...f.supports],sources:[...f.sources],sp:sp.map(x=>[x.order,x.lv])});
}

/** Read-only automatic ally heal pulse capacity per second; same installed L2 slots, coefficient and effective stats.
 *  Active skill bursts are not an automatic recovery rate. Actual returns still use the recovery ledger and cap. */
export function autoHealPulseRate(ctx) {
  const sq=ctx.st.squad;if(sq.wiped||sq.pool<=0||sq.n>=ctx.sqDef.nMax)return 0;
  let rate=0;
  for(const src of ctx.st.forces.sources){
    const slots=ctx.l2.slots(src.l2)??[];
    for(const slot of slots){
      if(!slot.auto)continue;
      const ability=ctx.content.l2.require('l2ability',slot.ability).data;
      if(ability.filter!=='friendly')continue;
      const stats=ctx.l2.body(src.l2,true);if(!stats?.alive||!stats.canAttack)continue;
      const attack=ctx.l2.recoveryPower(src.l2,slot.ability)??slot.attack??stats.attack;
      for(const id of ability.effects??[]){
        const e=ctx.content.l2.require('l2effect',id).data,op=e.op;
        if(e.trigger!=='hit'||e.to!=='target'||op?.kind!=='hp'||op.mode!=='heal')continue;
        const amount=(op.basis==='unit'?attack*ability.coefficient:op.basis==='attack'?attack:1)*op.factor;
        rate+=amount/Math.max(DT,ability.period.value/stats.attackSpeed);
      }
    }
  }
  return finiteProduct([rate,...ctx.at('heal.mul').map(c=>c.v)]);
}

// ---------- queues (R5) and allied activation (R6b) ----------
function resolve(ctx, srcId) {
  const f = ctx.st.forces;
  const s = f.body?.id === srcId ? f.body : f.sources.find(x => x.id === srcId);
  return s ? { l2: s.l2, ability: ctx.l2.slots(s.l2)[0].ability } : null;
}
function hostiles(ctx) { return team(ctx, 'enemy'); }
function team(ctx, t) { return ctx.l2.targetBodies(t); }
const abilityOf = (ctx, ability) => ctx.content.l2.require('l2ability', ability).data;
const rangeOf = (ctx, ability) => abilityOf(ctx, ability).range.value;
// Mobile allies face forward. Directed hostile projectiles and explicitly opted-in
// directed area attacks are restricted; other fixed zones and facilities retain their contracts.
const forwardShot = a => a.filter === 'hostile' && a.delivery.kind === 'projectile' &&
  ['target','point'].includes(a.targeting.mode);
const aheadOf = (ctx, origin, target) => !!origin && !!target && target.z > Math.max(origin.z, ctx.st.squad.z);
const shotPool = (ctx, origin, a, pool, forwardOnly = false) => forwardOnly || forwardShot(a) ? pool.filter(e => aheadOf(ctx, origin, e)) : pool;
function rearShot(ctx, src, ability, aim, forwardOnly = false) {
  if (!forwardOnly && !forwardShot(abilityOf(ctx, ability))) return false;
  const target = aim?.targetId !== undefined ? ctx.l2.body(aim.targetId) : aim;
  return target && !aheadOf(ctx, ctx.l2.body(src), target);
}
/** Kit target candidates follow the ability's own L2 filter (V1-07): hostile -> enemies, friendly -> live hittable
 *  allies (the squad body; L2 port heal/buff then reaches BS through the port path). No content branch. */
const candidates = (ctx, ability, foes) => {
  const a = abilityOf(ctx, ability);
  const all = a.filter === 'friendly' ? team(ctx, 'ally') : foes;
  return a.targetLabels ? all.filter(e => a.targetLabels.includes(e.label)) : all;
};
/** Aim of one kit activation: null when the ability needs a target and none is eligible; {} for self/forward. */
function aimOf(ctx, k, a, foes) {
  const ability = abilityOf(ctx, a.ability), mode = ability.targeting.mode;
  if (mode !== 'target' && mode !== 'point') return {};
  let pool = leadPool(ctx, ability, candidates(ctx, a.ability, typeof foes==='function'?foes():foes));
  if (a.clearFront) {
    // A fixed trap's rear edge must clear the live squad shape at placement.
    const body = ctx.l2.body(ctx.st.forces.body.l2);
    const front = body.z + (body.circles?.length ? Math.max(...body.circles.map(c=>c.z+c.r)) : body.r);
    pool = pool.filter(e=>e.z - ability.shape.radius.value >= front);
  }
  const origin = ctx.l2.body(k.l2);
  const t = pickTarget(origin, shotPool(ctx, origin, ability, pool, a.forwardOnly), ability.range.value, a.aim ?? 'nearest', id => targetMetadata(ctx, id), mode);
  return !t ? null : mode === 'target' ? { targetId: t.id } : { x: t.x, z: t.z };
}
/** A crate or cage was opened: a captain whose kit says so gains gauge at once. */
export function crateCharge(ctx) {
  const k = ctx.st.forces.hero, d = k && ctx.kit(k.def);
  if (!d?.chargeOnCrate) return;
  k.charge = Math.min(d.chargeMax, k.charge + d.chargeOnCrate);
  k.cd = Math.max(0, k.cd - d.cd * d.chargeOnCrate / d.cost);
}
/** Activation condition of a kit (§6.9 grade C): resource ready, then the auto condition. */
export function ready(k, d) { return kitActions(d).length > 0 && k.charge >= d.cost && k.cd <= 0 && k.act <= 0 && (d.uses === undefined || k.uses < d.uses); }
function wantsAuto(ctx, k, d, foes) {
  if (!d.auto || !ready(k, d)) return false;
  if (d.auto.when === 'troopsBelow') return ctx.st.squad.n <= d.auto.frac * ctx.st.squad.peak;
  if (d.auto.when === 'target') {
    const a = kitActions(d).find(x => x.kind === 'l2Activate');
    if (!a) return foes().length > 0;
    return aimOf(ctx, k, a, foes) !== null;
  }
  return true;
}
// Reuse the admitted cast targets and field checks; no duplicate HP/damage or cooldown rules.
function wantsPlayerAuto(ctx, k, d, foes) {
  if (!ready(k, d)) return false;
  const st = ctx.st, sq = st.squad, actions = kitActions(d), active = actions.find(x => x.kind === 'l2Activate');
  const ability = active && abilityOf(ctx, active.ability);
  const field = actions.filter(x => x.kind === 'fieldAction');
  let live, origin, body;
  const enemy = e => ['foe','boss'].includes(st.registry[e.id]?.kind);
  const enemies = () => live ??= foes().filter(enemy);
  const originOf = () => origin ??= ctx.l2.body(k.l2);
  const bodyOf = () => body ??= ctx.l2.body(st.forces.body.l2);
  const aim = () => active && aimOf(ctx, k, active, foes);
  const near = (o, e, r) => inTargetRange(o, e, r);
  const gateNear = () => st.field.gates.some(g => {
    const row = ctx.stage.rows[g.row], cap = row?.cells[g.cell]?.shot.cap;
    return cap !== undefined && row.z > sq.z + 1 && row.z <= sq.z + 16 && g.v !== cap;
  });
  const facility = () => st.raidFac.list.some(f => {
    if (f.state !== 'READY' || f.l2 === null) return false;
    const fd = ctx.def(f.def);
    if (!fd.ability || (fd.behavior?.kind ?? 'attack') !== 'attack') return false;
    const fa = abilityOf(ctx, fd.ability), o = ctx.l2.body(f.l2);
    if (!(fa.coefficient > 0)) return false; // A slow-only lamp cannot benefit from an attack multiplier.
    return enemies().some(e => (!fa.targetLabels || fa.targetLabels.includes(e.label)) &&
      Math.hypot(e.x-o.x,e.z-o.z) >= (fd.behavior?.minRange ?? 0) && inTargetRange(o,e,fa.range.value,fa.targeting.mode));
  });
  return shouldAutoActivateHero(k.def, {
    n:sq.n, peak:sq.peak, pool:sq.pool, room:ctx.sqDef.nMax-sq.n,
    reference:troopReference(ctx),
    defense:ctx.cfg.loadout.kitMode === 'defense',
    hasField:field.length > 0, facility,
    field:() => field.some(a => (a.field !== 'gatePull' || gateNear()) && !ctx.fieldCheck(a)),
    // The main firing line points forward; passed enemies alone do not warrant a boost.
    engaged:r => enemies().some(e => e.z >= bodyOf().z && near(bodyOf(),e,r)),
    bossEngaged:() => {
      const slot=ctx.l2.slots(st.forces.body.l2)[0];
      if (!slot) return false;
      return enemies().some(e=>st.registry[e.id]?.kind === 'boss' && e.z >= bodyOf().z &&
        near(bodyOf(),e,rangeOf(ctx,slot.ability)));
    },
    cone:() => {
      if (ability?.shape?.kind !== 'cone') return false;
      const {x,z}=originOf(), {radius,angleDeg}=ability.shape;
      const contains=e=>inCone(x,z,0,1,radius.value,angleDeg,e);
      return enemies().some(e=>e.circles?.length
        ? e.circles.some(c=>contains({x:e.x+c.x,z:e.z+c.z,r:c.r}))
        : contains(e));
    },
    aimedTarget:() => {
      // The long-range burst already selects the highest-HP eligible live target,
      // including damageable field props when the existing kit admits them.
      return aim()?.targetId !== undefined;
    },
    // The radio barrage uses its existing densest aim. A single eligible point is
    // enough: waiting for a crowd lost both matched L32 cases.
    aimedPoint:() => Number.isFinite(aim()?.x),
    // Stage rows are authored data: a division gate within w metres ahead of the squad front.
    divGateAhead:w => ctx.stage.rows.some(row => row.z > sq.z + 1 && row.z <= sq.z + w && (row.cells ?? []).some(c => c?.op === 'div')),
    // A live shot-changing gate ahead (field.gates) whose value is not yet at its cap, within w metres.
    gateAhead:w => st.field.gates.some(g => {
      const row = ctx.stage.rows[g.row], cap = row?.cells[g.cell]?.shot?.cap;
      return cap !== undefined && row.z > sq.z + 1 && row.z <= sq.z + w && g.v !== cap;
    }),
    // An authored obstacle prop (방해 오브젝트) ahead of the squad front, within w metres.
    propAhead:w => foes().some(e => st.registry[e.id]?.kind === 'prop' && e.z > sq.z + 1 && e.z <= sq.z + w),
    aimedArea:() => {
      const picked=aim();
      if (!picked || !Number.isFinite(picked.x) || ability?.shape?.kind !== 'circle') return false;
      const inside=enemies().filter(e=>near(picked,e,ability.shape.radius.value));
      return inside.length >= 2 || inside.some(e=>st.registry[e.id]?.kind === 'boss' || targetMetadata(ctx,e.id).tier >= 3);
    }
  });
}

/** R5: kit timers (act, cd, charge), skill items (manual input for the hero, auto conditions for any kit), targeted
 *  queues (role slot + target). No resource is spent here. */
export function queueAllied(ctx, input) {
  const f = ctx.st.forces, q = [];
  let hostileSnapshot;
  const foes=()=>hostileSnapshot??=hostiles(ctx);
  for (const [k, kind] of kitsOf(f)) {
    const d = ctx.kit(k.def);
    k.act = Math.max(0, k.act - DT);
    k.cd = Math.max(0, k.cd - DT);
    if (k.act <= 0) k.charge = Math.min(d.chargeMax, k.charge + finiteProduct([d.chargePerSec, mul(ctx, 'kit.charge', kind, 1, k.def), DT], d.chargeMax));
    // Manual input may spend without a target; opt-in auto must satisfy the hero policy.
    const manual = kind === 'hero' && !!input?.skill;
    const contextual = kind === 'hero' && !manual && input?.autoSkill === true && wantsPlayerAuto(ctx, k, d, foes);
    if (kitActions(d).length && (manual || contextual || wantsAuto(ctx, k, d, foes)))
      q.push({ kind: 'skill', src: k.id, manual, ...(contextual ? {contextual:true} : {}) });
    if (d.basic && !basicAuto(ctx, d, d.basic.ability)) {
      const aim = aimOf(ctx, k, d.basic, foes);
      if (aim !== null) q.push({ kind: 'basic', src: k.id, ability: d.basic.ability, aim });
    }
  }
  const w = ctx.def(f.body.weapon);
  const add = (srcId, l2, ability, policy, role) => {
    const mode = abilityOf(ctx, ability).targeting.mode;
    // Same point-centre / entity-body range admission as kit and facility selection (#334).
    const origin = ctx.l2.body(l2);
    const t = pickTarget(origin, shotPool(ctx, origin, abilityOf(ctx, ability), candidates(ctx, ability, foes())), rangeOf(ctx, ability), policy, id => targetMetadata(ctx, id), mode);
    if (t) q.push({ kind: 'targeted', src: srcId, role, target: t.id, ...(mode === 'point' ? { x: t.x, z: t.z } : {}) });
  };
  if (w.aim !== undefined) add(f.body.id, f.body.l2, ctx.l2.slots(f.body.l2)[0].ability, w.aim, w.role);
  for (const s of [...f.sources].sort((a, b) => a.id - b.id)) { const d = ctx.def(s.def); if (d.policy === 'targeted') add(s.id, s.l2, ctx.l2.slots(s.l2)[0].ability, d.select, d.role); }
  return q;
}
/** One kit cast: ready first, then at most one L2 activation. Manual casts skip absent targets/field objects and
 *  spend once; technical activation failures still refuse. Auto keeps its target/field preconditions. */
function cast(ctx, k, item) {
  const d = ctx.kit(k.def);
  if (!ready(k, d)) return { ...item, ok: false, reason: 'resource' };
  if (item.contextual && !wantsPlayerAuto(ctx, k, d, () => hostiles(ctx)))
    return { ...item, ok: false, reason: 'auto-context-gone' };
  const actions = kitActions(d);
  // One duration snapshot per cast: effects granted below cannot change this cast's duration.
  const durationMul = mul(ctx, 'kit.duration', k.def.startsWith('bhero:') ? 'hero' : 'support', 1, k.def);
  // BR domain pre-check (E05-B fieldAction): a field action that cannot apply refuses the whole cast before L2 runs.
  if (!item.manual && !item.contextual) for (const x of actions) if (x.kind === 'fieldAction') { const why = ctx.fieldCheck(x); if (why) return { ...item, ok: false, reason: why }; }
  let r = { ok: true };
  const a = actions.find(x => x.kind === 'l2Activate');
  if (a) {
    const aim = aimOf(ctx, k, a, hostiles(ctx));
    if (aim === null) {
      if (!item.manual) return { ...item, ok: false, reason: 'no-target' };
      ctx.cue({ kind: 'skillSkipped', action: 'l2Activate', reason: 'no-target' });
    } else {
      r = ctx.l2.activate(k.l2, a.ability, aim.targetId !== undefined || aim.x !== undefined ? aim : undefined);
      if (!r.ok) return { ...item, ...r };
    }
  }
  k.charge -= d.cost; k.cd = d.cd; k.act = kitDuration(d.duration ?? 0, durationMul); k.uses++;
  for (const x of actions) if (x.kind !== 'l2Activate') {
    if (x.kind === 'fieldAction') {
      const why = ctx.fieldCheck(x);
      if (why === 'no-gate' || why === 'no-hazard') { ctx.cue({ kind: 'skillSkipped', action: x.field, reason: why }); continue; }
    }
    ctx.kitAction(x, k, d, durationMul);
  }
  return { ...item, ...r };
}
/** R6b (kit skills in loadout order, then targeted in source id order). Rejections spend nothing. */
export function runAllied(ctx, queue) {
  if(!queue.length)return [];
  const f = ctx.st.forces, out = [];
  for (const item of queue.filter(x => x.kind === 'skill')) {
    const k = kitsOf(f).find(([x]) => x.id === item.src)?.[0];
    if (k) out.push(cast(ctx, k, item));
  }
  for (const item of queue.filter(x => x.kind === 'basic')) {
    const k = f.hero?.id === item.src ? f.hero : null;
    if (k) out.push({ ...item, ...(rearShot(ctx,k.l2,item.ability,item.aim,ctx.kit(k.def).basic?.forwardOnly) ? {ok:false,reason:'rear-target'} : ctx.l2.activate(k.l2, item.ability, item.aim)) });
  }
  for (const item of queue.filter(x => x.kind === 'targeted').sort((a, b) => a.src - b.src)) {
    const s = resolve(ctx, item.src);
    if (!s) { out.push({ ...item, ok: false, reason: 'removed' }); continue; }
    const mode = abilityOf(ctx, s.ability).targeting.mode;
    const aim = mode === 'point' ? { x: item.x, z: item.z } : mode === 'target' ? { targetId: item.target } : undefined;
    const r = rearShot(ctx,s.l2,s.ability,aim) ? {ok:false,reason:'rear-target'} : ctx.l2.activate(s.l2, s.ability, aim);
    out.push({ ...item, ability: s.ability, ...r });
  }
  return out;
}
