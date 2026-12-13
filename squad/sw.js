/* P03: one coherent shell per service-worker version; optional art remains independently cacheable. */
const VERSION = 'squad-v2.108.0';
/* 게임이 불러오는 모든 파일 — tests/run.mjs가 main.js의 import를 따라가며 빠진 것이 없는지 확인한다 */
const SHELL = [
  './', './index.html', './manifest.webmanifest',
  './assets/main.js', './assets/core.js', './assets/render.js', './assets/view.js',
  './assets/domain/progress.js', './assets/domain/settlement.js', './assets/domain/defense.js', './assets/domain/village.js', './assets/battle/campaign-quest-facts.js',
  './assets/domain/wallet.js', './assets/catalog/wallet-data.js',
  './assets/domain/narrative-context.js', './assets/domain/narrative-condition.js', './assets/domain/scene.js',
  './assets/domain/relationship.js', './assets/domain/notice.js', './assets/domain/telemetry.js', './assets/catalog/narrative-data.js',
  './assets/catalog/compile.js', './assets/catalog/sample-schema.js', './assets/catalog/sample-data.js',
  './assets/catalog/battle-common.js',
  './assets/catalog/battle-allies.js',
  './assets/catalog/battle-foes.js',
  './assets/catalog/battle-field.js',
  './assets/catalog/battle-facilities.js',
  './assets/catalog/battle-growth.js',
  './assets/catalog/battle-variants.js',
  './assets/battle/product.js',
  './assets/mode/campaign.js', './assets/mode/defense.js', './assets/mode/endless.js',
  './assets/battle/campaign-session.js',
  './assets/battle/campaign-view.js',
  './assets/battle/raid-session.js',
  './assets/battle/endless-product.js', './assets/battle/endless-session.js',
  './assets/battle/endless-ledger.js', './assets/battle/endless-loadout.js',
  './assets/battle/telegraph-view.js',
  './assets/battle/runtime.js',
  './assets/battle/squad.js',
  './assets/battle/forces.js',
  './assets/battle/foes.js',
  './assets/battle/field.js',
  './assets/battle/facilities.js',
  './assets/battle/content.js',
  './assets/battle/projection.js',
  './assets/battle/targeting.js',
  './assets/battle/l2/engine.js',
  './assets/battle/l2/contracts.js',
  './assets/battle/l2/geometry.js',
  './assets/persistence/envelope.js', './assets/persistence/repository.js', './assets/persistence/idb.js',
  './assets/app/app.js', './assets/app/backup.js', './assets/app/catalog.js', './assets/app/commands.js', './assets/app/game.js',
  './assets/app/memory.js', './assets/app/owners.js', './assets/app/product.js', './assets/app/writer.js',
  './assets/kernel/hash.js', './assets/kernel/rng.js', './assets/kernel/math.js', './assets/kernel/contracts.js',
  './assets/battle/geometry.js', './assets/battle/terrain.js', './assets/battle/motion.js',
  './assets/battle/gate.js',
  './assets/catalog/combat-tuning.js',
  './assets/pix/art.js', './assets/pix/raster.js', './assets/pix/atlas.js', './assets/pix/font.js', './assets/pix/ground.js',
  './assets/pix/heroines.js', './assets/pix/foes.js', './assets/pix/biomes.js', './assets/pix/bosses.js', './assets/pix/boss-direct.js', './assets/pix/pets.js', './assets/pix/obstacles.js', './assets/pix/town.js',
  './assets/audio.js', './assets/music.js', './assets/platform.js', './assets/store.js', './assets/brstate.js', './assets/br.js', './assets/save.js', './assets/roster.js', './assets/caltable.js', './assets/cyctable.js', './assets/insight.js', './assets/patch.js', './assets/playlog.js', './assets/town.js', './assets/townview.js', './assets/decoview.js', './assets/townworld.js', './assets/townart.js', './assets/pix/townprops.js', './assets/mates.js', './assets/matesview.js', './assets/story.js', './assets/chronicle.js', './assets/storyview.js', './assets/guard.js', './assets/raidview.js', './assets/raidtable.js', './assets/defense.js', './assets/facilities.js', './assets/fortview.js', './assets/village.js', './assets/bond.js', './assets/deco.js', './assets/send.js', './assets/town/atlas.webp',
  './assets/catalog/roster-legacy-data.js', './assets/catalog/roster-data.js', './assets/domain/roster.js', './assets/domain/loadout.js',
  './assets/quest.js', './assets/lab.js', './assets/fieldview.js', './assets/townscene.js', './assets/fonts/jua.woff', './assets/town/hud-icons.webp', './assets/town/scene-gates.webp', './assets/town/town-cast.webp',
  './assets/settlement.css', './assets/settlementart.js', './assets/town/ridge.webp',
  './assets/town/portraits.webp', './assets/town/story-camp.webp', './assets/town/story-procession.webp',
  './assets/town/story-campfire.webp', './assets/town/story-mask.webp', './assets/town/story-festival.webp', './assets/town/story-dawn.webp',
  './assets/icon.svg', './assets/icon-180.png', './assets/icon-192.png', './assets/icon-512.png', './assets/icon-512-maskable.png',
];
const SHELL_URLS = new Set(SHELL.map(path=>new URL(path,self.registration.scope).href));
// 큰 원화는 해당 단계 마을을 열 때 오프라인 캐시에 담는다.
const TOWN_PLATES = new Set([
  './assets/town/scene-tent.webp', './assets/town/scene-wood.webp',
  './assets/town/scene-stone.webp', './assets/town/scene-steel.webp',
].map((path) => new URL(path, self.registration.scope).href));
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const plateLoads = new Map();
self.addEventListener('message', e=>{
  if(e.data==='squad-shell-protocol') e.ports?.[0]?.postMessage('squad-atomic-shell-v1');
});
self.addEventListener('install', (e) => {
  // Atomic addAll; a missing shell file rejects install instead of activating a partial release.
  // Let an updated worker wait until the previous version's tabs have closed.
  const requests=SHELL.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'}));
  e.waitUntil(caches.open(VERSION).then(cache=>cache.addAll(requests)));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then(ks=>Promise.all(ks.filter(k=>/^squad-v\d+\.\d+\.\d+$/.test(k)&&k!==VERSION).map(k=>caches.delete(k)))));
  // No claim: a document loaded without this worker starts using it only on navigation.
});
self.addEventListener('fetch', (e) => {
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(FONT_HOSTS.includes(url.hostname)){e.respondWith(cacheFirst(req));return;}
  if(!url.href.startsWith(self.registration.scope))return;
  url.search='';url.hash='';
  if(SHELL_URLS.has(url.href)){
    // Never refill a missing critical file with current network bytes: the old
    // tab could otherwise run a mixture of two releases. Close all tabs/update instead.
    e.respondWith(caches.open(VERSION).then(cache=>cache.match(url.href))
      .then(hit=>hit||new Response('게임 파일을 다시 받으려면 열려 있는 게임 탭을 모두 닫고 다시 열어 주세요.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})));
    return;
  }
  if(TOWN_PLATES.has(url.href)){e.respondWith(townPlate(url.href).catch(()=>Response.error()));return;}
  if(!url.pathname.startsWith(new URL('assets/',self.registration.scope).pathname))return;
  e.respondWith(networkOptional(req));
});
async function networkOptional(req){
  const cache=await caches.open(VERSION);
  try{
    const res=await fetch(req);
    if(res.ok)await cache.put(req,res.clone()).catch(()=>{});
    return res;
  }catch{return await cache.match(req)||Response.error();}
}
async function townPlate(url) {
  let load = plateLoads.get(url);
  if (!load) {
    load = (async () => {
      const cache = await caches.open(VERSION);
      const hit = await cache.match(url);
      if (hit) return hit;
      const response = await fetch(url);
      if (response.ok) {
        try { await cache.put(url, response.clone()); } catch { /* 저장 공간이 부족해도 이미지는 표시한다 */ }
      }
      return response;
    })().finally(() => plateLoads.delete(url));
    plateLoads.set(url, load);
  }
  return (await load).clone();
}
function cacheFirst(req) {
  return caches.open(VERSION).then(cache=>cache.match(req)).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {}); }
    return res;
  }));
}
