// Chapter one roads. Every stage is drawn by the map-type generator (map-types.js): the plain type by default, and a type with
// named set pieces where the story has a scene. This file is data plus one lookup: no battle rule, no state.
// Order of first appearance and the story scenes follow lore/SCENARIO.md (C1-P01 ~ P06, "첫 적·기믹 안내").
import {C1_LEVELS,P01_END,worldOf,isWorldEnd,isC1NamedEncounter} from '../c1.js';
import {expectAt,stageTag,prepareLevel} from '../core.js';
import {buildMap,mapRecipe,seeded} from './map-types.js';

/** Troops at the boss for a run that takes the better gates: rises on every stage and stays under a thousand. */
export const C01_TROOPS=Object.freeze({first:40,last:800});
export const c01Troops=L=>Math.round((C01_TROOPS.first+(C01_TROOPS.last-C01_TROOPS.first)*(L-1)/(C1_LEVELS-1))/5)*5;

// First stage of each foe, trap, wall, box and gate row. Nothing appears earlier, and each one does stand on its first stage.
// Leaping foes wait: FOE-BOARD has no approved chapter one place for them. Mycelium was approved for the forest (2026-12-23).
export const C01_FIRST=Object.freeze({
  foes:Object.freeze({grunt:1,runner:5,brute:10,shield:21,ice:26,bomb:40,cart:41,spit:56,toxic:66,mycelium:70,split:71,firez:76}),
  traps:Object.freeze({wind:20,fork:32,drum:45,roll:46,saw:51,rock:71,fire:81}),
  walls:Object.freeze({wall:5,door:30,shutter:86}),
  boxes:Object.freeze({men:10,medic:10,gun:16,coin:19,sniper:26,rocket:31,lucky:101}),
  gates:Object.freeze({add:1,mul:2,minus:2,shoot:5,div:17,trio:27}),
});
const NAMES=Object.freeze({
  runner:'질주 좀비',brute:'거구 좀비',shield:'방패 좀비',ice:'얼음 좀비',bomb:'자폭 좀비',cart:'수레 좀비',spit:'독침 좀비',
  toxic:'오염 좀비 — 쓰러진 자리의 웅덩이를 피하세요',mycelium:'균사 좀비 — 닿으면 균사가 옮겨붙어요',split:'분열 좀비 — 쓰러지면 둘로 갈라져요',firez:'불붙은 좀비',
  wind:'옆바람',fork:'갈림길',drum:'폭발 드럼통',roll:'굴러오는 드럼통',saw:'톱날',rock:'낙석',fire:'길 위의 불',
  wall:'바리케이드',door:'장갑문',shutter:'셔터',
  men:'보급 상자',medic:'철창 속 의무병',gun:'무기 상자',coin:'코인 상자',sniper:'철창 속 저격수',rocket:'철창 속 로켓병',lucky:'행운 상자',
  mul:'×2 게이트',minus:'마이너스 게이트',shoot:'사격 게이트',div:'÷2 게이트',trio:'세 갈래 게이트',
});
/** Sortie card text for the first things of a stage, or ''. Read from the placement, so it never announces what is not there. */
export function c01News(L){
  if(L===1)return '화면을 누른 채 옆으로 끌어 큰 숫자 게이트로!';
  const list=Object.values(C01_FIRST).flatMap(rows=>Object.keys(rows).filter(k=>rows[k]===L)).map(k=>NAMES[k]).sort((a,b)=>a.length-b.length);
  if(L===2)list.push('뭉치 대장 합류');
  return list.length?'새로 나와요: '+list.join(', '):'';
}
// What the plain stages of a region mix, on top of the order above.
const REGION=Object.freeze([
  {mix:{grunt:8,runner:2,brute:1},                              traps:[],              walls:['wall'],           boxes:['men','medic']},
  {mix:{grunt:7,runner:2,brute:1,shield:2,ice:2},               traps:['wind','fork'], walls:['wall','door'],    boxes:['men','medic','coin','sniper','gun','rocket']},
  {mix:{grunt:6,runner:1,brute:2,bomb:2,cart:1,shield:1},       traps:['roll','saw','drum'], walls:['wall'],     boxes:['men','rocket','gun','medic']},
  {mix:{grunt:6,runner:1,brute:1,spit:2,toxic:2,mycelium:1,split:2},       traps:['saw','rock','fork'], walls:['wall'],     boxes:['men','medic','sniper','coin']},
  {mix:{grunt:6,brute:1,shield:1,spit:1,firez:3,cart:1},        traps:['fire','saw','drum'], walls:['wall','shutter'], boxes:['men','rocket','gun','sniper']},
  {mix:{grunt:6,runner:3,shield:1,brute:1,bomb:1,split:1},      traps:['saw','roll','fork','rock'], walls:['wall','shutter'], boxes:['lucky','medic','gun','men']},
]);
const GATES=Object.freeze(['add','mul','minus','shoot','trio','add','div']);
// How a type bends the plain stage of the same level.
const SHAPE=Object.freeze({
  basic:{},
  swarm:{crowd:1.6,waves:1,walls:0,traps:0},
  elite:{crowd:.65,walls:0,traps:0},
  rough:{crowd:1.05,waves:-1,length:80,walls:3,traps:3},
  trick:{crowd:1.15,waves:1,walls:0,traps:0},
});
const scene=(type,line,o={})=>Object.freeze({type,line,...o});
/** Story stages: the type and what stands on the road. `line` is the sortie text; it names the road, never a person or an outcome. */
export const C01_SCENES=Object.freeze({
  5:scene('rough','휴게소로 가는 길을 벽이 겹겹이 막고 있어요',{mix:{grunt:7,runner:3},walls:['wall'],n:{traps:0,boxes:0}}),
  10:scene('elite','거구가 앞을 막고, 길가 철창에 사람이 갇혀 있어요',{mix:{grunt:7,brute:2,runner:1},boxes:['medic','men'],n:{boxes:2}}),
  15:scene('swarm','정류장 앞 넓은 길을 적이 가득 채웠어요',{mix:{grunt:7,runner:3}}),
  20:scene('rough','눈보라 옆바람에 떠밀리며 초소의 벽을 뚫어요',{mix:{grunt:7,brute:1,runner:1},traps:['wind'],walls:['wall'],n:{walls:2}}),
  25:scene('elite','경계탑 앞을 방패와 거구가 지키고 있어요',{mix:{shield:5,brute:2,grunt:4},boxes:['men','medic'],n:{boxes:2}}),
  30:scene('rough','통신실까지 두꺼운 장갑문이 이어져요',{mix:{grunt:6,ice:3,shield:1},traps:['wind'],walls:['door'],n:{traps:1}}),
  35:scene('elite','얼어붙은 보초들이 방패를 들고 줄지어 서 있어요',{mix:{shield:4,ice:4,brute:1,grunt:2},boxes:['rocket']}),
  40:scene('rough','골목마다 새로 쌓은 벽이 있고, 자폭 좀비가 달려와요',{mix:{grunt:6,bomb:4},walls:['wall'],n:{walls:4,traps:0}}),
  45:scene('trick','자재를 나르는 길에 수레와 폭발 드럼통이 널려 있어요',{mix:{grunt:3,cart:3,bomb:2},traps:['drum'],boxes:['gun','men'],n:{traps:3}}),
  50:scene('swarm','방어 장비를 실으러 가는 길, 드럼통이 계속 굴러와요',{mix:{grunt:7,runner:2,bomb:1},traps:['roll'],boxes:['gun'],n:{traps:2}}),
  55:scene('rough','회전 톱날과 벽이 번갈아 나오는 공사장 길이에요',{mix:{grunt:6,brute:1,bomb:2,cart:1},traps:['saw'],walls:['wall'],n:{walls:4,traps:3}}),
  60:scene('trick','숲길 여기저기서 독침이 쉬지 않고 날아와요',{mix:{spit:5,grunt:3,runner:2}}),
  65:scene('swarm','나무 사이사이에서 적이 떼로 쏟아져 나와요',{mix:{grunt:6,runner:3,spit:1}}),
  70:scene('rough','균사에 덮인 집들이 길을 막고 있어요',{mix:{grunt:6,mycelium:3,toxic:1,brute:1},walls:['wall'],traps:['fork'],n:{walls:4,traps:1}}),
  71:scene('rough','균사가 뒤덮은 비탈길에 돌이 쉬지 않고 떨어져요',{mix:{grunt:6,split:3,mycelium:1},traps:['rock'],walls:['wall'],n:{walls:1,traps:4}}),
  75:scene('swarm','쓰러뜨려도 둘로 나뉘는 적이 숲을 메웠어요',{mix:{grunt:6,split:3,mycelium:1}}),
  80:scene('rough','외곽 작업장 길을 벽과 드럼통이 막고, 불붙은 적이 와요',{mix:{grunt:6,firez:4},traps:['drum'],walls:['wall'],n:{walls:2,traps:3}}),
  85:scene('trick','빈 수레가 오가는 길로 불길이 넘쳐흘러요',{mix:{cart:4,grunt:4,firez:2},traps:['fire'],n:{traps:3}}),
  90:scene('elite','오르내리는 셔터 너머를 불붙은 정예들이 지켜요',{mix:{firez:4,shield:3,brute:2,grunt:2},walls:['shutter'],boxes:['gun'],n:{walls:2}}),
  91:scene('rough','불길 사이에 갇힌 사람들을 구하며 지나가요',{mix:{grunt:6,firez:3},traps:['fire'],walls:['wall'],boxes:['men','medic','men'],n:{walls:1,traps:4,boxes:3}}),
  95:scene('swarm','넘친 불이 길을 덮고, 불붙은 적이 몰려와요',{mix:{grunt:6,firez:4},traps:['fire'],n:{traps:2}}),
  100:scene('swarm','매표소 앞을 구경꾼처럼 모여든 적이 메웠어요',{mix:{grunt:7,runner:3}}),
  105:scene('trick','놀이시설 사이로 적이 달려들고, 행운 상자가 놓여 있어요',{mix:{bomb:3,runner:3,grunt:3,spit:1},traps:['fork'],boxes:['lucky'],n:{boxes:1,traps:1}}),
  106:scene('elite','빈 객석 사이를 방패와 거구가 지켜요',{mix:{shield:4,brute:3,runner:2,grunt:1}}),
  110:scene('rough','오르내리는 막과 무대 장치를 지나 공연장으로 가요',{mix:{grunt:6,shield:1,runner:2},walls:['shutter'],traps:['saw','roll'],n:{walls:4,traps:3}}),
  115:scene('swarm','광장을 메운 마지막 행렬에 온갖 적이 뒤섞여 있어요',{mix:{grunt:6,runner:1,bomb:1,split:1,firez:1,brute:1,shield:1}}),
});
/** Boss HP in seconds of the expected squad's fire, by region: gate-keeper, the region's named boss, its last fight. Fitted by bots
 *  (tools/map-type-check.mjs): about 10 s, 15-30 s and 25-45 s before BOSS_FIT. Later regions need more because captains and specials add fire. */
const BOSS_SECS=Object.freeze({mid:[13,15,10,26,20,15],named:[23.5,22,19,36,54,40],king:[31,30,32,46,46,46]});
/** What a region's gate-keeper brings to this chapter's main road. The city's walls are too thick to shoot down in time, so the answer is
 *  the open lane; defence, repair and later chapters keep the definition's own walls. By region, null = the definition's. */
const MID_BODIES=Object.freeze([null,null,Object.freeze({secs:14,share:1}),null,null,null]);
/** Road HP in per cent (100 = about 1.8 s a wave), straight lines between these stages. Up to the first settlement nothing can be
 *  upgraded and no help is offered after defeats, so those stages are fitted to a squad without upgrades. */
const TOUGH=Object.freeze([[1,70],[P01_END,100],[P01_END+1,163],[55,270],[75,280],[115,390]]);
/** Start and end of the blue number cells on stages whose squad would otherwise pass a thousand; the others keep the generator's (map-types.js). */
const BLUE_GATE=Object.freeze({104:Object.freeze([.77,.98]),105:Object.freeze([.717,.95]),111:Object.freeze([.78,.98]),112:Object.freeze([.85,.96]),115:Object.freeze([.73,.92])});
/** Upgrades a normal player owns when the stage is first played: none before the first settlement, which opens the shop. */
export const c01Growth=L=>L<=P01_END?{start:0,fire:0,heroLv:1}:expectAt(L);
/** Stages whose drawing came out harder than their neighbours for the bots. */
const EASE=Object.freeze({17:1.108,21:.85,22:.68,23:.9,24:.95,27:.8,33:.68,34:.95,41:.78,46:.88,49:.76,51:.9,54:.88,59:.76,64:.85,66:.9,67:.75,73:.75,74:.8,87:.63,94:.88,98:.58,99:.95,101:.8,102:.84,103:.8,104:.71,107:.94,108:.92,111:.66,112:.825,113:.74,114:.72});
/** Story stages are the hard ones. Road HP against a plain stage at the same place, fitted by bots so an average formation still wins
 *  but keeps about seven of ten troops (two stars). Below 1 = the pieces of that stage alone are hard enough. */
const STORY_TOUGH=Object.freeze({5:1,10:1.2,15:1.23,20:1.4,25:1.32,30:1.6,35:1.4,40:1.2,45:1.4,50:1.47,55:1.4,60:1.58,65:1.05,70:.74,71:.38,75:.65,
  80:.65,85:1.15,90:.85,91:1.6,95:.7,100:.87,105:.72,106:1.16,110:1.6,115:.69});
/** From the first settlement on nobody wins by standing still in front of a boss (user decision 2026-12-23), and a player who moves keeps
 *  most troops. [share of BOSS_SECS, the boss's own attack where its definition is too light]. A gate-keeper strikes seldom, so its blow
 *  is heavy. Fitted by bots: average formation, three opening units, three standing places, three dodging players; since 2026-12-26
 *  with each gun a player can own there (산탄총 from L17, 소총 from L30). Since 2027-01-01 the shop goes on to level 16 by L111, so
 *  twenty-six stages (L63-114) are also fitted to a squad that bought all of it, 나비 included: her aimed shots end a fight soonest. */
const BOSS_FIT=Object.freeze({5:[1.09,12],40:[2],55:[1.484],20:[1.1],
  16:[1.93,23], 17:[1.654,21.4], 18:[1.232,20], 19:[1.71,16], 21:[1.15,28], 22:[1.062,36], 23:[1.701,22.9], 24:[1.67,23], 25:[1.2], 26:[1.75,13.6], 27:[1.08,30.6], 28:[2.36,22], 29:[1.597,21], 30:[1.09],
  31:[2.23,15.3], 32:[2.01,18], 33:[1.793,15.3], 34:[2.33,27], 35:[1.38], 36:[3.25,36], 37:[2.2,25], 38:[4.77,31.5], 39:[2.661,25], 41:[3.54,26.2], 42:[4.75,28.8], 43:[2.99,33], 44:[3.472,27.5],
  45:[2.145,14.1], 46:[5.018,33.6], 47:[2.8,30], 48:[3.53,27.5], 49:[3.714,31.2], 50:[2.392,16], 51:[3.08,27.5], 52:[3.52,27.5], 53:[4.38,32.5], 54:[5.7,33.6], 56:[1.68,19.7], 57:[1.5,16],
  58:[1.5,21.6], 59:[1,16], 61:[1.575,23.3], 62:[1.6,19], 63:[1.07,16], 64:[1.68,18.6], 65:[1.584], 66:[1.62,22], 67:[1.15,16], 68:[1.952,18.4], 69:[1.5,24.6], 70:[2.134,13.1],
  71:[.8], 72:[1.771,19.7], 73:[1.5,20.9], 74:[1.633,25.6], 76:[2.96,25], 77:[2.6,25], 78:[3.35,25], 79:[2.17,25], 81:[2.4,25], 82:[3.548,28.6], 83:[2.7,25], 84:[2.805,27.3],
  85:[1.23], 86:[3.128,22.2], 87:[2.15,26.4], 88:[2.96,31.3], 89:[2.506,24.2], 90:[3.262,22.1], 91:[.85], 92:[2.9,27], 93:[2.8,26.4], 94:[3.418,28.5], 95:[1.05], 96:[3.4,46], 97:[3.54,33.6], 98:[3.843,30.3],
  99:[3.35,33.7], 101:[2.857,36.3], 102:[4.364,30], 103:[2.28,33.5], 104:[3.537,38.2], 105:[4.161,24], 106:[1.398], 107:[2.698,25], 108:[3.83,32], 109:[3.824,33.7], 110:[1.438], 111:[2.772,37], 112:[4.51,29.4], 113:[5.335,28],
  114:[3.445,41.9], 100:[1.3]});
/** BOSS_FIT blows were fitted when a gate-keeper struck seldom. It now also throws between them (boss-duel.js quick), so
 *  each hit is lighter where that made a moving player lose much more (factor per region). */
const MID_BLOW=Object.freeze([1,1,.74,1,.72,.92]);
/** Traps cost a share of the squad, so a road with traps meets weaker foes: this much less HP per trap that hurts (user decision 2026-12-23). */
const TRAP_EASE=.1,HARMLESS=new Set(['wind','fork']);
/** From the first settlement on foes get harder by how they move, not by HP (user decision 2026-12-23): they walk faster toward the last
 *  stage and follow the squad sideways harder than the mode's default, and carry less HP for it. FOE_HP .72 → .65 on 2026-12-26: once
 *  산탄총 paid for the bodies it pierces, a weakly upgraded squad needed an easier road to clear with the gun that fits. */
const FOE_PACE=.7,FOE_HP=.65,FOE_CROWD=1.5,PURSUIT_END=1.5;
/** How foes move on the last stage of chapter one. Chapter two goes on from here on every stage. */
export const C01_END_MOVE=Object.freeze({pace:1+FOE_PACE,pursuit:PURSUIT_END,speed:10});
const toughAt=L=>{const i=Math.max(1,TOUGH.findIndex(([l])=>L<=l)),[a,x]=TOUGH[i-1],[b,y]=TOUGH[i];return Math.round((x+(y-x)*(L-a)/(b-a))*(EASE[L]??1));};
/** What bots did clearly better with on these roads. The other types showed no steady difference here, so their card advises nothing. */
const FITS=Object.freeze({elite:Object.freeze({guns:['marksman'],ammo:[],heroes:[]})});
const NO_FITS=Object.freeze({guns:[],ammo:[],heroes:[]});
/** One wrong ÷2 in the first half of the gates must hurt, not end the run: the two waves behind it carry this share of their HP. Before,
 *  every growth lost there within six seconds on nine stages that open with ÷2 (17 23 41 55 69 83 90 97 111). */
const AFTER_HALF=Object.freeze([.4,.7]);
/** Help after three defeats, as a share of the usual departure; core supportFor adds what the player's own formation lacks. */
const HELP=.5;
const known=(kind,list,L)=>list.filter(k=>C01_FIRST[kind][k]<=L);
const turned=(list,n)=>list.length?list.map((_,i)=>list[(i+n)%list.length]):list;
/** The pieces of a kind for a plain stage: turned from stage to stage, with a piece's own first stage opening on it. */
const dealt=(kind,list,L)=>{const all=turned(known(kind,list,L),L),fresh=all.filter(k=>C01_FIRST[kind][k]===L);return [...fresh,...all.filter(k=>!fresh.includes(k))];};

/** Recipe of a stage: {recipe, options, line}. Pure. */
export function c01Map(L){
  if(!Number.isSafeInteger(L)||L<1||L>C1_LEVELS)throw new RangeError('Unknown C01 stage: '+L);
  const story=C01_SCENES[L],type=story?.type??'basic',region=REGION[worldOf(L)],up=(L-1)/(C1_LEVELS-1),g=seeded(L*7919),wave=k=>1+(g()*2-1)*k;
  const rest=!story&&stageTag(L,1).tag==='rest',shape=SHAPE[type],own=story?.n??{},hard=story?STORY_TOUGH[L]:1;
  const count=(k,plain)=>own[k]??shape[k]??plain;
  const vars={
    length:Math.round(360+140*up)+(shape.length??0),
    crowd:(5.5+7.5*up)*(shape.crowd??1)*(story?1:wave(.2))*(rest?.8:1)*(L>P01_END?FOE_CROWD:1),
    waves:Math.round(4.2+2.4*up)+(shape.waves??0),
    walls:count('walls',L<5?0:L<40?1:1+L%2),
    traps:count('traps',known('traps',region.traps,L).length?(L<56?1:2):0),
    boxes:own.boxes??(L<10?0:L<40?1:2),
    supply:L<10?4:L<35?5:6,
    troops:c01Troops(L),
    tough:Math.round(toughAt(L)*hard),
  };
  const gates=dealt('gates',GATES,L),mix=story?.mix??Object.fromEntries(Object.entries(region.mix).filter(([k])=>C01_FIRST.foes[k]<=L).map(([k,n])=>[k,C01_FIRST.foes[k]===L?Math.max(3,n):n]));
  const pieces={gates};
  for(const k of ['walls','traps','boxes']){const list=story?.[k]??dealt(k,region[k],L);if(list.length)pieces[k]=list;}
  const hurts=pieces.traps?Array.from({length:vars.traps},(_,i)=>pieces.traps[i%pieces.traps.length]).filter(k=>!HARMLESS.has(k)).length:0;
  vars.tough=Math.round(vars.tough*(1-TRAP_EASE*hurts)*(L>P01_END?FOE_HP:1));
  // Every other plain stage opens with a choice of special units; the rest open with an ordinary row and keep them in cages.
  // L26 keeps the ordinary row: its cage shows the sniper for the first time.
  const units=story||L%2||L===26?[]:known('boxes',['medic','sniper','rocket'],L);
  const late=L>P01_END?(L-P01_END)/(C1_LEVELS-P01_END):0,pace=1+FOE_PACE*late,pursuit=late?Math.min(PURSUIT_END,1+.55*late):undefined;
  const [bossShare,bossAttack]=BOSS_FIT[L]??[1],kind=isWorldEnd(L)?'king':isC1NamedEncounter(L)?'named':'mid',bossBodies=kind==='mid'?MID_BODIES[worldOf(L)]:null;
  const line=story?.line??(vars.traps?'':vars.walls?'여러 적과 벽이 섞인 보통 길':'적을 헤치고 달리는 보통 길');
  return {recipe:mapRecipe({preset:type,vars,mix,pieces,seed:L*101}),options:{start:12+2*c01Growth(L).start,bossSecs:BOSS_SECS[kind][worldOf(L)]*bossShare,...(bossAttack?{bossAttack:kind==='mid'?Math.round(bossAttack*MID_BLOW[worldOf(L)]):bossAttack}:{}),...(bossBodies?{bossBodies}:{}),units,ramp:true,...(BLUE_GATE[L]?{blue:BLUE_GATE[L]}:{}),pace,afterHalf:AFTER_HALF,...(pursuit===undefined?{}:{pursuit})},hard,line};
}
/** The campaign level of a chapter one stage. The older generator still lends the shell (number, speed, tag, boss walk). */
export function prepareC01CampaignLevel(L,{prepareShell=prepareLevel}={}){
  const {recipe,options,line}=c01Map(L);
  // The shell's troop notes describe the older road: arrival and the help offered after three defeats follow this one.
  const shell=prepareShell(L,1),{tag}=stageTag(L,1);
  return {...buildMap(recipe,{...shell,tag,params:{...shell.params,tag}},options),arrive:recipe.vars.troops,helpStart:Math.round(options.start*HELP),mapFits:FITS[recipe.preset]??NO_FITS,...(line?{mapLine:line}:{})};
}
