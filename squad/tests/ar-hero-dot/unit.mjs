// BG3 hero dot pilot (Bori): generated hero64 data, engine admission and product wiring.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {HERO64,hero64Source} from '../../assets/pix/hero64/bori.js';
import {hdSheetSource} from '../../assets/pix/atlas.js';
import {SHEETS} from '../../assets/pix/art.js';

const root=new URL('../../../',import.meta.url);
const read=p=>readFileSync(new URL(p,root));
const manifest=JSON.parse(read('squad/art-concepts/bg3-sd-roster-v2/engine-pilots/hero-motion-review/manifest.json'));
const bori=manifest.roster.find(h=>h.id==='bori');
const meta=JSON.parse(read('squad/art-concepts/bg3-sd-roster-v2/engine-pilots/hero-dot/bori/metadata.json'));

test('canon inputs match the #531 manifest SHA-256 and the generated module records the same hashes',()=>{
  for(const key of manifest.approvedInputs){
    const a=bori.assets[key];
    assert.equal(createHash('sha256').update(read(a.path)).digest('hex'),a.sha256,key);
    assert.equal(HERO64.canon[key],a.sha256,key);
  }
});

test('Bori hero64 is admitted as a 15-frame 66px bg3-hero64 sheet at anchor (33,63)',()=>{
  const src=hero64Source();
  assert.equal(src.format,'bg3-hero64');
  assert.equal(SHEETS.hero_bori.frames.length,15);
  assert.equal(hdSheetSource('hero_bori',src),src);
  assert.equal(src.frames.length,15);
  for(const f of src.frames)assert.deepEqual([f[2],f[3],f[4],f[5]],[66,66,33,63]);
  assert.equal(src.s,3);
  assert.equal(src.walkFPS,bori.rearFrames.fps);
});

test('cells keep 1px transparent padding, binary alpha and the sole on the ground line',()=>{
  const src=hero64Source(), {w,data}=src.px;
  src.frames.forEach(([x0,y0,cw,ch],i)=>{
    let low=-1;
    for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){
      const a=data[((y0+y)*w+x0+x)*4+3];
      assert.ok(a===0||a===255,`frame ${i} alpha ${a}`);
      if(a&&(x===0||y===0||x===cw-1||y===ch-1))assert.fail(`frame ${i} paints padding at ${x},${y}`);
      if(a)low=Math.max(low,y);
    }
    assert.ok(low===62||low===63,`frame ${i} lowest row ${low}`);   // master 61/62 + 1px padding
  });
});

test('walk slots are the 8 approved rear frames in manifest playbackOrder, all distinct',()=>{
  const order=bori.rearFrames.playbackOrder;
  assert.deepEqual(HERO64.slots.slice(0,8),order.map(n=>`rear:${n}`));
  const walk=HERO64.slots.slice(0,8).map(n=>HERO64.art[n].join('\n'));
  assert.equal(new Set(walk).size,8);
  assert.deepEqual(HERO64.slots.slice(13),['down','down_blink']);
});

test('per-frame muzzle coordinates match metadata and stay on the gun',()=>{
  const src=hero64Source();
  assert.equal(src.aimMuzzles.length,15);
  assert.equal(src.aimMuzzles[10],null);   // KO
  meta.slots.forEach(s=>assert.deepEqual(src.aimMuzzles[s.index],s.aimMuzzle));
  meta.rear.frames.forEach(f=>{
    const rows=HERO64.art[`rear:${f.frame}`];
    const [mx,my]=f.muzzleMaster;
    assert.notEqual(rows[my][mx],'.',`F${f.frame} muzzle off the sprite`);
    assert.deepEqual(f.muzzleCell,[mx+1-33,my+1-63]);
  });
  const xs=new Set(src.aimMuzzles.slice(0,8).map(m=>m[0]));
  assert.equal(xs.size,1);   // no lateral muzzle jitter across the advance cycle
});

test('product sheets add only hero_bori; other heroes keep their procedural sheets',async()=>{
  const {productBattleSheets,createBG3MatrixSource}=await import('../../assets/pix/bg3-source.js');
  const on=productBattleSheets(), off=productBattleSheets({heroDot:false});
  assert.deepEqual(Object.keys(on).filter(k=>k.startsWith('hero_')),['hero_bori']);
  assert.deepEqual(Object.keys(off).filter(k=>k.startsWith('hero_')),[]);
  const source=createBG3MatrixSource(on);
  assert.deepEqual(await source.load(['hero_bori','hero_nabi','hero_mungchi']),['hero_bori']);
  assert.equal(source.get('hero_nabi'),null);
  assert.ok(readFileSync(new URL('../../sw.js',import.meta.url),'utf8').includes("'./assets/pix/hero64/bori.js'"));
});

test('heroes use a sheet walkFPS whenever the sheet is native HD3, not only in the pilot',()=>{
  const src=readFileSync(new URL('../../assets/render.js',import.meta.url),'utf8');
  assert.match(src,/const aim = nativeHD3 && atlas\.isHD\(art\.back\) \? hdSrc\.get\(art\.back\) : null;/);
  assert.match(src,/const walkFPS = aim\?\.walkFPS;/);
});
