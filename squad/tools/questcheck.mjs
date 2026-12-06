/* 현장 의뢰 측정(8-E1): 2회차 레벨마다 sloppy 봇의 이긴 판에서 의뢰를 이룬 수를 센다 */
import os from 'node:os';
import fs from 'node:fs';
import { C, makePool, cliArgs, makeBot, seedOf, play } from './benchlib.mjs';
import { QUESTS, questDone } from '../assets/quest.js';
import { QUEST_TEXT } from '../assets/story.js';
import { LEARN } from '../assets/roster.js';

export function questLevel(L, runs, bot, override = null) {
  const lv = C.prepareLevel(L, 2);
  const co = C.expectLoadout(L, 2);
  const q = override || QUESTS[L];
  let wins = 0, done = 0;
  for (let k = 0; k < runs; k++) {
    const res = play(lv, makeBot(bot, seedOf(bot, L, k)), co, { keep: true });
    if (!res.won) continue;
    wins++;
    if (questDone(q, res.s)) done++;
  }
  return { L, wins, done };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const o = cliArgs(process.argv.slice(2), { levels: '1-60', runs: 16, bot: 'sloppy0.1', workers: Math.min(4, os.availableParallelism ? os.availableParallelism() : os.cpus().length), json: '' });
  const pool = makePool(+o.workers);
  const t0 = performance.now();
  try {
    const rows = await Promise.all(o.levels.map((L) => pool.run({ kind: 'call', module: import.meta.url, fn: 'questLevel', args: [L, +o.runs, String(o.bot)] })));
    const md = ['| L | 배우는 것 | 의뢰 | 이긴 판 | 이룬 판 |', '|---:|---|---|---:|---:|'];
    for (const r of rows) {
      const q = QUESTS[r.L];
      const learn = Object.values(LEARN).find((x) => x.L === r.L);
      md.push(`| ${r.L} | ${learn ? learn.name : '—'} | ${QUEST_TEXT[q.t](q)} | ${r.wins} | ${r.done} |`);
    }
    md.push('', `이룬 판 0인 레벨: ${rows.filter((r) => !r.done).map((r) => r.L).join(', ') || '없음'}`);
    md.push(`${o.bot} · ${o.runs}판 · ${((performance.now() - t0) / 1000).toFixed(1)}초`);
    console.log(md.join('\n'));
    if (o.json) fs.writeFileSync(String(o.json), JSON.stringify({ bot: o.bot, runs: +o.runs, rows }, null, 2) + '\n');
  } finally { pool.close(); }
}
