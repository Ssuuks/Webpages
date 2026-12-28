import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {villageAlerts,prepAlerts,alertAt,paintMenuAlerts} from '../../assets/alerts.js';
import {defaults} from '../../assets/store.js';
const save=(o={})=>Object.assign(defaults(),{coins:0},o);
const on={settled:true,guardOpen:true};
const read=name=>readFileSync(new URL('../../assets/'+name,import.meta.url),'utf8');

test('nothing to do means no mark, and an unsettled village has none',()=>{
  assert.deepEqual(villageAlerts(save(),on),[]);
  assert.deepEqual(villageAlerts(save(),{newHero:true}),[]);
});
test('sortie upgrades never call from the village; they mark the prep screen',()=>{
  const rich=save({coins:1e6});
  assert.ok(villageAlerts(rich,on).every(x=>x.path[0]==='social'),'only the campfire level-up is left in the village');
  assert.deepEqual(prepAlerts(rich).map(x=>[x.kind,...x.path]),[['growth','upgrade','start'],['growth','upgrade','fire'],['growth','upgrade','coin']]);
  assert.equal(alertAt(prepAlerts(save()),'upgrade'),'');
  const fresh=prepAlerts(save(),[{id:'rapid',section:'ldAmmoWrap'}]);
  assert.deepEqual([alertAt(fresh,'loadout'),alertAt(fresh,'loadout','ldAmmoWrap','rapid'),alertAt(fresh,'loadout','ldGunWrap')],['event','event','']);
});
test('a mark leads from the group to the companion name to the item, and only there',()=>{
  const a=villageAlerts(save(),{...on,bonds:[{id:'fox',lv:2}]});
  for(const path of [['social'],['social','daily'],['social','daily','fox'],['social','daily','fox','talk'],['social','daily','fox','talk','bond:2']])
    assert.equal(alertAt(a,...path),'event',path.join('>'));
  for(const path of [['operations'],['training'],['social','daily','bori'],['social','daily','fox','grow']])assert.equal(alertAt(a,...path),'',path.join('>'));
});
test('level-up is its own kind and yields to real news on the same button',()=>{
  const d=save({coins:1e6,maxL:60,heroes:{lv:{mungchi:1}},mates:{mungchi:{star:1,sig:0,res:0}}});
  const a=villageAlerts(d,on);
  assert.equal(alertAt(a,'social','daily','mungchi','grow'),'growth');
  assert.equal(alertAt(a),'growth','the result screen asks for event only');
  assert.equal(alertAt(villageAlerts(d,{...on,bonds:[{id:'mungchi',lv:1}]}),'social'),'event');
});
test('call, star-up and defence building are growth; raid, recruit and returned news are events',()=>{
  const at=(o,flags,...path)=>alertAt(villageAlerts(save({endless:{best:1},...o}),{...on,...flags}),...path);
  assert.equal(at({parts:10},{},'operations','pet'),'growth');
  assert.equal(at({parts:9},{},'operations','pet'),'');
  assert.equal(at({parts:10,endSeen:1,endless:{best:0}},{},'operations'),'');
  assert.equal(at({parts:9,call:{...defaults().call,pick:5}},{},'operations','pet'),'growth');
  assert.equal(at({mates:{fox:{lv:1,star:2,sig:9,res:0}}},{},'operations','pet'),'growth');
  assert.equal(at({mates:{fox:{lv:1,star:2,sig:8,res:0}}},{},'operations','pet'),'');
  assert.equal(at({},{guardDot:true},'operations','guard'),'event');
  const rich={guard:{units:[{id:'u1',cls:'sniper',grade:1}],open:['sniper'],uid:1,bp:{}},coins:99999,parts:0};
  assert.equal(at(rich,{},'operations','guard'),'growth','a wall can be built');
  assert.equal(at({...rich,coins:0},{},'operations','guard'),'');
  assert.equal(at({...rich,fort:{fac:{barricade:1}}},{},'operations','guard'),'','the rest waits for blueprints');
  assert.equal(at({...rich,parts:10,fort:{fac:{barricade:1}},guard:{...rich.guard,bp:{scope:1}}},{},'operations','guard'),'growth','a squad can be promoted');
  assert.equal(at({},{newHero:true},'training','hero'),'event');
  const town=news=>({town:{...defaults().town,news}});
  assert.equal(at(town([{k:'quest',L:4}]),{},'operations','quests'),'event');
  assert.equal(at({parts:10,...town([{k:'send',id:'fox',to:0,coin:1,sig:1,parts:0}])},{},'operations','pet'),'event');
  assert.equal(at(town([{k:'lab',coin:3}]),{},'training','lab'),'event');
  assert.equal(at(town([{k:'fest',parts:10}]),{},'operations'),'','news with nowhere to go has no path');
});
test('screens ask the shared list and do not switch a mark off on arrival',()=>{
  const nav=read('bottomnav.js'),main=read('main.js');
  assert.match(nav,/markAlert\(button, alertOf\(group\)\)/);
  assert.match(main,/label\.textContent=MATES\[key\]\.name;face\.append\(markAlert\(label,alertOf\(key\)\)\)/,'the mark sits beside the name');
  assert.match(main,/alertAt\(townAlerts\(\)\) === 'event'/,'level-ups never pull the player back to the village');
  for(const f of ['main.js','bottomnav.js','townview.js'])assert.doesNotMatch(read(f),/'novel'/,f);
});
test('the ammo scene plays on the sortie card and returns to it',()=>{
  const main=read('main.js');
  assert.match(main,/function offerPrep\(\) \{\s*if \(mode !== 'card'/);
  assert.match(main,/focus\(\{ preventScroll: true \}\);\s*offerPrep\(\);/);
  assert.match(main,/const summary=\[[^\]]*'출격 준비'/,'the result names it above the folded details');
  assert.match(main,/if \(row\.section === 'cardUpg'\) \$\('cardUpg'\)\.click\(\);\s*else openLoad\(row\.section\)/);
  assert.match(main,/showUnlocks\(BR\.prepNotices\(data\), refreshCard, openPrep\)/);
});
test('reading or finishing a job repaints the open menu in place, on every commit',t=>{
  const old=globalThis.document;t.after(()=>{globalThis.document=old;});
  globalThis.document={createElement:()=>({dataset:{},setAttribute(){},remove(){this.host.mark=null;}})};
  const button=dataset=>({dataset,mark:null,querySelector(){return this.mark;},append(m){this.mark=m;m.host=this;}});
  const quests=button({villageTab:'quests'}),pet=button({villageTab:'pet'}),ops=button({navGroup:'operations'});
  const root={querySelectorAll:q=>q==='[data-village-tab]'?[quests,pet]:[ops]};
  const kinds=()=>[quests,pet,ops].map(b=>b.mark?.dataset.alert??'');
  const news=list=>villageAlerts(save({town:{...defaults().town,news:list}}),on);
  const sent={k:'send',id:'fox',to:0,coin:1,sig:1,parts:0};
  paintMenuAlerts(root,'operations',news([{k:'quest',L:4},sent]));assert.deepEqual(kinds(),['event','event','event']);
  paintMenuAlerts(root,'operations',news([sent]));assert.deepEqual(kinds(),['','event','event'],'only the finished one goes out');
  paintMenuAlerts(root,'operations',news([]));assert.deepEqual(kinds(),['','','']);
  assert.match(read('main.js'),/topbar\?\.refresh\(\);\s*refreshAlerts\?\.\(\);\s*if \(why === 'commit'/);
});
