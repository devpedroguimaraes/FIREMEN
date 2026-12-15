self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil((async()=>{await self.clients.claim();await self.registration.unregister();const clients=await self.clients.matchAll({type:'window'});for(const client of clients)client.navigate(client.url);})()));
