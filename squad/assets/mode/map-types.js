// Map types: variables -> placement plan -> campaign level. Pure and seeded: same input, same road.
// A type is only a bundle of variables (MAP_TYPES). It adds no battle rule and reads no engine state.
import {ROAD} from '../core.js';

/** Road foes a type may mix. `toughness` is the share of a wave's HP one body carries. */
export const MAP_FOES = Object.freeze({
  grunt:  {name:'졸개',   toughness:1,   r:.42, spd:3.2},
  runner: {name:'질주병', toughness:.7,  r:.36, spd:6.2},
  shield: {name:'방패병', toughness:2.2, r:.42, spd:2.4, elite:true},
  brute:  {name:'거구',   toughness:5,   r:.95, spd:1.6},
  spit:   {name:'독침병', toughness:1.3, r:.5,  spd:0},
  bomb:   {name:'자폭병', toughness:1.2, r:.55, spd:4.4, elite:true},
  cannon: {name:'대포병', toughness:1.7, r:.5,  spd:1.5, elite:true},
});
export const MAP_FORMS = Object.freeze({wide:'횡대', deep:'종대', ball:'뭉침'});
/** One variable = one lever. `troops` = troops at the boss after taking the better gate each time; every HP follows it.
 *  `tough` 100 = a wave the expected troops clear in about 1.8 s of fire. */
export const MAP_VARS = Object.freeze({
  length: {name:'길이',    min:300, max:640, step:20, unit:'m'},
  crowd:  {name:'적 물량', min:2,   max:24,  step:1,  unit:'명/파동'},
  waves:  {name:'파동 수', min:2,   max:9,   step:1,  unit:'번'},
  walls:  {name:'벽',      min:0,   max:5,   step:1,  unit:'곳'},
  traps:  {name:'함정',    min:0,   max:6,   step:1,  unit:'곳'},
  boxes:  {name:'증원 상자', min:0, max:3,   step:1,  unit:'개'},
  supply: {name:'증원',    min:2,   max:6,   step:1,  unit:'번'},
  troops: {name:'기준 병력', min:110, max:900, step:10, unit:'명'},
  tough:  {name:'적 체력', min:30,  max:600, step:5,  unit:'%'},
});
const type = (name, line, vars, mix, form, fits) => Object.freeze({name, line, vars:Object.freeze({boxes:0, troops:130, ...vars}), mix, form, fits:Object.freeze({guns:[], ammo:[], heroes:[], ...fits})});
/** The five presets. `fits` is what bots did clearly better with (CD-BAL-DESIGN §3.10); the sortie card shows the part the player owns. */
export const MAP_TYPES = Object.freeze({
  basic: type('기본', '여러 적과 벽, 함정이 고루 섞인 보통 길',
    {length:440, crowd:8,  waves:6, walls:1, traps:1, supply:4, tough:170}, {grunt:6, runner:1, shield:2, brute:1, spit:1, bomb:1}, {wide:1, deep:1, ball:1}, {}),
  swarm: type('대량발생', '길을 꽉 채운 적이 쉬지 않고 밀려와요',
    {length:440, crowd:20, waves:7, walls:0, traps:0, supply:4, tough:170}, {grunt:8, runner:2}, {wide:1}, {guns:['shotgun'], ammo:['pierce','shock','acid'], heroes:['click','sprite','fox']}),
  elite: type('정예 등장', '수는 적지만 방패병과 거구가 길을 막아요',
    {length:440, crowd:5,  waves:6, walls:0, traps:0, supply:4, tough:205}, {shield:5, brute:4, grunt:1}, {deep:1}, {guns:['marksman'], ammo:['burst'], heroes:['penguin','nabi']}),
  rough: type('험난한 길', '멀고, 막히고, 함정이 많아요',
    {length:600, crowd:6,  waves:5, walls:3, traps:5, supply:3, tough:190}, {grunt:8, bomb:2}, {ball:1}, {guns:[], ammo:[], heroes:['sprite','puppy']}),
  trick: type('변칙 공격', '멀리서 쏘고, 달려들어 터져요',
    {length:440, crowd:6,  waves:7, walls:0, traps:0, supply:4, tough:160}, {cannon:4, spit:3, bomb:3}, {wide:1}, {guns:['shotgun'], ammo:['acid'], heroes:['click','sprite','nabi']}),
});

export function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const q = v => Math.round(v * 1000) / 1000;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function shares(o, all) {
  const rows = Object.entries(o), sum = rows.reduce((a, [k, v]) => { if (!all[k] || !(v >= 0)) throw new RangeError('Unknown map mix: ' + k); return a + v; }, 0);
  if (!(sum > 0)) throw new RangeError('Empty map mix');
  return Object.fromEntries(rows.filter(([, v]) => v > 0).map(([k, v]) => [k, v / sum]));
}
/** Type + overrides -> full input. `jitter` (0-1) shakes the variables inside the same type. */
export function mapRecipe({preset = 'basic', vars = {}, mix, form, seed = 1, jitter = 0} = {}) {
  const p = Object.hasOwn(MAP_TYPES, preset) ? MAP_TYPES[preset] : null;
  if (!p) throw new RangeError('Unknown map type: ' + preset);
  for (const k of Object.keys(vars)) if (!Object.hasOwn(MAP_VARS, k)) throw new RangeError('Unknown map variable: ' + k);
  const g = seeded(seed ^ 0x51ed), out = {};
  for (const [k, d] of Object.entries(MAP_VARS)) {
    const shake = k === 'boxes' || k === 'troops' ? 0 : (g() * 2 - 1) * jitter * .25;
    const v = vars[k] ?? p.vars[k] * (1 + shake);
    if (!Number.isFinite(v)) throw new RangeError('Map variable needs a number: ' + k);
    out[k] = clamp(Math.round(v / d.step) * d.step, d.min, d.max);
  }
  return {preset, seed: seed >>> 0, vars: out, mix: shares(mix ?? p.mix, MAP_FOES), form: shares(form ?? p.form, MAP_FORMS)};
}
/** Splits n by share without drawing lots, so a map always keeps its mix. */
function apportion(weights, n) {
  const rows = Object.entries(weights).map(([k, w]) => ({k, n: Math.floor(w * n), r: w * n % 1}));
  let left = n - rows.reduce((a, x) => a + x.n, 0);
  for (const x of [...rows].sort((a, b) => b.r - a.r)) if (left-- > 0) x.n++;
  return rows.flatMap(x => Array(x.n).fill(x.k));
}
/** Share of a better gate's gain a normal run really brings to the next wave. */
const GATE_AIM = .92;
/** Thin wall segment in seconds of the expected troops' fire. Not tied to `tough`: a squad that picks it must get through unhurt. */
const WALL_SECS = 2.2;
const NEED = {supply:20, wave:26, wall:24, trap:22};
/** Spreads supplies, waves, walls and traps evenly, merges them into one line and gives each its stretch of road. */
export function mapPlan(r) {
  const g = seeded(r.seed), v = r.vars, beats = [];
  const spread = (kind, n, lead) => { for (let i = 0; i < n; i++) beats.push({kind, i, at: (i + lead + (g() - .5) * .3) / n}); };
  spread('supply', v.supply, .12); spread('wave', v.waves, .55); spread('wall', v.walls, .62); spread('trap', v.traps, .45);
  beats.sort((a, b) => a.at - b.at || (a.kind < b.kind ? -1 : 1));
  beats.unshift(beats.splice(beats.findIndex(b => b.kind === 'supply'), 1)[0]);   // the first gate always picks a special unit
  const from = 34, k = (v.length - from - 16) / beats.reduce((a, b) => a + NEED[b.kind], 0);
  let z = from;
  for (const b of beats) { b.z = q(z); b.len = q(NEED[b.kind] * k); z += NEED[b.kind] * k; }
  return beats;
}
/** Combat growth V3 multiplies road, wall and boss HP by a number that depends on the stage's par. Map HP is divided by it,
 *  so the road keeps the HP the generator meant. A test compares every row with the engine. */
export const MAP_HP_SCALE = Object.freeze({110: 0.435600, 120: 0.415385, 130: 0.433333, 140: 0.450000, 150: 0.435083});
export const mapHpScale = troops => MAP_HP_SCALE[Math.min(150, troops)];
const EMPTY = ['rows','foes','props','saws','marks','divs','lanes','pads','winds','fires','rocks','mines','zones','flames','plan','golden','chunks'];
/**
 * Recipe -> campaign level. `base` lends only the stage shell (number, speed, identity).
 * start = troops at departure, bossSecs = boss HP as seconds of the expected troops' fire, units = first-gate choices.
 */
export function buildMap(r, base, {start = 32, bossSecs = 4.2, units = ['sniper','rocket','medic']} = {}) {
  const g = seeded(r.seed ^ 0x9e37), v = r.vars, beats = mapPlan(r), lv = structuredClone(base), hpScale = mapHpScale(v.troops);
  for (const k of EMPTY) if (k in lv) lv[k] = [];
  for (const k of ['rows','foes','props','saws','rocks','mines']) lv[k] = [];
  let id = 1, n = start;
  const nid = () => id++, hp = x => Math.max(1, q(x / hpScale));
  const waves = beats.filter(b => b.kind === 'wave');
  const counts = waves.map((b, i) => Math.max(1, Math.round(v.crowd * (.75 + .5 * (i + .5) / waves.length))));
  // The mix is met over the whole map, then dealt to the waves.
  const bag = apportion(r.mix, counts.reduce((a, b) => a + b, 0));
  for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(g() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
  const forms = apportion(r.form, waves.length).map(f => [g(), f]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const gain = (v.troops - start) / (v.supply - 1) / GATE_AIM, boxAt = new Set(Array.from({length: v.boxes}, (_, i) => Math.floor((i + .5) * waves.length / v.boxes)));
  let w = 0, sup = 0, trap = 0;
  for (const b of beats) {
    if (b.kind === 'supply') {
      const cell = (x0, x1, op, val, extra = {}) => ({op, v: val, v0: val, x0, x1, step: 0, acc: 0, cap: val, hitT: -9, ...extra});
      const row = {id: nid(), z: b.z, done: false, chosen: -1, ng: n, src: 'gate', kind: 'plain', cells: []};
      if (sup++ === 0) {
        const t = 2 * ROAD / units.length;
        row.cells = units.map((k, i) => cell(q(-ROAD + i * t), q(-ROAD + (i + 1) * t), 'unit', 1, {k}));
      } else {
        const good = Math.round(gain * (.85 + g() * .3)), poor = Math.round(good * .35), left = g() < .5;
        row.cells = [cell(-ROAD, 0, 'add', left ? good : poor), cell(0, ROAD, 'add', left ? poor : good)];
        n += good * GATE_AIM;
      }
      lv.rows.push(row);
    } else if (b.kind === 'wave') {
      const c = counts[w], form = forms[w], z = b.z + b.len * .45, cx = form === 'wide' ? 0 : (g() - .5) * 5;
      const list = bag.splice(0, c).sort((a, k) => MAP_FOES[k].toughness - MAP_FOES[a].toughness);
      const secs = form === 'wide' ? 1.75 : form === 'deep' ? 1.9 : 1.7;
      const each = n * secs * v.tough / 100 / list.reduce((a, k) => a + MAP_FOES[k].toughness, 0);
      list.forEach((key, i) => {
        let x, dz;
        if (form === 'wide') { const per = Math.min(8, Math.ceil(c / Math.ceil(c / 8))), row = Math.floor(i / per), m = Math.min(per, c - row * per); x = m < 2 ? 0 : -4.2 + 8.4 * (i % per) / (m - 1) + (row % 2 ? .4 : 0); dz = row * 1.5; }
        else if (form === 'deep') { x = cx + (i % 2 ? .45 : -.45); dz = Math.floor(i / 2) * 1.7; }
        else { const a = i * 2.4, rr = .55 * Math.sqrt(i); x = cx + Math.cos(a) * rr; dz = 1.5 + Math.sin(a) * rr; }
        const f = MAP_FOES[key], h = hp(each * f.toughness);
        lv.foes.push({id: nid(), kind: f.elite ? 'grunt' : key, ...(f.elite ? {elite: key} : {}), x: q(clamp(x + (g() - .5) * .2, -4.4, 4.4)), z: q(z + dz), hp: h, max: h, alive: true, awake: false, hitT: -9, cd: 0,
          seed: Math.floor(g() * 1000), r: f.r, spd: f.spd, home: .9, homeDist: 24});
      });
      if (boxAt.has(w)) {
        const side = w % 2 ? 1 : -1, h = hp(n * .7);
        lv.props.push({id: nid(), kind: 'crate', x0: side < 0 ? -3.6 : 1.4, x1: side < 0 ? -1.4 : 3.6, z: q(b.z + b.len * .3), hp: h, max: h, alive: true, hitT: -9, reward: {type: 'men', v: Math.round(gain * .4)}});
      }
      w++;
    } else if (b.kind === 'wall') {   // three segments across the road, one of them thin
      const weak = Math.floor(g() * 3), t = 2 * ROAD / 3, h = n * WALL_SECS;
      for (let i = 0; i < 3; i++) { const x = hp(h * (i === weak ? 1 : 1.8)); lv.props.push({id: nid(), kind: 'wall', x0: q(-ROAD + i * t + .12), x1: q(-ROAD + (i + 1) * t - .12), z: q(b.z + b.len * .6), hp: x, max: x, alive: true, hitT: -9}); }
    } else {
      const kind = ['saw','mine','rock'][(trap++ + r.seed) % 3], z = b.z + b.len * .5;
      if (kind === 'saw') for (const [d, x] of [[0, -2.4], [6, 2.4], [12, 0]]) lv.saws.push({id: nid(), z: q(z + d), x, xa: x - 2, xb: x + 2, spd: 4.5, dir: 1, w: 1.1});
      if (kind === 'mine') { const gap = (g() - .5) * 5; for (let x = -4.6; x <= 4.6; x += .9) if (Math.abs(x - gap) > 1.7) lv.mines.push({x: q(x), z: q(z)}); }
      if (kind === 'rock') for (let i = 0; i < 4; i++) lv.rocks.push({x: q((Math.floor(g() * 3) - 1) * 3.3), z: q(z + i * 4)});
    }
  }
  lv.foes.sort((a, b) => a.z - b.z); lv.props.sort((a, b) => a.z - b.z);
  Object.assign(lv, {arenaZ: v.length, nextId: id, seed: r.seed, bossHp: hp(n * bossSecs), par: v.troops, mapType: r.preset,
    attempt: r.seed * 1000 + v.tough});   // identity of this drawing: a saved run of another drawing restarts
  delete lv.stopZ;
  return lv;
}
