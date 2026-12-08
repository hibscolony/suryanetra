import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = dir + "/" + e.name;
    if (e.isDirectory()) out.push(...(await walk(p)));
    else if (e.name !== "sw.js") out.push(p);
  }
  return out;
}
const paths = await walk("dist"),
  hash = createHash("sha256");
for (const p of paths) hash.update(p).update(await readFile(p));
const cache = "suryanetra-" + hash.digest("hex").slice(0, 16);
await writeFile(
  "dist/sw.js",
  `
const CACHE=${JSON.stringify(cache)}, FILES=${JSON.stringify(paths.map((x) => "./" + x.slice(5)))};
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);try{await c.addAll(FILES.map(x=>new Request(x,{cache:'reload'})))}catch(error){await caches.delete(CACHE);throw error}await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{await self.clients.claim();for(const k of await caches.keys())if(k.startsWith('suryanetra-')&&k!==CACHE)await caches.delete(k)})()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;e.respondWith((async()=>{const c=await caches.open(CACHE);return await c.match(e.request.mode==='navigate'?'./index.html':e.request,{ignoreVary:true})||fetch(e.request)})())});
`,
);
