import test from 'node:test';
import { evidence, touchPan } from './helpers/browser-evidence.mjs';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaults, sceneReached, totalStars } from '../assets/store.js';
import { syncRaid } from '../assets/guard.js';
import { joinByProgress } from '../assets/mates.js';
import { heroesEarned } from '../assets/roster.js';
import { SCENES } from '../assets/story.js';
import { SIM } from './archived-pre-e07/core.js';

let chromium;
try { ({ chromium } = await import('playwright')); }
catch (error) { if (process.env.CI || error.code !== 'ERR_MODULE_NOT_FOUND') throw error; }

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
const OVERLAYS = ['#scrStory', '#scrJoin', '#scrNotice'];
const SETTLE = 2500;   // 늦게 뜨는 창(이야기 · 합류 · 안내)은 몇백 ms 뒤에 뜬다 — 그보다 넉넉히 기다린다

function serve() {
  const server = http.createServer((req, res) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
    catch { res.writeHead(400).end(); return; }
    if (pathname.endsWith('/')) pathname += 'index.html';
    const file = path.resolve(root, `.${pathname}`);
    if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    fs.readFile(file, (err, body) => {
      if (err) { res.writeHead(err.code === 'ENOENT' ? 404 : 500).end(); return; }
      res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' }).end(body);
    });
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

/* 진행한 저장: 그 진행까지 생길 것(동료 합류 · 수비대)을 만들고, 그때까지의 창은 본 것으로 */
function playedSave({ maxL, plays, stars }) {
  const save = defaults();
  save.maxL = maxL; save.cur = maxL; save.plays = plays; save.stars = stars;
  joinByProgress(save);
  save.acquisitions = []; // historical already-owned fixture; BR5 new ownership tested separately
  syncRaid(save);
  save.seenHeroes = heroesEarned(save.maxL, totalStars(save));
  save.story.seen = SCENES.filter((sc) => sceneReached(save, sc.when)).map((sc) => sc.id);
  save.seenSim = SIM;
  Object.assign(save.tips, { townStory: 1, story: 1, endgame: 1 });
  return save;
}


import { FACILITY_IDS } from './archived-pre-e07/facilities.js';
import { FAC, facCost, facSlots, facCount } from '../assets/defense.js';
import { raidDue, raidReward, BLUEPRINTS } from '../assets/guard.js';

const IDS=[...FACILITY_IDS], sort=a=>[...a].sort();
function fixture({L=46,levels={},scar=[],alarm=false,n=80,gun=10,coins=100000000,parts=999}={}){
  const d=playedSave({maxL:L,plays:L-1,stars:Object.fromEntries(Array.from({length:L-1},(_,i)=>[i+1,3]))});
  d.nagged=1;d.town.news=[];d.raid.pend=[];
  const r=raidDue(d);if(r&&!alarm)d.raid.done[r.L]='direct';
  d.fort.fac={...levels};d.fort.scar=scar;d.fort.gift=1;
  d.guard.n=n;d.guard.gun=gun;d.guard.armor=gun;d.guard.hurt=0;
  d.guard.units=[];d.guard.bp=Object.fromEntries(BLUEPRINTS.map(x=>[x.id,1]));
  d.coins=coins;d.parts=parts;return d;
}
async function session(browser,server,d,name,fn){
  const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  await ctx.addInitScript({content:'if(!localStorage.getItem("squad.v1"))localStorage.setItem("squad.v1",'+JSON.stringify(JSON.stringify(d))+');'});
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const rec=await evidence(ctx,page,'dr-mobile',name,errors);
  const url='http://127.0.0.1:'+server.address().port+'/squad/';
  try{
    await boot(page,url);
    await fn({page,ctx,rec,url,errors});
    assert.deepEqual(errors,[]);
  }finally{try{await rec.finish();}finally{await ctx.close();}}
}
async function boot(page,url){
  await page.goto(url);
  await page.locator('#scrTown').waitFor({state:'visible'});
  await page.waitForTimeout(SETTLE);
  for(const sel of OVERLAYS)assert.equal(await page.locator(sel).isVisible(),false,sel+' must not cover town');
}
async function fort(page){
  await page.locator('#btnFacilities').tap();
  await page.locator('#townFacilityList').getByRole('button',{name:/방어 시설/}).first().tap();
  await page.locator('#scrFort').waitFor({state:'visible'});
}
const card=(page,id)=>page.locator('#ftBody [data-facility="'+id+'"]');
const buy=(page,id)=>card(page,id).locator('button.buy');
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('squad.v1')));
const economic=d=>({coins:d.coins,parts:d.parts,fac:d.fort.fac,scar:d.fort.scar});
const info=page=>page.evaluate(()=>window.__squad.info);
async function captureTown(page,rec,expected,scar=[]){
  // Ownership is independent of viewport culling. Validate it before switching view.
  const snapshot=()=>page.evaluate(()=>({viewport:{width:innerWidth,height:innerHeight},overviewPressed:document.querySelector('#townOverview')?.getAttribute('aria-pressed'),world:window.__townWorld?.defenseFacilities}));
  try{
    await page.waitForFunction(()=>Array.isArray(window.__townWorld?.defenseFacilities.items),null,{timeout:10000});
    const initial=(await snapshot()).world;
    assert.deepEqual(sort(initial.items.map(f=>f.id)),sort(Object.keys(expected)));
    for(const f of initial.items){
      assert.equal(f.level,expected[f.id],f.id+' level');
      assert.equal(f.active,!scar.includes(f.id),f.id+' active');
    }
    await page.locator('#townOverview').tap();
    await page.waitForFunction(ids=>{
      const w=window.__townWorld?.defenseFacilities;
      return w?.view?.overview===true&&ids.every(id=>w.drawn.includes(id));
    },Object.keys(expected),{timeout:10000});
    const measured=await snapshot(),x=measured.world;
    assert.equal(measured.overviewPressed,'true');
    assert.equal(x.view.overview,true);
    assert.deepEqual(sort(x.drawn),sort(Object.keys(expected)));
    assert.deepEqual(sort(x.items.map(f=>f.id)),sort(Object.keys(expected)));
    for(const f of x.items){
      assert.equal(f.level,expected[f.id],f.id+' overview level');
      assert.equal(f.active,!scar.includes(f.id),f.id+' overview active');
    }
    console.log('DR town overview observed',JSON.stringify(measured));
    await rec.capture('town-overview');
    await page.locator('#townOverview').tap();
    await page.waitForFunction(()=>window.__townWorld?.defenseFacilities.view?.overview===false,null,{timeout:10000});
    return x;
  }catch(error){
    console.error('DR town diagnostic',JSON.stringify(await snapshot()));
    throw error;
  }
}
async function beginRaid(page){
  await page.locator('#raidBand').tap();
  await page.locator('#scrRaid').waitFor({state:'visible'});
  await page.locator('#rdGo').tap();
  await page.waitForFunction(()=>window.__squad.mode==='play'&&window.__squad.state?.raid?.front);
}
async function touchRaid(page){
  const a=await page.evaluate(()=>({x:window.__squad.state.squad.x,c:window.__squad.info.camera}));
  const cv=await page.locator('#cv').boundingBox();assert.ok(cv);
  const cd=await page.context().newCDPSession(page);
  try{
    await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cv.x+cv.width*.16,y:cv.y+cv.height*.65}]});
    await page.waitForTimeout(650);
    await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }finally{await cd.detach();}
  const b=await page.evaluate(()=>({x:window.__squad.state.squad.x,c:window.__squad.info.camera}));
  assert.ok(Math.abs(a.x-b.x)>.1);assert.deepEqual(b.c,a.c);
  return a.c;
}
async function natural(page,rec,auto,camera){
  await page.evaluate(a=>{window.__squad.auto=a;},auto);
  const samples=[],seen=new Set(),events={},deadline=Date.now()+125000;
  while(Date.now()<deadline&&!await page.locator('#scrRaidRes').isVisible()){
    if(await page.locator('#guide').isVisible()){
      await page.waitForTimeout(350);await page.locator('#guideOk').tap();continue;
    }
    const q=await page.evaluate(()=>{const a=window.__squad,i=a.info;return {phase:a.state.phase,tick:a.state.tick,camera:i.camera,pages:i.pages,lateBakes:i.lateBakes,drawMs:i.drawMs,sealed:i.sealed,events:i.raidFacilities.eventTypes,states:i.raidFacilities.states};});
    assert.deepEqual(q.camera,camera);
    assert.equal(q.lateBakes,0);
    assert.ok(Number.isFinite(q.drawMs)&&q.pages>0);
    samples.push({tick:q.tick,pages:q.pages,lateBakes:q.lateBakes,drawMs:q.drawMs,sealed:q.sealed});
    Object.assign(events,q.events);
    for(const f of q.states)if(f.cdTicks>0)seen.add('reload:'+f.id);
    for(const f of q.states)if(f.state==='BROKEN')seen.add('broken:'+f.id);
    // Only capture observed runtime states; never change ticks, HP, events or results.
    for(const [key,pred] of [['first-fire',()=>q.events.fac_fire>0],['first-break',()=>q.events.fac_break>0],['first-projectile',()=>q.events.fac_projectile>0]]){
      if(!seen.has(key)&&pred()){seen.add(key);await rec.capture(key);}
    }
    await page.waitForTimeout(150);
  }
  assert.ok(await page.locator('#scrRaidRes').isVisible(),'natural settlement not reached: '+JSON.stringify({events,samples:samples.slice(-2),seen:[...seen]}));
  const end=await page.evaluate(()=>{const a=window.__squad;return {phase:a.state.phase,fac:a.state.raid.facilities,stats:a.state.stats,events:a.info.raidFacilities.eventTypes,ledger:a.state.raid.facilityState?.ledger,data:a.data};});
  Object.assign(events,end.events);
  const ms=samples.filter(x=>x.sealed).map(x=>x.drawMs).sort((a,b)=>a-b);
  console.log('DR mobile natural metrics',JSON.stringify({phase:end.phase,events,seen:[...seen],samples:samples.length,pagesMin:Math.min(...samples.map(x=>x.pages)),pagesMax:Math.max(...samples.map(x=>x.pages)),drawMsMedian:ms[Math.floor(ms.length/2)],drawMsP95:ms[Math.floor(ms.length*.95)],lateBakesMax:Math.max(...samples.map(x=>x.lateBakes)),fac:end.fac?.map(f=>({id:f.id,state:f.state,...f.contribution}))}));
  await rec.capture('natural-result');
  return {end,seen,events};
}
async function checkResult(page,end){
  const rows=page.locator('#rrBody .facility-results li');
  assert.equal(await rows.count(),end.fac.length);
  const text=await rows.allTextContents();
  for(const f of end.fac){
    const c=f.contribution,row=text.find(t=>t.includes(FAC[f.id].name+' Lv'+f.level));
    assert.ok(row,'missing result '+f.id);
    if(c.damage>0)assert.ok(row.includes('피해 '+Math.round(c.damage).toLocaleString('ko')));
    if(c.absorbed>0)assert.ok(row.includes('흡수 '+c.absorbed+'명'));
    if(c.returned>0)assert.ok(row.includes('복귀 '+c.returned+'명'));
    if(c.activations>0)assert.ok(row.includes('작동 '+c.activations+'회'));
    if(f.state==='BROKEN')assert.match(row,/파손.*다음 전투 복구/);
    if(f.state==='INACTIVE')assert.match(row,/침식/);
  }
  assert.doesNotMatch(await page.locator('#rrBody').innerText(),/종탑 소리에.*돌아왔어요/);
  if(end.ledger)assert.equal(end.ledger.lost,end.ledger.eligible+end.ledger.returned+end.ledger.unrecoverable);
}
test('DR mobile: real 8x3 pixels, ownership and battle render at every level', {timeout:240000},async t=>{
  if(!chromium){t.skip('Playwright unavailable');return;}
  const server=await serve(),browser=await chromium.launch({headless:true});
  const pixels=new Set();
  try{
    for(const lv of [1,2,3])await t.test('all eight Lv'+lv,async()=>{
      const levels=Object.fromEntries(IDS.map(id=>[id,lv])),scar=lv===2?['lamp','mortar']:[];
      await session(browser,server,fixture({levels,scar,alarm:true}),'all-lv'+lv,async({page,rec})=>{
        const town=await captureTown(page,rec,levels,scar);
        assert.deepEqual(sort(town.items.filter(f=>!f.active).map(f=>f.id)),sort(scar));
        await fort(page);
        for(const id of IDS){
          const c=card(page,id);await c.scrollIntoViewIfNeeded();
          assert.equal(await c.getAttribute('data-level'),String(lv));
          assert.equal(await buy(page,id).isDisabled(),true);
          const a=await c.locator('canvas').evaluate(cv=>({w:cv.width,h:cv.height,pixels:cv.toDataURL(),alpha:[...cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data].filter((v,i)=>i%4===3&&v>0).length}));
          assert.deepEqual([a.w,a.h],[34,50]);assert.ok(a.alpha>0);assert.ok(!pixels.has(a.pixels),'duplicate graphic '+id+':'+lv);pixels.add(a.pixels);
          assert.equal(await c.evaluate(e=>e.classList.contains('scar')),scar.includes(id));
          await rec.capture('card-'+id);
        }
        await page.locator('#ftBack').tap();
        await beginRaid(page);
        await page.waitForFunction(ids=>ids.every(id=>window.__squad.info.raidFacilities.ownedDrawn.includes(id)),IDS,{timeout:15000});
        const a=await info(page);
        assert.deepEqual(sort(a.raidFacilities.ownedDrawn),sort(IDS));
        assert.deepEqual(sort(a.raidFacilities.states.filter(f=>f.state==='INACTIVE').map(f=>f.id)),sort(scar));
        assert.deepEqual(sort(a.raidFacilities.drawn),sort(IDS.filter(id=>!scar.includes(id))));
        for(const f of a.raidFacilities.states)assert.equal(f.level,lv);
        await rec.capture('battle-eight');
        const camera=await touchRaid(page);
        if(lv===3){
          const before=await saved(page),r=await natural(page,rec,true,camera);
          await checkResult(page,r.end);
          assert.equal(r.end.phase,'won','high investment natural victory fixture');
          assert.ok(r.events.fac_fire>0&&r.events.fac_supply>0&&r.events.fac_projectile>0&&r.events.fac_activate>0&&r.events.fac_hit>0);
          assert.ok([...r.seen].some(k=>k.startsWith('reload:')));
          const due=raidDue(before),rw=raidReward(before,due.c,due.k),after=await saved(page);
          assert.equal(after.coins-before.coins,rw.coin);assert.equal(after.parts-before.parts,rw.parts);
          assert.equal(after.raid.done[due.L],'direct');assert.equal(after.raid.drSettled.length,(before.raid.drSettled||[]).length+1);
          await page.locator('#rrTown').tap();await page.reload();await page.locator('#scrTown').waitFor({state:'visible'});
          const reloaded=await saved(page);
          assert.deepEqual(economic(reloaded),economic(after));assert.deepEqual(reloaded.raid.drSettled,after.raid.drSettled);
        }
      });
    });
    assert.equal(pixels.size,24);
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});
test('DR mobile: sparse and all-inactive ownership are not fake active facilities',{timeout:90000},async t=>{
  if(!chromium){t.skip('Playwright unavailable');return;}
  const server=await serve(),browser=await chromium.launch({headless:true});
  try{
    const levels={tower:2,mortar:1},scar=Object.keys(levels);
    await session(browser,server,fixture({levels,scar,alarm:true}),'all-inactive',async({page,rec})=>{
      await captureTown(page,rec,levels,scar);await fort(page);
      for(const id of IDS.filter(id=>!levels[id])){
        assert.equal(await card(page,id).getAttribute('data-level'),'0');assert.match(await card(page,id).innerText(),/건설 전/);
      }
      await page.locator('#ftBack').tap();await beginRaid(page);
      await page.waitForFunction(ids=>ids.every(id=>window.__squad.info.raidFacilities.ownedDrawn.includes(id)),scar);
      const q=await info(page);
      assert.deepEqual(sort(q.raidFacilities.ownedDrawn),sort(scar));assert.deepEqual(q.raidFacilities.drawn,[]);
      assert.ok(q.raidFacilities.states.every(f=>f.state==='INACTIVE'));
      assert.equal(await page.evaluate(()=>!!window.__squad.state.raid.facilityState),false);
      await rec.capture('inactive-battle');
    });
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});
test('DR mobile: actual purchase and upgrade, stale-tab duplicate and refusal',{timeout:180000},async t=>{
  if(!chromium){t.skip('Playwright unavailable');return;}
  const server=await serve(),browser=await chromium.launch({headless:true});
  try{
    const d=fixture(),legacy=IDS.slice(0,6);d.fort.fac=Object.fromEntries(legacy.slice(0,facSlots(d)).map(id=>[id,1]));
    await session(browser,server,d,'purchase-race',async({page,ctx,rec,url,errors})=>{
      await fort(page);const unused=legacy.find(id=>!d.fort.fac[id]);
      if(unused)assert.equal(await buy(page,unused).isDisabled(),true);
      const second=await ctx.newPage();second.on('pageerror',e=>errors.push(e.message));await boot(second,url);await fort(second);
      const before=await saved(page),cost=facCost(before,'mg_tower');
      assert.equal(await buy(page,'mg_tower').isEnabled(),true);assert.equal(await buy(second,'mg_tower').isEnabled(),true);
      await Promise.all([buy(page,'mg_tower').tap(),buy(second,'mg_tower').tap()]);
      await page.waitForFunction(()=>JSON.parse(localStorage.getItem('squad.v1')).fort.fac.mg_tower===1);
      await page.waitForTimeout(500);
      const after=await saved(page);
      assert.equal(after.fort.fac.mg_tower,1);assert.equal(after.coins,before.coins-cost.coin);assert.equal(after.parts,before.parts-cost.parts);assert.equal(facCount(after),facCount(before));
      await second.close();await page.reload();await page.locator('#scrTown').waitFor({state:'visible'});await fort(page);
      for(const [id,lv] of [['mg_tower',1],['mg_tower',2],['mortar',0],['mortar',1],['mortar',2]]){
        const b=await saved(page),c=facCost(b,id);
        assert.equal(await card(page,id).getAttribute('data-level'),String(lv));
        await buy(page,id).tap();await page.waitForFunction(({id,lv})=>JSON.parse(localStorage.getItem('squad.v1')).fort.fac[id]===lv+1,{id,lv});
        await page.waitForFunction(({id,lv})=>document.querySelector('[data-facility="'+id+'"]').dataset.level===String(lv+1),{id,lv});
        const a=await saved(page);assert.equal(a.coins,b.coins-c.coin);assert.equal(a.parts,b.parts-c.parts);assert.equal(facCount(a),facCount(before));
      }
      assert.equal(await buy(page,'mg_tower').isDisabled(),true);assert.equal(await buy(page,'mortar').isDisabled(),true);
      await rec.capture('upgraded-dedicated-slots');
      await page.locator('#ftBack').tap();await page.reload();await page.locator('#scrTown').waitFor({state:'visible'});
      const a=await saved(page);assert.equal(a.fort.fac.mg_tower,3);assert.equal(a.fort.fac.mortar,3);
    });
    for(const [name,opt,ids] of [
      ['locked',{L:29},['mg_tower','mortar']],
      ['mortar-locked',{L:44},['mortar']],
      ['alarm',{alarm:true},IDS],
      ['cashless',{coins:0},IDS]
    ])await t.test(name,async()=>{
      await session(browser,server,fixture(opt),name,async({page,rec})=>{
        await fort(page);const before=await saved(page);
        for(const id of ids)assert.equal(await buy(page,id).isDisabled(),true,id);
        assert.deepEqual(economic(await saved(page)),economic(before));await rec.capture('refused');
      });
    });
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});
test('DR mobile: natural facility damage/break and free retry recovery',{timeout:190000},async()=>{
  if(!chromium)throw Error('Playwright unavailable');
  const server=await serve(),browser=await chromium.launch({headless:true});
  try{
    const levels=Object.fromEntries(IDS.map(id=>[id,1]));
    await session(browser,server,fixture({levels,alarm:true,n:12,gun:0}),'break-retry',async({page,rec})=>{
      const before=await saved(page);await beginRaid(page);const camera=await touchRaid(page);
      const r=await natural(page,rec,false,camera);await checkResult(page,r.end);
      assert.equal(r.end.phase,'lost');
      const broken=r.end.fac.filter(f=>f.state==='BROKEN').map(f=>f.id);
      assert.ok(broken.length>0,'no natural break observed in selected stress fixture');
      const after=await saved(page);
      assert.deepEqual(economic(after),economic(before));
      assert.equal(after.raid.drSettled.length,(before.raid.drSettled||[]).length+1);
      await page.locator('#rrAgain').tap();
      await page.waitForFunction(()=>window.__squad.mode==='play'&&window.__squad.state?.raid?.front);
      const retry=await page.evaluate(()=>window.__squad.state.raid.facilities);
      for(const id of broken){const f=retry.find(f=>f.id===id);assert.equal(f.state,'READY');assert.equal(f.hp,f.maxHp);}
      assert.deepEqual(economic(await saved(page)),economic(before));await rec.capture('free-retry-restored');
    });
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});


// Test A: current-version side/direct settlement interleavings. No save or result
// is fabricated; test scheduling only delays storage notification relative to UI click.
import {autoCalc,autoCost,hireCost,sideReward} from '../assets/defense.js';
function settlementFixture(hire,direct=false){
  const d=fixture({L:hire?61:46,levels:{tower:3,barricade:3,mg_tower:3,mortar:3},alarm:true,n:direct&&hire?1000:120,gun:10});
  if(hire){
    d.endSeen=1;d.cycle=2;d.cyc[2]={maxL:6,cur:6,stars:{1:3,2:3,3:3,4:3,5:3},best:{},fails:{}};
    d.raid={...d.raid,c:2,done:{},pend:[]};syncRaid(d);
    d.story.seen=SCENES.map(s=>s.id);d.town.news=[];
  }
  return d;
}
async function briefing(page){
  await page.locator('#raidBand').tap();await page.locator('#scrRaid').waitFor({state:'visible'});
}
async function sibling(page,url,errors){
  const wait=page.waitForEvent('popup');
  await page.evaluate(url=>{window.__drRacePeer=window.open(url,'drRacePeer');},url);
  const peer=await wait;
  peer.on('pageerror',e=>errors.push(e.message));
  await peer.locator('#scrTown').waitFor({state:'visible'});await peer.waitForTimeout(SETTLE);
  return peer;
}
function quoteCheck(d,brief){
  const due=raidDue(d),calc=autoCalc(d,due.c,due.k,{});
  assert.ok(calc.Q>0);assert.equal(calc.F,0);
  assert.equal(brief.line,calc.summary);assert.equal(brief.odds,'막을 확률 '+Math.round(100*calc.p)+'%');
}
async function readBrief(page){return page.evaluate(()=>({line:document.querySelector('#rdCalc').textContent,odds:document.querySelector('#rdAutoOdds').textContent}));}
async function resultFlag(page){return page.evaluate(()=>({visible:!document.querySelector('#scrRaidRes').hidden,title:document.querySelector('#rrTitle').textContent}));}
test('DR settlement race: same-version auto/hire contenders and stale side after natural direct win',{timeout:360000},async t=>{
  if(!chromium)throw Error('Playwright unavailable');
  const server=await serve(),browser=await chromium.launch({headless:true});
  try{
    for(const [first,second] of [['rdAuto','rdAuto'],['rdHire','rdHire'],['rdAuto','rdHire']]){
      await t.test(first+' versus '+second,async()=>{
        await session(browser,server,settlementFixture(first==='rdHire'||second==='rdHire'),'race-'+first+'-'+second,async({page,rec,url,errors})=>{
          const peer=await sibling(page,url,errors);await briefing(page);await briefing(peer);
          const before=await saved(page),due=raidDue(before);
          assert.ok(due);quoteCheck(before,await readBrief(page));
          assert.equal(await page.locator('#'+first).isEnabled(),true);
          assert.equal(await peer.locator('#'+second).isEnabled(),true);
          // Same-origin two windows, one browser task: no intervening storage event.
          // Actual DOM click handlers, not direct calls to engine or store.
          const observed=await page.evaluate(([a,b,L])=>{
            const peer=window.__drRacePeer;
            const done=w=>w.__squad.data.raid.done[L]||null;
            const initial=[done(window),done(peer)];
            document.getElementById(a).click();
            const between=[done(window),done(peer)];
            peer.document.getElementById(b).click();
            return {initial,between,immediate:[done(window),done(peer)]};
          },[first,second,due.L]);
          await page.waitForFunction(()=>document.querySelector('#scrRaid').hidden,null,{timeout:10000});
          await peer.waitForFunction(()=>document.querySelector('#scrRaid').hidden,null,{timeout:10000});
          const results=[await resultFlag(page),await resultFlag(peer)],after=await saved(page);
          console.log('DR settlement side race',JSON.stringify({first,second,due,observed,results,before:{coins:before.coins,parts:before.parts,woke:before.raid.woke},after:{coins:after.coins,parts:after.parts,woke:after.raid.woke,done:after.raid.done[due.L]}}));
          await rec.capture('side-race-result');
          assert.deepEqual(observed.initial,[null,null]);
          assert.equal(results.filter(x=>x.visible).length,1,'two independent side results for one alert');
          const done=after.raid.done[due.L];
          assert.ok(['auto','hire','lost'].includes(done));
          const cost=done==='hire'?hireCost(before,due.k):autoCost(before);
          const rw=done==='lost'?{coin:0,parts:0}:sideReward(before,due.c,due.k,done);
          assert.equal(after.coins,before.coins-cost+rw.coin);
          assert.equal(after.parts,before.parts+rw.parts);
        });
      });
    }
    for(const side of ['rdAuto','rdHire']){
      await t.test('natural direct win versus stale '+side,async()=>{
        await session(browser,server,settlementFixture(side==='rdHire',true),'race-direct-'+side,async({page,rec,url,errors})=>{
          const peer=await sibling(page,url,errors);await briefing(peer);
          const before=await saved(page),due=raidDue(before);
          assert.ok(due);assert.equal(await peer.locator('#'+side).isEnabled(),true);
          // Hold the actual shared Web Lock while the natural direct result queues.
          // Enqueue the still-open side briefing before releasing it, so direct wins
          // FIFO and side enters with a stale quote. No state/settlement is fabricated.
          await peer.evaluate(async({L,side})=>{
            window.__drRaceObserved=null;
            window.__drRaceCommitted=null;
            window.addEventListener('storage',e=>{
              if(e.key!=='squad.v1'||!e.newValue||window.__drRaceCommitted)return;
              const d=JSON.parse(e.newValue);
              if(d.raid?.done?.[L]==='direct')window.__drRaceCommitted={coins:d.coins,parts:d.parts,claim:d.raid.drSettled,done:d.raid.done[L]};
            });
            await new Promise((resolve,reject)=>{
              navigator.locks.request('squad.v1:settlement',()=>new Promise(release=>{
                window.__releaseDRRace=release;resolve();
              })).catch(reject);
            });
          },{L:due.L,side});
          try{
            await beginRaid(page);const camera=await touchRaid(page);
            const race=peer.evaluate(async({L,side})=>{
              const pending=async()=>(await navigator.locks.query()).pending.filter(x=>x.name==='squad.v1:settlement').length;
              const deadline=performance.now()+110000;
              while(await pending()<1&&performance.now()<deadline)await new Promise(r=>setTimeout(r,50));
              if(await pending()!==1)throw Error('direct settlement did not queue first');
              const button=document.getElementById(side),stale=window.__squad.data.raid.done[L]||null;
              if(button.disabled||stale!==null)throw Error('side briefing not stale/enabled: '+JSON.stringify({stale,disabled:button.disabled}));
              button.click();
              const until=performance.now()+5000;
              while(await pending()<2&&performance.now()<until)await new Promise(r=>setTimeout(r,20));
              window.__drRaceObserved={stale,pending:await pending(),buttonDisabled:button.disabled};
              if(window.__drRaceObserved.pending!==2)throw Error('both actual settlement requests not queued');
              window.__releaseDRRace();
            },{L:due.L,side});
            const [r]=await Promise.all([natural(page,rec,true,camera),race]);assert.equal(r.end.phase,'won');
            await peer.waitForFunction(()=>window.__drRaceCommitted!==null&&document.querySelector('#scrRaid').hidden,null,{timeout:10000});
          }finally{await peer.evaluate(()=>window.__releaseDRRace?.()).catch(()=>{});}
          const observed=await peer.evaluate(()=>({...window.__drRaceObserved,committed:window.__drRaceCommitted})),after=await saved(page),result=await resultFlag(peer);
          console.log('DR settlement direct race',JSON.stringify({side,due,observed,result,after:{coins:after.coins,parts:after.parts,claim:after.raid.drSettled,done:after.raid.done[due.L]}}));
          assert.equal(observed.stale,null,'must exercise stale briefing before direct save');
          assert.equal(observed.pending,2,'direct and side both actually queued');
          assert.equal(result.visible,false,'stale side must not show a second settlement');
          assert.equal(after.raid.done[due.L],'direct');
          assert.equal(after.coins,observed.committed.coins);assert.equal(after.parts,observed.committed.parts);
          assert.deepEqual(after.raid.drSettled,observed.committed.claim);
          const rw=raidReward(before,due.c,due.k);
          assert.equal(after.coins,before.coins+rw.coin);assert.equal(after.parts,before.parts+rw.parts);
        });
      });
    }
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});
