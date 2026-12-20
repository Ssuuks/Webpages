import test from 'node:test';
import assert from 'node:assert/strict';
import {launchLab,labContent} from '../../testlab/encounter.js';
import {syncCampaignView} from '../../assets/battle/campaign-view.js';
import {restoreCampaignSession} from '../../assets/battle/campaign-session.js';

test('BR flame shows every real bottle and projected circle, not an invented area',()=>{
  const opts={special:'flame',scenario:'boss',level:5,troops:30};
  const {session,screen}=launchLab(labContent,opts);
  let throws=0, gap=false;
  for(let i=0;i<900;i++){
    session.step({dir:0});
    syncCampaignView(screen,session,{events:true});
    const zones=session.view().flameZones;
    const fired=session.cues().some(e=>e.kind==='allied'&&e.ok&&e.sourceDef==='bspecial:flame');
    const cue=screen.ev.find(e=>e.t==='flame');
    assert.equal(!!cue,fired);
    if(cue){
      const area=zones.find(z=>z.x===cue.x&&z.z===cue.z);
      assert.equal(area?.radius,2);
      assert.ok(Math.abs(area.until-area.from-2)<1e-12);
      if(++throws===1){
        const restored=restoreCampaignSession({content:labContent,checkpoint:session.checkpoint()});
        const fresh=launchLab(labContent,opts).screen;
        syncCampaignView(fresh,restored);
        assert.deepEqual(fresh.battleFlameZones,zones);
        assert.ok(!fresh.ev.some(e=>e.t==='flame'));
      }
    }
    if(throws&&!zones)gap=true;
  }
  assert.ok(throws>=3&&gap);
});

test('flame area reads actual level radius; other three specialists do not get flame presentation',()=>{
  for(const [special,lv,radius] of [['flame',2,2.2],['flame',3,2.4],['medic',1,null],['rocket',1,null],['sniper',1,null]]){
    const {session,screen}=launchLab(labContent,{special,specialLevel:lv,scenario:'foe',level:5,troops:30,foe:'brute',foeCount:18});
    let found=false;
    for(let i=0;i<120;i++){
      session.step({dir:0});
      const zones=session.view().flameZones;
      if(radius===null)assert.equal(zones,undefined);
      else if(zones){assert.equal(zones[0].radius,radius);found=true;break;}
    }
    if(radius!==null)assert.ok(found);
  }
});
