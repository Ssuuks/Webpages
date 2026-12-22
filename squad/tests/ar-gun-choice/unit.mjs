// 2026-12-22 user decisions: a gun opened by stars is selectable in the campaign too, and the gun trade-off is one rule
// for every mode (range unchanged: 소총 fires 8% slower, 산탄총 hits 20% harder).
import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareLevel,BOSS_GAP} from '../../assets/core.js';
import {biomeOf} from '../../assets/roster.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {createCampaignSession,restoreCampaignSession} from '../../assets/battle/campaign-session.js';
import {campaignLaunchOptions} from '../../assets/mode/campaign.js';
import {BODY_WEAPON_TUNING,bodyWeaponTuning} from '../../assets/battle/growth.js';
const content=await createProductBattleContent();
const level=L=>{const l=structuredClone(prepareLevel(L,1));for(const k of ['rows','foes','props','saws','rocks','mines','fires','pads','winds','divs','lanes','marks'])l[k]=[];l.arenaZ=400;return l;};
const launch=(gun,L=12)=>createCampaignSession({content,level:level(L),runId:'gun:'+gun+L,biome:biomeOf(L).id,bossGap:BOSS_GAP,
  ...campaignLaunchOptions({start:60,fire:0,hero:null,pets:[],ammo:'',gun},{cycle:1,L})});
/** Volleys the squad really fires in `sec` seconds (one activation id per volley). */
const volleys=(s,sec)=>{const ids=new Set();for(let i=0;i<sec*60;i++){s.step({tx:0});for(const p of s.view().projectiles)if(p.source==='body')ids.add(p.act);}return ids.size;};

test('campaign sorties carry the chosen gun; no choice keeps 기관단총',()=>{
  assert.equal(campaignLaunchOptions({start:12,fire:0,pets:[]},{L:4}).weapon,'rifle');
  for(const [gun,id] of [['rifle','bweapon:smg'],['shotgun','bweapon:shotgun'],['marksman','bweapon:rifle'],[undefined,'bweapon:smg']])
    assert.equal(launch(gun).view().squad.weapon,id);
});
test('trade-off table: only 소총 and 산탄총 are tuned, range data untouched',()=>{
  assert.deepEqual(JSON.parse(JSON.stringify(BODY_WEAPON_TUNING)),{'bweapon:rifle':{rate:.92,power:1},'bweapon:shotgun':{rate:1,power:1.2}});
  assert.deepEqual({...bodyWeaponTuning('bweapon:smg')},{rate:1,power:1});
  const range=id=>content.l2.require('l2ability',content.battle.require('bweapon',id).data.template).data.range.value;
  assert.deepEqual(['bweapon:shotgun','bweapon:smg','bweapon:rifle'].map(range),[24,30,40]);
});
test('산탄총 hits 20% harder per shot; the smg stays the plain reference',()=>{
  const plain=(gun,L)=>{const b=launch(gun,L).checkpoint().battle;return b.forces.body.atk/bodyWeaponTuning(b.forces.body.weapon).power;};
  for(const L of [12,60])assert.ok(Math.abs(launch('shotgun',L).checkpoint().battle.forces.body.atk/plain('shotgun',L)-1.2)<1e-12);
  assert.equal(launch('rifle').checkpoint().battle.forces.body.atk,plain('rifle',12));
});
test('소총 really fires 8% slower, in V3 (L12) and in the older rules (L60) alike; a restored run keeps gun and rate',()=>{
  for(const L of [12,60]){
    const n=volleys(launch('marksman',L),10);
    assert.ok(n===27||n===28,`L${L}: ${n} volleys in 10 s (30 before)`);
  }
  const s=launch('marksman');for(let i=0;i<120;i++)s.step({tx:0});
  const r=restoreCampaignSession({content,checkpoint:JSON.parse(JSON.stringify(s.checkpoint()))});
  assert.equal(r.view().squad.weapon,'bweapon:rifle');
  for(let i=0;i<240;i++){s.step({tx:0});r.step({tx:0});}
  assert.deepEqual(r.checkpoint(),s.checkpoint());
});
