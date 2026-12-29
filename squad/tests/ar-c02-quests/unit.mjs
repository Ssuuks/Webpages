import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {QUESTS,QUEST_REGIONS,questInfo} from '../../assets/quest.js';
import {prepareC02CampaignLevel} from '../../assets/mode/c02-campaign.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {defaults} from '../../assets/store.js';
import {playQuest} from '../../tools/c02-quest-check.mjs';

const isBox=p=>p.kind==='crate'||p.kind==='cage';
const boxes=(l,k)=>l.props.filter(p=>isBox(p)&&(!k||p.reward?.type==='unit'&&k.includes(p.reward.k))).length;
const unitGates=l=>l.rows.filter(r=>r.cells.some(c=>c.op==='unit')).length;
// How many of the thing each quest asks for its real C02 stage offers.
const supply={
  flip:l=>l.rows.filter(r=>r.cells.some(c=>c.op==='add'&&c.v<0)).length,
  crate:l=>boxes(l),
  sp:l=>boxes(l,['sniper','rocket','medic','flame'])+unitGates(l),
  specialKills:l=>boxes(l,['sniper','rocket','flame'])+unitGates(l),
  rocketCrates:l=>boxes(l,['rocket']),
  healed:l=>boxes(l,['medic']),
  walls:l=>l.props.filter(p=>['wall','door','shutter'].includes(p.kind)).length,
  saw:l=>l.saws.length,
  prop:l=>l.props.filter(p=>['wall','door','shutter'].includes(p.kind)).length,
};
const free=new Set(['keep','bossLoss','heroUses','companionBossDamage','gateGain']);

test('every C02 quest asks only for things its own stage contains',()=>{
  assert.equal(Object.keys(QUESTS).length,60);
  for(const [key,q] of Object.entries(QUESTS)){
    const need=q.t==='loss'?q.causes:[q.key??q.t],level=prepareC02CampaignLevel(+key);
    for(const what of need){
      if(free.has(what))continue;
      assert.ok(supply[what],`L${key}: no supply rule for ${what}`);
      const want=what==='gateGain'?1:q.n??1;
      assert.ok(supply[what](level)>=want,`L${key}: ${what} needs ${want}, stage has ${supply[what](level)}`);
    }
  }
});
test('quests that were impossible on the C02 map are earned in a won product battle',async()=>{
  const content=await createProductBattleContent();
  const seek={
    8:{prop:isBox},42:{cell:c=>c.op==='add'&&c.v<0,until:5},
    // Roads carry more saws since CD-BAL §3.28; steering to the free half still ends with no saw damage.
    9:{saws:true},34:{saws:true},57:{saws:true},
  };
  for(const [L,s] of Object.entries(seek))assert.deepEqual(playQuest(+L,content,s),{won:true,done:true},'L'+L);
});
test('the board groups quests and their givers by C02 region',()=>{
  assert.deepEqual(QUEST_REGIONS.map(r=>[r.biome,r.levels[0],r.levels.at(-1)]),[[0,1,15],[1,16,25],[3,26,40],[4,41,55],[2,56,60]]);
  assert.deepEqual([1,16,26,41,56].map(L=>questInfo(defaults(),2,L).who),['fox','penguin','sprite','newt','cat']);
});
test('a direct night raid resolves its biome from the raid, not from an undeclared cycle',()=>{
  const main=readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8');
  const body=main.slice(main.indexOf('function startRaid('),main.indexOf('\n}\n',main.indexOf('function startRaid(')));
  // 행렬의 지역은 장과 상관없이 행렬 표(guard.raidInfo)를 따른다 — 2장 지역 순서를 쓰면 화면의 지역과 전투가 어긋난다
  assert.match(body,/campaignBiome\(level\.L\)\.id/);
  assert.doesNotMatch(body,/[^.\w]cycle\)/);
});
