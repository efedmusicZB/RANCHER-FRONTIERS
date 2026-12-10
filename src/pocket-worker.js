// The compiler pins the bytes of this deployment before the worker can activate.
const root=new URL(self.registration.scope);
const prefix='windlass-pocket:'+root.pathname+':';
const name=prefix+'__BUILD__';
const assets=__ASSETS__;
const urls=new Map(Object.entries(assets).map(([path,digest])=>[new URL(path,root).href,digest]));
const index=new URL('index.html',root).href;

async function verified(url){
  const response=await fetch(new Request(url,{cache:'reload',credentials:'same-origin',redirect:'error'}));
  if(!response.ok)throw Error('Missing offline asset');
  const digest=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer());
  const hex=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  if(hex!==urls.get(url))throw Error('Release files are still changing');
  return response;
}
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const entries=await Promise.all([...urls.keys()].map(async url=>[url,await verified(url)]));
    const cache=await caches.open(name);
    try{
      for(const [url,response] of entries)await cache.put(url,response);
    }catch(error){await caches.delete(name);throw error;}
  })());
});
self.addEventListener('message',event=>{
  if(event.data==='apply-pocket-update')event.waitUntil(self.skipWaiting());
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
  const home=request.mode==='navigate'&&(url.pathname===root.pathname||url.pathname===new URL(index).pathname);
  const key=home?index:urls.has(url.href)?url.href:null;
  if(key)event.respondWith(caches.open(name).then(async cache=>await cache.match(key)||verified(key)));
});
