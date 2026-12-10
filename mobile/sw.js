// The compiler pins the bytes of this deployment before the worker can activate.
const root=new URL(self.registration.scope);
const prefix='windlass-pocket:'+root.pathname+':';
const name=prefix+'46814478159377e3';
const assets={"index.html":"0cf0a19d5f54d62c2a7b20644c6f1e7886b8dfd147d13fe163a3e3002de5553c","frontiers.webmanifest":"0791b6c85c5f0d6ffa053d7841350d11f6106f329d6728524da4b6adc3e9f398","apple-touch-icon.png":"ad8a5b429e15760ec807af9ba6c9def5cd1db55e5fe4e002668604d0ff168d0e","icon-192.png":"a23228a60922ea571c7f2935fca5515bb47276028c0d60085777f324c1bf9191","icon-512.png":"9fbf3124216f41733212d96c9a3b26bc69221c8af7fe7591577990fdf7e12999"};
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
