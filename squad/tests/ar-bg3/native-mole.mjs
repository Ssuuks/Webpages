import test from 'node:test';
import assert from 'node:assert/strict';
import {launchLab,labContent} from '../../testlab/encounter.js';
import {syncCampaignView} from '../../assets/battle/campaign-view.js';

test('the native mole uses a mound only during the actual burrow',()=>{
 const {session,screen}=launchLab(labContent,{level:6,scenario:'foe',foe:'mole',foeCount:4,troops:18});
 let showedAbove=false,showedBurrow=false;
 for(let i=0;i<180;i++){
   session.step({tx:0});
   syncCampaignView(screen,session);
   for(const foe of session.view().foes){
     if(foe.def!=='bfoe:mole')continue;
     const sprite=screen.foes.find(f=>f.id===foe.id);
     assert.equal(sprite.elite,'mole');
     assert.equal(sprite.up,!foe.burrowed);
     if(foe.burrowed)showedBurrow=true;
     else showedAbove=true;
   }
 }
 assert.ok(showedAbove&&showedBurrow,[showedAbove,showedBurrow]);
});
