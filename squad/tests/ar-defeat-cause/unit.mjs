import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {createCampaignSession} from '../../assets/battle/campaign-session.js';
import {newCampaignDisplay,syncCampaignView} from '../../assets/battle/campaign-view.js';
import {prepareLevel,BOSS_GAP} from '../../assets/core.js';

test('actual boss wipe keeps the final loss cause throughout the frozen result animation',async()=>{
 const content=await createProductBattleContent(),level=structuredClone(prepareLevel(5,1));
 for(const k of ['rows','foes','props','saws','marks','divs','lanes','pads','winds','fires','rocks','mines','zones'])level[k]=[];
 level.arenaZ=8;level.bossHp=20000;
 const session=createCampaignSession({content,level,runId:'defeat-cause',biome:'desert',bossGap:BOSS_GAP,start:12,battleProfile:{bossId:'bboss:desert'}});
 const display=newCampaignDisplay(level);
 for(let i=0;i<9000&&!session.result();i++){session.step({tx:0});syncCampaignView(display,session,{events:true});}
 assert.equal(session.result()?.outcome,'lost');assert.equal(session.result()?.cause,'wipe');
 const last=session.cues().filter(c=>c.kind==='loss').at(-1)?.cause;
 assert.ok(last==='boss'||last==='boss-clash');assert.equal(display.cause,last);
 const result=session.result();
 for(let i=0;i<90;i++){session.step({tx:0});syncCampaignView(display,session,{events:true});assert.equal(display.cause,last);}
 assert.deepEqual(session.result(),result,'presentation does not change settlement');
 const reset=newCampaignDisplay(level);syncCampaignView(reset,session,{events:false});assert.equal(reset.cause,'wipe','no unverified cause on restored projection');
 const main=readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8');
 assert.match(main,/'boss-clash': \['보스를 막지 못했어요'/);assert.match(main,/wipe: \['병력이 모두 사라졌어요'/);
});
