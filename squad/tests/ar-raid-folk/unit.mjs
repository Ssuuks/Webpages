/* 방어전의 홀린 주민과 시설 화력(2026-12-26 사용자 결정, work/defense-remaster/RESCUE-JOIN.md).
   실제 방어전 판을 돌려 합류 · 놓침 · 결정론 · 화면 투영과, 시설이 병력에 맞춰 세지고 한 일이 화면에 나오는지 본다. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {RAID,BOSS_GAP,buildRaid,newRaid,raidRow} from '../../assets/core.js';
import {biomeOf} from '../../assets/roster.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {createRaidSession} from '../../assets/battle/raid-session.js';
import {syncCampaignView} from '../../assets/battle/campaign-view.js';
import {planFolk} from '../../assets/mode/defense.js';
import {readFileSync} from 'node:fs';
import {folkCell,folkWalkStep,FOLK_SHEET,FOLK_LOOKS,FOLK_FRAMES,FOLK_CELL} from '../../assets/pix/folk.js';

const content=await createProductBattleContent();
const ALL=['barricade','tower','lamp','bell','magazine','infirmary','mg_tower','mortar'];
function raid({k=1,c=1,n=100,facilities=[],fix=false}={}){
  const level=buildRaid(k,c,{fix}),screen=newRaid({k,c,n,gun:3,armor:3,fix,fixedFront:!fix,facilities:facilities.map(id=>({id,level:1,active:true}))});
  const b=createRaidSession({content,level,screen,runId:'folk',biome:biomeOf(level.L).id,bossGap:BOSS_GAP,armorPerLevel:RAID.armor});
  return {b,screen};
}
/** 끝까지 돌린다. at(screen)이 갈 자리를 정한다. */
function play(o,at,seen=()=>{}){
  const {b,screen}=raid(o);
  for(let i=0;i<60*120&&!b.result();i++){syncCampaignView(screen,b,{events:i>0});seen(screen);b.step({tx:at(screen),skill:true});}
  syncCampaignView(screen,b,{events:true});seen(screen);
  return {b,screen};
}
// 부대 옆을 지나는 동안(마을에 들어가기 전)에는 늦게라도 맞을 수 있다.
const next=s=>(s.folk??[]).filter(g=>g.state==='walk').sort((a,b)=>a.z-b.z)[0];
const meet=s=>next(s)?.x??0, miss=s=>-Math.sign(next(s)?.x??1)*3.5;

test('주민 무리는 우두머리가 나오기 전에 모두 도착하고 밤마다 자리가 정해져 있다',()=>{
  for(let k=1;k<=12;k++)for(const c of [1,2]){
    const row=raidRow(c,k),f=raid({k,c,n:row.n}).screen.raid.front,F=RAID.folk;
    assert.equal(f.folk.length,F.groups);
    for(const g of f.folk){
      assert.ok(g.at>=F.first&&g.at+(g.z-F.meetZ)/F.speed<f.bossAt,`${c}-${k}`);
      assert.equal(g.n,Math.max(F.min,Math.round(row.n*F.frac)));
      assert.ok(Math.abs(g.x)+F.reach<=5.1);
    }
    assert.ok(f.folk.some(g=>g.x<0)&&f.folk.some(g=>g.x>0),'좌우로 움직일 까닭이 있다');
  }
  assert.deepEqual(planFolk({...RAID.folk,groups:0},{start:50,k:1,bossAt:30,spawnZ:36}),[]);
});

test('마중 나가면 병력이 늘고 합류는 무리마다 한 번이다',()=>{
  let joins=0;
  const {b,screen}=play({},meet,s=>{joins+=s.ev.filter(e=>e.t==='folkJoin').length;});
  assert.equal(joins,RAID.folk.groups);
  assert.equal(screen.folkJoined,40);
  assert.equal(b.result().troops.gained,40);
  assert.ok(screen.folk.every(g=>g.state==='join'));
});

test('놓친 주민은 마을로 들어갈 뿐 병력이 줄지 않는다',()=>{
  const {b,screen}=play({},miss);
  assert.equal(screen.folkJoined,0);
  assert.equal(b.result().troops.gained,0);
  assert.ok(screen.folk.length>0&&screen.folk.every(g=>g.state==='home'));
  assert.deepEqual(Object.keys(b.result().troops.byCause).filter(x=>/folk/.test(x)),[]);
});

test('같은 조작이면 결과가 같고, 수리 의뢰 판에는 주민이 오지 않는다',()=>{
  const a=play({k:3},meet).b.result(),b=play({k:3},meet).b.result();
  assert.deepEqual(a.troops,b.troops);
  const fix=raid({fix:true});
  fix.b.step({tx:0});syncCampaignView(fix.screen,fix.b);
  assert.deepEqual(fix.screen.folk,[]);
});

test('공격 시설은 수비대가 클수록 세다',()=>{
  const dealt=n=>{const {b}=play({k:8,c:2,n,facilities:ALL},()=>0);
    return Object.entries(b.result().stats.damage).filter(([k])=>k.startsWith('facility:')).reduce((a,[,v])=>a+Object.values(v).reduce((x,y)=>x+y,0),0);};
  for(const id of ['tower','mg_tower','mortar'])assert.ok(content.battle.require('bfacility','bfacility:'+id).data.perTroop>0,id);
  assert.ok(dealt(200)>dealt(60)*1.5);
});

test('시설이 한 일이 화면 이벤트로 나온다',()=>{
  const seen=new Map();
  play({k:8,c:2,n:120,facilities:ALL},()=>0,s=>{for(const e of s.ev)if(e.t.startsWith('fac_'))seen.set(e.t+':'+e.id,e);});
  for(const key of ['fac_fire:tower','fac_fire:mg_tower','fac_projectile:mortar','fac_light:lamp','fac_supply:magazine'])assert.ok(seen.has(key),key+' / '+[...seen.keys()]);
  const shell=seen.get('fac_projectile:mortar');
  assert.ok(Number.isFinite(shell.hitX)&&Number.isFinite(shell.hitZ)&&shell.impactTick>0);
});

test('주민 그림은 제품 캐시에 들어 있고 모든 칸이 시트 안에 있다',()=>{
  const bytes=readFileSync(new URL('../../'+FOLK_SHEET,import.meta.url)),at=bytes.indexOf('VP8L')+9,bits=bytes.readUInt32LE(at);
  assert.deepEqual([(bits&0x3fff)+1,((bits>>14)&0x3fff)+1],[FOLK_CELL*FOLK_FRAMES,FOLK_CELL*FOLK_LOOKS]);
  assert.match(readFileSync(new URL('../../sw.js',import.meta.url),'utf8'),/'\.\/assets\/pix\/folk-walk\.webp'/);
  const seen=new Set();
  for(let g=0;g<4;g++)for(let i=0;i<3;i++)for(let t=0;t<FOLK_FRAMES;t++){
    const {sx,sy}=folkCell(g,i,t);
    assert.ok(sx>=0&&sx<FOLK_CELL*FOLK_FRAMES&&sy>=0&&sy<FOLK_CELL*FOLK_LOOKS);
    seen.add(sx+','+sy);
  }
  assert.equal(seen.size,FOLK_LOOKS*FOLK_FRAMES);
  assert.equal(new Set([0,1,2].map(i=>folkCell(0,i,0).sy)).size,3,'한 무리의 세 사람은 서로 다르게 생겼다');
});

test('주민 걸음은 움직임 줄이기에서 멈추지 않고 모든 시트 칸을 순환한다',()=>{
  for(const reduced of [false,true]){
    const rate=reduced?6:9;
    const frames=Array.from({length:FOLK_FRAMES},(_,i)=>folkCell(0,0,folkWalkStep((i+.2)/rate,reduced)).sx);
    assert.deepEqual(frames,Array.from({length:FOLK_FRAMES},(_,i)=>i*FOLK_CELL));
  }
  assert.equal(folkWalkStep(1,true),6);assert.equal(folkWalkStep(1,false),9);
});
