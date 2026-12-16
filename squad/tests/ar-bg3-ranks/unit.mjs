import test from 'node:test';
import assert from 'node:assert/strict';
import {bg3RankNames,bg3RankSources} from '../../testlab/bg3-ranks.js';
import {createBG3PilotSource,createBG3CodeSource} from '../../testlab/bg3.js';
import {hdSheetSource} from '../../assets/pix/atlas.js';
import {TIER} from '../../assets/render.js';
import {readFileSync} from 'node:fs';

test('BG3-03 adds only existing promoted sheet keys and caches each decoded matrix',()=>{
  assert.deepEqual(bg3RankNames,TIER.slice(1).map(t=>t.sheet));
  const ranks=bg3RankSources(), baseline=createBG3PilotSource(), opt=createBG3PilotSource(ranks);
  assert.equal(ranks,bg3RankSources());
  assert.deepEqual(baseline.boot(),['soldier']);
  assert.deepEqual(opt.boot(),TIER.map(t=>t.sheet));
  assert.deepEqual(opt.names(),opt.loaded);
  assert.equal(createBG3CodeSource().enabled,false);
  assert.equal(baseline.get('sq10'),null);
  for(const k of bg3RankNames) assert.equal(opt.get(k),ranks[k]);
});

test('BG3-03 uses 8 full unique HD3 poses and engine-compatible bottom-center anchors',()=>{
  for(const tier of TIER.slice(1)){
    const source=bg3RankSources()[tier.sheet];
    assert.equal(source.s,3);
    assert.equal(hdSheetSource(tier.sheet,source),source,'legacy atlas must accept the candidate; no silent fallback');
    assert.equal(source.frames.length,8);
    assert.deepEqual(source.animation,{mode:'advance-fire',fps:tier.fps,idle:0,phaseGroups:4});
    const {w,h,data}=source.px;
    const signatures=new Set();
    for(const [x,y,fw,fh,ax,ay] of source.frames){
      assert.ok(fw*8<=w&&fh<=h&&y===0);
      assert.equal(ay/3,tier.h-1);
      assert.equal(ax/3,tier.w/2);
      const box=[fw,fh,0,0],bytes=[];
      for(let j=0;j<fh;j++)for(let i=0;i<fw;i++){
        const p=(j*w+x+i)*4;
        if(data[p+3]){box[0]=Math.min(box[0],i);box[1]=Math.min(box[1],j);box[2]=Math.max(box[2],i);box[3]=Math.max(box[3],j);}
        bytes.push(data[p],data[p+1],data[p+2],data[p+3]);
      }
      assert.equal(box[3],ay);
      assert.ok(box[0]>0&&box[2]<fw-1&&box[1]>0);
      assert.ok(box[2]-box[0]+1<=tier.w*3);
      assert.ok(box[3]-box[1]+1<=tier.h*3);
      signatures.add(Buffer.from(bytes).toString('base64'));
    }
    assert.equal(signatures.size,8);
  }
});

test('BG3-03 stays behind the isolated Test Lab opt-in',()=>{
  const combat=readFileSync(new URL('../../testlab/combat.js',import.meta.url),'utf8');
  assert.match(combat,/pilotMode&&query.get\('bg3Ranks'\)==='1'/);
  assert.match(combat,/ranksMode\?\(await import\('\.\/bg3-ranks\.js'\)\)/);
  const main=readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8');
  assert.doesNotMatch(main,/bg3Ranks|bg3-ranks/);
});
