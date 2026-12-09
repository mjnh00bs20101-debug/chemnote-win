const CACHE_NAME='chemnote-pwa-v15.21.0-live-whiteboard-cursor';
const CORE_ASSETS=[
'./',
'./index.html',
'./style.css?v=14',
'./app.core.pkg.js?v=16',
'./manifest.json',
'./name-reactions/index.json',
'./reagents/index.json',
'./icons/apple-touch-icon.png',
'./icons/icon-192.png',
'./icons/icon-512.png',
'./icons/qr-donate-bidv.jpg',
'./icons/qr-zalo-community.jpg'
];
self.addEventListener('install',(event)=>{
event.waitUntil(
caches.open(CACHE_NAME)
.then((cache)=>cache.addAll(CORE_ASSETS))
.then(()=>self.skipWaiting())
);
});
self.addEventListener('activate',(event)=>{
event.waitUntil(
caches.keys()
.then((keys)=>Promise.all(keys.filter((k)=>k!==CACHE_NAME).map((k)=>caches.delete(k))))
.then(()=>self.clients.claim())
);
});
self.addEventListener('message',(event)=>{
const data=event.data||{};
if(data.type==='SKIP_WAITING'){
self.skipWaiting();
}else if(data.type==='CLEAR_CACHE_UPDATE'){
event.waitUntil(
caches.keys()
.then((keys)=>Promise.all(keys.map((k)=>caches.delete(k))))
.then(()=>caches.open(CACHE_NAME).then((cache)=>cache.addAll(CORE_ASSETS)))
.catch(()=>{})
);
}
});
self.addEventListener('fetch',(event)=>{
const req=event.request;
if(req.method!=='GET')return;
const url=new URL(req.url);
if(url.origin===self.location.origin){
if(url.pathname.endsWith('/version.json')||url.pathname==='/version.json'){
event.respondWith(
fetch(req,{cache:'no-store'}).catch(()=>new Response('{"versionCode":0}',{
status:200,
headers:{'Content-Type':'application/json'}
}))
);
return;
}
const isCoreCode=req.mode==='navigate'||/\.(html|js|css|json)$/i.test(url.pathname)||url.pathname.endsWith('/');
if(isCoreCode){
event.respondWith(
fetch(req,{cache:'no-cache'}).then((res)=>{
if(res&&res.ok){
caches.open(CACHE_NAME).then((cache)=>cache.put(req,res.clone())).catch(()=>{});
}
return res;
}).catch(()=>
caches.open(CACHE_NAME).then((cache)=>
cache.match(req).then((hit)=>hit||cache.match(req,{ignoreSearch:true})).then((hit)=>hit||cache.match('./index.html'))
)
)
);
return;
}
event.respondWith(
caches.open(CACHE_NAME).then((cache)=>
cache.match(req,{ignoreSearch:false}).then((cached)=>{
if(cached)return cached;
return fetch(req).then((res)=>{
if(res&&res.ok){
cache.put(req,res.clone());
}
return res;
}).catch(()=>cache.match(req,{ignoreSearch:true}));
})
)
);
}else{
event.respondWith(
caches.open(CACHE_NAME).then((cache)=>
cache.match(req).then((cached)=>{
const netFetch=fetch(req).then((res)=>{
if(res&&res.ok)cache.put(req,res.clone());
return res;
}).catch(()=>cached);
return cached||netFetch;
})
)
);
}
});