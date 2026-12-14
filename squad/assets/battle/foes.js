// CD-E04/E05-B BE — enemy spawn window, typed movement intent (walk / charge / leap / burrow), evade, contact detection,
// death behaviour (payload / children at the L2 kill point), boss phases (S2 -> S8 -> S1), pattern selection/schedule/
// cooldown/enrage and telegraphs (CD-E03 §6.2, §6.10, §6.13, §6.14.4, §7.4). Owns `state.foes` only. HP, damage and
// statuses are L2's: BE reads entity queries each tick and keeps no copy. No content-ID branches: behaviour comes from
// typed data (bfoeMove / bdeath / boss patterns); labels are opaque role tails.
import { DT, ValidationError } from '../kernel/contracts.js';
import { BOSS_PAT, BUILD, BOSS_PATTERN_VARIANTS } from '../roster.js';
import { BOSS_CHARGE_ESCORT } from '../catalog/combat-tuning.js';
import { rand } from '../kernel/rng.js';
import { SQUAD_DEPTH, EDGE, radiusWithCap, fairWarn } from './geometry.js';
import { rowCircles } from './l2/geometry.js';
import { admitSwap, finiteProduct, SQUAD_R_CAP, dodgeDistance, LANE_W } from './content.js';

export function createFoes() { return { next: 0, active: [], boss: null }; }
const shapeOfBody = (hx, hz, k, parts) => { if(parts)return {shapes:parts}; const c = rowCircles(hx, hz, k); return c.length === 1 ? { r: c[0].r } : { circles: c }; };
const clampX = x => Math.max(-EDGE, Math.min(EDGE, x));
/** Composed foe.move modifier (multiplies; one reader: BE R4). */
const moveMul = ctx => finiteProduct(ctx.at('foe.move').map(c => c.v), 10);

/** One foe body (window rows, death children and boss summons share it). Returns the record. */
export function spawnFoe(ctx, defId, x, z, instance = {}) {
  const d = ctx.def(defId);
  const l2 = ctx.l2.spawn({ label: d.targetLabel ?? 'foe', targetMeta: { definitionId: defId, ...(d.tags ? { tags: d.tags } : {}), ...(d.tier !== undefined ? { tier: d.tier } : {}) }, team: 'enemy', defense: d.defense, vitals: 'hp', hp: instance.hp ?? d.hp, maxHp: instance.hp ?? d.hp, x, z, r: d.r,
    attack: instance.attack ?? d.attack, attackSpeed: 1, moveSpeed: instance.speed ?? d.speed, killable: true, displaceable: true, hittable: true, guidance: 'full',
    abilities: [{ ability: d.contact.ability, auto: false }, ...(d.move?.ability !== undefined ? [{ ability: d.move.ability, auto: false }] : []),
      ...(d.abilities ?? []).map(ability => ({ ability, auto: true }))], reactions: [] });
  const id = ctx.newId();
  ctx.link(l2, { role: 'foe:' + d.label, def: defId, kind: 'foe', id });
  // mv: the movement act in progress (charge/leap/burrow); used: the one-shot act already started; ev: next evade time.
  const rec = { id, def: defId, l2, bit: false, mv: null, used: false, ev: d.evade ? ctx.st.clock.t + d.evade.every : null };
  ctx.st.foes.active.push(rec);
  return rec;
}
/** R4: dormant -> active when inside [squad.z - back, squad.z + ahead] and (optional row `at`) the segment time came. */
export function spawnWindow(ctx) {
  const list = ctx.stage.foes, fs = ctx.st.foes, sz = ctx.st.squad.z, w = ctx.stage.window, t0 = ctx.st.field.t0;
  while (fs.next < list.length && list[fs.next].z <= sz + w.ahead) {
    const row = list[fs.next];
    if (row.at !== undefined && ctx.st.clock.t + 1e-9 < t0 + row.at) break; // a wave waits for its time (rows stay ordered)
    fs.next++;
    if (row.z < sz - w.back) continue;
    spawnFoe(ctx, row.def, row.x, row.z, row);
  }
}
/** Children of a death `spawn` payload or a boss summon (event path, counted in the event budget by BR). */
/** A summon line (boss `line`) has `rows` rows `dz` apart, each with its own `skip` slots left empty (the gaps). */
export function spawnChildren(ctx, p) {
  let n = 0;
  for (let r = 0; r < (p.rows ?? 1); r++) for (let i = 0; i < p.count; i++) {
    if (p.skip?.[r]?.includes(i)) continue;
    spawnFoe(ctx, p.foe, clampX(p.x + (p.count === 1 ? 0 : p.spread * (2 * i / (p.count - 1) - 1))), p.z - r * (p.dz ?? 0));
    n++;
  }
  return n;
}
/** Thieves (bfoe.drain): active foes that drain a nearby gate cell this tick (BF applies it: BR R4 after movement). */
export function drainers(ctx) {
  const out = [];
  for (const f of ctx.st.foes.active) {
    const d = ctx.def(f.def);
    if(!d.drain)continue;
    const e = ctx.l2.body(f.l2);
    if (e && e.alive) out.push({ x: e.x, z: e.z, reach: d.drain.reach, frac: d.drain.frac });
  }
  return out;
}

/** R4 movement intent. walk: straight -z at the L2 effective move speed (stunned/rooted read 0), holding at stopAt.
 *  charge: at `trigger` distance the direction is fixed (telegraph) for `warn`, then a dash of `length` along it.
 *  leap: the landing point (squad position) is fixed at the telegraph start; after `warn` the foe lands there (place)
 *  and fires its self ability; a foe that cannot move when the warn ends loses the leap.
 *  burrow: S8 'building' while underground (still hittable), the original class back on emerge (+ optional ability).
 *  evade: every `every` s a sidestep of dx to a side drawn from the ai stream. windAt(z): lateral push (BF data). */
export function moveFoes(ctx, windAt = () => 0) {
  const t = ctx.st.clock.t, sq = ctx.st.squad, mul = moveMul(ctx), out = [];
  for (const f of ctx.st.foes.active) {
    const e = ctx.l2.body(f.l2,true);
    if (!e || !e.alive) continue;
    const d = ctx.def(f.def), mv = d.move, canMove = e.moveSpeed > 0 && e.canMove !== false;
    let x = e.x, z = e.z;
    if (f.mv) {
      const m = f.mv;
      if (m.k === 'charge') {
        if (m.ph === 'warn') {
          if (!canMove) { f.mv = null; out.push({ kind: 'foeAct', act: 'charge', ok: false, reason: 'restricted' }); continue; }
          if (t + 1e-9 >= m.at) m.ph = 'go';
        }
        if (m.ph === 'go' && canMove) {
          const step = Math.min(m.left, mv.speed * mul * DT);
          x += m.dx * step; z += m.dz * step; m.left -= step;
          if (m.left <= 1e-9) f.mv = null;
        }
      } else if (m.k === 'leap') {
        if (t + 1e-9 < m.at) continue;
        f.mv = null;
        if (!canMove) { out.push({ kind: 'foeAct', act: 'leap', ok: false, reason: 'restricted' }); continue; }
        ctx.l2.place(f.l2, clampX(m.x), m.z);
        if (mv.ability) { const r = ctx.l2.activate(f.l2, mv.ability); out.push({ kind: 'foeAct', act: 'leap', ok: r.ok, reason: r.reason }); }
        continue;
      } else if (m.k === 'burrow') {
        if (t + 1e-9 >= m.at) {
          f.mv = null;
          ctx.l2.setDefense(f.l2, d.defense);
          if (mv.ability) { const r = ctx.l2.activate(f.l2, mv.ability); out.push({ kind: 'foeAct', act: 'emerge', ok: r.ok, reason: r.reason }); }
        } else if (canMove) z -= e.moveSpeed * mul * DT;
      }
      x = clampX(x + windAt(z) * DT);
      if (x !== e.x || z !== e.z) ctx.l2.move(f.l2, x, z);
      continue;
    }
    const dist = Math.hypot(sq.x - e.x, sq.z - e.z);
    if (mv && mv.kind !== 'walk' && !f.used && dist <= mv.trigger && canMove) {
      f.used = true;
      if (mv.kind === 'charge') { const l = dist || 1; f.mv = { k: 'charge', ph: 'warn', at: t + mv.warn, x: e.x, z: e.z, dx: (sq.x - e.x) / l, dz: (sq.z - e.z) / l, left: mv.length }; }
      else if (mv.kind === 'leap') f.mv = { k: 'leap', at: t + mv.warn, x: sq.x, z: sq.z };
      else { f.mv = { k: 'burrow', at: t + mv.time }; ctx.l2.setDefense(f.l2, 'building'); }
      out.push({ kind: 'foeAct', act: mv.kind, ok: true });
      continue;
    }
    if (canMove && !(mv?.kind === 'walk' && mv.stopAt !== undefined && dist <= mv.stopAt)) z -= e.moveSpeed * mul * DT;
    if (d.evade && t + 1e-9 >= f.ev) { f.ev = t + d.evade.every; x += (rand(ctx.st.rng.ai) < 0.5 ? -1 : 1) * d.evade.dx; }
    x = clampX(x + windAt(z) * DT);
    if (x !== e.x || z !== e.z) ctx.l2.move(f.l2, x, z);
  }
  return out;
}
/** R4: same L2 body geometry; strict contact and squad's existing CONTACT_GRACE, one bite each. */
export function detectContacts(ctx) {
  const bodyId=ctx.st.forces.body.l2, out = [];
  for (const f of ctx.st.foes.active) {
    if (f.bit) continue;
    if (ctx.l2.bodiesContact(f.l2,bodyId)) {
      const e = ctx.l2.body(f.l2);
      const d = ctx.def(f.def), role = 'foe:' + d.label;
      const payloads = (d.contact.events ?? []).map(p => ({ kind: 'event', epoch: ctx.st.clock.epoch, x: e.x, z: e.z, role, def: f.def, creditRole: role, ...p }));
      out.push({ src: f.l2, ability: d.contact.ability, owner: 'foe', id: f.id, payloads, accept:()=>{f.bit=true;} });
    }
  }
  return out;
}
/** After C1: bitten foes are consumed by domain remove (no kill credit). Passed foes leave the window. */
export function consumeAndCull(ctx) {
  const fs = ctx.st.foes, sz = ctx.st.squad.z, back = ctx.stage.window.back;
  for (const f of [...fs.active]) {
    const e = ctx.l2.body(f.l2);
    if (f.bit || (e && e.z < sz - back)) { fs.active = fs.active.filter(x => x !== f); if (e) ctx.drop(f.l2); }
  }
}
/** L2 kill of an active foe/boss (ev: the L2 kill event with its death point x/z, E05-B P2-1). Forgets the record and
 *  returns { boss, payloads } built now from the immutable death data (no L2 id inside), or null. */
export function onKill(ctx, ev, killerRole) {
  const fs = ctx.st.foes;
  if (fs.boss && fs.boss.l2 === ev.tgt) { fs.boss.down = true; fs.boss.tele = []; fs.boss.rep = null; return { boss: true, payloads: [] }; }
  const f = fs.active.find(x => x.l2 === ev.tgt);
  if (!f) return null;
  fs.active = fs.active.filter(x => x !== f);
  const d = ctx.def(f.def), base = { epoch: ctx.st.clock.epoch, x: ev.x, z: ev.z, role: 'foe:' + d.label, def: f.def, creditRole: killerRole };
  const payloads = (d.death ?? []).map(x => x.kind === 'spawn'
    ? { kind: 'spawn', ...base, foe: x.foe, count: x.count, spread: x.spread }
    : { kind: 'event', ...base, team: x.team ?? 'enemy', ability: x.ability, attack: x.attack });
  return { boss: false, payloads };
}

// ---------------- boss ----------------
// Reuse compiled, validated pattern/slot pairs without changing catalog identity.
const compositions = new WeakMap();
export function bossDefinition(content, id, extra, king, up) {
  const base = content.battle.require('bboss', id).data;
  if (extra === undefined && king === undefined && up === undefined) return base;
  const fail = () => { throw new ValidationError('boss.extraPatterns', 'distinct registered supplemental roles required'); };
  if (king !== undefined && (extra !== undefined || !Array.isArray(king) || king.length > 4 ||
      king.some(x => typeof x !== 'string' || x === 'slam' || x === 'clash') || new Set(king).size !== king.length)) fail();
  if (extra !== undefined && (!Array.isArray(extra) || extra.length < 1 || extra.length > 3 ||
      extra.some(x => typeof x !== 'string' || base.patterns.some(p => p.role === x)) ||
      new Set(extra).size !== extra.length)) fail();
  const additions = king === undefined ? (extra??[]) : ['slam',...king].filter(x=>!base.patterns.some(p=>p.role===x));
  let cache = compositions.get(content);
  if (!cache) { cache = new Map(); compositions.set(content, cache); }
  const key = JSON.stringify([id, extra, king, up]);
  if (cache.has(key)) return cache.get(key);
  const patterns = [], slots = [];
  for (const role of additions) {
    const donor = content.battle.list('bboss').find(x =>
      x.data.patterns.some(p => p.role === role) && x.data.slots.some(s => s.role === role && !s.auto));
    if (!donor) fail();
    const p = donor.data.patterns.find(p => p.role === role);
    const s = donor.data.slots.find(s => s.role === role);
    if (base.slots.some(x => x.role === role || x.ability === s.ability) ||
        base.phases.some(ph => ph.slots.some(x => x.role === role || x.ability === s.ability)) ||
        slots.some(x => x.ability === s.ability)) fail();
    patterns.push(p); slots.push(s);
  }
  if (base.patterns.length + patterns.length > 8 ||
      (king===undefined&&(base.slots.length+slots.length>8||base.phases.some(ph=>ph.slots.length+slots.length>8)))) fail();
  const allSlots = [...base.slots,...slots];
  let d = {...base, patterns:[...base.patterns,...patterns], slots:allSlots,
    phases:base.phases.map(ph=>({...ph,slots:[...ph.slots,...slots]}))};
  if (king !== undefined) {
    // The learned rotating pool uses the oracle's [phase-1,phase] window.
    // Regional roles outside that pool remain active; overlapping roles rotate, never duplicate.
    const at = phase => {
      const active = king.slice(Math.max(0,phase-1),phase+1);
      return allSlots.filter(s=>!king.includes(s.role)||active.includes(s.role));
    };
    d = {...d,king,slots:at(0),phases:BUILD.bossPat.phase.map((below,i)=>({
      ...base.phases[0],below,slots:at(i+1),rate:i===0?1:base.phases[0].rate,moveRate:i===0?1:base.phases[0].moveRate
    }))};
  }
  if(d.slots.length>8||d.phases.some(ph=>ph.slots.length>8))fail();
  if(up!==undefined){
    if(!up||Array.isArray(up)||typeof up!=='object'||Object.keys(up).length>8||
       Object.entries(up).some(([k,v])=>!d.patterns.some(p=>p.role===k)||!Number.isInteger(v)||v<0||v>3))fail();
    d={...d,patterns:d.patterns.map(p=>{
      const u=up[p.role]??0, v=BOSS_PATTERN_VARIANTS[p.role];
      if(!v)return p;
      let next={...p,up:u};
      // Merge only declared, trusted data. The executor does not interpret
      // role-specific bits or remember the previous attack/row.
      for(const patch of [v.base,u&1?v[1]:null,u&2?v[2]:null]){
        if(!patch)continue;
        const {repeat,line,extent,afterWarn,...rest}=patch;
        next={...next,...rest,
          ...(repeat?{repeat:{...next.repeat,...repeat,...(afterWarn!==undefined?{gap:p.warn+afterWarn}:{})}}:{}),
          ...(line?{line:{...next.line,...line}}:{}),
          ...(extent?{extent:{...next.extent,...extent}}:{})};
      }
      if(u&&v.minEvery!==undefined)next.minEvery=v.minEvery;
      return next;
    })};
  }
  cache.set(key,d);
  return d;
}
const liveBossDef = (ctx,b) => bossDefinition(ctx.content,b.def,b.extraPatterns,b.kingPatterns,b.patternUp);
export function validateBossReference(b){
  if(b.escortHp!==undefined&&(!Number.isSafeInteger(b.escortHp)||b.escortHp<1||b.escortHp>1e9))
    throw new ValidationError('boss.escortHp','positive bounded reference');
}
// One shared shape patch for preview, movement restriction and L2 judgement.
// A charge is a movement kind, not a named-content branch: its committed
// line reaches the aimed point within the existing ability range.
export function bossExtent(p,a,t){
  const sh=a.shape,out={},v=p.extent??{};
  if(sh.kind==='line'){
    if(v.widthAdd)out.width=sh.width.value+v.widthAdd;
    if(t?.goAt!==undefined&&p.kind==='charge'){
      const length=Math.min(a.range.value,Math.hypot(t.x-t.ox,t.z-t.oz));
      if(length>sh.length.value)out.length=length;
    }
  }else if(sh.kind==='circle'&&v.radiusScale)out.radius=sh.radius.value*v.radiusScale;
  return Object.keys(out).length?out:undefined;
}
function warningOf(p,a){
  const extent=bossExtent(p,a);
  if(extent===undefined)return p.warn;
  const widened={...a.shape};
  for(const [k,value] of Object.entries(extent))widened[k]={...widened[k],value};
  return Math.max(p.warn,fairWarn(dodgeDistance(widened),LANE_W)-(a.delivery.kind==='area'?a.delivery.delay.value:0));
}
const bossPhase = (d, b) => b.phase ? d.phases[b.phase - 1] : null;
// Legacy front contact distance: squad depth plus the current boss body's front extent.
const bossReach = (ctx, d, b) => ctx.st.squad.z + SQUAD_DEPTH * radiusWithCap(ctx.st.squad.n, SQUAD_R_CAP) + (bossPhase(d, b)?.depth ?? d.depth) * 0.6;
const atClash = (ctx, d, b, e) => d.clash !== undefined && e.z <= bossReach(ctx, d, b) + 1e-9;
export function enterArena(ctx, def, x, z, instance = {}) {
  validateBossReference(instance);
  const d = bossDefinition(ctx.content, def, instance.extraPatterns, instance.kingPatterns,instance.patternUp);
  const l2 = ctx.l2.spawn({ label: 'boss', targetMeta: { definitionId: def, ...(d.tags ? { tags: d.tags } : {}), ...(d.tier !== undefined ? { tier: d.tier } : {}) }, team: 'enemy', defense: d.defense, vitals: 'hp', hp: instance.hp ?? d.hp, maxHp: instance.hp ?? d.hp, x, z, ...shapeOfBody(d.halfX, d.depth, 4, d.bodyParts),
    attack: instance.attack ?? d.attack, attackSpeed: 1, moveSpeed: instance.speed ?? d.move?.approach ?? 0, killable: false, displaceable: false, hittable: true, guidance: 'full',
    abilities: d.slots.map(s => ({ ability: s.ability, auto: s.auto })), reactions: [] });
  const id = ctx.newId();
  ctx.link(l2, { role: 'boss:' + d.label, def, kind: 'boss', id });
  // pats: next start time per pattern; gapT: earliest next start (d.gap); rep: a repeating pattern's remaining starts.
  // acc: damage taken toward the next stagger; stun: the stagger ends at this time (patterns and movement wait).
  ctx.st.foes.boss = { id, def, l2, ...(instance.patternUp!==undefined?{patternUp:{...instance.patternUp}}:{}), ...(instance.escortHp!==undefined?{escortHp:instance.escortHp}:{}), ...(instance.extraPatterns ? {extraPatterns:[...instance.extraPatterns]} : {}), ...(instance.kingPatterns!==undefined?{kingPatterns:[...instance.kingPatterns],calmUntil:0,holdSlamUntil:0,fresh:[]}:{}), phase: 0, slots: Object.fromEntries(d.slots.map(s => [s.role, s.ability])), pats: d.patterns.map(p => ctx.st.clock.t + p.every),
    tele: [], down: false, gapT: ctx.st.clock.t, rep: null, acc: 0, stun: 0 };
}
/** Stagger (bboss.stagger, legacy clash knockback): damage taken outside a stagger accumulates; at `damage` the boss is
 *  staggered for `time` s (pending telegraphs and a repeat are cancelled, no carry), pushed `push` m away from the
 *  squad. Called by BR for every L2 damage event on the boss (C2/C3 order). */
export function onBossDamage(ctx, amount) {
  const b = ctx.st.foes.boss;
  if (!b || b.down) return;
  // L2 can retire a lethally hit body before BR drains the batched damage
  // and kill events. Damage still counts in BR's ledger; no stagger on a dead boss.
  const e = ctx.l2.body(b.l2);
  if (!e || !e.alive) return;
  const d = liveBossDef(ctx,b), t = ctx.st.clock.t;
  // C2 drains damage before R8: a blocked charge cannot execute or move.
  const charge = b.tele.find(x => x.kind === 'charge' && x.hpAtWarn !== undefined);
  if (charge && (charge.goAt===undefined||t+1e-9<charge.goAt) && charge.hpAtWarn - e.hp + 1e-9 >= e.maxHp * BOSS_PAT.charge.block) {
    const cancelled = b.tele.length;
    b.tele = []; b.rep = null; b.acc = 0;
    b.stun = t + BOSS_PAT.charge.blockStun;
    ctx.l2.move(b.l2,e.x,e.z + Math.sign(e.z - ctx.st.squad.z || 1)*BOSS_PAT.charge.push);
    ctx.cue({kind:'bossStagger', until:b.stun, cancelled, reason:'charge-block'});
    return;
  }
  if(charge?.goAt!==undefined&&t+1e-9>=charge.goAt)return; // only warning damage blocks the committed dash
  if (!d.stagger || t + 1e-9 < b.stun) return;
  if (d.stagger.contactOnly && !atClash(ctx, d, b, e)) { b.acc = 0; return; }
  b.acc += amount;
  if (b.acc + 1e-9 < d.stagger.damage) return;
  b.acc = 0; b.stun = t + d.stagger.time;
  const cancelled = b.tele.length; b.tele = []; b.rep = null;
  if (d.stagger.push) ctx.l2.move(b.l2, e.x, e.z + Math.sign(e.z - ctx.st.squad.z || 1) * d.stagger.push);
  ctx.cue({ kind: 'bossStagger', until: b.stun, cancelled });
}
/** Pattern interval divisor: the current phase's enrage rate x the boss.rate modifiers (multiply). */
export function bossRate(ctx, b) {
  const d = liveBossDef(ctx,b), ph = b.phase > 0 ? d.phases[b.phase - 1] : null;
  return finiteProduct([ph?.rate ?? 1, ...ctx.at('boss.rate').map(c => c.v)], 100);
}
/** A telegraph is a promise (§6.10): it starts only when its ability will be ready at the judge time (slot cooldown and
 *  the pending telegraphs of the same ability at the current attack speed), so it never resolves as a cooldown refusal.
 *  Not startable now = the pattern stays due and retries next tick. Summons activate nothing. */
function canStart(ctx, b, e, i) {
  const p = liveBossDef(ctx,b).patterns[i], ab = b.slots[p.role];
  if (ab === undefined) return false;
  if ((p.kind ?? 'strike') === 'summon') return true;
  const a = ctx.content.l2.require('l2ability', ab).data, slot = ctx.l2.slots(b.l2).find(s => s.ability === ab);
  const per = Math.max(a.period.value / Math.max(e.attackSpeed, 1e-9), DT);
  let ready = slot ? slot.next : Infinity;
  for (const x of b.tele) if (x.ability === ab) ready = Math.max(ready, x.at + per);
  return ready <= ctx.st.clock.t + warningOf(p,a) + (p.kind==='charge'?BOSS_PAT.charge.dash:0) + 1e-9;
}
/** A charge's escorts belong to the warning, not to its hit or resolution.
 *  R4 spawns them once using the same registered foe path as ordinary waves.
 *  A block cancels the dash, never rolls back these already-live bodies. */
function chargeEscort(ctx,b,e,p) {
  const q=BOSS_CHARGE_ESCORT,n=p.escortCount??BOSS_PAT.charge.n;
  // All production charge definitions have the common runner registered.
  // A synthetic catalog without that optional production foe has no escort.
  if(!ctx.content.battle.get('bfoe',q.foe))return;
  for(let i=0;i<n;i++){
    const x=clampX(e.x-q.halfX+2*q.halfX*(i+0.5)/n+(rand(ctx.st.rng.ai)-0.5)*q.jitter);
    const z=e.z-q.zNear-rand(ctx.st.rng.ai)*q.zSpread;
    spawnFoe(ctx,q.foe,x,z,b.escortHp===undefined?{}:{hp:b.escortHp});
  }
  ctx.cue({kind:'bossEscort',n,foe:q.foe});
}
/** Telegraph start: point = squad position now, origin = boss position now (the boss holds still while any telegraph is
 *  pending, so a line/cone judged from the source position matches the drawn origin). */
function startTele(ctx, b, e, i) {
  if (!canStart(ctx, b, e, i)) return false;
  const d = liveBossDef(ctx,b), p = d.patterns[i], ab = b.slots[p.role];
  const sq = ctx.st.squad, t = ctx.st.clock.t, kind = p.kind ?? 'strike';
  const a = ctx.content.l2.require('l2ability', ab).data;
  const dx = sq.x - e.x, dz = sq.z - e.z, l = Math.hypot(dx, dz) || 1;
  const delay = kind !== 'summon' && a.delivery.kind === 'area' ? a.delivery.delay.value : 0;
  const warn=warningOf(p,a),goAt=t+warn,at=goAt+(kind==='charge'?BOSS_PAT.charge.dash:0);
  const origin={x:sq.x,z:sq.z,ox:e.x,oz:e.z};
  const extent=bossExtent(p,a,{...origin,...(kind==='charge'?{goAt}:{})});
  const len=extent?.length??a.shape.length?.value;
  const end=kind==='charge'?{goAt,dashX:clampX(d.move?.approach?sq.x:e.x+dx/l*len),
    dashZ:d.move?.approach?Math.max(bossReach(ctx,d,b),e.z+dz/l*len):e.z+dz/l*len}:{};
  b.tele.push({ pat: i, role: p.role, kind, ability: ab, ...(extent!==undefined?{extent}:{}), ...(kind === 'charge' ? {hpAtWarn:e.hp,...end} : {}), ...origin, dx: dx / l, dz: dz / l, at, judgeAt: at + delay });
  if(kind==='charge')chargeEscort(ctx,b,e,p);
  return true;
}
/** R4: HP-threshold phase (one way; healing never reverts) applies S2 -> S8 -> S1 in one tick; then movement (only while
 *  no telegraph is pending), repeats and pattern starts. Without `gap` every due pattern starts (E04 behaviour); with
 *  `gap` one due pattern per start is drawn from the ai stream by weight and the next start waits `gap`. */
export function bossUpdate(ctx) {
  const b = ctx.st.foes.boss;
  if (!b || b.down) return;
  const e = ctx.l2.body(b.l2,true);
  if (!e || !e.alive) return;
  const d = liveBossDef(ctx,b), t = ctx.st.clock.t;
  while (b.phase < d.phases.length && e.hp / e.maxHp < d.phases[b.phase].below) {
    const oldSlots = b.slots;
    if (d.king) while (b.phase+1 < d.phases.length && e.hp/e.maxHp < d.phases[b.phase+1].below) b.phase++;
    const ph = d.phases[b.phase++];
    const roleOf = new Map([...Object.entries(b.slots).map(([r, a]) => [a, r]), ...ph.slots.map(s => [s.ability, s.role])]);
    const current = Object.values(b.slots);
    const next = ph.slots.map(s => { const old = b.slots[s.role]; return old !== undefined && old !== s.ability ? { ability: s.ability, auto: s.auto, from: old } : { ability: s.ability, auto: s.auto }; });
    admitSwap(a => roleOf.get(a), current, next);
    ctx.l2.setAbilities(b.l2, { abilities: next, reactions: [] }); // S2
    ctx.l2.setDefense(b.l2, ph.defense); // S8
    ctx.l2.setShape(b.l2, shapeOfBody(d.halfX, ph.depth, 4, ph.bodyParts)); // S1
    b.slots = Object.fromEntries(ph.slots.map(s => [s.role, s.ability]));
    // A telegraph shows the judgement shape of the ability captured at its start (§6.10): one whose ability the phase
    // removed is cancelled; the others keep their point and resolve. A repeat whose role lost its slot stops.
    const live = new Set(Object.values(b.slots)), cancelled = b.tele.filter(x => !live.has(x.ability));
    b.tele = b.tele.filter(x => live.has(x.ability));
    if (b.rep && b.slots[d.patterns[b.rep.pat].role] === undefined) b.rep = null;
    if (d.king) {
      const P=BUILD.bossPat;
      b.calmUntil=t+P.calm;
      b.fresh=Object.keys(b.slots).filter(role=>oldSlots[role]===undefined&&d.king.includes(role));
      for (const role of b.fresh) b.pats[d.patterns.findIndex(p=>p.role===role)]=b.calmUntil+P.first;
      if (b.fresh.some(role=>role==='volley'||role==='line')) b.holdSlamUntil=b.calmUntil+P.first+1.2;
    }
    ctx.cue({ kind: 'bossPhase', phase: b.phase, cancelled: cancelled.length });
  }
  if (t + 1e-9 < b.stun) return; // staggered: no movement, no pattern start (due patterns start when it ends)
  const dash=b.tele.find(x=>x.kind==='charge'&&x.goAt!==undefined&&t+1e-9>=x.goAt);
  if(dash){
    const k=Math.max(0,Math.min(1,(t-dash.goAt)/BOSS_PAT.charge.dash));
    ctx.l2.move(b.l2,dash.ox+(dash.dashX-dash.ox)*k,dash.oz+(dash.dashZ-dash.oz)*k);
    if(t-DT+1e-9<dash.goAt)ctx.cue({kind:'bossCharge',at:dash.at});
    return; // no contact or other pattern starts before the dash's own judgement
  }
  if (d.move && !b.tele.length && !b.rep && e.canMove !== false) {
    const sq = ctx.st.squad, phase = bossPhase(d, b), rate = phase?.moveRate ?? 1;
    const mul = d.move.approach ? e.moveSpeed / d.move.approach : 1;
    const step = Math.min(Math.abs(sq.x - e.x), d.move.speed * mul * DT);
    const z = d.move.approach ? Math.max(bossReach(ctx, d, b), e.z - e.moveSpeed * rate * DT) : e.z;
    if (step > 0 || z !== e.z) ctx.l2.move(b.l2, clampX(e.x + Math.sign(sq.x - e.x) * step), z);
  }
  const ee = ctx.l2.body(b.l2,true);
  if (atClash(ctx, d, b, ee)) {
    // Like legacy clash: stop launching ranged patterns once the boss has reached the squad.
    b.tele = []; b.rep = null;
    const ability = b.slots[d.clash], slot = ctx.l2.slots(b.l2).find(s => s.ability === ability);
    if (ee.canAttack && slot && slot.next <= t + 1e-9) return { src: b.l2, ability, owner: 'boss', id: b.id };
    return;
  }
  if (d.stagger?.contactOnly) b.acc = 0;
  // A charge moves the boss when it resolves, so it starts alone and nothing starts while it is pending.
  const charging = () => b.tele.some(x => x.kind === 'charge');
  if (b.rep && t + 1e-9 >= b.rep.next && !charging()) {
    if (startTele(ctx, b, ee, b.rep.pat) && --b.rep.left > 0) b.rep.next = t + d.patterns[b.rep.pat].repeat.gap; else b.rep = null;
  }
  if (d.king && t+1e-9 < b.calmUntil) return;
  const due = d.patterns.map((p, i) => i).filter(i => b.slots[d.patterns[i].role] !== undefined && t + 1e-9 >= b.pats[i] &&
    (!d.king || ((!b.fresh.length || b.fresh.includes(d.patterns[i].role)) && (d.patterns[i].role!=='slam'||t+1e-9>=b.holdSlamUntil))));
  if (!due.length || charging() || b.rep) return;
  const rate = bossRate(ctx, b);
  const start = i => {
    const p = d.patterns[i];
    if (b.rep || charging() || (p.kind === 'charge' && b.tele.length) || !startTele(ctx, b, ee, i)) return;
    if(d.king) b.fresh=b.fresh.filter(role=>role!==p.role);
    b.pats[i] = t + Math.max(p.every / rate, p.minEvery??0);
    if (p.repeat) b.rep = { pat: i, left: p.repeat.count - 1, next: t + p.repeat.gap };
  };
  if (d.gap === undefined) { for (const i of due) start(i); return; }
  if (t + 1e-9 < b.gapT) return;
  // A data-declared exclusive window prevents starvation. No per-role
  // scheduler branch or additional saved flag; base weighted draw unchanged.
  const reserved=due.find(i=>d.patterns[i].reserveWindow);
  if(reserved!==undefined){
    if(b.tele.length||!canStart(ctx,b,ee,reserved))return;
    start(reserved);b.gapT=t+d.gap;return;
  }
  // One start per gap: a weighted draw (ai stream) among the due patterns that can start now (charge: only alone).
  const ok = due.filter(i => canStart(ctx, b, ee, i) && !(d.patterns[i].kind === 'charge' && b.tele.length));
  if (!ok.length) return;
  const total = ok.reduce((sum, i) => sum + (d.patterns[i].weight ?? 1), 0);
  let r = rand(ctx.st.rng.ai) * total, pick = ok[ok.length - 1];
  for (const i of ok) { r -= d.patterns[i].weight ?? 1; if (r < 0) { pick = i; break; } }
  start(pick);
  b.gapT = t + d.gap;
}
/** R8: resolve telegraphs due this tick while the caster is alive. strike: the slot ability at the fixed point (shape
 *  from the fixed origin); charge: the same, then the boss moves to the line end; summon: a spawn payload at the boss
 *  front (event path). Returns { results, payloads }. */
export function resolvePatterns(ctx) {
  const b = ctx.st.foes.boss, results = [], payloads = [];
  if (!b || !b.tele.length) return { results, payloads };
  const due = b.tele.filter(x => x.at <= ctx.st.clock.t + 1e-9);
  b.tele = b.tele.filter(x => !due.includes(x));
  const e = ctx.l2.body(b.l2);
  if (!e || !e.alive) return { results, payloads };
  const d = liveBossDef(ctx,b);
  for (const x of due) {
    const p = d.patterns[x.pat];
    if (x.kind === 'summon') {
      // A summon line leaves `gaps` distinct empty slots per row, drawn from the ai stream at resolution.
      const line = p.line, count = p.count ?? 1, skip = line ? Array.from({ length: line.rows ?? 1 }, () => {
        const free = Array.from({ length: count }, (_, i) => i), out = [];
        for (let g = 0; g < line.gaps; g++) out.push(free.splice(Math.floor(rand(ctx.st.rng.ai) * free.length), 1)[0]);
        return out.sort((a, c) => a - c);
      }) : null;
      payloads.push({ kind: 'spawn', epoch: ctx.st.clock.epoch, x: x.ox, z: x.oz - d.depth - 1, foe: p.foe, count, spread: p.spread ?? 1,
        ...(line ? { rows: line.rows ?? 1, dz: line.dz ?? 1, skip } : {}), role: 'boss:' + d.label, def: b.def, creditRole: 'boss:' + d.label });
      results.push({ pat: x.pat, ok: true });
      continue;
    }
    // The moving dash still judges the committed warning rectangle. R8
    // happens after the L2 step: restore the fixed origin only for this
    // synchronous activation, then restore the live landing position.
    const moving=x.kind==='charge'&&x.goAt!==undefined,live=moving?ctx.l2.body(b.l2):null;
    if(moving)ctx.l2.move(b.l2,x.ox,x.oz);
    const r = ctx.l2.activate(b.l2, x.ability, { x: x.x, z: x.z,...(x.extent!==undefined?{extent:x.extent}:{}) });
    if(moving)ctx.l2.move(b.l2,live.x,live.z);
    results.push({ ...r, pat: x.pat });
    if (x.kind === 'charge' && r.ok) {
      const len = x.extent?.length??ctx.content.l2.require('l2ability', x.ability).data.shape.length.value;
      // A successful activation is not a hit. Read the exact L2 target hit,
      // not squad loss (which can be reduced or absorbed) or another attack.
      const hit=ctx.l2.hasPendingHit(r.act,ctx.st.forces.body.l2);
      const end=x.oz+x.dz*len, reach=bossReach(ctx,d,b);
      const z=d.move?.approach?Math.max(reach+(hit?0:BOSS_PAT.charge.near),end):end;
      ctx.l2.move(b.l2,x.dashX??clampX(x.ox+x.dx*len),z);
      if(!hit)b.stun=Math.max(b.stun,ctx.st.clock.t+BOSS_PAT.charge.miss);
      ctx.cue({kind:'bossRam',hit,z,...(!hit?{until:b.stun}:{})});
    }
  }
  return { results, payloads };
}
