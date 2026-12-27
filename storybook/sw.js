const prefix='starlit-storybook-'
const cacheName=prefix+'1'
const assets=['./','index.html','app.js','package.js','stars.svg','style.css','manifest.webmanifest','icon192.png','icon512.png','example/sample.zip']
const urls=assets.map(file=>new URL(file,self.registration.scope).href)
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(urls)))
self.onactivate=e=>e.waitUntil((async()=>{
  for(const key of await caches.keys()) if(key.startsWith(prefix)&&key!==cacheName) await caches.delete(key)
  await self.clients.claim()
})())
self.onfetch=e=>{
  const url=new URL(e.request.url)
  if(e.request.method!=='GET')return
  url.search=''
  if(urls.includes(url.href)) e.respondWith(caches.open(cacheName).then(async cache=>await cache.match(url.href)||fetch(e.request)))
}
