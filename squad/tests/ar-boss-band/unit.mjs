// The boss entrance band must show the boss that stands on the road: same art choice, its own words, its own grade.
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
import {segInfo,levelTag,liveBossTag} from '../../assets/core.js';
import {endlessBossDef} from '../../assets/battle/endless-product.js';
import {createProductBattleContent} from '../../assets/battle/product.js';

const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const content=await createProductBattleContent();
const range=n=>Array.from({length:n},(_,i)=>i+1);
/* Every boss the game can send: chapter one, chapter two, the night march and the endless segments. */
const shown=new Set([...range(C1_LEVELS).map(L=>c1BossDef(L)),...range(C02_LEVELS).map(L=>c02StageAt(L).bossId),
  ...BIOMES.map(b=>midBossOf(b.id)),...range(12).map(endlessBossDef)]);

test('every boss that can appear has the dot art the band and the road share',()=>{
  const {bosses}=createNativePixelGrid();
  assert.equal(shown.size,20);
  for(const def of shown){
    if(def===C02_FINAL_BOSS)continue;   // its only art is the parade sheet, used by both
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

test('the band speaks lines the story gives that boss, kings included',()=>{
  const story=read('lore/SCENARIO.md');
  const said=(name,line)=>story.split('\n').some(row=>row.startsWith(`- ${name}: `)&&row.includes(line));
  for(const {id,boss} of BIOMES){
    // 곰곰이 never speaks in the story; the line keeps the "let's keep playing" voice of bosses/gomgom.md and names his hug.
    if(id!=='park')for(const line of [boss.line,boss.kingLine])assert.ok(said(boss.name,line),`${boss.name}: ${line}`);
    const world=BIOMES.findIndex(b=>b.id===id);
    const levels=range(C1_LEVELS).filter(L=>[`bboss:${id}`,`bboss:${id}-king`].includes(c1BossDef(L)));
    assert.ok(levels.length>=2,id+world);
    for(const L of levels){
      const band=bossBand(1,L,levelTag(L).tag,c1BossDef(L));
      assert.deepEqual([band.title,band.line],[boss.title,isKingBossDef(c1BossDef(L))?boss.kingLine:boss.line],'L'+L);
      assert.equal(band.name,(isKingBossDef(c1BossDef(L))?'대왕 ':'')+boss.name);
    }
  }
  for(const L of range(C02_LEVELS)){
    const def=c02StageAt(L).bossId,band=bossBand(2,L,'',def);
    if(isMidBossDef(def))assert.deepEqual([band.title,band.line],['지역 수문장',''],'C02 L'+L);
    else assert.ok(band.line,'C02 L'+L);
  }
  assert.ok(story.includes(bossBand(2,C02_LEVELS,'super',C02_FINAL_BOSS).line));
});

test('endless bosses are named by their segment grade, not by the stand-in level number',()=>{
  for(const seg of range(12)){
    const i=segInfo(seg),def=endlessBossDef(seg),screen={endless:{seg},params:{tag:i.tag}};
    assert.equal(liveBossTag(screen),i.tag);
    const {name}=bossBand(1,i.L,liveBossTag(screen),def,true);
    assert.equal(name.startsWith('대왕 '),i.tag==='super','segment '+seg);
    assert.equal(name.startsWith('정예 '),i.tag==='hard','segment '+seg);
  }
  assert.equal(liveBossTag({battleTag:'hard',params:{tag:'super'}}),'hard');
  assert.equal(liveBossTag({params:{tag:'super'}}),undefined);
});
