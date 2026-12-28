import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { dirname, relative, resolve, sep } from 'node:path';
import { c1BossDef, C1_LEVELS } from '../../assets/c1.js';
import { trainingCombatNotes, heroGrowthOf } from '../../assets/training-guide.js';
import { MATE_IDS, starPetLv } from '../../assets/roster.js';
import { heroGrowthRole } from '../../assets/battle/growth.js';

const squad = fileURLToPath(new URL('../../', import.meta.url));
const root = new URL('../../work/base-remaster/wiki/', import.meta.url);
const note = id => readFileSync(new URL('heroes/hero-' + id + '.md', root), 'utf8');
test('Obsidian hero projections remain byte-identical to repository owners', () => {
  const run = execFileSync(process.execPath, ['tools/build-obsidian-wiki.mjs', '--check'], {cwd: squad, encoding: 'utf8'});
  assert.match(run, /^CHECKED:/);
});
test('training rows and details use the same skill and level projection as the hero wiki', () => {
  const index = readFileSync(new URL('heroes-index.md', root), 'utf8');
  for (const id of MATE_IDS) {
    const current = trainingCombatNotes(id, 1, starPetLv(1));
    const hero = note(id);
    for (const value of [current.skillName, current.leadSummary, current.supportSummary]) {
      assert.ok(value && index.includes(value) && hero.includes(value), id + ' ' + value);
    }
    for (const value of [current.passiveName, current.passive, current.skill, current.support,
      '기본 충전 ' + current.cd + '초', ...(heroGrowthOf(id)??[])]) {
      assert.ok(value && hero.includes(value), id + ' ' + value);
    }
  }
});
test('repository proof and rollout state stay distinct in hero examples', () => {
  const fox = note('fox');
  assert.match(fox, /^battle_row: "전열"$/m);
  assert.match(fox, /^exclusive_gear_reference: true$/m);
  assert.match(fox, /^c01_appearance: "제품 서사 근거 있음"$/m);
  assert.match(note('bori'), /^battle_row: "후열"$/m);
  const click = note('click');
  assert.match(click, /^sd_status: "도트화 입력 승인"$/m);
  // Do not assert permanent HD3 absence for individual heroes: slots can be
  // approved later. Only the generated projection and this type boundary persist.
  assert.match(click, /^hd3_status: "제품 HD3 (?:미)?등록"$/m);
  assert.match(click, /C01 제품 서사 근거/);
});

test('hero projections distinguish V3 captain growth role from formation and recruitment', () => {
  const roleLabel = {operations:'운영형', attack:'공격형', defense:'방어형'};
  const projectionFiles = readdirSync(new URL('heroes/', root)).filter(x => /^hero-.+\.md$/.test(x));
  const index = readFileSync(new URL('heroes-index.md', root), 'utf8');
  const bases = readFileSync(new URL('heroes.base', root), 'utf8');
  assert.match(index, /V3 대장 성장 유형/);
  assert.match(bases, /property: note\.v3_growth_role/);
  for (const file of projectionFiles) {
    const id = file.slice(5, -3);
    const growthRole = heroGrowthRole('bhero:' + id);
    const expected = growthRole === null ? '미분류' : roleLabel[growthRole];
    assert.ok(expected && note(id).includes('v3_growth_role: "' + expected + '"'), id);
    const indexLine = index.split('\n').find(line => line.includes('heroes/' + file + ')'));
    assert.ok(indexLine?.includes(' | ' + expected + ' | '), id);
    assert.ok(note(id).includes('engine.md#v3-영웅의-정의와-역할'), id);
  }
});

test('Combat wiki keeps production ID and native HD3 registration separate', () => {
  const run = execFileSync(process.execPath, ['tools/build-obsidian-combat-wiki.mjs', '--check'], {cwd: squad, encoding: 'utf8'});
  assert.match(run, /^CHECKED:/);
  const king = readFileSync(new URL('encounters/bboss-desert-king.md', root), 'utf8');
  const normal = readFileSync(new URL('encounters/bboss-desert.md', root), 'utf8');
  assert.match(king, /^combat_group: "진보스"$/m);
  assert.match(normal, /^combat_group: "네임드 보스"$/m);
  const drum = readFileSync(new URL('encounters/bfoe-rolling-drum.md', root), 'utf8');
  assert.match(drum, /^native_hd3_status: "별도 렌더 경로"$/m);
});

test('All tracked source Markdown remains discoverable in the directory tree', () => {
  const run = execFileSync(process.execPath, ['tools/build-obsidian-directory.mjs', '--check'], {cwd: squad, encoding:'utf8'});
  assert.match(run, /^CHECKED: \d+ Markdown originals across 8 branches/);
});

test('Wiki relative links resolve in the repository', () => {
  const repo = resolve(squad, '..');
  const tracked = execFileSync('git', ['ls-files', '-z'], {cwd: repo, encoding:'utf8'}).split('\0').filter(Boolean);
  const paths = new Set(tracked);
  for (const file of tracked) for (let dir = dirname(file); dir !== '.'; dir = dirname(dir)) paths.add(dir);
  const visit = dir => readdirSync(dir, {withFileTypes:true}).flatMap(entry =>
    entry.isDirectory() ? visit(resolve(dir, entry.name)) : [resolve(dir, entry.name)]);
  const missing = [];
  for (const file of visit(fileURLToPath(root)).filter(p => p.endsWith('.md'))) {
    for (const [, link] of readFileSync(file,'utf8').matchAll(/\]\(([^()\s]+)\)/g)) {
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(link)) continue;
      const target = resolve(dirname(file), decodeURIComponent(link.split('#')[0]));
      const rel = relative(repo, target).split(sep).join('/');
      if (rel === '..' || rel.startsWith('../') || (!paths.has(rel) && !existsSync(target))) {
        missing.push(relative(repo,file) + ' → ' + link);
      }
    }
  }
  assert.deepEqual(missing, []);
});

test('Wiki C01 boss placements match product selection once per level', () => {
  const table = readFileSync(new URL('hd3-product-links.md', root),'utf8');
  const levels = new Map();
  for (const [, cell, id] of table.matchAll(/^\|\s*P\d+\s*\|\s*([\d\s·]+)\|\s*\x60(bboss:[^\x60]+)\x60\s*\|/gm)) {
    for (const level of [...cell.matchAll(/\d+/g)].map(([x])=>Number(x))) {
      assert.ok(!levels.has(level), 'duplicate C01 level ' + level);
      levels.set(level,id);
    }
  }
  assert.equal(levels.size,C1_LEVELS);
  for (let level=1;level<=C1_LEVELS;level++) assert.equal(levels.get(level),c1BossDef(level),'C01 L'+level);
});

test('Wiki narrative index covers every published intake scene once', () => {
  const intake = JSON.parse(readFileSync(new URL('../narrative-intake.json',root),'utf8'));
  const expected = intake.entries.filter(x=>x.publish).map(x=>x.id).sort();
  const actual = ['narrative-links.md','narrative-optional.md','narrative-daily.md'].flatMap(name =>
    [...readFileSync(new URL(name,root),'utf8').matchAll(/^\|\s*\[\x60([^\x60]+)\x60\]\([^)]*narrative-product\.js\)/gm)].map(m=>m[1]));
  assert.equal(actual.length,new Set(actual).size,'duplicate scene ID');
  assert.deepEqual(actual.sort(),expected);
});

test('image Wiki inventory and live branding use the distribution plan and the same delivery data',()=>{
  const output=execFileSync(process.execPath,['tools/build-product-image-wiki.mjs','--check'],{cwd:squad,encoding:'utf8'});
  assert.match(output,/CHECKED \d+ tracked images:/);
  const imageRows=readFileSync(new URL('../../work/base-remaster/wiki/image-inventory.tsv',import.meta.url),'utf8');
  const rows=imageRows.trimEnd().split('\n').slice(1).map(row=>row.split('\t'));
  const findRole=id=>rows.find(r=>r[1].split(',').includes(id));
  for(const id of ['brand.title.composite','brand.troop.formal'])
    assert.equal(findRole(id)?.[2],'product-export',id);
  assert.equal(findRole('brand.troop.simple:design')?.[2],'art-source-tree');
  const product=rows.filter(r=>r[2]==='product-export'), ids=product.map(r=>r[1].split(',').filter(id=>id.startsWith('product.')));
  assert.ok(product.length>0&&ids.every(x=>x.length===1));
  assert.equal(new Set(ids.flat()).size,product.length);
  assert.ok(product.every(r=>r[4]&&r[4]!=='-')&&rows.filter(r=>r[2]!=='product-export').every(r=>r[4]==='-'||r[4].startsWith('repository-only · ')));
  const title=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
  const village=readFileSync(new URL('../../assets/ux-r.css',import.meta.url),'utf8');
  assert.match(title,/product-brand-art\.generated\.css/);
  assert.doesNotMatch(title,/ux-r-title-mungchi-v01\.webp/);
  assert.doesNotMatch(village,/squad-emblem-formal-v01\.png/);
});

test('legacy, browser-managed icons and custom CSS point to registered image files',async()=>{
  const {PRODUCT_IMAGE_ROLES,productImage,productImageByPath}=await import('../../assets/product-image-art.generated.js');
  const {HD_SHEETS,HD_ENV}=await import('../../assets/pix/hd-sheets.js');
  for(const d of [...Object.values(HD_SHEETS),...Object.values(HD_ENV).flatMap(x=>Object.values(x))])
    assert.equal(productImageByPath(d.src),d.src);
  const vars=new Set(Object.keys(PRODUCT_IMAGE_ROLES).map(id=>'--product-'+id.slice(8).replaceAll('.','-')));
  for(const file of ['index.html','assets/ux-r.css','assets/settlement.css','assets/vn-surfaces.css']){
    const css=readFileSync(new URL('../../'+file,import.meta.url),'utf8');
    const refs=[...css.matchAll(/var\((--product-[\w-]+)\)/g)];
    assert.ok(refs.length,file);
    for(const [,key] of refs)assert.ok(vars.has(key),file+': '+key);
  }
  const title=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
  const lobby=title.match(/<div class="ux-lobby-scene"[^>]*>([\s\S]*?)<\/div>/)?.[1]??'';
  const lobbyIds=[...lobby.matchAll(/<img\b[^>]*\bdata-product-image="([^"]+)"[^>]*>/g)];
  assert.equal(lobbyIds.length,2);
  for(const [tag,id] of lobbyIds){
    assert.doesNotMatch(tag,/\bsrc=/,id);
    assert.ok(PRODUCT_IMAGE_ROLES[id],id);
  }
  const delivery=JSON.parse(readFileSync(new URL('../../art-concepts/ART-DELIVERY.json',import.meta.url),'utf8'));
  const portrait=lobbyIds.find(([tag])=>tag.includes('ux-lobby-portrait'));
  assert.equal(productImage(portrait[1]),'./'+delivery.brandArt['hero.mungchi.presettle'].path);
  const {JOIN_ART}=await import('../../assets/join-art.js');
  assert.equal(productImage(portrait[1]),JOIN_ART.mungchi.still);
  const manifest=JSON.parse(readFileSync(new URL('../../manifest.webmanifest',import.meta.url),'utf8'));
  assert.ok(title.includes(productImage('product.assets.icon')));
  assert.ok(title.includes(productImage('product.assets.icon-180')));
  for(const icon of manifest.icons)assert.equal(productImageByPath(icon.src),icon.src);
  assert.equal(productImageByPath('./testlab/pixel-grid/enemy-walker-8x1.png'),undefined);
});

test('continuity timeline has unique event keys and cites published product scenes',()=>{
  const doc=readFileSync(new URL('narrative-continuity.md',root),'utf8');
  const section=doc.split('## 사건 타임라인\n')[1].split('\n## ')[0];
  const actual=new Set(JSON.parse(readFileSync(new URL('../narrative-intake.json',root),'utf8')).entries.filter(e=>e.publish).map(e=>e.id));
  const rows=section.split('\n').filter(line=>/^\| P0[1-6]-E\d{2} /.test(line));
  const ids=rows.map(row=>row.split(' ')[1]);
  assert.equal(new Set(ids).size,ids.length,'event key duplicated');
  assert.deepEqual([...new Set(ids.map(id=>id.slice(0,3)))],['P01','P02','P03','P04','P05','P06']);
  for(const row of rows){
    const scenes=[...row.matchAll(/`([a-z][a-z0-9_]+)`/g)].map(([,id])=>id);
    assert.ok(scenes.length,row);
    for(const id of scenes)assert.ok(actual.has(id),id+' is not a published scene');
  }
});

test('Object projections remain exact and new IDs are unique, reachable and linked', () => {
  const out=execFileSync(process.execPath,['tools/build-obsidian-objects.mjs','--check'],{cwd:squad,encoding:'utf8'});
  assert.match(out,/CHECKED: \d+ object pages across \d+ groups, unique IDs/);
  const dir=fileURLToPath(root), visit=p=>readdirSync(p,{withFileTypes:true}).flatMap(x=>x.isDirectory()?visit(resolve(p,x.name)):[resolve(p,x.name)]);
  const all=visit(dir).filter(p=>p.endsWith('.md'));
  const found=new Map();
  for(const p of all){
    const m=readFileSync(p,'utf8').match(/^object_id: "([^"]+)"$/m);
    if(!m)continue;
    assert.ok(!found.has(m[1]),'duplicate '+m[1]); found.set(m[1],p);
    assert.match(readFileSync(p,'utf8'),/^aliases: \[.+\]$/m);
  }
  assert.ok(found.size>=46,'object pages missing');
  const seen=new Set(), queue=[resolve(dir,'index.md')];
  while(queue.length){
    const p=queue.shift();if(seen.has(p)||!all.includes(p))continue;seen.add(p);
    for(const [,href] of readFileSync(p,'utf8').matchAll(/\]\(([^()\s]+)\)/g)){
      if(/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(href))continue;
      queue.push(resolve(dirname(p),decodeURIComponent(href.split('#')[0])));
    }
  }
  for(const [id,p] of found)assert.ok(seen.has(p),'orphan object '+id);
});
test('C02 phase projection maps product scene and boss IDs, with all 90 levels covered',async()=>{
  const {C02_REGIONS,C02_LEVELS}=await import('../../assets/c02.js');
  const {C02_PREVIEW_REGIONS}=await import('../../assets/catalog/c02-vn.generated.js');
  const {c02NarrativeDefinitions}=await import('../../assets/c02-scenes.js');
  const {C02_STAGES}=await import('../../assets/mode/c02-campaign.js');
  const sceneIds=[];
  for(const r of C02_REGIONS){
    const p=readFileSync(new URL('objects/phases/'+r.id.toLowerCase()+'.md',root),'utf8');
    assert.ok(p.includes('L'+r.start+'–'+r.end));
    assert.ok(p.includes('regions/'+r.mapId+'.md'));
    for(const s of C02_PREVIEW_REGIONS.find(x=>x.id===r.id).scenes){
      assert.ok(p.includes(String.fromCharCode(96)+s.id+String.fromCharCode(96)),s.id);sceneIds.push('narrative-scene:'+s.id);
    }
    const stages=C02_STAGES.filter(x=>x.id.startsWith(r.id+':'));assert.equal(stages.length,r.end-r.start+1);
    for(const boss of new Set(stages.map(s=>s.bossId)))assert.ok(p.includes(boss.replace(':','-')+'.md'),boss);
  }
  assert.equal(C02_STAGES.length,C02_LEVELS);
  assert.deepEqual(sceneIds.sort(),c02NarrativeDefinitions().map(s=>s.id).sort());
});
test('Hero wiki shows actual roster progression and C02 registered appearance metadata',async()=>{
  const {MATES_DATA}=await import('../../assets/catalog/roster-legacy-data.js');
  const {c02NarrativeDefinitions}=await import('../../assets/c02-scenes.js');
  const scenes=c02NarrativeDefinitions();
  for(const r of MATES_DATA){
    const p=note(r.key), count=scenes.filter(s=>s.data.frames.some(f=>f.who===r.key||(f.visual?.actors??[]).some(a=>a.who===r.key))).length;
    assert.ok(p.includes('join_kind: '+JSON.stringify(r.joinKind)),r.key);
    assert.ok(p.includes('join_at: '+r.joinAt),r.key);
    assert.ok(p.includes('support_eligible: '+r.support),r.key);
    assert.ok(p.includes('c02_scene_count: '+count),r.key);
  }
});

test('Narrative link table count, source lines, condition and rendered-frame keys stay current',()=>{
 const result=execFileSync(process.execPath,['tools/build-obsidian-narrative-links.mjs','--check'],{cwd:squad,encoding:'utf8'});
 assert.match(result,/CHECKED: \d+ C01 scene rows, \d+ separate C02 scene definitions/);
});

test('All 205 new story sorties and the six shipped map types are represented by their canonical owners',async()=>{
  const {growthV3Stage}=await import('../../assets/c1.js');
  const {C02_LEVELS}=await import('../../assets/c02.js');
  const {MAP_TYPES}=await import('../../assets/mode/map-types.js');
  const {C02_MAP_TYPES}=await import('../../assets/mode/c02-balance.js');
  let covered=0;
  for(const [cycle,count,prefix] of [[1,C1_LEVELS,'c01'],[2,C02_LEVELS,'c02']]){
    for(let L=1;L<=count;L++){assert.equal(growthV3Stage(L,cycle),true);covered++;}
    assert.equal(growthV3Stage(count+1,cycle),false);
    const chapter=readFileSync(new URL('objects/chapters/'+prefix+'.md',root),'utf8');
    assert.ok(chapter.includes('V3 적용: 본편 새 출격 '+count+'판 전체'));
  }
  assert.equal(covered,205);
  assert.deepEqual(new Set(Object.values(C02_MAP_TYPES).map(x=>x.type)),new Set(Object.keys(MAP_TYPES)));
  for(const [id,conf] of Object.entries(C02_MAP_TYPES)){
    const doc=readFileSync(new URL('objects/map-types/'+conf.type+'.md',root),'utf8');
    assert.ok(doc.includes('object_id: "map-type:'+conf.type+'"')&&doc.includes(id));
    const phase=readFileSync(new URL('objects/phases/'+id.split(':')[0].toLowerCase()+'.md',root),'utf8');
    assert.ok(phase.includes(id+' '+MAP_TYPES[conf.type].name));
  }
});

test('One command verifies every generated page, in-text value, link and wording rule',()=>{
  const out=execFileSync(process.execPath,['tools/wiki.mjs','check'],{cwd:squad,encoding:'utf8'});
  assert.match(out,/WIKI OK/);
});

test('A question reaches the right page, and that page states the value the product uses now',async()=>{
  const {find}=await import('../../tools/wiki.mjs');
  const {TROOP_PROMOTION_TRIAL}=await import('../../assets/battle/growth.js');
  const {AMMO_LIVE}=await import('../../assets/catalog/combat-tuning.js');
  const {UNLOCK}=await import('../../assets/core.js');
  const {c02RewardLevel,C02_LEVELS}=await import('../../assets/c02.js');
  const {GUNS,AMMO}=await import('../../assets/roster.js');
  const {MATES_DATA}=await import('../../assets/catalog/roster-legacy-data.js');
  const {battle}=await import('../../assets/catalog/battle-foes.js');
  const yeti=battle.find(x=>x.id==='bboss:mid-yeti').data.patterns[0];
  const cases=[
    ['등장 강화','objects/systems/troop-promotion.md',TROOP_PROMOTION_TRIAL.map(x=>'+'+x.pct+'%/'+x.seconds+'초')],
    ['속사탄','objects/ammo/rapid.md',['+'+Math.round((AMMO_LIVE.rapid[0].rate-1)*100)+'%','★'+AMMO.rapid.stars,'L'+c02RewardLevel('rapid')]],
    ['치료탄(폐기 이름)','objects/ammo/cure.md',['★'+AMMO.cure.stars]],
    ['의무병 언제 나와','objects/specials/medic.md',['L'+UNLOCK.medic]],
    ['산탄총','objects/weapons/shotgun.md',['★'+GUNS.shotgun.stars]],
    ['파견','objects/systems/dispatch-research.md',['침식 수색 첫 보스']],
    ['연구소','objects/systems/dispatch-research.md',['C02 엔딩 뒤 첫 의뢰']],
    ['지원 칸','objects/systems/formation-roster.md',['C02 L'+c02RewardLevel('slot2'),'C02 L'+c02RewardLevel('slot3')]],
    ['짤랑','heroes/hero-puppy.md',['C02 L'+MATES_DATA.find(x=>x.key==='puppy').joinAt]],
    ['설인 패턴','encounters/bboss-mid-yeti.md',[yeti.kind??yeti.role]],
    ['V3 적용 범위','objects/systems/battle-runtime.md',['1장 L1–'+C1_LEVELS,'2장 L1–'+C02_LEVELS]],
    ['맵 유형','objects/systems/map-briefing.md',[]],['보스 예고 시점','objects/systems/boss-duel.md',[]],
    ['hero-auto.js','objects/systems/hero-automation.md',[]],['prologue','narrative-links.md',[]],
  ];
  for(const [question,page,values] of cases){
    const [top]=find(question,1);
    assert.equal(top?.file.split('/wiki/')[1],page,question);
    for(const v of values)assert.ok(top.text.includes(v),question+': '+page+'에 '+v+' 없음');
  }
});

test('Wording rules reject what goes stale by itself, and impact names hand-written pages by source',async()=>{
  const {lint,impact}=await import('../../tools/wiki.mjs');
  const page='squad/work/base-remaster/wiki/objects/systems/audio.md', bad=t=>lint(page,t).length;
  const js='../../../../../assets/music.js';
  assert.equal(bad('[`createMusic`]('+js+')'),0);
  assert.equal(bad('[음악]('+js+'#L10)'),1);
  assert.equal(bad('[`noSuchFunctionHere`]('+js+')'),1);
  assert.equal(bad('[없음](../../nope.md)'),1);
  assert.equal(bad('[제목](../../index.md#없는-제목)'),1);
  assert.equal(bad('#653은 아직 후보'),2);
  const hit=impact(['squad/assets/music.js']).map(x=>x.file);
  assert.ok(hit.includes(page));
  assert.ok(!hit.some(f=>f.includes('/objects/weapons/')),'generated pages are rebuilt, not reviewed');
});

test('Code map separates what the game runs from what only remains in the source',async()=>{
  const {analyze}=await import('../../tools/code-map.mjs');
  const {by,mods,loaded,items}=analyze(), use=k=>by.get('assets/'+k)?.use;
  assert.ok(loaded.has('assets/battle/runtime.js')&&loaded.size>100);
  // 게임이 실제로 지나가는 길
  for(const k of ['main.js#pauseStats','domain/defense.js#reduceDefense','domain/roster.js#reduceRoster','persistence/repository.js#createRepository','battle/growth.js#createGrowth','store.js#capStage'])assert.equal(use(k),'사용',k);
  // 아무도 안 쓰는 이름은 남기지 않는다. 시험·도구만 쓰는 것은 쓰는 쪽으로 옮기고, 못 옮긴 것(생성물의 지문, Test Lab이 부르는 것)만 둔다.
  assert.deepEqual(items.filter(i=>i.use==='미사용').map(i=>i.key),[],'지우세요');
  const kept=items.filter(i=>i.use==='시험·도구').map(i=>i.key);
  assert.ok(kept.length<=20,'게임이 안 쓰는 이름이 늘었습니다. 시험 폴더로 옮기거나 지우세요: '+kept.join(', '));
  assert.equal(use('pix/art.js#ANIM'),'시험·도구');
  assert.equal(by.get('assets/roster.js#AMMO').replaced.to,'assets/catalog/combat-tuning.js#AMMO_LIVE');
  // 모든 함수가 자기 파일 문서에 한 번씩 있고, 게임이 안 쓰는 함수에는 경고가 있다.
  for(const f of mods.keys()){
    const page=readFileSync(new URL('code/'+f.slice(7).replace(/\.m?js$/,'.md'),root),'utf8');
    for(const i of items.filter(i=>i.file===f&&i.kind!=='값')){
      const rows=page.split('\n').filter(l=>l.startsWith('| `'+i.name+'` |'));
      assert.equal(rows.length,1,i.key);assert.equal(rows[0].includes('⚠'),i.use!=='사용'||!!i.replaced,i.key);
    }
  }
});

test('A system page whose own code changed blocks until it is edited or answered; shared files never call it',async()=>{
  const {unanswered}=await import('../../tools/wiki.mjs'),page='squad/work/base-remaster/wiki/objects/systems/boss-duel.md';
  const names=(files,log='')=>unanswered(files,log).map(x=>x.file);
  const duel='squad/assets/battle/boss-duel.js';
  assert.ok(names([duel]).includes(page));
  assert.ok(!names([duel,page]).includes(page),'edited');
  assert.ok(!names([duel],'고침\n\n위키 확인: boss-duel — 수치만 바뀌고 설명은 그대로').includes(page),'answered');
  assert.ok(names([duel],'위키 확인: boss-duel').includes(page),'an answer needs a reason');
  assert.deepEqual(names(['squad/assets/main.js','squad/assets/patch.js','squad/sw.js']),[]);
});
