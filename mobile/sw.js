// Each hosted folder owns its cache. Existing tabs finish on their current release.
const root=new URL(self.registration.scope);
const prefix='windlass-pocket:'+root.pathname+':';
const name=prefix+'b1a27892f5ac592a';
const paths=['index.html','frontiers.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
const files=paths.map(path=>new URL(path,root).href);
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(name);
    try{
      await cache.addAll(files.map(url=>new Request(url,{cache:'reload',credentials:'same-origin',redirect:'error'})));
      const page=await cache.match(files[0]);
      if(!(await page.text()).includes('name="application-name" content="Rancher Frontiers"'))throw Error('Unexpected game document');
    }catch(error){await caches.delete(name);throw error;}
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==name)await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==root.origin)return;
  const home=request.mode==='navigate'&&(url.pathname===root.pathname||url.pathname===new URL('index.html',root).pathname);
  const key=home?files[0]:files.includes(url.href)?url.href:null;
  if(key)event.respondWith(caches.open(name).then(async cache=>await cache.match(key)||fetch(request)));
});
