/* 8-E5 / G2: read-only inventory of actual cycle-2 quest opportunities.
   Static proximity/cap are screening evidence, not achieved kills or safe routes.
   Dynamic E/S and candidate acceptance require the separate intent-bot runs. */
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import * as C from '../tests/archived-pre-e07/core.js';
import { LEARN } from '../assets/roster.js';

const center = p => (p.x0 + p.x1) / 2;
const count = (xs, pred) => xs.filter(pred).length;
const nearby = (foes, x, z, radius) => count(foes, f =>
  f.alive && Math.hypot(f.x - x, f.z - z) <= radius);
const distinct = xs => [...new Set(xs)].sort();

export function questMapLevel(L) {
  if (!Number.isInteger(L) || L < 1 || L > 60) throw new RangeError('level must be 1..60');
  const lv = C.prepareLevel(L, 2);
  const s = C.newGame(lv, C.expectLoadout(L, 2));
  const props = s.props.filter(p => p.alive && !p.passed);
  const drums = props.filter(p => p.kind === 'drum');
  const crates = props.filter(p => p.kind === 'crate');
  const cages = props.filter(p => p.kind === 'cage');
  const foes = s.foes.filter(f => f.alive);
  const forks = (s.divs || []).map(d => {
    const p = C.forkCrate(s, d);
    return { id: d.id, rewardId: p?.id ?? null, treasure: !!p?.treasure, kind: p?.kind ?? null };
  });
  const treasures = crates.filter(p => p.treasure && p.mazeBox);
  const luckGroups = distinct(crates.filter(p => p.luck && !p.mazeBox && p.lg != null).map(p => p.lg));
  const negative = c => c.op === 'add' && c.v < 0;
  const canFlip = c => negative(c) && c.cap > 0 && c.step > 0;
  const elite = Object.create(null);
  for (const f of foes) if (f.elite) elite[f.elite] = (elite[f.elite] || 0) + 1;
  const boss = C.cycBoss(s);
  return {
    L, tag: C.levelTag(L).tag, learn: Object.entries(LEARN).filter(([, v]) => v.L === L).map(([k]) => k),
    O: {
      drums: drums.length, crates: count(crates, p => !p.luck), cages: cages.length,
      treasure: treasures.length, mazeBoxes: count(crates, p => p.mazeBox),
      forkRewards: count(forks, f => f.rewardId !== null), forks: forks.length,
      cageKinds: distinct(cages.filter(p => p.reward?.type === 'unit').map(p => p.reward.k)),
      unitGateKinds: distinct(s.rows.flatMap(r => r.cells.filter(c => c.op === 'unit' && c.k).map(c => c.k))),
      luckGroups: luckGroups.length, saws: s.saws.length,
      flames: (s.flames || []).length, rocks: (s.rocks || []).length, mines: (s.mines || []).length,
      negativeCells: s.rows.reduce((n, r) => n + count(r.cells, negative), 0),
      foes: foes.length, elite, bossPatterns: boss.pats, king: boss.king
    },
    initialProxies: {
      drumNearby4m: drums.map(p => ({ id: p.id, count: nearby(foes, center(p), p.z, 4) })),
      sawNearby3m: s.saws.map(w => ({ id: w.id, count: nearby(foes, w.x, w.z, 3) })),
      positiveCapCells: s.rows.reduce((n, r) => n + count(r.cells, canFlip), 0),
      positiveCapRows: count(s.rows, r => r.cells.some(canFlip)),
      forkRewards: forks,
      drumAttributionMixed: (s.mines || []).length > 0 || !!elite.cannon
    },
    E: null, S: null // dynamic eligible/safe opportunities: not measured by an initial snapshot
  };
}

export function questMap(levels) {
  return levels.map(questMapLevel);
}

function parseLevels(raw) {
  const values = [];
  for (const part of raw.split(',')) {
    const m = /^(\d+)(?:-(\d+))?$/.exec(part);
    if (!m) throw new Error('invalid --levels: ' + raw);
    const lo = Number(m[1]), hi = Number(m[2] || m[1]);
    if (lo < 1 || hi > 60 || lo > hi) throw new RangeError('levels must be 1..60');
    for (let L = lo; L <= hi; L++) values.push(L);
  }
  return [...new Set(values)];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let levels = '1-60', json = '';
  for (let i = 2; i < process.argv.length; i++) {
    const flag = process.argv[i], val = process.argv[++i];
    if (!val || val.startsWith('--')) throw new Error('missing value for ' + flag);
    if (flag === '--levels') levels = val;
    else if (flag === '--json') json = val;
    else throw new Error('unknown argument: ' + flag);
  }
  const rows = questMap(parseLevels(levels));
  const report = { cycle: 2, sim: C.SIM, method: 'initial-state-only', rows };
  if (json) fs.writeFileSync(json, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
}
