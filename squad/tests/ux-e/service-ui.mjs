// Isolated product-view tests with fixture state and deferred command ports.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
function dom(){
 class El{
 constructor(){this.children=[];this.dataset={};this.style={};this.listeners={};this.attrs={};this.disabled=false;this._text='';}
 set textContent(v){this._text=v;this.children=[];}get textContent(){return this._text;}
 append(...c){this.children.push(...c);}appendChild(c){this.append(c);return c;}prepend(...c){this.children.unshift(...c);}
 replaceChildren(...c){this.children=c;}get childElementCount(){return this.children.length;}
 setAttribute(k,v){this.attrs[k]=v;}addEventListener(k,fn){this.listeners[k]=fn;}
 click(){if(!this.disabled)this.listeners.click?.({currentTarget:this});}
 focus(){}closest(){return this;}querySelector(q){return walk(this).find(e=>e.className?.split(' ').includes(q.slice(1)))??null;}
 getContext(){return {createImageData:()=>({data:new Uint8ClampedArray(4)}),putImageData(){},drawImage(){},fillRect(){}};}
 cloneNode(){return new El();}
 }
 const map=new Map(),document={createElement:()=>new El(),getElementById:id=>{if(!map.has(id))map.set(id,new El());return map.get(id);}};
 return {document,get:document.getElementById};
}
function walk(e){return [e,...(e.children||[]).filter(x=>typeof x==='object').flatMap(walk)];}
function button(root,label){const found=walk(root).find(e=>e.listeners?.click&&e.textContent===label);assert.ok(found,label);return found;}
const flush=async()=>{await Promise.resolve();await Promise.resolve();};
function port(){const calls=[],messages=[];let settle;return {calls,messages,send(c){calls.push(c);return new Promise(r=>{settle=r;});},resolve(r){settle(r);},toast:t=>messages.push(t),sfx:{click(){},coin(){},deny(){}}};}
const fromFile=f=>readFileSync(new URL('../../assets/'+f,import.meta.url),'utf8');
function load(f,name,env){
 const code=fromFile(f).replace(/^import[\s\S]*?from\s+['"][^'"]+['"];\s*$/gm,'').replace(/^export /gm,'');
 env={structuredClone:x=>JSON.parse(JSON.stringify(x)),...env};
 return new Function(...Object.keys(env),code+'\nreturn '+name+';')(...Object.values(env));
}
test('research choice pending lock, rejection, committed refresh',async()=>{
 const {document,get}=dom(),p=port();let chosen='',can=true;
 const create=load('fieldview.js','createFieldView',{document,BIOMES:[{id:'sand',name:'사막'}],LAB_OPEN:3,createGround:()=>({draw(){}}),makeView:()=>({}),fitView(){},ROAD:{},BIOME:{},SHEETS:{cactus:{frames:[0]}},frameRaster:()=>({h:0,w:0}),labOpen:()=>true,labInfo:()=>({notes:5,rows:[{n:0,need:5,can,pick:chosen,a:{id:'a',name:'A',text:''},b:{id:'b',name:'B',text:''}}]})});
 const view=create({data:()=>({}),village:p.send,open(){},sfx:p.sfx,toast:p.toast,startQuest(){},startExpedition(){}});
 const choices=()=>walk(get('fieldLabRows')).filter(e=>e.className==='field-choice');
 view.openLab();const [a,b]=choices();a.click();b.click();a.click();
 assert.deepEqual(p.calls,[{type:'choose-research',row:0,id:'a'}]);assert.ok(choices().every(e=>e.disabled));
 p.resolve({ok:false,why:'잠김'});await flush();assert.ok(p.messages.includes('잠김'));assert.ok(choices().every(e=>!e.disabled));
 choices()[1].click();chosen='b';p.resolve({ok:true});await flush();assert.equal(choices()[1].attrs['aria-pressed'],'true');assert.equal(choices()[1].disabled,true);
 can=false;view.openLab();assert.ok(choices().every(e=>e.disabled));
});
test('facility repair/build pending lock, rejection, committed refresh',async()=>{
 const {document,get}=dom(),p=port();const d={coins:1000,parts:5,fort:{scar:['tower'],sleep:2},deck:{}};
 const create=load('fortview.js','createFortView',{document,WHO:{},RAID_LINES:{},GUARD:{slots:[2]},BLUEPRINTS:[],FAC:{tower:{name:'탑'}},FACS:[{id:'tower',name:'탑'}],facLv:()=>0,scarred:()=>false,facSlots:()=>2,facCount:()=>0,facCost:()=>({coin:100,parts:0,lv:1,bpOk:true}),facUnlocked:()=>true,needRepair:x=>!!(x.fort.scar.length||x.fort.sleep),repairCost:()=>({coin:50,parts:0}),guardOn:()=>true,baseB:()=>1,raidDue:()=>null,syncDefense:()=>false,defenseBadge:()=>document.createElement(),facilityRaster:()=>({}),rasterCanvas:()=>document.createElement()});
 const view=create({data:()=>d,defense:p.send,purchaseFacility:(id,lv)=>p.send({type:'build-facility',id,expectedLv:lv}),compact:String,sfx:p.sfx,toast:p.toast,open(){},start(){throw Error('launch during pending');}});
 view.open();const root=get('ftBody'),pay=button(root,'재화로 복구'),build=button(root,'짓기'),run=button(root,'복구 의뢰 · 무료');
 pay.click();pay.click();build.click();run.click();assert.deepEqual(p.calls,[{type:'repair-pay',scar:'tower',sleep:2}]);
 assert.ok(button(root,'재화로 복구').disabled&&button(root,'짓기').disabled);
 p.resolve({ok:false,why:'STALE'});await flush();assert.ok(p.messages.includes('STALE'));assert.equal(button(root,'재화로 복구').disabled,false);
 button(root,'재화로 복구').click();d.fort.scar=[];d.fort.sleep=0;d.coins=950;p.resolve({ok:true,value:{outcome:{fixed:'tower',woke:2}}});await flush();
 assert.equal(get('ftCoins').textContent,'950');assert.ok(!walk(root).some(e=>e.textContent==='재화로 복구'));
 button(root,'짓기').click();assert.equal(p.calls.at(-1).type,'build-facility');p.resolve({ok:false,why:'실패'});await flush();assert.equal(button(root,'짓기').disabled,false);
});
test('barracks recruit/gear commands pending lock, rejection, committed refresh',async()=>{
 const {document,get}=dom(),p=port();const d={coins:1000,parts:0,guard:{n:10,gun:1,armor:1,units:[],kits:{},bp:{}}};
 const create=load('raidview.js','createRaidView',{document,RAID:{armor:0.1},WHO:{},RAID_LINES:{recruit:{text:'모집 완료'}},syncDefense:()=>false,baseB:()=>1,recruitCost:()=>({coin:100,parts:0,n:2}),guardCap:()=>30,hurtN:()=>0,guardReady:x=>({n:x.guard.n}),gearCost:()=>({coin:200,parts:0,t:2}),unitSlots:()=>0,unitCost:()=>({coin:50}),CLASSES:[],KITS:[],BLUEPRINTS:[],bpCount:()=>0,GUARD:{slots:[0]},kitCost:()=>({coin:0,parts:0})});
 const view=create({data:()=>d,defense:p.send,sfx:p.sfx,toast:p.toast,open(){},compact:String});
 view.openBarracks();const root=get('gdBody'),recruit=button(root,'100'),gear=button(root,'200');
 recruit.click();gear.click();recruit.click();assert.deepEqual(p.calls,[{type:'recruit'}]);assert.ok(button(root,'100').disabled&&button(root,'200').disabled);
 d.guard.n=12;d.coins=900;p.resolve({ok:true});await flush();assert.equal(get('gdCoins').textContent,'900');assert.ok(walk(root).some(e=>e.textContent==='출전 가능 12명'));
 button(root,'200').click();p.resolve({ok:false,why:'재화 부족'});await flush();assert.ok(p.messages.includes('재화 부족'));assert.equal(button(root,'200').disabled,false);
});
