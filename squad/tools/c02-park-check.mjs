// Compare checkouts with the same steering and seed. Optional argument = repository root.
import {loadGame,runEncounter,TEAMS} from './encounter-check.mjs';
const game=await loadGame(process.argv[2]);
for(const L of [75,85,90]){
  for(const hero of ['mungchi','fox','puppy','penguin']){
    for(const gear of ['low','mid','high','paired']){
      const paired=gear==='paired';
      const o={hero,gear:paired?'high':gear,team:paired?{...TEAMS.strong(hero),unit:'medic'}:'plain',dodgeGimmicks:true};
      const run=runEncounter(game,L,o);
      // Same road and skills, only steering changes once the boss appears.
      const held=paired||gear==='mid'?runEncounter(game,L,{...o,hold:0}):null;
      console.log(JSON.stringify({...run,gear,held:held?.stars,heldLoss:held?.bossHurt}));
    }
  }
}
