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
  ice:    {name:'얼음 좀비', toughness:1.9, r:.42, spd:2.2, elite:true},
  cart:   {name:'수레 좀비', toughness:1.7, r:.55, spd:3.2, elite:true},
  toxic:  {name:'오염 좀비', toughness:1.4, r:.42, spd:3.2, elite:true},
  mycelium:{name:'균사 좀비', toughness:1.4, r:.42, spd:3, elite:true},
  split:  {name:'분열 좀비', toughness:1.6, r:.42, spd:3.2, elite:true},
  firez:  {name:'불 좀비', toughness:1.7, r:.42, spd:2.8, elite:true},
  leap:   {name:'도약 좀비', toughness:1.5, r:.42, spd:3.2, elite:true},
});
/** Set pieces a stage may name instead of the default ones: what a wall is made of, which traps lie on the road, what a box holds,
 *  how a gate row is offered. All are shipped road objects; a stage only lists them. */
export const MAP_PIECES = Object.freeze({
  walls: Object.freeze({wall:'벽', door:'장갑문', shutter:'셔터'}),
  traps: Object.freeze({saw:'톱날', mine:'지뢰', rock:'낙석', fire:'길의 불', drum:'폭발 드럼통', roll:'굴러오는 드럼통', wind:'옆바람', fork:'갈림길'}),
  boxes: Object.freeze({men:'증원 상자', medic:'의무병 철창', sniper:'저격수 철창', rocket:'로켓병 철창', gun:'총 상자', coin:'코인 상자', lucky:'행운 상자'}),
  gates: Object.freeze({add:'둘 다 증원', minus:'증원과 빨간 칸', mul:'×2와 증원', div:'증원과 ÷2', trio:'세 칸', shoot:'쏘아 올리는 빨간 줄'}),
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
  boxes:  {name:'증원 상자', min:0, max:6,   step:1,  unit:'개'},
  supply: {name:'증원',    min:2,   max:6,   step:1,  unit:'번'},
  troops: {name:'기준 병력', min:40, max:900, step:5, unit:'명'},
  tough:  {name:'적 체력', min:30,  max:600, step:5,  unit:'%'},
  guard:  {name:'상자 앞 함정', min:0, max:6, step:1,  unit:'개'},
});
const type = (name, line, vars, mix, form, fits) => Object.freeze({name, line, vars:Object.freeze({boxes:0, guard:0, troops:130, ...vars}), mix, form, fits:Object.freeze({guns:[], ammo:[], heroes:[], ...fits})});
/** The presets. `crates` = its crates carry the growth together with the gates, so `troops` counts them (elsewhere a crate is a bonus). `fits` is what bots did clearly better with (CD-BAL-DESIGN §3.10); the sortie card shows the part the player owns. */
export const MAP_TYPES = Object.freeze({
  basic: type('기본', '여러 적과 벽, 위험물이 고루 섞인 보통 길',
    {length:440, crowd:8,  waves:6, walls:1, traps:1, supply:4, tough:170}, {grunt:6, runner:1, shield:2, brute:1, spit:1, bomb:1}, {wide:1, deep:1, ball:1}, {}),
  swarm: type('대량발생', '길을 꽉 채운 적이 쉬지 않고 밀려와요',
    {length:440, crowd:20, waves:7, walls:0, traps:0, supply:4, tough:170}, {grunt:8, runner:2}, {wide:1}, {guns:['shotgun'], ammo:['pierce','shock','acid'], heroes:['click','sprite','fox']}),
  elite: type('정예 등장', '수는 적지만 방패병과 거구가 길을 막아요',
    {length:440, crowd:5,  waves:6, walls:0, traps:0, supply:4, tough:205}, {shield:5, brute:4, grunt:1}, {deep:1}, {guns:['marksman'], ammo:['burst'], heroes:['penguin','nabi']}),
  rough: type('험난한 길', '멀고, 막히고, 길의 위험물이 많아요',
    {length:600, crowd:6,  waves:5, walls:3, traps:5, supply:3, tough:190}, {grunt:8, bomb:2}, {ball:1}, {guns:[], ammo:[], heroes:['sprite','puppy']}),
  trick: type('변칙 공격', '멀리서 쏘고, 달려들어 터져요',
    {length:440, crowd:6,  waves:7, walls:0, traps:0, supply:4, tough:160}, {cannon:4, spit:3, bomb:3}, {wide:1}, {guns:['shotgun'], ammo:['acid'], heroes:['click','sprite','nabi']}),
  supply: Object.freeze({...type('보급로', '부수면 병력이 늘어나는 상자가 길 내내 나와요',
    {length:480, crowd:7,  waves:6, walls:0, traps:1, boxes:6, supply:3, tough:200}, {grunt:7, runner:2, brute:1}, {wide:1, deep:1}, {heroes:['puppy']}), crates:true}),
});

/** 시드 하나로 늘 같은 순서의 0~1 난수를 내는 함수를 만든다. */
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
export function mapRecipe({preset = 'basic', vars = {}, mix, form, pieces, seed = 1, jitter = 0} = {}) {
  const p = Object.hasOwn(MAP_TYPES, preset) ? MAP_TYPES[preset] : null;
  if (!p) throw new RangeError('Unknown map type: ' + preset);
  for (const k of Object.keys(vars)) if (!Object.hasOwn(MAP_VARS, k)) throw new RangeError('Unknown map variable: ' + k);
  for (const [k, list] of Object.entries(pieces ?? {})) if (!Object.hasOwn(MAP_PIECES, k) || !Array.isArray(list) || !list.length || list.some(x => !Object.hasOwn(MAP_PIECES[k], x))) throw new RangeError('Unknown map piece: ' + k + ' ' + list);
  const g = seeded(seed ^ 0x51ed), out = {};
  for (const [k, d] of Object.entries(MAP_VARS)) {
    const shake = k === 'boxes' || k === 'guard' || k === 'troops' ? 0 : (g() * 2 - 1) * jitter * .25;
    const v = vars[k] ?? p.vars[k] * (1 + shake);
    if (!Number.isFinite(v)) throw new RangeError('Map variable needs a number: ' + k);
    out[k] = clamp(Math.round(v / d.step) * d.step, d.min, d.max);
  }
  return {preset, seed: seed >>> 0, vars: out, mix: shares(mix ?? p.mix, MAP_FOES), form: shares(form ?? p.form, MAP_FORMS), ...(pieces ? {pieces} : {})};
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
/** On a ramped map a crate holds this share of the squad, and this many of ten are opened. */
const CRATE_GAIN = .2, CRATE_AIM = .7;
/** Number cells of a ramped road rise while they are shot (user decision 2026-12-25). `up` = what the good blue cell brings. A blue cell starts
 *  at `from` of its worth and ends near `to` of it; the expected squad fills it in `secs` of fire. A red cell takes `secs` to climb from
 *  below zero to `to`. Where it stops is fixed by the seed, and by half of the rows above the blue one (`win`), by half below (`lose`):
 *  the player cannot tell which colour ends higher. `secs` follows the average end, so the pace gives nothing away either. */
const BLUE_CELL = Object.freeze({from: .8, to: 1.06, spread: .1, secs: 1});
const RED_CELL = Object.freeze({from: .6, to: 1.05, secs: 2.4, win: Object.freeze([1.2, 1.5]), lose: Object.freeze([.5, .85])});
/** The red row across the whole road, as shares of the squad. */
const RED_ACROSS = Object.freeze({from: .22, to: .2, spread: .3});
const ACROSS_GAIN = 1 + RED_ACROSS.to * GATE_AIM;
/** On a road built around crates, one crate brings this part of a good gate. */
const BOX_SHARE = .4;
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
export const MAP_HP_SCALE = Object.freeze({40: 0.314286, 45: 0.339867, 50: 0.372180, 55: 0.352281, 60: 0.371250, 65: 0.395313, 70: 0.366667, 75: 0.386093,
  80: 0.400000, 85: 0.413376, 90: 0.430435, 95: 0.402000, 100: 0.412500, 105: 0.425930, 110: 0.435600, 115: 0.407263, 120: 0.415385, 125: 0.425806,
  130: 0.433333, 135: 0.443005, 140: 0.450000, 145: 0.424058, 150: 0.435083});
export const mapHpScale = troops => MAP_HP_SCALE[Math.min(150, troops)];
/** The rising cells of one gate row: n = expected troops, up = gain of the good cell, [from, to] = the blue cell's start and end, luck = the
 *  row's own seeded numbers. hp = seconds of fire -> HP. Each entry is [op, value, {step, cap}]. */
function shotCells(n, up, [from, to], luck, hp) {
  const between = ([a, b]) => a + (b - a) * luck(), around = (x, k) => x * (1 - k + 2 * k * luck());
  const redEnd = Math.max(1, Math.round(up * to * between(luck() < .5 ? RED_CELL.win : RED_CELL.lose)));
  const rise = (v, end, cap, secs) => ['add', v, {step: hp(n * secs / (end - v)), cap}];
  return {
    blue(x) { const v = Math.max(1, Math.round(x * from)), end = Math.max(v + 1, Math.round(x * to)); return rise(v, end, Math.max(v + 1, Math.round(around(x * to, BLUE_CELL.spread))), BLUE_CELL.secs); },
    red() { return rise(-Math.max(3, Math.round(up * RED_CELL.from)), up * RED_CELL.to, redEnd, RED_CELL.secs); },
    across() { return rise(-Math.max(3, Math.round(n * RED_ACROSS.from)), n * RED_ACROSS.to, Math.max(1, Math.round(around(n * RED_ACROSS.to, RED_ACROSS.spread))), RED_CELL.secs); },
  };
}
/** 추격전 maps: what the sortie card says and who does well there (CD-BAL-DESIGN §3.23). */
export const CHASE = Object.freeze({
  from: .1, packs: 5, count: 3, hp: 5, speed: 10, lead: 8, wide: 3.6, give: .6, ease: .7,
  name: '추격전', line: '질주 좀비가 먼저 달려들어 세게 물어요',
  fits: Object.freeze({guns: Object.freeze([]), ammo: Object.freeze([]), heroes: Object.freeze(['bori', 'newt'])}),
});
/** 추격대: past `from` of the road, in each of the first `packs` waves that can spare them, `count` 졸개 become 질주 좀비 and run `lead` m
 *  ahead of their own wave, spread across the road. Earlier than that a small squad has nothing to lose yet. The road keeps
 *  its bodies: the HP the runners gain comes off the rest of their wave (never more than `give` of it), and that rest is
 *  eased to `ease`. They are `bfoe:chaser`, whose bite takes a share of the squad. Pure; `level` is not touched. */
export function sendChasers(level, {from, ease, packs, count, hp, speed, lead, wide, give} = CHASE) {
  const road = level.foes.filter(f => f.z < level.arenaZ).sort((a, b) => a.z - b.z || a.id - b.id), waves = [], changed = new Map();
  const total = list => list.reduce((a, f) => a + f.hp, 0);
  let sent = 0;
  for (const f of road) { const w = waves.at(-1); if (w && f.z - w.at(-1).z < 9) w.push(f); else waves.push([f]); }
  for (const wave of waves) {
    const plain = wave.filter(f => f.kind === 'grunt' && !f.elite);
    if (sent === packs || wave[0].z < level.arenaZ * from || plain.length < count + 2) continue;
    sent++;
    const ahead = plain.slice(0, count), rest = wave.filter(f => !ahead.includes(f)), was = total(ahead), others = total(rest);
    const each = Math.min(was / count * hp, (was + others * give) / count), left = (1 - (each * count - was) / others) * ease;
    ahead.forEach((f, i) => changed.set(f.id, {...f, kind: 'runner', x: q(-wide + 2 * wide * i / (count - 1)), z: q(wave[0].z - lead), hp: q(each), max: q(each),
      spd: speed, r: MAP_FOES.runner.r, as: 'chaser'}));
    rest.forEach(f => changed.set(f.id, {...f, hp: q(f.hp * left), max: q(f.max * left)}));
  }
  return {...level, foes: level.foes.map(f => changed.get(f.id) ?? f).sort((a, b) => a.z - b.z || a.id - b.id), mapName: CHASE.name, mapLine: CHASE.line, mapFits: CHASE.fits};
}
const EMPTY = ['rows','foes','props','saws','marks','divs','lanes','pads','winds','fires','rocks','mines','zones','flames','plan','golden','chunks'];
/**
 * Recipe -> campaign level. `base` lends only the stage shell (number, speed, identity).
 * start = troops at departure, bossSecs = boss HP as seconds of the expected troops' fire, bossAttack = its attack instead of the definition's, bossBodies = {secs, share} of the walls and bodies it brings instead of the definition's, units = first-gate choices (one unit is
 * offered against a few troops, none makes it an ordinary row). pace = foe walking speed, pursuit = how hard foes follow sideways (the mode's default when absent). ramp = every gate multiplies the squad by about the same share, so a
 * small squad grows into a large one step by step; without it every gate brings the same number. blue = start and end of the blue cells as shares of their worth.
 * afterHalf = HP shares of the waves right behind a ÷2 row in the first half of the rows, nearest first (waves are sized for the squad that chose well).
 */
export function buildMap(r, base, {start = 32, bossSecs = 4.2, bossAttack, bossBodies, units = ['sniper','rocket','medic'], ramp = false, blue = [BLUE_CELL.from, BLUE_CELL.to], pace = 1, pursuit, afterHalf = []} = {}) {
  const g = seeded(r.seed ^ 0x9e37), v = r.vars, beats = mapPlan(r), lv = structuredClone(base), hpScale = mapHpScale(v.troops);
  for (const k of EMPTY) if (k in lv) lv[k] = [];
  for (const k of ['rows','foes','props','saws','rocks','mines', ...(r.pieces ? ['fires','winds','divs'] : [])]) lv[k] = [];
  let id = 1, n = start;
  const nid = () => id++, hp = x => Math.max(1, q(x / hpScale));
  const waves = beats.filter(b => b.kind === 'wave');
  const counts = waves.map((b, i) => Math.max(1, Math.round(v.crowd * (ramp ? .4 + 1.2 * (i + .5) / waves.length : .75 + .5 * (i + .5) / waves.length))));
  // A ramped map meets few bodies while the squad is small and many at the end.
  // The mix is met over the whole map, then dealt to the waves.
  const bag = apportion(r.mix, counts.reduce((a, b) => a + b, 0));
  for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(g() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
  const forms = apportion(r.form, waves.length).map(f => [g(), f]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const counted = !r.pieces && MAP_TYPES[r.preset]?.crates, gain = (v.troops - start) / (v.supply - 1 + (counted ? v.boxes * BOX_SHARE * CRATE_AIM / GATE_AIM : 0)) / GATE_AIM, boxAt = new Set(Array.from({length: v.boxes}, (_, i) => Math.floor((i + .5) * waves.length / v.boxes)));
  const P = r.pieces ?? {}, pick = (list, i, d) => list ? list[i % list.length] : d;
  // Row kinds are dealt over the rows after the unit choice; a red row across the road brings a fixed share.
  const kinds = Array.from({length: v.supply - (units.length ? 1 : 0)}, (_, i) => pick(P.gates, i, 'add')), grows = kinds.filter(k => k !== 'shoot'), doubles = grows.filter(k => k === 'mul').length;
  // Reinforcement crates count as growth too: `troops` is what gates and crates bring together.
  const men = Array.from({length: v.boxes}, (_, i) => pick(P.boxes, i, 'men')).filter(k => k === 'men').length + Array.from({length: v.traps}, (_, i) => pick(P.traps, i, '')).filter(k => k === 'fork').length;
  const DOUBLE = 1 + GATE_AIM, CRATE = 1 + CRATE_GAIN * CRATE_AIM, rate = Math.max(1.12, (v.troops / start / DOUBLE ** doubles / CRATE ** men / ACROSS_GAIN ** (kinds.length - grows.length)) ** (1 / Math.max(1, grows.length - doubles)));
  let w = 0, sup = 0, trap = 0, wall = 0, box = 0, halved = NaN;
  for (const b of beats) {
    if (b.kind === 'supply') {
      const cell = (x0, x1, op, val, extra = {}) => ({op, v: val, v0: val, x0, x1, step: 0, acc: 0, cap: val, hitT: -9, ...extra});
      const row = {id: nid(), z: b.z, done: false, chosen: -1, ng: n, src: 'gate', kind: 'plain', cells: []};
      const first = sup++ === 0 && units.length > 0, kind = first ? 'unit' : kinds[sup - 1 - (units.length ? 1 : 0)];
      if (first) {
        const list = units.length > 1 ? units : [units[0], null], t = 2 * ROAD / list.length;
        row.cells = list.map((k, i) => k ? cell(q(-ROAD + i * t), q(-ROAD + (i + 1) * t), 'unit', 1, {k}) : cell(q(-ROAD + i * t), q(-ROAD + (i + 1) * t), 'add', Math.max(2, Math.round(n * .15))));
      } else if (ramp || P.gates) {
        // `up` = what the good side brings to a squad of the expected size.
        const up = Math.max(3, Math.round((ramp ? n * (rate - 1) / GATE_AIM : gain) * (.92 + g() * .16))), side = g() < .5;
        const pair = (a, b) => { row.cells = side ? [cell(-ROAD, 0, ...a), cell(0, ROAD, ...b)] : [cell(-ROAD, 0, ...b), cell(0, ROAD, ...a)]; };
        const cells = shotCells(n, up, blue, seeded((r.seed * 31 + lv.rows.length * 101) >>> 0), hp);
        if (kind === 'shoot') { row.kind = row.src = 'shoot'; row.cells = [cell(-ROAD, ROAD, ...cells.across())]; n += n * RED_ACROSS.to * GATE_AIM; }
        else if (kind === 'mul') { pair(['mul', 2], cells.blue(Math.max(2, Math.round(n * .4)))); n *= DOUBLE; }
        else if (kind === 'trio') {
          const t = 2 * ROAD / 3, turn = Math.floor(g() * 3), three = [cells.blue(up), cells.blue(Math.max(2, Math.round(up * .35))), cells.red()];
          row.cells = [0, 1, 2].map(i => cell(q(-ROAD + i * t), q(-ROAD + (i + 1) * t), ...three[(i + turn) % 3])); n += up * GATE_AIM;
        }
        else { if (kind === 'div' && 2 * sup <= v.supply) halved = w; pair(cells.blue(up), kind === 'div' ? ['div', 2] : kind === 'minus' ? cells.red() : cells.blue(Math.max(2, Math.round(up * .35)))); n += up * GATE_AIM; }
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
      const each = n * secs * v.tough / 100 * (afterHalf[w - halved] ?? 1) / list.reduce((a, k) => a + MAP_FOES[k].toughness, 0);
      list.forEach((key, i) => {
        let x, dz;
        if (form === 'wide') { const per = Math.min(8, Math.ceil(c / Math.ceil(c / 8))), row = Math.floor(i / per), m = Math.min(per, c - row * per); x = m < 2 ? 0 : -4.2 + 8.4 * (i % per) / (m - 1) + (row % 2 ? .4 : 0); dz = row * 1.5; }
        else if (form === 'deep') { x = cx + (i % 2 ? .45 : -.45); dz = Math.floor(i / 2) * 1.7; }
        else { const a = i * 2.4, rr = .55 * Math.sqrt(i); x = cx + Math.cos(a) * rr; dz = 1.5 + Math.sin(a) * rr; }
        const f = MAP_FOES[key], h = hp(each * f.toughness);
        lv.foes.push({id: nid(), kind: f.elite ? 'grunt' : key, ...(f.elite ? {elite: key} : {}), x: q(clamp(x + (g() - .5) * .2, -4.4, 4.4)), z: q(z + dz), hp: h, max: h, alive: true, awake: false, hitT: -9, cd: 0,
          seed: Math.floor(g() * 1000), r: f.r, spd: q(f.spd * pace), home: .9, homeDist: 24});
      });
      if (boxAt.has(w)) {
        const side = w % 2 ? 1 : -1, h = hp(n * .7);
        const what = pick(P.boxes, box++, 'men'), z = q(b.z + b.len * .3), put = (x0, x1, hp0, reward, extra) => lv.props.push({id: nid(), kind: reward.type === 'unit' ? 'cage' : 'crate', x0, x1, z, hp: hp0, max: hp0, alive: true, hitT: -9, reward, ...extra});
        const x0 = side < 0 ? -3.6 : 1.4;
        if (what === 'lucky') { const lg = nid(), sizes = [0, 1, 2], turn = Math.floor(g() * 3); for (let i = 0; i < 3; i++) put(q(i * 10 / 3 - 4.333), q(i * 10 / 3 - 2.333), hp(n * .35), {type: 'lucky', size: sizes[(i + turn) % 3]}, {luck: true, lg}); }
        else {
          put(x0, x0 + 2.2 === 3.6 ? 3.6 : q(x0 + 2.2), h, what === 'men' ? {type: 'men', v: Math.max(1, Math.round((ramp ? n * CRATE_GAIN : gain * (counted ? BOX_SHARE : .4))))} : what === 'gun' ? {type: 'gun'} : what === 'coin' ? {type: 'coin', v: 8} : {type: 'unit', k: what});
          // The last `guard` crates have a hazard in their own lane, on the way to them: the other side stays clear.
          if (box > v.boxes - v.guard) {
            const c = side * 2.5, trap = ['rock','saw','mine'][box % 3];
            if (trap === 'saw') for (const d of [10, 5]) lv.saws.push({id: nid(), z: q(z - d), x: c, xa: c - 1.2, xb: c + 1.2, spd: 4.5, dir: 1, w: 1.1});
            if (trap === 'rock') for (const d of [12, 8, 4]) lv.rocks.push({x: q(c), z: q(z - d)});
            if (trap === 'mine') for (let x = -1.8; x <= 1.8; x += .9) lv.mines.push({x: q(c + x), z: q(z - 6)});
          }
          if (ramp && what === 'men') n *= CRATE; else if (counted && what === 'men') n += gain * BOX_SHARE * CRATE_AIM;
        }
      }
      w++;
    } else if (b.kind === 'wall') {   // three segments across the road, one of them thin
      const weak = Math.floor(g() * 3), t = 2 * ROAD / 3, h = n * WALL_SECS, kind = pick(P.walls, wall++, 'wall');
      for (let i = 0; i < 3; i++) { const x = hp(h * (i === weak ? 1 : 1.8)); lv.props.push({id: nid(), kind, x0: q(-ROAD + i * t + .12), x1: q(-ROAD + (i + 1) * t - .12), z: q(b.z + b.len * .6), hp: x, max: x, alive: true, hitT: -9}); }
    } else {
      const kind = pick(P.traps, trap, null) ?? ['saw','mine','rock'][(trap + r.seed) % 3], z = b.z + b.len * .5; trap++;
      if (kind === 'saw') for (const [d, x] of [[0, -2.4], [6, 2.4], [12, 0]]) lv.saws.push({id: nid(), z: q(z + d), x, xa: x - 2, xb: x + 2, spd: 4.5, dir: 1, w: 1.1});
      if (kind === 'mine') { const gap = (g() - .5) * 5; for (let x = -4.6; x <= 4.6; x += .9) if (Math.abs(x - gap) > 1.7) lv.mines.push({x: q(x), z: q(z)}); }
      if (kind === 'rock') for (let i = 0; i < 4; i++) lv.rocks.push({x: q((Math.floor(g() * 3) - 1) * 3.3), z: q(z + i * 4)});
      // One side burns, then the other: cross over between the two.
      if (kind === 'fire') { const s = g() < .5 ? -1 : 1; for (const i of [0, 1]) lv.fires.push({x: q((i ? -s : s) * 2.6), z: q(b.z + b.len * .3 + i * 11), w: 4.4, len: 5}); }
      if (kind === 'drum') for (let i = 0; i < 3; i++) { const x = (i - 1) * 2.9 + (g() - .5), h = hp(n * .15); lv.props.push({id: nid(), kind, x0: q(x - .45), x1: q(x + .45), z: q(z + (i % 2) * 5), hp: h, max: h, alive: true, hitT: -9}); }
      if (kind === 'roll') for (let i = 0; i < 3; i++) { const x = (Math.floor(g() * 3) - 1) * 3.1, h = hp(n * .15); lv.props.push({id: nid(), kind, x0: q(x - .45), x1: q(x + .45), z: q(z + i * 7), hp: h, max: h, alive: true, hitT: -9}); }
      // A divider splits the road: the tougher crate on one side, the lighter one on the other.
      if (kind === 'fork') {
        const big = g() < .5 ? -1 : 1; lv.divs.push({z0: q(b.z + 1), z1: q(b.z + Math.min(b.len, 24))});
        for (const side of [-1, 1]) { const h = hp(n * (side === big ? 1 : .4)); lv.props.push({id: nid(), kind: 'crate', x0: q(side * 2.5 - 1.1), x1: q(side * 2.5 + 1.1), z: q(b.z + Math.min(b.len, 24) - 4), hp: h, max: h, alive: true, hitT: -9, reward: {type: 'men', v: Math.max(1, Math.round(n * (side === big ? CRATE_GAIN : .08)))}}); }
        if (ramp) n *= CRATE;
      }
      if (kind === 'wind') lv.winds.push({z: q(b.z), len: Math.round(Math.min(b.len, 26)), v: g() < .5 ? -3 : 3});
    }
  }
  lv.foes.sort((a, b) => a.z - b.z); lv.props.sort((a, b) => a.z - b.z);
  Object.assign(lv, {arenaZ: v.length, nextId: id, seed: r.seed, bossHp: hp(n * bossSecs), ...(bossAttack ? {bossAttack} : {}), ...(bossBodies ? {bossBodies} : {}), ...(pursuit === undefined ? {} : {pursuit}), par: v.troops, mapType: r.preset,
    attempt: r.seed * 1000 + v.tough});   // identity of this drawing: a saved run of another drawing restarts
  delete lv.stopZ;
  return lv;
}
