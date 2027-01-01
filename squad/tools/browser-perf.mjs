// 브라우저 성능 기준선 (OPT-01 / LOAD-01·05) — 실제 Chromium에서 잰다.
//
//   node squad/tools/browser-perf.mjs [--base DIR] [--rounds 3] [--secs 20] [--level 9] [--out FILE]
//
// 이 저장소(지금 트리)를 "candidate", --base로 준 다른 체크아웃을 "base"로 놓고 같은 기계에서 번갈아 잰다.
// 재는 것:
//   load    새 컨텍스트로 /squad/ 첫 실행: DOMContentLoaded·load·window.__squad 준비까지 시간, 받은 바이트, JS 힙
//   battle  startLevel(L)부터 play까지 걸린 시간(entryMs, 진입 로딩 대기 포함) + 자동 진행으로 S초 동안 rAF 간격(p50/p95/p99/최대, 33ms·50ms 넘은 프레임 수),
//           long task 수와 합, 프레임당 메인 스레드 시간(스크립트·태스크·스타일·레이아웃), 전후 JS 힙(GC 뒤), renderer.info
//           --profile이면 후보 첫 회차 전투 동안 CPU 프로파일을 떠서 함수별 자기 시간 상위 25개를 요약에 넣는다.
//           --cpu N이면 전투 동안 CPU를 N배 느리게(모바일 근사). 헤드리스는 60fps에 묶이므로 비교는 프레임당 시간으로 한다.
//           --net 4g|3g면 페이지 로딩과 진입을 그 망 속도로 늦춘다(서비스 워커 없는 첫 실행 근사).
//   sw      실제 제품을 부팅하고 서비스 워커 설치·따뜻한 첫 화면·훈련소/모닥불/인연 그림을 확인한다.
//           새 버전과 배포별 ETag를 모사해 업데이트 후 동일한 그림 재요청 수·본문 바이트·오프라인 부팅을 잰다.
//
// 의존성: playwright-core(또는 playwright). P01_BROWSER_DEPS에 그 node_modules가 있는 디렉터리를,
// CHROMIUM_PATH에 브라우저 경로를 줄 수 있다(없으면 playwright 기본 브라우저).
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const HERE = fileURLToPath(new URL('../../', import.meta.url)).replace(/\/$/, '');
const BASE = opt('base') ? resolve(opt('base')) : null;
const ROUNDS = +opt('rounds', 3), SECS = +opt('secs', 20), LEVEL = +opt('level', 9), CPU = +opt('cpu', 1);
// --net 4g|3g: 첫 접속 망 근사(내려받기/올리기 Mbps, 왕복 지연 ms). 서비스 워커 캐시가 없는 첫 실행의 대기를 본다.
const NETS = { '4g': { down: 9, up: 1.5, rtt: 60 }, '3g': { down: 1.6, up: 0.75, rtt: 150 } };
const NET = NETS[opt('net', 'none')] ?? null;
const OUT = opt('out');
const PROFILE = args.includes('--profile');

const deps = process.env.P01_BROWSER_DEPS ?? process.cwd();
const req = createRequire(resolve(deps, 'package.json'));
let chromium;
try { ({ chromium } = req('playwright-core')); } catch { ({ chromium } = req('playwright')); }

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.webmanifest': 'application/manifest+json', '.md': 'text/markdown' };

/* 정적 서버: root를 바꿀 수 있고 바이트·상태를 센다 */
function staticServer() {
  const etags = new Map();
  const st = { root: HERE, swTail: '', bytes: 0, bodies: 0, notModified: 0, requests: 0, missing: 0, imageRequests: 0, imageBytes: 0, image304: 0 };
  const server = createServer(async (rq, rs) => {
    st.requests++;
    const path = decodeURIComponent(new URL(rq.url, 'http://x').pathname);
    const image = /\.(webp|png|svg|jpe?g|gif|avif|ico)$/i.test(path);
    if(image) st.imageRequests++;
    let name = resolve(st.root, '.' + path);
    if (!name.startsWith(st.root + sep)) { rs.writeHead(404).end(); return; }
    if (path.endsWith('/')) name = resolve(name, 'index.html');
    let body;
    try { body = await readFile(name); } catch { st.missing++; rs.writeHead(404).end(); return; }
    if (st.swTail && path.endsWith('/sw.js')) body = Buffer.from(String(body).replace(/const VERSION = '([^']+)'/, (m, v) => `const VERSION = '${v}${st.swTail}'`));
    if (st.swTail && path.endsWith('/assets/patch.js')) body = Buffer.from(String(body).replace(/ver: '([^']+)'/, (m, v) => `ver: '${v}${st.swTail}'`));
    const key = st.root + '\0' + st.swTail + '\0' + name;
    let tag = etags.get(key);
    if (!tag) { tag = '"' + st.swTail + createHash('sha1').update(body).digest('hex') + '"'; etags.set(key, tag); }
    const head = { 'Content-Type': TYPES[extname(name)] || 'application/octet-stream', ETag: tag, 'Cache-Control': 'max-age=600' };
    if (rq.headers['if-none-match'] === tag) { st.notModified++; if(image) st.image304++; rs.writeHead(304, head).end(); return; }
    st.bodies++; st.bytes += body.length; if(image) st.imageBytes += body.length;
    rs.writeHead(200, { ...head, 'Content-Length': body.length }).end(body);
  });
  return { server, st, reset() { st.bytes = st.bodies = st.notModified = st.requests = st.missing = st.imageRequests = st.imageBytes = st.image304 = 0; }, use(root, swTail = '') { st.root = root; st.swTail = swTail; } };
}

const srv = staticServer();
await new Promise((r) => srv.server.listen(0, '127.0.0.1', r));
const ORIGIN = 'http://127.0.0.1:' + srv.server.address().port;
const MB = (b) => +(b / 1048576).toFixed(2);
const q = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(2); };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });

async function heap(cdp) {
  await cdp.send('HeapProfiler.collectGarbage');
  const { metrics } = await cdp.send('Performance.getMetrics');
  const m = Object.fromEntries(metrics.map((x) => [x.name, x.value]));
  return { usedMB: MB(m.JSHeapUsedSize), totalMB: MB(m.JSHeapTotalSize), nodes: m.Nodes, listeners: m.JSEventListeners };
}

async function bootPage(root) {
  srv.use(root); srv.reset();
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  if (NET) { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: NET.rtt, downloadThroughput: NET.down * 125000, uploadThroughput: NET.up * 125000 }); }
  const t0 = Date.now();
  await page.goto(ORIGIN + '/squad/', { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__squad && window.__squad.mode, null, { timeout: 120000 });
  const ready = Date.now() - t0;
  const nav = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0];
    return { dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), resources: performance.getEntriesByType('resource').length }; });
  await page.waitForTimeout(1500);
  const load = { readyMs: ready, ...nav, requests: srv.st.requests, bodies: srv.st.bodies, MB: MB(srv.st.bytes), heap: await heap(cdp), mode: await page.evaluate(() => window.__squad.mode) };
  return { ctx, page, cdp, load, errors };
}

async function times(cdp) {
  const { metrics } = await cdp.send('Performance.getMetrics');
  const m = Object.fromEntries(metrics.map((x) => [x.name, x.value]));
  return { script: m.ScriptDuration, task: m.TaskDuration, style: m.RecalcStyleDuration, layout: m.LayoutDuration };
}

async function battle(page, cdp, profile = false) {
  const before = await heap(cdp);
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await page.evaluate((L) => {
    window.__perf = { frames: [], long: [], last: 0, on: false };
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (window.__perf.on) window.__perf.long.push(e.duration); }).observe({ type: 'longtask', buffered: false }); } catch {}
    const tick = (t) => { const p = window.__perf; if (p.on && p.last) p.frames.push(t - p.last); p.last = t; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    window.__squad.auto = true;
    window.__perf.entry0 = performance.now();
    window.__squad.startLevel(L);
  }, LEVEL);
  const started = await page.waitForFunction(() => window.__squad.mode === 'play', null, { timeout: 30000 }).then(() => true, () => false);
  // 출격 요청부터 실제 전투(play)까지 걸린 시간 — 진입 로딩 대기 포함
  const entryMs = Math.round(await page.evaluate(() => performance.now() - window.__perf.entry0));
  await page.evaluate(() => { window.__perf.on = true; window.__perf.last = 0; });
  const t0 = await times(cdp);
  if (profile) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); }
  const end = Date.now() + SECS * 1000;
  while (Date.now() < end) {
    await page.waitForTimeout(500);
    await page.evaluate(() => { const g = document.getElementById('guideOk'); if (g && !document.getElementById('guide').hidden) g.click(); });
  }
  const r = await page.evaluate(() => { const p = window.__perf; p.on = false; let info = null;
    try { info = JSON.parse(JSON.stringify(window.__squad.info ?? null)); } catch {}
    return { frames: p.frames, long: p.long, mode: window.__squad.mode, info }; });
  const t1 = await times(cdp);
  const top = profile ? topSelf((await cdp.send('Profiler.stop')).profile) : undefined;
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const after = await heap(cdp);
  const per = (k) => r.frames.length ? +((t1[k] - t0[k]) * 1000 / r.frames.length).toFixed(3) : 0;
  const f = r.frames;
  return { started, entryMs, endMode: r.mode, frames: f.length, fps: f.length ? +(1000 / (f.reduce((a, b) => a + b, 0) / f.length)).toFixed(1) : 0,
    p50: q(f, 0.5), p95: q(f, 0.95), p99: q(f, 0.99), max: q(f, 1), over33: f.filter((x) => x > 33.4).length, over50: f.filter((x) => x > 50).length,
    msPerFrame: { script: per('script'), task: per('task'), style: per('style'), layout: per('layout') },
    top,
    longTasks: r.long.length, longMs: Math.round(r.long.reduce((a, b) => a + b, 0)), heapBefore: before, heapAfter: after, info: r.info };
}

/* CPU 프로파일 → 함수별 자기 시간(ms, 전체 대비 %) 상위 25 */
function topSelf(profile) {
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const dt = profile.timeDeltas, self = new Map();
  for (let i = 0; i < profile.samples.length; i++) self.set(profile.samples[i], (self.get(profile.samples[i]) || 0) + (dt[i] || 0));
  const agg = new Map();
  let total = 0;
  for (const [id, us] of self) {
    const f = byId.get(id).callFrame;
    const url = f.url ? f.url.replace(/^.*\/squad\//, '') : '';
    const key = (f.functionName || '(anonymous)') + (url ? ' ' + url + ':' + (f.lineNumber + 1) : '');
    agg.set(key, (agg.get(key) || 0) + us); total += us;
  }
  const idle = ['(idle)', '(program)', '(garbage collector)'];
  const busy = [...agg].filter(([k]) => !idle.includes(k)).reduce((a, [, v]) => a + v, 0);
  return { busyMs: Math.round(busy / 1000), gcMs: Math.round((agg.get('(garbage collector)') || 0) / 1000), programMs: Math.round((agg.get('(program)') || 0) / 1000),
    top: [...agg].filter(([k]) => !idle.includes(k)).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => ({ fn: k, ms: Math.round(v / 1000), pct: +(100 * v / busy).toFixed(1) })) };
}

async function measure(root, profile = false) {
  const b = await bootPage(root);
  try { return { load: b.load, battle: await battle(b.page, b.cdp, profile), errors: b.errors }; }
  finally { await b.ctx.close(); }
}

/* 서비스 워커: root 트리로 설치 → sw.js만 바뀐 새 버전으로 업데이트 */
async function swUpdate(root) {
  srv.use(root); srv.reset();
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  try {
    await page.goto(ORIGIN + '/squad/', { waitUntil: 'load', timeout: 120000 });
    const t0 = Date.now();
    const v1 = await page.evaluate(async () => { const reg = await navigator.serviceWorker.register('/squad/sw.js', { scope: '/squad/' });
      await navigator.serviceWorker.ready; return (await caches.keys()).filter((k) => k.startsWith('squad-')); });
    const first = { ms: Date.now() - t0, caches: v1, bodies: srv.st.bodies, notModified: srv.st.notModified, MB: MB(srv.st.bytes) };
    const artPaths = [
      './art-concepts/br-character/mungchi/mungchi-base-bust-square-v02-still.webp',
      './art-concepts/br-character/mungchi/mungchi-megaphone-loop-v01-transparent-v04-camp-still.webp',
      './art-concepts/br-character/mungchi/mungchi-base-bust-square-v02-product.webp',
      './art-concepts/br-character/mungchi/mungchi-megaphone-loop-v01-transparent-v04-camp-product.webp',
      './assets/town/story-mungchi-bond02-old-photo.webp',
    ];
    const snapshot = () => ({requests:srv.st.requests, MB:MB(srv.st.bytes), imageRequests:srv.st.imageRequests, imageMB:MB(srv.st.imageBytes),image304:srv.st.image304});
    const warmBoot = async () => {
      srv.reset(); const started=Date.now();
      await page.reload({waitUntil:'load',timeout:120000});
      await page.waitForFunction(()=>window.__squad && window.__squad.mode,null,{timeout:120000});
      const readyMs=Date.now()-started;
      await page.waitForTimeout(1500);
      return {readyMs,...snapshot()};
    };
    const artProbe = async () => {
      srv.reset(); const started=Date.now();
      const decoded = await page.evaluate(async (paths) => {
        return Promise.all(paths.map(async path=>{
          try {
            const response=await fetch(path,{cache:'no-cache'});
            if(!response.ok) return {path,ok:false,status:response.status};
            const blob=await response.blob(), url=URL.createObjectURL(blob);
            try {
              const picture=new Image(); picture.src=url; await picture.decode();
              return {path,ok:picture.naturalWidth>0,bytes:blob.size};
            } finally { URL.revokeObjectURL(url); }
          } catch(error){ return {path,ok:false,error:String(error)}; }
        }));
      },artPaths);
      return {ms:Date.now()-started,decoded,...snapshot()};
    };
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:120000});
    const warmBefore=await warmBoot();
    const firstArt=await artProbe(), repeatArt=await artProbe();
    srv.use(root, '-perf'); srv.reset();
    const t1 = Date.now();
    const out = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.getRegistration('/squad/');
      const done = new Promise((res, rej) => {
        reg.addEventListener('updatefound', () => { const w = reg.installing;
          w.addEventListener('statechange', () => { if (w.state === 'activated') res('activated'); if (w.state === 'redundant') res('redundant'); }); });
        setTimeout(() => res('timeout'), 180000);
      });
      await reg.update();
      const state = await done;
      return { state, caches: (await caches.keys()).filter((k) => k.startsWith('squad-')) };
    });
    const update = { ms: Date.now() - t1, ...out, bodies: srv.st.bodies, notModified: srv.st.notModified, MB: MB(srv.st.bytes), requests: srv.st.requests };
    const newest = out.caches.at(-1);
    const shell = await page.evaluate(async (name) => (await (await caches.open(name)).keys()).length, newest);
    const warmAfter=await warmBoot(), afterUpdateArt=await artProbe();
    await ctx.setOffline(true);
    let offline = false;
    try { await page.reload({ waitUntil: 'load', timeout: 60000 }); offline = await page.waitForFunction(() => window.__squad && window.__squad.mode, null, { timeout: 60000 }).then(() => true, () => false); } catch {}
    await ctx.setOffline(false);
    return { first, warmBefore, firstArt, repeatArt, update: { ...update, cachedEntries: shell }, warmAfter, afterUpdateArt, offlineReload: offline };
  } finally { await ctx.close(); }
}

const env = { net: NET, browser: browser.version(), node: process.version, platform: process.platform, viewport: '412x915@2 mobile', level: LEVEL, secs: SECS, rounds: ROUNDS, cpuThrottle: CPU };
const runs = { candidate: [], base: [] };
try {
  for (let i = 0; i < ROUNDS; i++) {
    const order = BASE ? (i % 2 ? ['base', 'candidate'] : ['candidate', 'base']) : ['candidate'];
    for (const who of order) { const r = await measure(who === 'base' ? BASE : HERE, PROFILE && who === 'candidate' && i === 0); runs[who].push(r); console.error(who, i, JSON.stringify({ load: r.load.readyMs, entry: r.battle.entryMs, fps: r.battle.fps, p95: r.battle.p95, perFrame: r.battle.msPerFrame, heap: r.battle.heapAfter.usedMB })); }
  }
  const sw = { candidate: await swUpdate(HERE), base: BASE ? await swUpdate(BASE) : null };
  const med = (list, f) => q(list.map(f), 0.5);
  const sum = (list) => list.length ? {
    readyMs: med(list, (r) => r.load.readyMs), loadMs: med(list, (r) => r.load.load), loadMB: list[0].load.MB, bootHeapMB: med(list, (r) => r.load.heap.usedMB),
    entryMs: med(list, (r) => r.battle.entryMs), fps: med(list, (r) => r.battle.fps), p50: med(list, (r) => r.battle.p50), p95: med(list, (r) => r.battle.p95), p99: med(list, (r) => r.battle.p99),
    over33: med(list, (r) => r.battle.over33), scriptMsPerFrame: med(list, (r) => r.battle.msPerFrame.script), taskMsPerFrame: med(list, (r) => r.battle.msPerFrame.task), longMs: med(list, (r) => r.battle.longMs), heapAfterMB: med(list, (r) => r.battle.heapAfter.usedMB),
    heapGrowMB: med(list, (r) => r.battle.heapAfter.usedMB - r.battle.heapBefore.usedMB), started: list.every((r) => r.battle.started), errors: list.flatMap((r) => r.errors).slice(0, 5),
  } : null;
  const report = { env, summary: { candidate: sum(runs.candidate), base: sum(runs.base) }, sw, runs };
  const text = JSON.stringify(report, null, 1);
  if (OUT) await writeFile(OUT, text);
  console.log(JSON.stringify({ env, summary: report.summary, sw, profile: runs.candidate[0]?.battle.top }, null, 1));
} finally {
  await browser.close();
  srv.server.close();
}
