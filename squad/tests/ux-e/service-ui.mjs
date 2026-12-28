// Isolated product-view tests with fixture state and deferred command ports.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {heroBasicStats,joinCombatNotes,statFormat} from '../../assets/training-guide.js';
import {c02RewardLevel} from '../../assets/c02.js';
import {keepTogether} from '../../assets/text-lines.js';
function dom(){
 class El{
 constructor(){this.children=[];this.dataset={};this.style={};this.listeners={};this.attrs={};this.disabled=false;this._text='';this.classList={add(){}};}
 set textContent(v){this._text=v;this.children=[];}get textContent(){return this._text;}
 append(...c){this.children.push(...c);}appendChild(c){this.append(c);return c;}prepend(...c){this.children.unshift(...c);}
 replaceChildren(...c){this.children=c;}get childElementCount(){return this.children.length;}
 setAttribute(k,v){this.attrs[k]=v;}toggleAttribute(){}addEventListener(k,fn){this.listeners[k]=fn;}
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
 const code=fromFile(f).replace(/^(?:import|export \{[^}]*\})[\s\S]*?from\s+['"][^'"]+['"];\s*$/gm,'').replace(/^export /gm,'');
 env={structuredClone:x=>JSON.parse(JSON.stringify(x)),keepTogether,...env};
 return new Function(...Object.keys(env),code+'\nreturn '+name+';')(...Object.values(env));
}
const textKit={speakerLine(){},guideLine(){},resultGuide(){},dashText(el,text){el.textContent=text;return el;},raidLine(){}};
test('research choice pending lock, rejection, committed refresh',async()=>{
 const {document,get}=dom(),p=port();let chosen='',can=true;
 const create=load('fieldview.js','createFieldView',{document,BIOMES:[{id:'sand',name:'사막'}],QUEST_REGIONS:[{biome:0,levels:[1]}],LAB_LOCK:'잠김',createGround:()=>({draw(){}}),makeView:()=>({}),fitView(){},ROAD:{},BIOME:{},SHEETS:{cactus:{frames:[0]}},frameRaster:()=>({h:0,w:0}),labOpen:()=>true,labInfo:()=>({notes:5,rows:[{n:0,need:5,can,pick:chosen,a:{id:'a',name:'A',text:''},b:{id:'b',name:'B',text:''}}]})});
 const view=create({data:()=>({}),village:p.send,open(){},sfx:p.sfx,toast:p.toast,startQuest(){},startExpedition(){}});
 const choices=()=>walk(get('fieldLabRows')).filter(e=>e.className==='field-choice');
 view.openLab();const [a,b]=choices();a.click();b.click();a.click();
 assert.deepEqual(p.calls,[{type:'choose-research',row:0,id:'a'}]);assert.ok(choices().every(e=>e.disabled));
 p.resolve({ok:false,why:'잠김'});await flush();assert.ok(p.messages.includes('잠김'));assert.ok(choices().every(e=>!e.disabled));
 choices()[1].click();chosen='b';p.resolve({ok:true});await flush();assert.equal(choices()[1].attrs['aria-pressed'],'true');assert.equal(choices()[1].disabled,true);
 can=false;view.openLab();assert.ok(choices().every(e=>e.disabled));
});
test('village defence: building, promoting and picking squads lock while saving, show refusals and refresh',async()=>{
 const {document,get}=dom(),p=port();
 const squad=(id,cls,grade=1)=>({id,cls,grade}),d={coins:1000,parts:50,fort:{fac:{}},guard:{units:[squad('u1','sniper'),squad('u2','medic')],bp:{}},deck:{}};
 const CLASS={sniper:{id:'sniper',name:'저격조',what:''},medic:{id:'medic',name:'의무조',what:''}},FACS=[{id:'tower',name:'탑',direct:''}];let out=['u1'],due={c:1,k:1,L:5},lead='a',fall=null,gone=0;const asked=[],went=[];
 const canvas=()=>Object.assign(document.createElement(),{getContext:()=>({drawImage(){}})});
 const create=load('raidview.js','createRaidView',{document,heroLvOf:()=>5,trainingCombatNotes:()=>({skill:'시설 강화',skillName:'테스트'}),...textKit,WHO:{},RAID_GATES:'',RAID_LINES:{sheet:{},lost:{},boss:[]},SCENES:[],Image:class{addEventListener(){}},raidGateTile:()=>[0,0,1,1],townStageInfo:()=>({n:1}),townPop:()=>300,guardN:()=>30,guardGear:()=>1,baseB:()=>1,
  CLASSES:Object.values(CLASS),CLASS,classOpen:()=>true,classReward:()=>[],GUARD:{reward:{}},BLUEPRINTS:[],BP:{},RAID_CHUNK_NAME:{},raidInfo:()=>({name:'거구',what:'',lead:'',plan:[],region:0}),raidDue:()=>due,guardOn:()=>true,unitSlots:()=>1,unitsOut:x=>x.guard.units.filter(u=>out.includes(u.id)),guardReady:()=>({n:30}),hasScout:()=>false,raidReward:()=>({coin:1,parts:1}),
  autoCalc:()=>({p:.7}),autoOpen:()=>true,autoWhy:()=>'',autoCost:()=>50,sideReward:()=>({coin:1,parts:1}),raidOpts:()=>({}),raidTwistInfo:()=>null,raidKinds:()=>({good:[]}),unitGood:()=>false,facLv:x=>x.fort.fac.tower|0,facCost:x=>x.fort.fac.tower?null:{lv:1,coin:100,parts:0,bpOk:true},facUnlocked:()=>true,squadCost:(x,u)=>({lv:u.grade+1,coin:200,parts:10,bpOk:true}),FACS,FAC:{tower:FACS[0]},syncDefense:()=>false,RAID:{breach:{}},buildRaid:()=>({foes:[]}),breachLimit:()=>13,MATES:{a:{name:'가'},b:{name:'나'}},guardLead:()=>lead,raidFall:()=>fall,goneFolk:()=>gone,rescueCost:()=>300,FACILITY_UNLOCK:{},FACILITY_C02_REWARD:{},defenseBadge:()=>document.createElement(),facilityRaster:()=>({}),rasterCanvas:canvas});
 get('rdGate').getContext=()=>({drawImage(){}});
 const successes=[];
 const view=create({data:()=>d,success:t=>successes.push(t),defense:p.send,purchaseFacility:async(id,lv)=>{const r=await p.send({type:'build-facility',id,expectedLv:lv});return r.ok?{ok:true,lv:1}:r;},storyFirst:async()=>{},sfx:p.sfx,toast:p.toast,open(){},goTitle(){},returnTown:()=>went.push(1),leads:()=>['a','b'],faceEl:()=>document.createElement('i'),confirm:(title,text,label,fn)=>asked.push({title,text,fn}),panels(){},story:{},settleAuto:p.send,start(){throw Error('launch during pending');},withWriter:f=>f()});
 view.openSheet();const root=get('rdBody'),btn=t=>button(root,t),picks=()=>walk(root).filter(e=>e.className==='rd-pick');
 btn('짓기').click();btn('짓기').click();btn('2등급으로').click();get('rdGo').click();get('rdAuto').click();
 assert.deepEqual(p.calls,[{type:'build-facility',id:'tower',expectedLv:0}]);assert.ok(btn('짓기').disabled&&btn('2등급으로').disabled&&get('rdGo').disabled&&get('rdAuto').disabled);
 p.resolve({ok:false,why:'STALE'});await flush();assert.ok(p.messages.includes('STALE'));assert.equal(btn('짓기').disabled,false);
 btn('짓기').click();d.fort.fac.tower=1;p.resolve({ok:true});await flush();assert.deepEqual(successes,['탑 1단계!']);assert.deepEqual(p.messages,['STALE']);assert.ok(!walk(root).some(e=>e.textContent==='짓기'));
 btn('2등급으로').click();await flush();assert.deepEqual(p.calls.at(-1),{type:'promote',uid:'u1',expectedGrade:1});p.resolve({ok:true});await flush();
 const n=p.calls.length;picks()[1].click();assert.equal(p.calls.length,n,'one place: the other squad steps back first');
 picks()[0].click();assert.deepEqual(p.calls.at(-1),{type:'set-team',uids:[]});out=[];p.resolve({ok:true});await flush();
 picks()[1].click();assert.deepEqual(p.calls.at(-1),{type:'set-team',uids:['u2']});out=['u2'];p.resolve({ok:true});await flush();assert.equal(picks()[1].attrs['aria-pressed'],'true');
 // The defence captain is its own choice; the same one again asks for nothing.
 const leads=()=>walk(root).filter(e=>e.className==='rd-lead');let at=p.calls.length;
 leads()[0].click();assert.equal(p.calls.length,at);leads()[1].click();assert.deepEqual(p.calls.at(-1),{type:'set-lead',id:'b'});lead='b';p.resolve({ok:true});await flush();assert.equal(leads()[1].attrs['aria-pressed'],'true');
 // Lost: two ways on, both with their outcome. Retry only opens the preparation; accepting asks once more and sends one command.
 assert.equal(walk(root).some(e=>e.className==='rd-accept'),false,'no way out before a defeat');
 get('rdAuto').click();fall={c:1,k:1,n:2,how:'auto',gone:15};p.resolve({ok:true,won:false,p:.7,fall});await flush();
 assert.deepEqual(['rrAgain','rrAccept','rrGuard','rrTown'].map(id=>get(id).hidden),[false,false,true,true]);assert.match(get('rrAcceptS').textContent,/15명/);
 const said=walk(get('rrBody')).map(e=>e.textContent).join('|');assert.match(said,/잃는 것 없음/);assert.match(said,/300명 중 15명이 끌려감/);
 at=p.calls.length;get('rrAgain').click();assert.equal(p.calls.length,at,'retry writes nothing');assert.ok(walk(root).some(e=>e.className==='rd-accept'),'the choice waits in the preparation too');
 get('rrAccept').click();assert.equal(p.calls.length,at);const yes=asked.at(-1).fn;yes();yes();yes();
 assert.deepEqual(p.calls.slice(at),[{type:'accept-loss',c:1,k:1,n:2}]);assert.ok(get('rrAccept').disabled&&get('rrAgain').disabled);
 due=null;fall=null;gone=15;p.resolve({ok:true});await flush();assert.equal(went.length,1);yes();assert.equal(went.length,1);
 p.resolve({ok:false,code:'STALE'});await flush();assert.equal(went.length,2,'a stale answer goes home without a second loss');assert.equal(p.messages.at(-1),'이미 끝난 행렬이에요');
 // Everyone taken away stays on top of every panel until they are fetched.
 view.openSheet();btn('구하러 다녀오기').click();btn('구하러 다녀오기').click();assert.deepEqual(p.calls.at(-1),{type:'rescue-folk',expected:15});assert.equal(p.calls.filter(c=>c.type==='rescue-folk').length,1);
 gone=0;p.resolve({ok:true});await flush();assert.equal(walk(root).some(e=>e.textContent==='구하러 다녀오기'),false);
});

test('mate leader cannot support itself; growth, lineup and dispatch use committed state',async()=>{
 const {document,get}=dom(),p=port();
 const d={coins:1000,parts:20,deck:{lead:'a',sup:[]},pets:{slots:2},call:{pick:0,pity:0},mates:{a:{star:1,sig:0},b:{star:1,sig:0},c:{star:1,sig:0}},send:[],lv:{a:1,b:1,c:1}};
 const ids=['a','b','c','locked-hero'],MATES=Object.fromEntries(ids.map(id=>[id,{name:id,kind:'동료',lead:true,sup:true,joinText:'레벨 30을 깨면 합류'}]));
 const HEROES=Object.fromEntries(ids.map(id=>[id,{skill:{name:'skill',text:()=>''},passive:{name:'passive',text:()=>''}}]));
 const PETS=Object.fromEntries(ids.map(id=>[id,{text:()=>''}]));
 const create=load('matesview.js','createMatesView',{document,sendOpen:()=>true,c02RewardLevel,heroBasicStats,joinCombatNotes,trainingCombatNotes:()=>({support:'',skill:'',passive:''}),starPetLv:star=>2*star,statFormat,MATES,MATE_IDS:ids,HEROES,PETS,BIOMES:[{name:'사막'}],CAPS:{heroFinal:10},STAR_MAX:5,STAR_TRAIT:{first:{star:2,charge:0.5},quick:{star:3,cd:0.8}},CALL:{parts:10,pack:{coins:50,parts:10,per:2},sig:3,pick:5},PET_SLOTS:[0,100,200],heroCost:()=>100,heroLvOf:(x,id)=>x.lv[id],mateOf:(x,id)=>x.mates[id],joined:(x,id)=>!!x.mates[id],canLead:(x,id)=>!!x.mates[id],canSup:(x,id)=>!!x.mates[id],supLv:()=>1,nextStep:()=>({k:'star',to:2,cost:5}),sigLeft:()=>5,callOdds:()=>1/3,packLeft:()=>2,resPct:()=>({}),isAway:(x,id)=>x.send.some(t=>t.id===id),pityOf:()=>10,radioMemberIds:()=>ids,deckIds:x=>[x.deck.lead,...x.deck.sup],MATE_LINES:{},bondInfo:()=>null,pairLine:()=>null,shoutOf:()=>'',sendInfo:x=>({out:x.send,slots:2,open:true,can:ids.filter(id=>x.mates[id]&&id!==x.deck.lead&&!x.deck.sup.includes(id)&&!x.send.some(t=>t.id===id)),lands:[{name:'사막',to:0,loops:1,coin:300,sig:2,parts:0.3,deco:0.2,left:2}]})});
 let petOpen=false;
 const view=create({data:()=>d,roster:p.send,village:p.send,sfx:{...p.sfx,buy(){},join(){}},toast:p.toast,renderTitle(){},faceEl:()=>document.createElement(),compact:String,petOpen:()=>petOpen,pickingForCard:()=>false,pickForCard:()=>false,heroLimit:()=>({cap:10}),seed:()=>7});
 // Before the first ending, a locked slot is an informational click only.
 view.setView('b');view.renderHouse();
 const deck=get('heroDeck');assert.equal(deck.children[1].children.at(-1).textContent,'2장 시작 필요');
 deck.children[1].click();assert.match(p.messages.at(-1),/2장 시작/);
 deck.children[2].click();assert.match(p.messages.at(-1),new RegExp('2장 레벨 '+c02RewardLevel('slot2')));
 deck.children[3].click();assert.match(p.messages.at(-1),new RegExp('2장 레벨 '+c02RewardLevel('slot3')));
 assert.equal(p.calls.length,0);assert.ok(walk(get('heroDetail')).some(e=>e.textContent==='지원: 2장 시작 필요'&&e.disabled));
 petOpen=true;
 // Stale selection and even a stale deck slot must not reveal unjoined identities.
 view.setView('locked-hero');d.deck.sup=['locked-hero'];view.renderHouse();
 for(const section of ['heroDeck','heroDetail','heroList']) {
   const text=walk(get(section)).map(e=>e.textContent).join(' ');
   assert.doesNotMatch(text,/locked-hero|레벨 30을 깨면 합류/);
 }
 assert.equal(get('heroList').childElementCount,3);
 assert.equal(get('heroDetail').dataset.mate,'a');
 d.deck.sup=[];view.renderHouse();const root=get('heroDetail');
 assert.ok(button(root,'대장으로 편성 중 · 지원 불가').disabled);
 const level=()=>walk(root).find(e=>e.innerHTML?.startsWith('대장 Lv'));
 const original=level();original.click();original.click();
 assert.deepEqual(p.calls,[{type:'raise-lead',id:'mate:a'}]);assert.ok(level().disabled);
 d.lv.a=2;d.coins=900;p.resolve({ok:true});await flush();await flush();
 assert.ok(level().innerHTML.includes('Lv2 → Lv3'));
 view.setView('b');view.renderHouse();button(root,'지원으로 함께 (0/2)').click();
 p.resolve({ok:false,why:'편성 실패'});await flush();await flush();assert.ok(p.messages.includes('편성 실패'));assert.ok(!button(root,'지원으로 함께 (0/2)').disabled);
 button(root,'지원으로 함께 (0/2)').click();d.deck.sup=['b'];p.resolve({ok:true});await flush();await flush();assert.ok(button(root,'지원에서 빼기'));
 view.setRadio('locked-hero');view.renderRadio();
 assert.equal(get('petList').childElementCount,3);
 assert.equal(get('petDetail').dataset.mate,'a');
 assert.doesNotMatch(walk(get('petDetail')).map(e=>e.textContent).join(' '),/locked-hero|레벨 30을 깨면 합류/);
 const oddsText=()=>walk(get('petEgg')).map(e=>e.textContent).join(' ');
 assert.match(oddsText(),/동료별 확률 33.3%/);
 const board=get('sendBoard');const land=()=>walk(board).find(e=>e.className==='send-land');
 const send=land();send.click();send.click();assert.equal(p.calls.filter(c=>c.type==='dispatch').length,1);assert.deepEqual(p.calls.at(-1),{type:'dispatch',id:'mate:c',to:0});assert.ok(land().disabled);
 d.send=[{id:'c',to:0,left:3}];p.resolve({ok:true});await flush();await flush();
 assert.ok(walk(board).some(e=>e.textContent.includes('파견 중 1/2칸')));assert.ok(!land());
 // A real acquisition (membership) reveals the newly joined hero, independent of level.
 d.mates['locked-hero']={star:1,sig:0};d.lv['locked-hero']=1;
 view.setView('locked-hero');view.renderHouse();
 assert.equal(get('heroList').childElementCount,4);
 assert.equal(get('heroDetail').dataset.mate,'locked-hero');
 view.setRadio('locked-hero');view.renderRadio();
 assert.equal(get('petList').childElementCount,4);
 assert.equal(get('petDetail').dataset.mate,'locked-hero');
 d.mates={};view.renderRadio();
 assert.equal(get('petList').childElementCount,0);
 assert.equal(get('petDetail').dataset.mate,undefined);
 assert.match(walk(get('petDetail')).map(e=>e.textContent).join(' '),/아직 합류한 동료가 없어요/);
 assert.match(oddsText(),/동료별 확률 33.3%/);
});

test('SSD7 sortie choices and deck slots never expose unjoined heroes',()=>{
 const {document}=dom();
 const d={deck:{lead:'a',sup:['b'],positions:[0]},mates:{a:{star:1}}};
 const ids=['a','b'],MATES={a:{name:'합류한 동료',kind:'운영'},b:{name:'미합류 인물',kind:'공격'}};
 const create=load('trainingview.js','createTrainingView',{document});
 const view=create({data:()=>d,MATES,MATE_IDS:ids,slots:()=>1,joined:(x,id)=>!!x.mates[id],
   canLead:()=>true,canSup:()=>true,isAway:()=>false,faceEl:()=>document.createElement('span'),
   heroLv:()=>1,combatNotes:()=>({skillName:'기술',cd:10,leadSummary:'효과'})});
 const head=document.createElement('div'),choices=document.createElement('div');
 choices.querySelectorAll=()=>walk(choices).filter(e=>e.dataset.mate);
 const pickIds=()=>walk(choices).filter(e=>e.dataset.mate).map(e=>e.dataset.mate);
 view.sortie(head,choices,true,()=>{});
 assert.deepEqual(pickIds(),['a']);
 assert.ok(!walk(head).some(e=>e.textContent==='미합류 인물'));
 assert.ok(walk(head).some(e=>e.textContent==='빈 칸'));
 d.mates.b={star:1};
 view.sortie(head,choices,true,()=>{});
 assert.deepEqual(pickIds(),['a','b']);
 assert.ok(walk(head).some(e=>e.textContent==='미합류 인물'));
});

test('locked upgrade shows the real progression level, without changing price or purchase eligibility',()=>{
 const source=fromFile('trainingview.js'),body=source.slice(source.indexOf('  function upgrades(box)'),source.indexOf('  function render(screenId'));
 const d={coins:500},rows=[],mk=()=>({append:(...items)=>rows.push(...items)}),
 states={start:{lv:1,locked:false,maxed:false,at:0},fire:{lv:2,locked:true,maxed:false,at:21},coin:{lv:10,locked:false,maxed:true,at:0}};
 const ctx={data:()=>d,UPGRADES:['start','fire','coin'].map(id=>({id,name:id,effect:lv=>'효과 '+lv})),upgInfo:u=>states[u.id],upgCost:()=>40,buyUpgrade:()=>{throw Error('test must not buy')}};
 const draw=new Function('ctx','el','icon','row','price',body+';return upgrades')(ctx,mk,k=>k,x=>x,n=>n);
 draw(mk());
 const [start,fire,coin]=rows.filter(x=>x.title);
 assert.equal(start.disabled,false);assert.equal(start.right,40);assert.ok(!start.desc.includes('클리어 필요'));
 assert.equal(fire.disabled,true);assert.equal(fire.right,'잠김');assert.match(fire.desc,/레벨 21 클리어 필요/);
 assert.equal(coin.disabled,true);assert.equal(coin.right,'최대');assert.ok(!coin.desc.includes('클리어 필요'));
});
