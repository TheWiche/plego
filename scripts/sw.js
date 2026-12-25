// Plego sin conexión: la aplicación se guarda entera; los motores grandes, cuando se usan.
const VERSION = '__VERSION__', MOTORES = 'plego-motores-__MOTORES__', APP = 'plego-app-' + VERSION, NUCLEO = __NUCLEO__, RESTO = __RESTO__, BASE = new URL('./', self.location.href).pathname;
const AISLA = { 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp', 'cross-origin-resource-policy': 'same-origin' };
/** En alojamientos que no dejan poner cabeceras, las pone este archivo. */
const aislada = (r) => { if (!r || r.status === 0 || r.type === 'opaque' || r.redirected || r.headers.get('cross-origin-embedder-policy')) return r; const h = new Headers(r.headers); for (const [k, v] of Object.entries(AISLA)) h.set(k, v); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h }); };
const limpia = async (r) => (r.redirected ? new Response(await r.blob(), { status: r.status, headers: r.headers }) : r);
async function guarda(cache, u) { if (await caches.match(u)) return; const r = await fetch(u, { cache: 'no-cache' }); if (r.ok) await cache.put(u, await limpia(r)); else throw new Error(u); }
self.addEventListener('install', (e) => e.waitUntil((async () => { const c = await caches.open(APP); await Promise.all(NUCLEO.map(async (u) => { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error(u); await c.put(u, await limpia(r)); })); await self.skipWaiting(); })()));
self.addEventListener('activate', (e) => e.waitUntil((async () => { const ks = await caches.keys(), apps = ks.filter((k) => k.startsWith('plego-app-') && k !== APP); for (const k of [...apps.slice(0, -1), ...ks.filter((k) => k.startsWith('plego-motores-') && k !== MOTORES)]) await caches.delete(k); await self.clients.claim(); })()));
let guardando = null; self.addEventListener('message', (e) => { if (e.data !== 'resto' || guardando) return; e.waitUntil(guardando = (async () => { const a = await caches.open(APP), m = await caches.open(MOTORES); for (const u of RESTO) try { await guarda(u.startsWith(BASE + 'vendor/') ? m : a, u); } catch { /* otra vez será */ } guardando = null; })()); });
async function comparte(r) { const f = await r.formData(), c = await caches.open('plego-recibido'); let i = 0; for (const x of f.getAll('archivos')) if (typeof x !== 'string') await c.put(`${BASE}recibido/${i++}`, new Response(x, { headers: { 'content-type': x.type || 'application/octet-stream', 'x-nombre': encodeURIComponent(x.name || 'documento.pdf') } })); return Response.redirect(BASE + '?recibido=1', 303); }
async function pagina(r, u) {
  const c = await caches.match(u.pathname) ?? await caches.match(BASE); const red = fetch(r).then(async (x) => { if (x.ok && !x.redirected && /html/.test(x.headers.get('content-type') ?? '')) { const k = x.clone(); caches.open(APP).then((q) => q.put(u.pathname, k)).catch(() => {}); } return x; });
  if (!c) return aislada(await red); try { return aislada(await Promise.race([red, new Promise((_, no) => setTimeout(() => no(new Error('lenta')), 3500))])); } catch { red.catch(() => {}); return aislada(c); }
}
async function fijo(r, u) { const c = await caches.match(u.pathname); if (c) return aislada(c); const x = await fetch(r); if (x.status === 200 && x.type === 'basic') { const k = x.clone(), n = u.pathname.startsWith(BASE + 'vendor/') ? MOTORES : APP; caches.open(n).then((q) => q.put(u.pathname, k)).catch(() => {}); } return aislada(x); }
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url); if (u.origin !== location.origin || u.pathname.startsWith(BASE + 'api/')) return; if (r.method === 'POST' && u.pathname === BASE + 'compartir') return e.respondWith(comparte(r)); if (r.method !== 'GET' || r.headers.has('range')) return;
  if (r.mode === 'navigate' && r.destination === 'document') return e.respondWith(pagina(r, u)); if (/^(assets|vendor|iconos|ejemplos)\//.test(u.pathname.slice(BASE.length))) e.respondWith(fijo(r, u));
});
