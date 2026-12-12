// CD-E04 BP (minimal) — read-only projection: bodies (world sub-circles from L2 queries), telegraphs (the same ability
// data the resolution uses), projectiles, squad, hero button and tick cues (CD-E03 §6.12-9). Derived every call,
// never saved, never written back, no RNG. Formation tiers/shot looks/muzzle timing are E07 (§6.15-4/5).
const deepFreeze = v => { if (v && typeof v === 'object' && !Object.isFrozen(v)) { Object.freeze(v); for (const x of Object.values(v)) deepFreeze(x); } return v; };

export function telegraphShape(content, t) {
  const a = content.l2.require('l2ability', t.ability).data, sh = a.shape;
  const len = q => (q ? q.value : undefined);
  return { shape: sh.kind, x: t.x, z: t.z, dx: t.dx, dz: t.dz, at: t.at, radius: len(sh.radius), length: len(sh.length), width: len(sh.width), angle: sh.angleDeg };
}
export function buildView(st, l2, content) {
  const bodies = [];
  for (const id of l2.ids()) {
    const e = l2.entity(id), reg = st.registry[id];
    if (!e.hittable) continue;
    const circles = e.circles ? e.circles.map(c => ({ x: e.x + c.x, z: e.z + c.z, r: c.r })) : [{ x: e.x, z: e.z, r: e.r }];
    bodies.push({ id, role: reg ? reg.role : null, team: e.team, hp: e.hp, maxHp: e.maxHp, circles });
  }
  const b = st.foes.boss;
  const sq = st.squad, hero = st.forces.hero;
  return deepFreeze({
    phase: st.clock.phase, tick: st.clock.tick, t: st.clock.t, n: sq.n, peak: sq.peak,
    squad: { x: sq.x, z: sq.z, shots: st.forces.body ? st.forces.body.tier : null },
    bodies,
    telegraphs: b ? b.tele.map(t => telegraphShape(content, t)) : [],
    projectiles: l2.projectiles().map(p => ({ id: p.id, act: p.act, x: p.x, z: p.z, dx: p.dx, dz: p.dz })),
    hero: hero ? { charge: hero.charge, cd: hero.cd } : null,
    offer: st.mode.offer ? { id: st.mode.offer.id, choices: st.mode.offer.choices.length } : null,
  });
}
export const freezeCues = cues => deepFreeze(cues.map(c => ({ ...c })));
