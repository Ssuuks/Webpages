import {radiusOf} from './squad.js';
import {isOpen} from './field.js';
import {SQUAD_DEPTH,ROAD} from './geometry.js';
// CD-E04 BP (minimal) — read-only projection: bodies (world sub-circles from L2 queries), telegraphs (the same ability
// data the resolution uses), projectiles, squad, hero button and tick cues (CD-E03 §6.12-9). Derived every call,
// never saved, never written back, no RNG. Formation tiers/shot looks/muzzle timing are E07 (§6.15-4/5).
const deepFreeze = v => { if (v && typeof v === 'object' && !Object.isFrozen(v)) { Object.freeze(v); for (const x of Object.values(v)) deepFreeze(x); } return v; };

// Only visible enemy floor fire; generic fixed effects keep their own presentation.
const floorFire = new Set(['l2ability:c-fire-trail', 'l2ability:c-fire-death']);
// Enemy point attacks and death pools have the same fixed L2 judgment coordinates.
const hostileAreas = new Set(['l2ability:c-spit','l2ability:c-cannon','l2ability:c-toxic-pool']);
const len = q => (q ? q.value : undefined);
/** A telegraph draws the judgement shape of the ability it will fire (same data the resolution reads, CD-E03 §6.10).
 *  Boss strike/charge: shape at the fixed point from the fixed origin (ox/oz). Summon: a marker only (no damage shape). */
export function telegraphShape(content, t) {
  const base = { source: t.source ?? 'boss', ...(t.role!==undefined?{role:t.role}:{}), kind: t.kind ?? 'strike', x: t.x, z: t.z, ox: t.ox, oz: t.oz, dx: t.dx, dz: t.dz, at: t.at, judgeAt: t.judgeAt ?? t.at,...(t.goAt!==undefined?{goAt:t.goAt}:{}) };
  if (!t.ability || t.kind === 'summon') return { ...base, shape: t.kind === 'summon' ? 'marker' : t.shape ?? 'marker', length: t.length };
  const sh = content.l2.require('l2ability', t.ability).data.shape;
  return { ...base, shape: sh.kind, radius: sh.radius?len(sh.radius)*(t.extentScale??1):undefined, length: len(sh.length), width: sh.width?len(sh.width)*(t.extentScale??1):undefined, angle: sh.angleDeg };
}
/** Foe movement telegraphs (charge line from its fixed start, leap landing point) and prop triggers (fixed point). */
function fieldTelegraphs(st, ctxDef) {
  const out = [];
  for (const f of st.foes.active) {
    const m = f.mv;
    if (!m) continue;
    const d = ctxDef(f.def);
    if (m.k === 'charge' && m.ph === 'warn') out.push({ source: 'foe', kind: 'charge', x: m.x, z: m.z, ox: m.x, oz: m.z, dx: m.dx, dz: m.dz, at: m.at, shape: 'line', length: d.move.length });
    else if (m.k === 'leap') out.push({ source: 'foe', kind: 'leap', x: m.x, z: m.z, ox: m.x, oz: m.z, at: m.at, ability: d.move.ability, shape: 'marker' });
  }
  for (const p of st.field.props) if (p.trig) out.push({ source: 'hazard', kind: 'trigger', x: p.trig.x, z: p.trig.z, ox: p.trig.x, oz: p.trig.z, at: p.trig.at, ability: ctxDef(p.def).trigger.ability });
  return out;
}
export function buildView(st, l2, content, start) {
  const bodies = [], byId=new Map();
  const b = st.foes.boss, moving=new Set(st.foes.active.map(f=>f.l2));
  const def = id => content.battle.require(id.slice(0, id.indexOf(':')), id).data;
  const activeContact=new Set(st.field.props.filter(p=>!p.bit&&!p.trig&&def(p.def).contact&&!isOpen(def(p.def),st.clock.t)).map(p=>p.l2));
  if(b)moving.add(b.l2);
  // Every live/dead entity is queried once. Only moving foes and the boss
  // need effective speed; projectile attribution reuses the same snapshot.
  for (const id of l2.ids()) {
    const e = l2.body(id,moving.has(id)), reg = st.registry[id];
    byId.set(id,e);
    if (!e.alive || (!e.hittable&&!activeContact.has(id))) continue;
    const parts=(e.shapes??e.circles??[{x:0,z:0,r:e.r}]).map(c=>({...c,x:e.x+c.x,z:e.z+c.z}));
    bodies.push({id,role:reg?reg.role:null,team:e.team,hp:e.hp,maxHp:e.maxHp,
      ...(e.shapes?{shapes:parts}:{circles:parts}),...(!e.hittable?{contactOnly:true}:{})});
  }
  const be=b&&byId.get(b.l2);
  const sq = st.squad, hero = st.forces.hero;
  const kb={};
  let kills=0;
  for(const [role,defs] of Object.entries(st.stats.kills)){
    let n=0;
    for(const [id,count] of Object.entries(defs))if(id.startsWith('bfoe:'))n+=count;
    if(n>0)kb[role]=n;
    kills+=n;
  }
  return deepFreeze({
    phase: st.clock.phase, tick: st.clock.tick, t: st.clock.t, n: sq.n, peak: sq.peak,
    endT: st.clock.endT, cause: st.clock.cause,
    squad: { x:sq.x,z:sq.z,vx:sq.vx,pool:sq.pool,radius:radiusOf(sq.n),
      shots:st.forces.body?.tier??0, weapon:st.forces.body?.weapon??null,
      specials:sq.sp.map(x=>({...x})) },
    field: { row:st.field.row, props:st.field.props.flatMap(p=>{
      const e=byId.get(p.l2);
      return e?.alive&&!p.bit?[{id:p.id,def:p.def,x:e.x,z:e.z,hp:e.hp,maxHp:e.maxHp,
        halfX:def(p.def).halfX,rewardKey:p.rewardKey,open:!e.hittable}]:[];
    }) },
    foes:st.foes.active.flatMap(f=>{
      const e=byId.get(f.l2);
      return e?.alive?[{id:f.id,def:f.def,x:e.x,z:e.z,hp:e.hp,maxHp:e.maxHp,r:e.r,speed:e.moveSpeed}]:[];
    }),
    activity:{...st.stats.activity,spPk:{...st.stats.activity.spPk},down:{...st.stats.activity.down},spawned:start,
      kb},
    losses:Object.fromEntries(Object.entries(sq.ledger.byCause).map(([k,x])=>[k,x.lost])),
    kills,
    ledger:{lost:sq.ledger.lost,healed:sq.ledger.healed,gained:sq.ledger.gained},
    rewards:(st.stats.rewards??[]).map(x=>({...x})),
    bodies,
    contactAreas: [...st.field.zones.map(z=>({kind:'zone',x0:z.x0,x1:z.x1,z0:z.z0,z1:z.z1})),
      ...(be?.alive&&def(b.def).clash!==undefined?[{kind:'clash',x0:-ROAD,x1:ROAD,z0:sq.z+SQUAD_DEPTH*radiusOf(sq.n)+(def(b.def).phases[b.phase-1]?.depth??def(b.def).depth)*0.6,z1:sq.z+SQUAD_DEPTH*radiusOf(sq.n)+(def(b.def).phases[b.phase-1]?.depth??def(b.def).depth)*0.6}]:[])],
    telegraphs: [...(b ? b.tele.map(t => telegraphShape(content, t)) : []), ...fieldTelegraphs(st, def).map(t => telegraphShape(content, t)),
      ...l2.fixedAreas(floorFire).map(t => telegraphShape(content, {...t, source:'hazard', kind:'floorFire'})),
      ...l2.fixedAreas(hostileAreas).map(t => telegraphShape(content, {...t, source:'foe', kind:'strike'}))],
    facilities: st.raidFac.list.map((f, index) => ({ index, def: f.def, x: f.x, z: f.z, state: f.state, dur: f.dur, durMax:f.durMax,level:f.lv,contribution:{damage:f.c.damage,absorbed:f.c.absorbed,returned:f.c.healed,activations:f.c.acts} })),
    gates: st.field.gates.map(g => ({ id: g.id, row: g.row, cell: g.cell, value: g.v })),
    // Thief drain per add cell ('row:cell' -> drained amount; the cell applies floor(value - drained)).
    drain: { ...st.field.drain },
    boss: be ? {depth:def(b.def).phases[b.phase-1]?.depth??def(b.def).depth,def:b.def,id:b.id,x:be.x,z:be.z,hp:be.hp,maxHp:be.maxHp,speed:be.moveSpeed,down:b.down, phase:b.phase, staggerUntil:b.stun > st.clock.t ? b.stun : null } : null,
    projectiles:l2.projectiles().map(p=>{
      const src=st.registry[p.src]??st.tombstones[p.src];
      const team=byId.get(p.src)?.team??(['foe','boss','prop','zone'].includes(src?.kind)?'enemy':'ally');
      return {id:p.id,act:p.act,x:p.x,z:p.z,dx:p.dx,dz:p.dz,team,ability:p.ab,source:src?.kind??null};
    }),
    hero: hero ? {def:hero.def,charge:hero.charge,cd:hero.cd,act:hero.act,uses:hero.uses} : null,
    offer: st.mode.offer ? { id: st.mode.offer.id, choices: st.mode.offer.choices.length } : null,
  });
}
export const freezeCues = cues => deepFreeze(cues.map(c => ({ ...c })));
