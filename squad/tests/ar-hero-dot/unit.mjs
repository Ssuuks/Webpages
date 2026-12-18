// BG3 hero dots (Bori pilot + roster): generated hero64 data, engine admission and product wiring.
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
    assert.ok(low>=60&&low<=63,`frame ${i} lowest row ${low}`);   // master 59–62 + 1px padding (canon mapped as is)
  });
});

test('walk slots are the 8 approved rear frames in manifest playbackOrder, all distinct',()=>{
  const order=bori.rearFrames.playbackOrder;
  assert.deepEqual(HERO64.slots.slice(0,8),order.map(n=>`rear:${n}`));
  const walk=HERO64.slots.slice(0,8).map(n=>HERO64.art[n].join('\n'));
  assert.equal(new Set(walk).size,8);
  assert.deepEqual(HERO64.slots.slice(13),['down','down']);   // no blink frame in the canon: front reused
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
});

test('product sheets carry hero64 for the nine battle heroes only',async()=>{
  const {productBattleSheets,createBG3MatrixSource,HERO64_BATTLE_IDS}=await import('../../assets/pix/bg3-source.js');
  const {HERO_ART}=await import('../../assets/pix/art.js');
  assert.deepEqual([...HERO64_BATTLE_IDS].sort(),Object.keys(HERO_ART).sort());
  const on=productBattleSheets(), off=productBattleSheets({heroDot:false});
  assert.deepEqual(Object.keys(on).filter(k=>k.startsWith('hero_')).sort(),HERO64_BATTLE_IDS.map(id=>`hero_${id}`).sort());
  assert.deepEqual(Object.keys(off).filter(k=>k.startsWith('hero_')),[]);
  const source=createBG3MatrixSource(on);
  assert.deepEqual(await source.load(['hero_bori','hero_nabi','hero_eutteum']),['hero_bori','hero_nabi']);
  const sw=readFileSync(new URL('../../sw.js',import.meta.url),'utf8');
  for(const id of HERO64_BATTLE_IDS)assert.ok(sw.includes(`'./assets/pix/hero64/${id}.js'`),id);
});

test('heroes use a sheet walkFPS whenever the sheet is native HD3, not only in the pilot',()=>{
  const src=readFileSync(new URL('../../assets/render.js',import.meta.url),'utf8');
  assert.match(src,/const aim = nativeHD3 && atlas\.isHD\(art\.back\) \? hdSrc\.get\(art\.back\) : null;/);
  assert.match(src,/const walkFPS = aim\?\.walkFPS;/);
});

// Roster heroes (#535 method, same canon-mapping as Bori). 으뜸·딸깍 are data only (not in HERO_ART).
const ROSTER=['mungchi','fox','nabi','penguin','cat','sprite','newt','puppy','eutteum','click'];
const GUNS=new Set(['mungchi','nabi']);   // muzzle flash only where the canon holds a firearm
for(const id of ROSTER){
  test(`${id}: canon SHA-256, 15-frame admission, padding, playbackOrder, muzzles`,async()=>{
    const {HERO64,hero64Source}=await import(`../../assets/pix/hero64/${id}.js`);
    const hero=manifest.roster.find(h=>h.id===id);
    const meta=JSON.parse(read(`squad/art-concepts/bg3-sd-roster-v2/engine-pilots/hero-dot/${id}/metadata.json`));
    for(const key of manifest.approvedInputs){
      const a=hero.assets[key];
      assert.equal(createHash('sha256').update(read(a.path)).digest('hex'),a.sha256,key);
      assert.equal(HERO64.canon[key],a.sha256,key);
    }
    const src=hero64Source();
    assert.equal(src.format,'bg3-hero64');
    if(SHEETS[`hero_${id}`])assert.ok(hdSheetSource(`hero_${id}`,src)===src,'atlas admits the hero64 sheet');   // 으뜸·딸깍: no battle sheet yet
    assert.equal(src.frames.length,15);
    for(const f of src.frames)assert.deepEqual([f[2],f[3],f[4],f[5]],[66,66,33,63]);
    assert.equal(src.walkFPS,hero.rearFrames.fps);
    const {w,data}=src.px;
    src.frames.forEach(([x0,y0,cw,ch],i)=>{
      for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){
        const a=data[((y0+y)*w+x0+x)*4+3];
        assert.ok(a===0||a===255,`frame ${i} alpha ${a}`);
        if(a&&(x===0||y===0||x===cw-1||y===ch-1))assert.fail(`frame ${i} paints padding at ${x},${y}`);
      }
    });
    assert.deepEqual(HERO64.slots.slice(0,8),hero.rearFrames.playbackOrder.map(n=>`rear:${n}`));
    assert.equal(new Set(HERO64.slots.slice(0,8).map(n=>HERO64.art[n].join('\n'))).size,8);
    if(GUNS.has(id)){
      assert.equal(src.aimMuzzles.length,15);
      meta.slots.forEach(s=>assert.deepEqual(src.aimMuzzles[s.index],s.aimMuzzle));
      meta.rear.frames.forEach(f=>{const [mx,my]=f.muzzleMaster;assert.notEqual(HERO64.art[`rear:${f.frame}`][my][mx],'.',`F${f.frame} muzzle off the sprite`);});
    }else assert.ok(!src.aimMuzzles||src.aimMuzzles.every(m=>m==null),'no gun flash for a non-firearm hero');
    assert.ok(JSON.parse(read(`squad/art-concepts/bg3-sd-roster-v2/engine-pilots/hero-dot/${id}/validation.json`)).checks.every(c=>c.status==='PASS'));
  });
}
