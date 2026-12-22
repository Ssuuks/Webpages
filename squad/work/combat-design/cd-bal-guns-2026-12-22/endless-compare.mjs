// 무한모드 총·짤랑 전후(7분 상한, 단순 봇). 두 작업 폴더를 같은 시드로 돌려 비교한다: node --experimental-default-type=module endless-compare.mjs <squad 경로> <gun> <hero> <from> <to>
const [R,gun,hero,a,b]=process.argv.slice(2);const u=p=>import('file://'+R+'/assets/'+p);
const {newEndless}=await u('core.js'),{makeEndlessProduct}=await u('battle/endless-product.js'),{createProductBattleContent}=await u('battle/product.js'),{campaignBotInput}=await u('battle/campaign-view.js');const content=await createProductBattleContent();
for(let seed=+a;seed<=+b;seed++){const p=makeEndlessProduct({content,runId:'g'+seed,growthV3:true,screen:newEndless({seed,start:64,fire:10,hero:{id:hero,lv:5},build:2,unl:3,gun,ammoOpen:['pierce','rapid','frost']})});
 let i=0,pick=0;for(;i<25200&&!p.result();i++){if(p.facts().phase==='offer'){p.choose((seed+pick++)%3);continue;}p.step(campaignBotInput(p.screen));}
 console.log(JSON.stringify({gun,hero,seed,seg:p.screen.endless.seg,t:Math.round(i/60),end:p.result()?.outcome??'cap'}));}
