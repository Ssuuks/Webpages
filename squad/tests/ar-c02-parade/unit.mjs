import assert from 'node:assert/strict';
import test from 'node:test';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {createCampaignSession,restoreCampaignSession} from '../../assets/battle/campaign-session.js';
import {prepareLevel} from '../../assets/core.js';
import {newCampaignDisplay,syncCampaignView} from '../../assets/battle/campaign-view.js';
import {bossLookOf,PARADE_BOSS,finalParadeFrame} from '../../assets/pix/bosses.js';

const content=await createProductBattleContent();
const setup=(bossId,bossGap=2,display)=>{
  const p=structuredClone(prepareLevel(115,1));
  const level={...p,L:90,cycle:2,rows:[],foes:[],props:[],saws:[],rocks:[],mines:[],divs:[],lanes:[],pads:[],winds:[],fires:[],
    arenaZ:1,bossHp:100000,battleProfile:{bossId},params:{...p.params,bossWalk:2},tag:'hard'};
  if(display)Object.assign(display,newCampaignDisplay(level));
  return createCampaignSession({content,level,runId:'parade-probe',bossGap,start:900,biome:'park'});
};
test('finale crosses the road and creates only short bounded nonstacking slow patches',()=>{
  const r=setup('bboss:last-parade');
  let wentLeft=false,wentRight=false,probed=false;
  for(let i=0;i<1200;i++){
    r.step({tx:0});
    const v=r.view(), z=v.bossCorrosion??[],x=v.squad.x;
    if(v.boss?.x>3)wentRight=true;
    if(v.boss?.x<-3)wentLeft=true;
    if(!v.boss)continue;
    assert.deepEqual(v.boss.patternRoles,['double']);
    assert.equal(bossLookOf({cyc:2,L:90,boss:v.boss},'park'),PARADE_BOSS);
    assert.ok(z.length<=6);
    if(z.length){
      assert.ok(Math.max(...z.map(p=>p.x1))-Math.min(...z.map(p=>p.x0))<3.2);
      assert.ok(z.every(p=>p.until>v.t&&p.until-v.t<=1.35+1e-8));
      if(!probed&&z.filter(p=>x>=p.x0&&x<=p.x1&&p.until>v.t+.06).length>=2){
        const saved=r.checkpoint(), restored=restoreCampaignSession({content,checkpoint:saved});
        assert.deepEqual(restored.view().bossCorrosion,z);
        restored.step({tx:4});
        assert.ok(Math.abs(restored.view().squad.vx-16*.68)<1e-8,'overlap applies .68 once');
        probed=true;
      }
    }
    if(wentLeft&&wentRight&&probed)break;
  }
  assert.ok(wentLeft&&wentRight&&probed);
  const control=setup('bboss:park-king');
  for(let i=0;i<300;i++)control.step({tx:0});
  assert.equal(control.view().bossCorrosion,undefined);
  assert.notEqual(bossLookOf({cyc:1,L:115,boss:control.view().boss},'park'),PARADE_BOSS);
});

import './save-owner.mjs';

test('only the final sweep adds a pair of aimed strikes, each avoidable until its warning fills',()=>{
  function observe(id,dodge){
    const run=setup('bboss:'+id,15),warnings=new Map(),hits=[];
    let losses=0;
    for(let i=0;i<480;i++){
      run.step({tx:dodge&&warnings.size===2?4:0});
      const v=run.view();
      for(const x of v.telegraphs)if(!warnings.has(x.judgeAt)){
        assert.equal(x.shape,'line');
        assert.ok(Math.abs(x.judgeAt-v.t-1.8)<1e-6);
        warnings.set(x.judgeAt,x);
      }
      if(v.ledger.lost>losses)hits.push(v.t);
      losses=v.ledger.lost;
    }
    return {times:[...warnings.keys()],hits};
  }
  assert.deepEqual(observe('parade',false).times,[]);
  const {times,hits}=observe('last-parade',false);
  assert.equal(times.length,2);
  assert.ok(Math.abs(times[1]-times[0]-.6)<1e-6);
  assert.equal(hits.length,2);
  hits.forEach((t,i)=>assert.ok(Math.abs(t-times[i])<1e-6));
  assert.deepEqual(observe('last-parade',true).hits,[]);
});

test('the first cart and finale use their own portrait illustrations and battle cells',async()=>{
  const {readFileSync}=await import('node:fs');
  const {decodePNG}=await import('../../tools/battle-hd.mjs');
  const {BOSS_LOOKS,FESTIVAL_CART}=await import('../../assets/pix/bosses.js');
  const {C02_PREVIEW_REGIONS}=await import('../../assets/catalog/c02-vn.generated.js');
  const read=path=>readFileSync(new URL('../../'+path,import.meta.url));
  const scenes=C02_PREVIEW_REGIONS.flatMap(r=>r.scenes);
  const {problems,imageInfo}=await import('../../tools/vn-art-slots.mjs');
  const {createHash}=await import('node:crypto');
  const portraits={
    v01:'00515ed3caea46fc678e09b4f5c5b545053429a0f0747e6e421984336fe5ba9d',
    v04:'374c7634b083944da3a8a0b67ff6513f5e74ef2f2b1714ff06632d6aab86a35e',
  };
  for(const [owners,version] of [[['c02p06_cart','c02p06_retreat'],'v01'],[['parade'],'v04']]){
    const cg='p06-parade-'+version;
    assert.deepEqual(scenes.filter(s=>s.frames.some(f=>f.visual.cg===cg)).map(s=>s.id),owners);
    const bytes=read('assets/town/story-'+cg+'.webp');
    assert.deepEqual(problems({kind:'cg'},bytes),[]);
    const {width,height}=imageInfo(bytes);
    assert.equal(width*16,height*9);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),portraits[version]);
  }
  const at=id=>scenes.find(s=>s.id===id).frames;
  assert.deepEqual(at('c02p06_cart').slice(0,9).map(f=>f.visual.cg),Array(9).fill('p06-parade-v01'),'the cart stays in view until its last voice');
  assert.deepEqual(at('parade').filter(f=>f.visual.cg).map(f=>f.visual.cg),['c02-p06-last-parade',...Array(6).fill('p06-parade-v04')]);
  const {data,w,h}=decodePNG(read('art-concepts/remaster/batches/BT-ART-07/final-boss/parade-final-v04-candidate.png'));
  const {frames,pal}=BOSS_LOOKS[PARADE_BOSS];
  assert.notDeepEqual(frames[0],BOSS_LOOKS[FESTIVAL_CART].frames[0]);
  assert.equal(frames.length,3*12+5);
  assert.equal(new Set(frames.map(rows=>rows.join(''))).size,frames.length);
  for(const rows of frames){
    assert.equal(rows.length,h);
    assert.ok(rows.every(row=>row.length===w));
    assert.ok([...rows.join('')].every(c=>c==='.'||pal[c]));
    assert.ok(rows.slice(102).every(row=>/^\.+$/.test(row)));
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const p=(y*w+x)*4;
    assert.equal(pal[frames[0][y][x]],data[p+3]?'#'+Buffer.from(data.slice(p,p+3)).toString('hex'):undefined);
  }
});

test('V04 arms both bells and releases each on its own judgement tick, even on a dodge',()=>{
  for(const dodge of [false,true]){
    const s={},run=setup('bboss:last-parade',15,s);
    const deadlines=new Set(),poses=[],shots=[],hits=[];
    let losses=0;
    for(let i=0;i<480;i++){
      run.step({tx:dodge&&deadlines.size===2?4:0});
      syncCampaignView(s,run,{events:true});
      for(const t of s.newTelegraphs)deadlines.add(Math.round(t.judgeAt*60));
      if(!s.boss)continue;
      const frame=finalParadeFrame(s,s.boss,0)%12;
      if(frame>=5 && poses.at(-1)!==frame){
        poses.push(frame);
        if(frame===8||frame===10)shots.push(s.tick);
      }
      const lost=run.view().ledger.lost;
      if(lost>losses)hits.push(s.tick);
      losses=lost;
    }
    assert.deepEqual(poses,[5,6,7,8,9,10,11]);
    assert.deepEqual(shots,[...deadlines]);
    assert.deepEqual(hits,dodge?[]:shots);
  }
});

test('V04 keeps damage through the attack and breaks into five grounded wreck poses',()=>{
  const s={t:1,newTelegraphs:[{source:'boss',kind:'strike',pat:0,judgeAt:2.8}]};
  const pose=(hp,t=0,reduced=false)=>finalParadeFrame(s,{hp,max:100,patternRoles:['double']},t,reduced);
  assert.deepEqual([51,50,20,19].map(hp=>pose(hp)),[5,17,17,29]);
  assert.deepEqual([0,.16,.35,.5,.7].map(t=>pose(0,t)),[36,37,38,39,40]);
  assert.equal(pose(0,0,true),40);
});
