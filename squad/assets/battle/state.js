// B01 serializable battle envelope. Mode/kit initialization still delegated in legacy shell.
export function createBattleState(lv, opt, start, createHero) {
  const s = {
    L: lv.L, rs: lv.seed >>> 0, tick: 0, t: 0,
    phase: 'run', endT: 0, cause: '',
    speed: lv.speed, arenaZ: lv.arenaZ, stopZ: lv.arenaZ + 6,
    fireLv: opt.fire ?? 0,
    params: lv.params,
    squad: {
      x: 0, vx: 0, z: 0, vz: lv.speed, n: start, peak: start, tier: 0, fireAcc: 0, volley: 0, lossAcc: 0, hurtT: -9, lastGain: 0,
      sp: [], pool: 0, healAcc: 0, recent: 0, lossFrac: 0,
    },
    rockets: [],
    hero: createHero(),
    rows: structuredClone(lv.rows),
    foes: structuredClone(lv.foes),
    props: structuredClone(lv.props),
    saws: structuredClone(lv.saws),
    marks: structuredClone(lv.marks || []),
    spits: [],
    bullets: [],
    boss: null,
    bossHp: lv.bossHp,
    bossRef: lv.arrive || lv.params.P,
    refFire: lv.fireE || 0,
    nextId: lv.nextId + 1,
    ev: [],
    stats: { kills: 0, killHp: 0, lost: 0, gained: 0, coins: 0, crates: 0, gates: 0, bossT: 0, spawned: start, healed: 0, spGot: 0, spLost: 0, heroUses: 0, healedAtArena: 0, spUp: 0, flips: 0, dmg: {}, kb: {}, lostBy: {}, death: null, spPk: {}, segs: [], cur: null, mutAt: [], luck: [0, 0, 0, 0], treasure: 0 },   // spPk·segs·cur·mutAt·luck·treasure: 플레이 기록 v2(39.10)   // dmg·kb·lostBy·death: 플레이 기록(32절 — 출처별 피해·처치, 무엇에 잃었나, 전멸한 곳). 해시에 안 든다
  };
  return s;
}
export function snapshot(s) {
  const o = JSON.parse(JSON.stringify(s));
  o.ev = [];
  return o;
}
export function addMen(q, count, max) { const before = q.n; q.n = Math.min(max, q.n + count); return q.n - before; }
export function removeMen(q, count) { const real = Math.min(q.n, count); q.n -= real; return real; }
export function markWiped(s, ports) {
  const q = s.squad;
  if (q.n > 0 || s.phase === 'lost') return false;
  q.n = 0;
  s.phase = 'lost';
  s.endT = 0;
  ports.clearBullets();
  if (!s.cause) s.cause = 'foe';
  ports.petEnd();
  ports.emit({ t: 'lose', cause: s.cause });
  return true;
}
// Owner-limited write views for extracted modules. Foreign facts are detached snapshots.
// Shared squad writes/events/IDs and cross-owner writes go through explicit commands.
const ownership = Object.freeze({
  B01: {root:['tick','t','phase','endT','cause','speed','arenaZ','stopZ','divs','lanes','pads','winds','rs','nextId','ev'], squad:['x','vx','z','vz','n','peak','boost','lossAcc','hurtT','lastGain','recent','lossFrac']},
  B02: {root:['bullets','ammo'], squad:['tier','fireAcc','volley']},
  B03: {root:['rows','props','saws','marks','zones','pools','rocks','mines'], squad:[]},
  B04: {root:['foes','boss','spits'], squad:[]},
  B05: {root:['hero','pet','pets','rockets','flames'], squad:['sp','pool','healAcc']},
  G01: {root:['L','cyc','learn'], squad:[]},
  G02: {root:['endless'], squad:[]},
  G03: {root:['raid'], squad:[]},
  P02: {root:['stats'], squad:[]}
});
function access(target,keys) {
  const view=Object.create(null);
  for (const key of keys) Object.defineProperty(view,key,{enumerable:true,get:()=>target[key],set:v=>{target[key]=v;}});
  return Object.seal(view);
}
export function ownerSlice(state, owner) {
  if (!Object.hasOwn(ownership,owner)) throw new RangeError('unknown battle owner '+owner);
  const fields=ownership[owner];
  return Object.freeze({state:access(state,fields.root),squad:access(state.squad,fields.squad)});
}
function freezeTree(value) {
  if(value && typeof value==='object') { for(const v of Object.values(value)) freezeTree(v); Object.freeze(value); }
  return value;
}
export function readBattleFacts(state) {
  return freezeTree(structuredClone({tick:state.tick,t:state.t,phase:state.phase,squad:{x:state.squad.x,z:state.squad.z,n:state.squad.n,vx:state.squad.vx,vz:state.squad.vz,tier:state.squad.tier},L:state.L,cyc:state.cyc,params:state.params}));
}
