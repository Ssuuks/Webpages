// Number gates of chapter one (user decision 2026-12-25, CD-BAL-DESIGN §3.15): every number cell rises while it is shot, the end is fixed per
// stage but the colour that ends higher is not predictable, every cell lets shots through, and each rise is seen and heard.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {createCampaignSession,restoreCampaignSession} from '../../assets/battle/campaign-session.js';
import {newCampaignDisplay,syncCampaignView} from '../../assets/battle/campaign-view.js';
import {prepareC01CampaignLevel} from '../../assets/mode/c01-campaign.js';
import {mapHpScale} from '../../assets/mode/map-types.js';
import {C1_LEVELS,worldOf} from '../../assets/c1.js';
import {BOSS_GAP} from '../../assets/core.js';

const content=await createProductBattleContent(),levels=Array.from({length:C1_LEVELS},(_,i)=>prepareC01CampaignLevel(i+1));
const rows=levels.flatMap(lv=>lv.rows.filter(r=>!r.cells.some(c=>c.op==='unit')).map(r=>({L:lv.L,par:lv.par,n:r.ng,cells:r.cells})));
const adds=r=>r.cells.filter(c=>c.op==='add'),red=r=>adds(r).find(c=>c.v0<0),blue=r=>adds(r).filter(c=>c.v0>0).sort((a,b)=>b.v0-a.v0)[0];

test('every number cell of chapter one rises while it is shot, and a red one always ends blue',()=>{
  assert.ok(rows.length>400);
  for(const r of rows)for(const c of adds(r)){assert.ok(c.step>0&&c.cap>c.v0&&c.v===c.v0,'L'+r.L);assert.ok(c.cap>0,'L'+r.L);}
});
test('neither colour is the sure answer: both end highest about as often, in every region',()=>{
  const choice=rows.filter(r=>red(r)&&blue(r)),wins=choice.filter(r=>red(r).cap>blue(r).cap);
  assert.ok(wins.length>=choice.length*.4&&wins.length<=choice.length*.6,wins.length+'/'+choice.length);
  for(let w=0;w<6;w++){const here=choice.filter(r=>worldOf(r.L)===w),n=here.filter(r=>red(r).cap>blue(r).cap).length;assert.ok(n&&n<here.length,'region '+w);}
  const again=prepareC01CampaignLevel(97);assert.deepEqual(again.rows,levels[96].rows);
});
test('the pace of a red cell gives its end away in no row: it follows the average end',()=>{
  // The start shows the size of the row (.6 of the good cell); 2.4 s of the expected fire would bring it to 1.05 of it.
  for(const r of rows.filter(r=>red(r)&&blue(r))){
    const c=red(r),up=-c.v0/.6,pace=2.4*r.n/((1.05+.6)*up)/mapHpScale(r.par),slack=.6/-c.v0;
    if(-c.v0>3)assert.ok(Math.abs(c.step/pace-1)<=slack,`L${r.L} ${c.step} ${pace}`);
  }
});

const start=(cell,weapon)=>{
  const level=structuredClone(prepareC01CampaignLevel(60));
  for(const k of ['rows','foes','props','saws','rocks','mines','fires','winds','divs'])level[k]=[];
  level.rows=[{id:1,z:40,done:false,chosen:-1,ng:50,src:'gate',kind:'plain',cells:[{op:'add',acc:0,hitT:-9,x0:-5,x1:5,v:cell.v0,...cell}]}];
  level.props=[{id:2,kind:'wall',x0:-4.9,x1:4.9,z:43,hp:1e7,max:1e7,alive:true,hitT:-9}];
  return {level,session:createCampaignSession({content,level,runId:'gate',biome:'forest',bossGap:BOSS_GAP,start:50,fire:5,weapon,growthV3:true})};
};
const wallHp=s=>s.view().field.props.find(p=>p.def==='bprop:wall')?.hp;
/** Damage that reaches the wall behind the gate, before and after the cell is full. */
function shoot(cell,{weapon,restore=false,oldCheckpoint=false}={}){
  let {session:s}=start(cell,weapon),full=null,before=0,after=0,last=null;
  let restored=false;
  while(!s.result()&&s.view().squad.z<39){
    s.step({tx:0,skill:false});
    const g=s.view().gates[0],hp=wallHp(s);
    if(last!==null&&hp!==undefined){if(full===null)before+=last-hp;else after+=last-hp;}
    last=hp??last;
    if(full===null&&g?.value===cell.cap)full=s.view().squad.z;
    if(restore&&!restored&&g?.value>cell.v0&&g.value<cell.cap){
      const checkpoint=JSON.parse(JSON.stringify(s.checkpoint()));
      if(oldCheckpoint){
        // Remove only the newly added gate flag from a checkpoint to model
        // an active run made before the user changed this rule.
        const walk=o=>{if(o&&typeof o==='object'){delete o.projectileThrough;Object.values(o).forEach(walk);}};
        walk(checkpoint);
      }
      s=restoreCampaignSession({content,checkpoint});restored=true;
    }
  }
  return {full,before,after,value:s.view().gates[0]?.value,restored};
}
test('number cells pass shots before and after filling while their value still rises, including restored active runs',()=>{
  const cell={v0:-20,step:4,cap:30};
  const baseline=shoot(cell);
  assert.ok(baseline.full!==null&&baseline.full<30,'filled on the way');
  assert.equal(baseline.value,30);
  assert.ok(baseline.before>0&&baseline.after>0);
  for(const oldCheckpoint of [false,true]){
    const r=shoot(cell,{restore:true,oldCheckpoint});
    assert.ok(r.restored);
    assert.deepEqual({...r,restored:false},baseline);
  }
  const rising=shoot({v0:-20,step:4,cap:1e6});
  assert.equal(rising.full,null);assert.ok(rising.before>0);assert.ok(rising.value>-20);
});
test('each rise flashes, clicks and sparks; the turn and the full cell are told once; a restored screen repeats nothing',()=>{
  const {level,session}=start({v0:-20,step:4,cap:30}),screen=newCampaignDisplay(level,{fire:5}),cell=screen.rows[0].cells[0],seen=[];
  syncCampaignView(screen,session,{events:true});
  let restored=0;
  while(!session.result()&&session.view().squad.z<39){
    session.step({tx:0,skill:false});
    const was=cell.v,ev=(syncCampaignView(screen,session,{events:true}),screen.ev);
    const mine=ev.filter(e=>['tick','flip','capped'].includes(e.t));
    if(cell.v>was){assert.equal(mine.filter(e=>e.t==='tick').length,1);assert.equal(cell.hitT,session.view().t);assert.equal(mine[0].row,1);assert.equal(mine[0].v,cell.v);}
    else assert.equal(mine.filter(e=>e.t==='tick').length,0);
    seen.push(...mine.map(e=>e.t));
    if(!restored&&cell.v>0){restored=1;const s2=restoreCampaignSession({content,checkpoint:JSON.parse(JSON.stringify(session.checkpoint()))}),again=newCampaignDisplay(level,{fire:5});
      assert.deepEqual((syncCampaignView(again,s2,{events:true}),again.ev).filter(e=>['tick','flip','capped'].includes(e.t)),[]);assert.equal(again.rows[0].cells[0].v,cell.v);}
  }
  assert.ok(seen.filter(t=>t==='tick').length>5);
  assert.deepEqual(seen.filter(t=>t!=='tick'),['flip','capped']);
});
