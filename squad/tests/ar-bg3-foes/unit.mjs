import assert from 'node:assert/strict';
import test from 'node:test';
import {matrixHDSource} from '../../assets/pix/matrix.js';
import {hdSheetSource} from '../../assets/pix/atlas.js';
import {createBG3PilotSource} from '../../testlab/bg3.js';
import runner from '../../testlab/bg3-candidates/p01-runner.mjs';
import brute from '../../testlab/bg3-candidates/p01-brute.mjs';
import shield from '../../testlab/bg3-candidates/p02-shield.mjs';
import ice from '../../testlab/bg3-candidates/p02-ice.mjs';
const candidate={runner,brute,bt_foe_shield:shield,bt_foe_ice:ice};
test('BG3-05 retains four gaits plus the two contact/death-source slots', () => {
  for (const [name, art] of Object.entries(candidate)) {
    const source=matrixHDSource(art);
    assert.equal(hdSheetSource(name,source),source);
    assert.equal(source.s,3);
    assert.equal(source.frames.length,name==='brute'?4:6);
    assert.ok(source.frames.every(f=>JSON.stringify(f.slice(2))===(name==='brute'?'[90,99,45,96]':'[42,45,21,42]')));
    assert.equal(new Set(art.frames.map(rows=>rows.join(''))).size,source.frames.length);
    assert.ok(art.frames.every(rows=>rows[0].match(/^\.+$/)&&rows.at(-1).match(/^\.+$/)));
  }
});
test('BG3-05 is opt-in only; no mixed assets on the baseline', () => {
  assert.deepEqual(createBG3PilotSource().names(),['soldier']);
  assert.deepEqual(createBG3PilotSource(candidate).names(),['soldier','runner','brute','bt_foe_shield','bt_foe_ice']);
});
test('rectangular matrices independently validate both axes', () => {
  assert.throws(()=>matrixHDSource({...runner,height:44}));
  assert.throws(()=>matrixHDSource({...runner,anchor:[21,45]}));
  assert.throws(()=>matrixHDSource({...runner,anchor:[42,42]}));
});

test('Rejected grunt stays off the candidate atlas', () => {
  assert.equal(createBG3PilotSource(candidate).get('grunt'),null);
});

test('product spit exposes its actual pending hit, renders on the matching foe, and restores in flight',async()=>{
  const {createProductBattleContent}=await import('../../assets/battle/product.js');
  const {createBattle,restoreBattle}=await import('../../assets/battle/runtime.js');
  const {newCampaignDisplay,syncCampaignView}=await import('../../assets/battle/campaign-view.js');
  const content=await createProductBattleContent();
  const config={runId:'spit-vfx',seed:7,squad:'bsquad:main',
    stage:{speed:8,rows:[],props:[],foes:[{def:'bfoe:spit',x:0,z:13,hp:5000,attack:10}],window:{ahead:96,back:4}},
    mode:{win:'boss',kind:'campaign',level:5,spitLead:true,growthV3:30},initial:{troops:30},loadout:{specials:[],facilities:[],specialCap:4}};
  const bt=createBattle({config,content});
  bt.step({});
  const before=bt.digest();
  const screen=newCampaignDisplay({L:5,speed:8,rows:[]});
  syncCampaignView(screen,bt);
  const [shot]=screen.spits,[foe]=screen.foes;
  assert.equal(shot.sourceId,foe.id);
  assert.equal(shot.sz,13); // station still controls collision and targeting
  assert.ok(Math.abs(shot.z - (screen.squad.z+7.2))<1e-8);
  assert.equal(shot.x,0);
  assert.equal(shot.r,1.2);
  assert.equal(foe.spitAge,0);
  assert.ok(Math.abs(shot.T-.9)<1e-8);
  assert.equal(bt.digest(),before);
  const restored=restoreBattle({checkpoint:bt.checkpoint(),content});
  assert.deepEqual(restored.view().spitFlights,bt.view().spitFlights);
  for(let i=0;i<60;i++){bt.step({});restored.step({});}
  assert.equal(bt.digest(),restored.digest());
  syncCampaignView(screen,bt);
  assert.equal(screen.spits.length,0);
  assert.equal(screen.foes[0].spitAge,undefined);
  assert.ok(bt.view().losses.spit>0);
  // A pre-feature checkpoint has no flag; it stays on the old fixed-current-position rule after restore.
  const legacy=createBattle({config:{...config,mode:{win:'boss',kind:'campaign',level:5}},content});
  const old=restoreBattle({checkpoint:legacy.checkpoint(),content});
  old.step({});
  assert.ok(Math.abs(old.view().spitFlights[0].z-old.view().squad.z)<1e-8);
  const dodge=createBattle({config,content});dodge.step({});
  const fixed=dodge.view().spitFlights[0];
  for(let i=0;i<57;i++){
    dodge.step({tx:4});
    if(i<25) assert.equal(dodge.view().spitFlights[0]?.z,fixed.z);
  }
  assert.equal(dodge.view().losses.spit??0,0);
});

test('spit only starts a point attack in front; its committed impact survives crossing',async()=>{const {createProductBattleContent}=await import('../../assets/battle/product.js');const {createL2Session}=await import('../../assets/battle/l2/engine.js');const {unitSpec}=await import('../ar-cd-e01/fixtures.mjs');const content=await createProductBattleContent(),ability='l2ability:c-spit';function session(z,vz=0,frontOnly=true){const l2=createL2Session({catalog:content.l2,affinity:content.affinity,seed:7});const target=l2.spawn(unitSpec({label:'squad',team:'ally',x:0,z,hp:1000,maxHp:1000,abilities:[]}));const source=l2.spawn(unitSpec({label:'foe',team:'enemy',x:0,z:4,abilities:[{ability,auto:true}]}));const lead={id:target,ability,vz,scale:.3,frontOnly};l2.step(lead);return {l2,target,source,lead};}const old=session(5,0,false);assert.equal(old.l2.pendingFixedImpacts(ability).length,1);for(const z of [4,4.1,5]){const {l2,source}=session(z);assert.equal(l2.pendingFixedImpacts(ability).length,0,'rear/equal center '+z);assert.equal(l2.slots(source)[0].next,0);}const far=session(1,1);const [pending]=far.l2.pendingFixedImpacts(ability);assert.ok(Math.abs(pending.z-1.9)<1e-8);far.l2.move(far.target,0,5);const next=far.l2.slots(far.source)[0].next;for(let i=0;i<40;i++){far.l2.step(far.lead);assert.deepEqual(far.l2.pendingFixedImpacts(ability),[pending]);}for(let i=40;i<165;i++)far.l2.step(far.lead);assert.equal(far.l2.pendingFixedImpacts(ability).length,0);assert.equal(far.l2.slots(far.source)[0].next,next);const near=session(3.8,1);assert.equal(near.l2.pendingFixedImpacts(ability)[0].z,4);});
test('campaign, endless and legacy product sessions suppress new rear spit but keep the first impact',async()=>{const {createProductBattleContent}=await import('../../assets/battle/product.js');const {createBattle,restoreBattle}=await import('../../assets/battle/runtime.js');const content=await createProductBattleContent();const modes=[{win:'boss',kind:'campaign',level:5,spitLead:true},{win:'none',kind:'endless',spitLead:true},{win:'boss',kind:'campaign',level:5}];for(const mode of modes){const config={runId:'spit-front-only-'+mode.kind,seed:7,squad:'bsquad:main',stage:{speed:1,rows:[],props:[],foes:[{def:'bfoe:spit',x:4,z:-1,hp:5000,attack:10},{def:'bfoe:spit',x:4,z:.5,hp:5000,attack:10}],window:{ahead:96,back:4}},mode,initial:{troops:30},loadout:{specials:[],facilities:[],specialCap:4}};const bt=createBattle({config,content});bt.step({});assert.equal(bt.view().bodies.filter(b=>b.team==='enemy').length,2);const first=bt.view().spitFlights;assert.equal(first.length,1);assert.equal(first[0].oz,.5);assert.ok(Math.abs(first[0].z-(mode.spitLead?.5:bt.view().squad.z))<1e-8);const restored=restoreBattle({content,checkpoint:bt.checkpoint()});for(let i=0;i<40;i++){bt.step({});restored.step({});}assert.ok(bt.view().squad.z>.5);assert.deepEqual(bt.view().spitFlights,first);assert.equal(bt.digest(),restored.digest());for(let i=40;i<165;i++){bt.step({});restored.step({});}assert.equal(bt.view().spitFlights.length,0);assert.equal(bt.view().bodies.filter(b=>b.team==='enemy').length,2);assert.equal(bt.digest(),restored.digest());}});
