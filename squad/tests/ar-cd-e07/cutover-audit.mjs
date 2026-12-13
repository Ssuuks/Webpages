// Product import/entry report. Run with --require-complete only at T merge gate.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const file = name=>readFileSync(new URL('../../'+name,import.meta.url),'utf8');
const main=file('assets/main.js');
const sw=file('sw.js');
const seen=new Set(), missing=[];
function graph(rel) {
  if (seen.has(rel.href))return;
  seen.add(rel.href);
  const code=readFileSync(rel,'utf8');
  const path='./'+rel.pathname.split('/squad/').at(-1);
  const banned = /(?:archived-pre-e07|assets\/battle\/(?:step|slots|turn-context|projectiles|kits|opponents|hazards|state|kit-loadout)\.js|assets\/catalog\/combat-data\.js)/;
  assert.doesNotMatch(path,banned,'legacy engine cannot be shipped or loaded');
  if(!sw.includes(path))missing.push(path);
  for(const m of code.matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g))graph(new URL(m[1],rel));
}
graph(new URL('../../assets/main.js',import.meta.url));
assert.equal(missing.length,0,missing.join(', '));
assert.doesNotMatch(sw,/archived-pre-e07|battle\/(?:step|slots|turn-context|projectiles|kits|opponents|hazards|state|kit-loadout)\.js|catalog\/combat-data\.js/);
const entries={
  campaign:main.includes('campaignScreen(lv,campaignOpts(run)'),
  attract:main.includes("id:'attract',kind:'attract'"),
  directDefenseAndRepair:main.includes('createRaidSession({content:battleContent'),
  endless:main.includes('makeEndlessProduct({content:battleContent'),
};
const open=[];
if(!entries.endless)open.push('G02 product still owns a legacy battle session');
if(/else\s+step\(s,\s*inp\)/.test(main))open.push('main legacy tick dispatch');
if(/\bnewGame\(/.test(main))open.push('main legacy campaign battle constructor');
console.log(JSON.stringify({modules:seen.size,entries,open},null,2));
if(process.argv.includes('--require-complete'))assert.deepEqual(open,[],'T still HOLD');
