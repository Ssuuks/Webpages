import assert from 'node:assert/strict';
import test from 'node:test';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {createCampaignSession,restoreCampaignSession} from '../../assets/battle/campaign-session.js';
import {prepareLevel} from '../../assets/core.js';
import {bossLookOf,PARADE_BOSS} from '../../assets/pix/bosses.js';

const content=await createProductBattleContent();
const setup=bossId=>{
  const p=structuredClone(prepareLevel(115,1));
  const level={...p,L:90,cycle:2,rows:[],foes:[],props:[],saws:[],rocks:[],mines:[],divs:[],lanes:[],pads:[],winds:[],fires:[],
    arenaZ:1,bossHp:100000,battleProfile:{bossId},params:{...p.params,bossWalk:2},tag:'hard'};
  return createCampaignSession({content,level,runId:'parade-probe',bossGap:2,start:900,biome:'park'});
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
    assert.deepEqual(v.boss.patternRoles,[]);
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
