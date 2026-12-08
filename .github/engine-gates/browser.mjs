/* Pinned-PR CI supplement; controlled result injection tests settlement, not natural combat. */
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { evidence } from './helpers/browser-evidence.mjs';
import * as C from '../assets/core.js';
import * as R from '../assets/roster.js';
import * as D from '../assets/defense.js';
import { defaults,totalStars } from '../assets/store.js';
import { syncRaid } from '../assets/guard.js';
import { joinByProgress } from '../assets/mates.js';
import { SCENES } from '../assets/story.js';
import { syncBond } from '../assets/bond.js';
const gate=process.env.ENGINE_GATE;
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
  let file;try{let p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(p.endsWith('/'))p+='index.html';file=path.resolve(root,'.'+p);}catch{res.writeHead(400).end();return;}
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(file,(e,b)=>{if(e)res.writeHead(e.code==='ENOENT'?404:500).end();else res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'}).end(b);});
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+'/squad/';
const browser=await chromium.launch({headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
test.after(async()=>{await browser.close();await new Promise(resolve=>server.close(resolve));});
function playedSave(){
  const d=defaults();d.maxL=61;d.cur=61;d.cycle=2;d.endSeen=1;d.plays=70;
  d.stars=Object.fromEntries(Array.from({length:60},(_,i)=>[i+1,2]));
  d.cyc[2]={maxL:31,cur:31,stars:{},best:{},fails:{}};
  d.coins=10000;d.parts=100;d.pets.got=1;d.nagged=1;
  joinByProgress(d);
  d.raid={...d.raid,c:2,done:Object.fromEntries(Array.from({length:C.RAID.n},(_,i)=>[C.raidL(i+1),'pass']))};
  syncRaid(d);D.syncDefense(d);
  d.seenHeroes=R.heroesEarned(d.maxL,totalStars(d));d.story.seen=SCENES.map(sc=>sc.id);d.seenSim=C.SIM;
  Object.assign(d.tips,{townStory:1,story:1,endgame:1});syncBond(d,[]);d.town.news=[];return d;
}
async function ctxFor(d,snap){
  const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  await ctx.addInitScript(({d,snap})=>{if(!localStorage.getItem('gate-fixture-init')){
    localStorage.setItem('squad.v1',JSON.stringify(d));if(snap)localStorage.setItem('squad.run.v1',JSON.stringify(snap));
    localStorage.setItem('gate-fixture-init','1');
  }},{d,snap});return ctx;
}
async function pageFor(ctx,scenario){
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push('pageerror: '+e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text());});
  page.on('response',r=>{if(r.status()===404)errors.push('404: '+r.url());});
  const record=await evidence(ctx,page,'engine-gate-'+gate,scenario,errors);
  try{await page.goto(url);await page.locator('#scrTown').waitFor({state:'visible',timeout:15000});
    await page.waitForTimeout(2500);
    for(const id of ['#scrStory','#scrJoin','#scrNotice'])assert.equal(await page.locator(id).isVisible(),false,id+' overlay');
    return {page,errors,record};
  }catch(e){await record.finish();throw e;}
}
const read=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('squad.v1')));
const visible=(p,id)=>p.locator(id).waitFor({state:'visible',timeout:15000});
async function fort(p){await p.locator('#btnFacilities').tap();await p.locator('#townFacilityList').getByRole('button',{name:/방어 시설/}).tap();await visible(p,'#scrFort');}
async function life(p,record){
  await p.locator('#btnTownMenu').tap();await p.locator('#btnTownDecor').tap();await visible(p,'#scrDeco');
  assert.match(await p.locator('#decoLife').innerText(),/휴게소 식당 · [1-3]단계/);await record.capture('life');
  await p.locator('#decoShopTab').tap();assert.equal(await p.locator('#decoShopWhy').isVisible(),false);
  assert.ok(await p.locator('#decoShopItems button:enabled').count()>0);await record.capture('shop');
  await p.locator('#scrDeco').getByRole('button',{name:'닫기',exact:true}).tap();await visible(p,'#scrTown');
  await p.locator('#btnFacilities').tap();await p.locator('#townFacilityList').getByRole('button',{name:/의뢰 게시판/}).tap();await visible(p,'#scrQuests');
  assert.equal(await p.locator('#fieldQuestAlert').isVisible(),false);assert.ok(await p.locator('#fieldQuestList .field-quest:enabled').count()>0);await record.capture('quests');
  await p.locator('#scrQuests').getByRole('button',{name:'닫기',exact:true}).first().tap();await visible(p,'#scrTown');
}
const mark=['shop','quests','diner'];
const win=p=>p.evaluate(()=>{const s=window.__squad.state;s.phase='won';s.endT=2;});
if(gate==='111'){
  for(const scenario of ['mark-only','mixed-paid','mixed-free-no-funds'])test(scenario,async()=>{
    const d=playedSave();d.fort.mark=mark.slice();d.fort.scar=scenario==='mark-only'?[]:['tower'];d.fort.sleep=0;
    if(scenario==='mixed-free-no-funds'){d.coins=0;d.parts=0;}
    const ctx=await ctxFor(d);let a;
    try{
      a=await pageFor(ctx,scenario);const p=a.page;
      if(scenario!=='mixed-free-no-funds')await life(p,a.record);
      const before=await read(p);await fort(p);await a.record.capture('fort-before');
      const paid=p.getByRole('button',{name:/재화로 복구/}),free=p.getByRole('button',{name:/복구 의뢰 · 무료/});
      if(scenario==='mark-only'){
        assert.equal(await paid.count(),0);assert.equal(await free.count(),0);
        assert.doesNotMatch(await p.locator('#ftBody').innerText(),/고칠 곳|가동 중단/);
      }else{
        assert.match(await p.locator('#ftBody').innerText(),/감시탑 침식/);
        assert.doesNotMatch(await p.locator('#ftBody').innerText(),/휴게소 식당 침식|의뢰 게시판 침식|꾸미기 상점 침식/);
        if(scenario==='mixed-paid'){
          assert.equal(await paid.isEnabled(),true);const cost=D.repairCost(before);await paid.tap();
          const after=await read(p);assert.equal(after.coins,before.coins-cost.coin);assert.equal(after.parts,before.parts-cost.parts);
        }else{
          assert.equal(await paid.isDisabled(),true);assert.equal(await free.isEnabled(),true);await free.tap();
          await p.waitForFunction(()=>window.__squad.mode==='play'&&window.__squad.state.raid.fix);await a.record.capture('free-combat');
          await win(p);await visible(p,'#scrRaidRes');assert.match(await p.locator('#rrTitle').innerText(),/고쳤어요/);
          const after=await read(p);assert.equal(after.coins,before.coins);assert.equal(after.parts,before.parts);
        }
      }
      const after=await read(p);assert.deepEqual(after.fort.mark,mark);assert.deepEqual(after.fort.scar,[]);
      if(scenario==='mark-only'){assert.equal(after.coins,before.coins);assert.equal(after.parts,before.parts);}else assert.ok(after.fort.fixed.tower);
      await a.record.capture('after');assert.deepEqual(a.errors,[]);
    }finally{try{await a?.record.finish();}finally{await ctx.close();}}
  });
}else if(gate==='112'){
  test('legacy endless resume and real abandon settlement',async()=>{
    const d=playedSave();
    const s=C.newEndless({seed:11,start:C.START_N,fire:10,hero:{id:'mungchi',lv:5},build:2,unl:3,ammoOpen:R.AMMO_IDS2.slice(),relicsOpen:R.RELIC_IDS.filter(id=>!R.RELIC_CUT.includes(id)),dawn:1,relics:['boots']});
    s.endless.seg=3;s.endless.offer=C.relicOfferFor(s);s.endless.bank=120;
    const snap={v:1,sim:C.SIM,mode:'endless',id:'legacy-dawn-ci',L:s.L,seed:11,start:C.START_N,fire:10,hero:s.hero,state:C.snapshot(s)};
    const ctx=await ctxFor(d,snap);let a;
    try{
      a=await pageFor(ctx,'legacy-resume');const p=a.page;await p.locator('#resumeGo').tap();await visible(p,'#scrPause');
      const actual=await p.evaluate(async()=>{const C=await import('/squad/assets/core.js');const s=window.__squad.state;return {dawn:s.endless.dawn,relics:s.endless.relics,offer:s.endless.offer,hash:C.stateHash(s)};});
      assert.equal(actual.dawn,1);assert.deepEqual(actual.relics,s.endless.relics);assert.deepEqual(actual.offer,s.endless.offer);assert.equal(actual.hash,C.stateHash(s));await a.record.capture('legacy-resumed');
      await p.locator('#pSaveQuit').tap();await visible(p,'#scrTown');const before=await read(p);
      await p.locator('#resumeDrop').tap();await p.locator('#resumeDropYes').tap();await p.waitForFunction(()=>window.__squad.data.lastRunId==='legacy-dawn-ci');
      const after=await read(p);assert.equal(after.endless.runs,before.endless.runs+1);assert.ok(after.coins>before.coins);
      assert.equal(await p.evaluate(()=>localStorage.getItem('squad.run.v1')),null);
      await p.evaluate(snap=>localStorage.setItem('squad.run.v1',JSON.stringify(snap)),snap);
      await p.reload();await visible(p,'#scrTown');assert.equal(await p.locator('#resumeCard').isVisible(),false);
      const again=await read(p);assert.equal(again.coins,after.coins);assert.equal(again.endless.runs,after.endless.runs);await a.record.capture('legacy-settled');assert.deepEqual(a.errors,[]);
    }finally{try{await a?.record.finish();}finally{await ctx.close();}}
  });
}else if(gate==='113'){
  function campaign(){
    const d=playedSave();d.cyc[2].stars=Object.fromEntries(Array.from({length:9},(_,i)=>[i+1,2]));d.cyc[2].maxL=10;d.cyc[2].cur=10;
    const lv=C.prepareLevel(10,2),s=C.newGame(lv,C.expectLoadout(10,2));
    return {d,snap:{v:1,sim:C.SIM,id:'same-king-ci',L:10,cycle:2,attempt:lv.attempt,bare:!!lv.bare,start:s.squad.n,fire:s.fireLv,hero:s.hero,par:lv.par,state:C.snapshot(s)}};
  }
  async function resume(p){await p.locator('#resumeGo').tap();await visible(p,'#scrPause');await p.locator('#pResume').tap();await p.waitForFunction(()=>window.__squad.mode==='play');}
  test('actual same-origin two tabs concurrent same-run settlement (controlled win)',async()=>{
    const {d,snap}=campaign(),ctx=await ctxFor(d,snap);let a,b;
    try{
      a=await pageFor(ctx,'tab-a');b=await pageFor(ctx,'tab-b');
      await Promise.all([a.page,b.page].map(p=>p.locator('#resumeGo').tap()));
      await Promise.all([a.page,b.page].map(p=>visible(p,'#scrPause')));
      const before=await read(a.page);
      await Promise.all([a.page,b.page].map(p=>p.locator('#pResume').tap()));
      await Promise.all([a.page,b.page].map(p=>p.waitForFunction(()=>window.__squad.mode==='play')));
      await Promise.all([a.page,b.page].map(win));await Promise.all([a.page,b.page].map(p=>visible(p,'#scrResult')));
      const after=await read(a.page),events=await a.page.evaluate(()=>JSON.parse(localStorage.getItem('squad-partslog')||'[]').filter(e=>e.reason==='campaign-king-first'&&e.runId==='same-king-ci'));
      console.log(JSON.stringify({before:{coins:before.coins,parts:before.parts},after:{coins:after.coins,parts:after.parts,lastRunId:after.lastRunId},events,resultTexts:await Promise.all([a.page,b.page].map(p=>p.locator('#scrResult').innerText()))}));
      assert.equal(after.lastRunId,'same-king-ci');assert.equal(after.parts,before.parts+R.CALL.egg);assert.equal(events.length,1);assert.equal(events[0].delta,R.CALL.egg);assert.ok(after.cyc[2].stars[10]>0);
      await a.record.capture('settled');await b.record.capture('settled');assert.deepEqual(a.errors,[]);assert.deepEqual(b.errors,[]);
    }finally{try{await a?.record.finish();await b?.record.finish();}finally{await ctx.close();}}
  });
  test('storage failure during settlement preserves persisted data and memory reward',async()=>{
    const {d,snap}=campaign(),ctx=await ctxFor(d,snap);let a;
    try{
      a=await pageFor(ctx,'write-failure');const p=a.page;await resume(p);const before=await read(p);
      await p.evaluate(()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='squad.v1'||k==='squad-partslog')throw new DOMException('CI blocked write','QuotaExceededError');return set.call(this,k,v);};});
      await win(p);await visible(p,'#scrResult');const after=await read(p);assert.deepEqual(after,before);
      const mem=await p.evaluate(()=>({parts:window.__squad.data.parts,lastRunId:window.__squad.data.lastRunId}));
      assert.equal(mem.parts,before.parts+R.CALL.egg);assert.equal(mem.lastRunId,'same-king-ci');await a.record.capture('write-failure');assert.deepEqual(a.errors,[]);
    }finally{try{await a?.record.finish();}finally{await ctx.close();}}
  });
}else throw new Error('unknown ENGINE_GATE '+gate);
