// 전투 상태를 화면이 읽는 모양으로 바꾼다(읽기 전용, 저장하지 않음).
import {activeSweepZones,beatAt} from './foes.js';
import {duelView,rhythmView,rhythmLines} from './boss-duel.js';
import { activeTroopPromotion, growthFacts } from './growth.js';
import {DT} from '../kernel/contracts.js';
import {EDGE} from './geometry.js';

import {radiusOf} from './squad.js';
import {chargeInterruptNeed} from './foes.js';
// CD-E04 BP (minimal) — read-only projection: bodies (world sub-circles from L2 queries), telegraphs (the same ability
// data the resolution uses), projectiles, squad, hero button and tick cues (CD-E03 §6.12-9). Derived every call,
// never saved, never written back, no RNG. Formation tiers/shot looks/muzzle timing are E07 (§6.15-4/5).
// Same result as freezing every own enumerable value recursively (Object.values), without the per-node array
// allocation: arrays walk indices, other objects their Object.keys. Already-frozen shared nodes are not re-walked.
const deepFreeze = v => {
  if (v === null || typeof v !== 'object' || Object.isFrozen(v)) return v;
  Object.freeze(v);
  if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) { const x = v[i]; if (x !== null && typeof x === 'object') deepFreeze(x); } }
  else { const ks = Object.keys(v); for (let i = 0; i < ks.length; i++) { const x = v[ks[i]]; if (x !== null && typeof x === 'object') deepFreeze(x); } }
  return v;
};

/** A marching body (bfoe.beat): no speed while it halts, and its strides so far, so the screen stops the feet on the same clock. */
const marchView = (beat, e, t) => {
  if (!beat) return null;
  if (e.moveSpeed <= 0 || e.canMove === false) return { speed: 0, march: { stride: 0, halt: true } };
  const march = beatAt(beat, t + DT); // the next tick moves on its own clock value; speed is what it will do
  return { ...(march.halt ? { speed: 0 } : {}), march };
};
const len = q => (q ? q.value : undefined);
const TOXIC_POOL = 'l2ability:c-toxic-pool';
const TOXIC_ABILITIES = new Set([TOXIC_POOL]);
const ENEMY_FIRE_ABILITIES = ['fire-trail','fire-death'].map(kind=>({kind,ability:'l2ability:c-'+kind,keys:new Set(['l2ability:c-'+kind])}));
const FLAME_ABILITIES = new Set(['l2ability:ally-special-flame','l2ability:ally-special-flame-lv2','l2ability:ally-special-flame-lv3']);
/** A telegraph draws the judgement shape of the ability it will fire (same data the resolution reads, CD-E03 §6.10).
 *  Boss strike/charge: shape at the fixed point from the fixed origin (ox/oz). Summon: a marker only (no damage shape). */
export function telegraphShape(content, t) {
  const base = { source: t.source ?? 'boss', ...(Number.isInteger(t.pat) ? { pat: t.pat } : {}), kind: t.kind ?? 'strike', x: t.x, z: t.z, ox: t.ox, oz: t.oz, dx: t.dx, dz: t.dz, at: t.at, judgeAt: t.judgeAt ?? t.at, ...(t.hideAt ? { hideAt: t.hideAt } : {}), ...(t.quick ? { quick: true } : {}) };
  if (!t.ability || t.kind === 'summon') return { ...base, shape: t.kind === 'summon' ? 'marker' : t.shape ?? 'marker', length: t.length };
  const sh = content.l2.require('l2ability', t.ability).data.shape;
  return { ...base, shape: sh.kind, radius: len(sh.radius), length: len(sh.length), width: len(sh.width), angle: sh.angleDeg };
}
/** Foe movement telegraphs (charge line from its fixed start, leap landing point) and prop triggers (fixed point). */
function fieldTelegraphs(st, ctxDef) {
  const out = [];
  for (const f of st.foes.active) {
    const m = f.mv;
    if (!m) continue;
    const d = ctxDef(f.def);
    if (m.k === 'charge' && m.ph === 'warn') out.push({ source: 'foe', kind: 'charge', x: m.x, z: m.z, ox: m.x, oz: m.z, dx: m.dx, dz: m.dz, at: m.at, shape: 'line', length: d.move.length });
    else if (m.k === 'leap' || (m.k === 'burrow' && Number.isFinite(m.z))) out.push({ source: 'foe', kind: m.k, x: m.x, z: m.z, ox: m.x, oz: m.z, at: m.at, ability: d.move.ability, shape: 'marker' });
  }
  for (const p of st.field.props) if (p.trig) out.push({ source: 'hazard', kind: 'trigger', x: p.trig.x, z: p.trig.z, ox: p.trig.x, oz: p.trig.z, at: p.trig.at, ability: ctxDef(p.def).trigger.ability });
  return out;
}
// growthPace: false without V3, else the mode's growth pace (growth.js GROWTH_PACE).
export function buildView(st, l2, content, start, recoveryRate = 0, kitForView, star3Troops, encounterHpScale=1, growthPace=false, troopPromotion=false, crowd=null, skillGain=0, resolvedContributions, autoHealPulseRate=0, gatePreviews=[], mode) {
  const promotion=activeTroopPromotion(st.growth,st.clock.tick);
  const bodies = [], byId=new Map();
  const b = st.foes.boss, moving=new Set(st.foes.active.map(f=>f.l2));
  if(b)moving.add(b.l2);
  // Every live/dead entity is queried once. Only moving foes and the boss
  // need effective speed; projectile attribution reuses the same snapshot.
  for (const id of l2.ids()) {
    const e = l2.body(id,moving.has(id)), reg = st.registry[id];
    byId.set(id,e);
    if (!e.alive || !e.hittable) continue;
    const circles = e.circles ? e.circles.map(c => ({ x: e.x + c.x, z: e.z + c.z, r: c.r })) : [{ x: e.x, z: e.z, r: e.r }];
    bodies.push({ id, role: reg ? reg.role : null, team: e.team, hp: e.hp, maxHp: e.maxHp, circles });
  }
  const be=b&&byId.get(b.l2), def = id => content.battle.require(id.slice(0, id.indexOf(':')), id).data;
  const sq = st.squad, hero = st.forces.hero;
  const heroBasic = hero && (kitForView ? kitForView(hero.def) : def(hero.def)).basic;
  const rate=heroBasic&&l2.attackRate?.(hero.l2,heroBasic.ability);
  const basicAbility=rate&&content.l2.require('l2ability',heroBasic.ability).data;
  const basicDps=rate&&basicAbility.filter==='hostile' ? rate.attack * basicAbility.coefficient * basicAbility.volley.count * basicAbility.burst.count * (basicAbility.delivery.kind==='area'?basicAbility.delivery.pulses:1) / rate.period : undefined;
  const kb={};
  let kills=0;
  for(const [role,defs] of Object.entries(st.stats.kills)){
    let n=0;
    for(const [id,count] of Object.entries(defs))if(id.startsWith('bfoe:'))n+=count;
    if(n>0)kb[role]=n;
    kills+=n;
  }
  const flameZones=l2.fixedCircleAreas?.(FLAME_ABILITIES)??[];
  const toxicAreas=l2.fixedCircleAreas?.(TOXIC_ABILITIES)??[];
  const toxicZones=toxicAreas.length?toxicAreas.map(a=>({...a,warning:len(content.l2.require('l2ability',TOXIC_POOL).data.delivery.delay)})):[];
  // Enemy fire uses the existing fixed pulse queue, never the allied bottle zones.
  const enemyFireZones=ENEMY_FIRE_ABILITIES.flatMap(({kind,ability,keys})=>{
    const areas=l2.fixedCircleAreas?.(keys)??[];
    return areas.map(a=>({...a,kind,warning:len(content.l2.require('l2ability',ability).data.delivery.delay)}));
  });
  return deepFreeze({
    ...(b?.sweep?{bossCorrosion:activeSweepZones(b,st.clock.t).map(z=>({...z}))}:{}),
    ...(growthPace ? {growth:growthFacts(st.growth,sq,hero?.def,growthPace,crowd)} : {}),
    ...(troopPromotion?{troopPromotion:true}:{}),
    phase: st.clock.phase, tick: st.clock.tick, t: st.clock.t, n: sq.n, peak: sq.peak,
    endT: st.clock.endT, cause: st.clock.cause, ...(st.mode.breach===undefined?{}:{breach:st.mode.breach}),
    squad: { x:sq.x,z:sq.z,vx:sq.vx,pool:sq.pool,recoveryRate,autoRecoveryRate:Math.min(sq.pool,recoveryRate+autoHealPulseRate),radius:radiusOf(sq.n),
      shots:st.forces.body?.tier??0, weapon:st.forces.body?.weapon??null,
      weaponRank:st.mods.find(m=>m.mod==='bmod:campaign-crate-rank'&&m.owner==='cmd'&&m.src==='campaign:crate-rank')?.lv??0,
      specials:sq.sp.map(x=>({...x})) },
    field: { row:st.field.row, props:st.field.props.flatMap(p=>{
      const e=byId.get(p.l2), move=def(p.def).move;
      return e?.alive&&!p.bit?[{id:p.id,def:p.def,x:e.x,z:e.z,hp:e.hp,maxHp:e.maxHp,
        halfX:p.halfX??def(p.def).halfX,rewardKey:p.rewardKey,open:!e.hittable,
        ...(move?.kind==='sway'?{sway:{xa:Math.max(-EDGE,p.x0-move.amp),xb:Math.min(EDGE,p.x0+move.amp)}}:{})}]:[];
    }) },
    foes:st.foes.active.flatMap(f=>{
      const e=byId.get(f.l2);
      // A visual flight uses the authoritative stationary departure and committed landing.
      // Nothing writes these derived presentation facts back into the battle/checkpoint.
      const leap=f.mv?.k==='leap' ? {body:f.l2,at:f.mv.at,duration:Math.min(.35,def(f.def).move.warn*.5),x:Math.max(-EDGE,Math.min(EDGE,f.mv.x)),z:f.mv.z} : null;
      return e?.alive?[{id:f.id,def:f.def,x:e.x,z:e.z,hp:e.hp,maxHp:e.maxHp,r:e.r,speed:e.moveSpeed,...marchView(def(f.def).beat,e,st.clock.t),...(f.mv?.k==='burrow'?{burrowed:true}:{}),...(leap?{leap}:{})}]:[];
    }),
    activity:{...st.stats.activity,spPk:{...st.stats.activity.spPk},down:{...st.stats.activity.down},spawned:start,
      kb},
    losses:Object.fromEntries(Object.entries(sq.ledger.byCause).map(([k,x])=>[k,x.lost])),
    kills,
    ledger:{lost:sq.ledger.lost,healed:sq.ledger.healed,gained:sq.ledger.gained},
    rewards:(st.stats.rewards??[]).map(x=>({...x})),
    bodies,
    timedMods: ['run','arena','offer'].includes(st.clock.phase) ? [...st.mods.filter(m=>m.left!==null&&m.left>0).map(m=>({mod:m.mod,owner:m.owner,src:m.src,lv:m.lv,left:m.left,uses:m.uses,
      effects:def(m.mod).effects.map(e=>{
        const actual=resolvedContributions?.(e.kind).find(c=>c.inst===m&&c.e===e)?.v ?? e.value?.[m.lv-1];
        return {kind:e.kind,src:e.src?[...e.src]:[],targetIds:e.targetIds?[...e.targetIds]:[],
          ...(Number.isFinite(actual)?{value:actual}:{}),...(e.of?{of:e.of}:{}),
          ...(e.causes?.length?{causes:[...e.causes]}:{})};
      })})),
      ...(promotion?[{mod:'troop-promotion',owner:'growth',src:'body',left:(st.growth.promotion.untilTick-st.clock.tick)*DT,
        promotion, effects:[{kind:'attack.mul',src:['body'],targetIds:[]}]}]:[])] : [],
    telegraphs: [...(b ? [...b.tele,...rhythmLines(st,b,def(b.def))].map(t => telegraphShape(content, t)) : []), ...fieldTelegraphs(st, def).map(t => telegraphShape(content, t))],
    facilities: st.raidFac.list.map((f, index) => ({ index, def: f.def, x: f.x, z: f.z, state: f.state, dur: f.dur, durMax:f.durMax,level:f.lv,...(f.state==='BROKEN'&&def(f.def).behavior?.rebuild!==undefined?{rebuilt:Math.max(0,Math.min(1,1-(f.next-st.clock.t)/def(f.def).behavior.rebuild))}:{}),contribution:{damage:f.c.damage,absorbed:f.c.absorbed,returned:f.c.healed,activations:f.c.acts} })),
    gates: st.field.gates.map(g => ({ id: g.id, row: g.row, cell: g.cell, value: g.v })),
    gatePreviews,
    // Thief drain per add cell ('row:cell' -> drained amount; the cell applies floor(value - drained)).
    drain: { ...st.field.drain },
    boss: be ? {depth:def(b.def).phases[b.phase-1]?.depth??def(b.def).depth,def:b.def,id:b.id,x:be.x,z:be.z,hp:be.hp,maxHp:be.maxHp,speed:be.moveSpeed,down:b.down, phase:b.phase, patternRoles:def(b.def).patterns.map(p=>p.role),
      chargeInterrupt:!b.down&&def(b.def).stagger?.contactOnly&&b.tele.some(x=>x.kind==='charge')?{damage:b.acc,need:chargeInterruptNeed(def(b.def),star3Troops,encounterHpScale,mode)}:null, staggerUntil:b.stun > st.clock.t ? b.stun : null, ...(b.duel || b.rhythm?.at !== undefined ? { look: def(b.def).look ?? null, duel: {
        ...(b.duel ? duelView(st, l2, def, b, mode, content) : {air:null,swing:null,push:null,act:null}),
        ...rhythmView(st,b,def(b.def)) } } : {}) } : null,
    ...(flameZones.length ? { flameZones } : {}),
    ...(toxicZones.length ? { toxicZones } : {}),
    ...(enemyFireZones.length ? { enemyFireZones } : {}),
    spitFlights:l2.pendingFixedImpacts('l2ability:c-spit').map(p=>({
      ...p, radius:len(content.l2.require('l2ability','l2ability:c-spit').data.shape.radius),
      sourceId:(st.registry[p.src]??st.tombstones[p.src])?.id??null,
    })),
    cannonFlights:l2.pendingFixedImpacts('l2ability:c-cannon').map(p=>({
      ...p, radius:len(content.l2.require('l2ability','l2ability:c-cannon').data.shape.radius),
      sourceId:(st.registry[p.src]??st.tombstones[p.src])?.id??null,
    })),
    projectiles:l2.projectiles().map(p=>{
      const src=st.registry[p.src]??st.tombstones[p.src];
      const team=byId.get(p.src)?.team??(['foe','boss','prop','zone'].includes(src?.kind)?'enemy':'ally');
      // Presentation identity only: match the actual firing object's roster slot, not a guessed projectile owner.
      const sourceOrder=src?.kind==='special'?st.forces.sources.find(s=>s.id===src.id)?.order:null;
      return {id:p.id,act:p.act,x:p.x,z:p.z,dx:p.dx,dz:p.dz,team,ability:p.ab,source:src?.kind??null,
        sourceId:src?.id??null,sourceDef:src?.def??null,sourceOrder:sourceOrder??null,
        ...(src?.kind==='hero' && p.ab===heroBasic?.ability && heroBasic.visualKey ? {visualKey:heroBasic.visualKey} : {})};
    }),
    hero: hero ? {def:hero.def,charge:hero.charge,cd:hero.cd,act:hero.act,uses:hero.uses,...(Number.isFinite(basicDps)?{basicDps}:{}),...(skillGain>0?{skillGain}:{}),
      x:byId.get(hero.l2).x,z:byId.get(hero.l2).z} : null,
    // The equipped support kits are non-targetable passive companions; their
    // draw placement is not an engine position or a new attack source.
    supports: st.forces.supports.map(k=>({id:k.id,def:k.def})),
    offer: st.mode.offer ? { id: st.mode.offer.id, choices: st.mode.offer.choices.length } : null,
  });
}
/** 이번 틱의 연출 신호를 복사해 바꿀 수 없게 얼린다. */
export const freezeCues = cues => deepFreeze(cues.map(c => ({ ...c })));
