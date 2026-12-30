import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createBattle} from '../../assets/battle/runtime.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {createRaidSession} from '../../assets/battle/raid-session.js';
import {newRaid,buildRaid,RAID,BOSS_GAP} from '../../assets/core.js';
import {biomeOf} from '../../assets/roster.js';

const content=await createProductBattleContent();

test('defense arena admission preserves each existing foe and ledger; other modes still clear the road',()=>{
  for(const kind of ['defense','campaign','endless']){
    const b=createBattle({content,config:{runId:'keep-raid-test',seed:11,squad:'bsquad:main',mode:{win:'none',kind},
      stage:{speed:0,window:{ahead:100,back:30},rows:[],props:[],foes:[{z:15,x:3,def:'bfoe:grunt',hp:10000}]},
      loadout:{specials:[],facilities:[],specialCap:4}}});
    const before=b.view().foes, state=b.state();
    assert.equal(before.length,1);
    assert.deepEqual(b.command({kind:'enterArena',boss:'bboss:desert',dz:12}),{ok:true});
    assert.equal(b.facts().phase,'arena');
    assert.ok(b.view().boss);
    assert.deepEqual(b.view().foes,kind==='defense'?before:[]);
    assert.deepEqual(b.state().stats.kills,state.stats.kills);
    assert.deepEqual(b.state().squad.ledger,state.squad.ledger);
  }
});

test('actual fixed-front defense nights 8 and 12 retain the active wave at the original bossAt',()=>{
  for(const k of [8,12]){
    // High armor is a deterministic stress fixture to isolate the transition, not a player balance target.
    const opt={k,c:1,n:100,gun:1,armor:100,fixedFront:true,facilities:[]};
    const level=buildRaid(k,1),screen=newRaid(opt);
    const b=createRaidSession({content,level,screen,runId:'retain-raid-'+k+'-100',
      biome:biomeOf(level.L).id,bossGap:BOSS_GAP,armorPerLevel:RAID.armor});
    let entered=false;
    for(let t=0;t<3500&&!b.result();t++){
      const prev=b.view();
      b.step({tx:Math.sin(t/45)*3.4});
      const v=b.view();
      if(v.boss&&!prev.boss){
        entered=true;
        assert.ok(prev.foes.length>0,'stress fixture must have surviving enemies');
        assert.ok(prev.foes.every(f=>v.foes.some(x=>x.id===f.id)),'surviving foe IDs retained at boss appearance');
        assert.ok(v.t>=screen.raid.front.bossAt&&v.t-screen.raid.front.bossAt<=2/60+1e-9);
        break;
      }
    }
    assert.ok(entered,'boss appeared');
  }
});
