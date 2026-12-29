// The boss entrance band must show the boss that stands on the road: same art choice, its own words, its own grade.
import {bossLookOf,BOSS_LOOKS,PARADE_BOSS,FESTIVAL_CART} from '../../assets/pix/bosses.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bossArtId,bossActFrames} from '../../assets/render.js';
import {createNativePixelGrid} from '../../assets/pix/bg3-native-roster.js';
import {bossBand} from '../../assets/chronicle.js';
import {BIOMES} from '../../assets/roster.js';
import {C1_LEVELS,c1BossDef,isMidBossDef,isKingBossDef,midBossOf} from '../../assets/c1.js';
import {C02_LEVELS,C02_FINAL_BOSS} from '../../assets/c02.js';
import {c02StageAt} from '../../assets/mode/c02-campaign.js';
import {segInfo,levelTag,liveBossTag,newEndless} from '../../assets/core.js';
import {endlessBossDef,makeEndlessProduct} from '../../assets/battle/endless-product.js';
import {createProductBattleContent} from '../../assets/battle/product.js';

const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const content=await createProductBattleContent();
const range=n=>Array.from({length:n},(_,i)=>i+1);
/* Every boss the game can send: chapter one, chapter two, the night march and the endless segments. */
const shown=new Set([...range(C1_LEVELS).map(L=>c1BossDef(L)),...range(C02_LEVELS).map(L=>c02StageAt(L).bossId),
  ...BIOMES.map(b=>midBossOf(b.id)),...range(12).map(endlessBossDef)]);

/* Endless mode keeps these words as they were (2026-12-25 decision). */
const ENDLESS_LINES={desert:'내 방망이 맛 좀 볼래?',snow:'교대가 올 때까지 여긴 아무도 못 지나간다!',city:'공사 중! 싹 다 밀어 버린다!',
  forest:'잊어, 잊으면 안 아파~',lava:'어딜 가! 아직 할 일이 남았다고!',park:'같이 놀자~ 안 놔줄 거야!'};

test('every boss that can appear has the dot art the band and the road share',()=>{
  const {bosses}=createNativePixelGrid();
  assert.equal(shown.size,21);
  for(const def of shown){
    if(def===C02_FINAL_BOSS || def==='bboss:parade'){
      const sheet=bossLookOf({cyc:2,bossId:def},'park');
      assert.equal(sheet,def===C02_FINAL_BOSS?PARADE_BOSS:FESTIVAL_CART);
      assert.ok(BOSS_LOOKS[sheet].frames.length>=5);
      continue;
    }
    const {look}=content.battle.require('bboss',def).data;
    const id=bossArtId({def,look});
    assert.ok(bosses[id],`${def}: no art registered for ${id}`);
    const {windup,blow}=bossActFrames(def);
    assert.ok(windup>=0&&blow<8&&windup<blow,def);
  }
  assert.equal(bossArtId({def:'bboss:grand',look:'desert-king'}),'bboss:desert-king');
});

test('the road boss and the band pick their art in one place',()=>{
  const src=read('assets/render.js');
  const body=name=>{const i=src.indexOf('  function '+name+'(');assert.ok(i>=0,name);return src.slice(i,src.indexOf('\n  }\n',i));};
  for(const name of ['drawBoss','drawBossCut']){
    assert.match(body(name),/bossArt\(s, /,name+' uses bossArt');
    assert.doesNotMatch(body(name),/skinOf\(|bossBody\(|previewBodyOf\(|pixelGrid/,name+' must not pick art on its own');
  }
  assert.doesNotMatch(body('renderBossTitle'),/BOSS_TIER/,'grade must not replace the words of the boss');
});

test('both chapters share the shouted entrance line; endless and raids keep the original words',()=>{
  const story=read('lore/SCENARIO.md');
  const said=(name,line)=>story.split('\n').some(row=>row.startsWith(`- ${name}: `)&&row.includes(line));
  for(const {id,boss} of BIOMES){
    const line=boss.shout??boss.line;
    // 곰곰이 never speaks in the story: his campaign entrance is a gesture, not a quote.
    if(id==='park')assert.match(line,/^\(.+\)$/);
    else assert.ok(said(boss.name,line),`${boss.name}: ${line}`);
    assert.equal(boss.line,ENDLESS_LINES[id],id+' endless line');
    const world=BIOMES.findIndex(b=>b.id===id);
    const levels=range(C1_LEVELS).filter(L=>[`bboss:${id}`,`bboss:${id}-king`].includes(c1BossDef(L)));
    assert.ok(levels.length>=2,id+world);
    for(const L of levels){
      const band=bossBand(1,L,levelTag(L).tag,c1BossDef(L));
      assert.deepEqual([band.title,band.line],[boss.title,line],'L'+L);
      assert.equal(band.name,(isKingBossDef(c1BossDef(L))?'대왕 ':'')+boss.name);
    }
  }
  for(const L of range(C02_LEVELS)){
    const def=c02StageAt(L).bossId,band=bossBand(2,L,'',def);
    if(isMidBossDef(def))assert.deepEqual([band.title,band.line],['지역 수문장',''],'C02 L'+L);
    else if(def==='bboss:parade')assert.deepEqual([band.name,band.line],['퍼레이드 차','']);
    else if(def!==C02_FINAL_BOSS){
      const {boss}=BIOMES.find(b=>'bboss:'+b.id===def);
      assert.deepEqual([band.name,band.line],[boss.name,boss.shout??boss.line],'C02 L'+L);
    }else assert.ok(band.line,'C02 L'+L);
  }
  assert.ok(story.includes(bossBand(2,C02_LEVELS,'super',C02_FINAL_BOSS).line));
});

test('endless bosses are named by their segment grade, not by the stand-in level number',()=>{
  for(const seg of range(12)){
    const i=segInfo(seg),def=endlessBossDef(seg),screen={endless:{seg},params:{tag:i.tag}};
    assert.equal(liveBossTag(screen),i.tag);
    const {name,line}=bossBand(1,i.L,liveBossTag(screen),def,true,i.mapId);
    // The segment name, the road, the boss and its words all come from one region.
    assert.ok(name.endsWith(BIOMES[i.biome].boss.name)&&line===ENDLESS_LINES[i.mapId],'segment '+seg+' '+name);
    assert.ok(def==='bboss:'+i.mapId||i.tag==='super','segment '+seg);
    assert.ok(line===''||Object.values(ENDLESS_LINES).includes(line),'segment '+seg);
    assert.equal(name.startsWith('대왕 '),i.tag==='super','segment '+seg);
    assert.equal(name.startsWith('정예 '),i.tag==='hard','segment '+seg);
  }
  assert.equal(liveBossTag({battleTag:'hard',params:{tag:'super'}}),'hard');
  assert.equal(liveBossTag({params:{tag:'super'}}),undefined);
});

test('a run saved before the regions were matched keeps its own boss, road and name together',()=>{
  const run=checkpoint=>makeEndlessProduct({content,runId:'band',growthV3:true,...(checkpoint?{checkpoint}:{screen:newEndless({seed:7,start:64,fire:10,hero:{id:'mungchi',lv:5},build:2,unl:3,gun:'rifle',ammoOpen:['pierce']})})});
  const fresh=run();assert.equal(fresh.screen.mapId,'desert');
  for(const [boss,mapId] of [['bboss:forest','forest'],['bboss:lava','lava'],['bboss:desert','desert'],['bboss:grand',segInfo(1).mapId]]){
    const saved=JSON.parse(JSON.stringify(fresh.checkpoint()));saved.mode.arena.boss=boss;
    const s=run(saved).screen;assert.equal(s.mapId,mapId,boss);
    assert.equal(bossBand(1,s.L,'',boss,true,s.mapId).name,BIOMES.find(b=>b.id===mapId).boss.name,boss);
  }
});
