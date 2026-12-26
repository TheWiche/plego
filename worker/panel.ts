// La trastienda: cuenta usos sin saber de quién son, guarda los ajustes de la web y deja entrar a quien la administra.
import { DurableObject } from 'cloudflare:workers';
import type { Env } from './index';
export interface Medio { n: string; u: string }
export interface Ajustes { dona: { on: boolean; medios: Medio[]; cada: 'siempre' | 'dia' | 'semana'; texto: { es: string; en: string } }; aviso: { on: boolean; texto: { es: string; en: string }; u: string; hasta: string }; pausadas: string[]; verifica: { google: string; bing: string } }
export const DE_FABRICA: Ajustes = { dona: { on: false, medios: [], cada: 'dia', texto: { es: '', en: '' } }, aviso: { on: false, texto: { es: '', en: '' }, u: '', hasta: '' }, pausadas: [], verifica: { google: '', bing: '' } };
/** Lo que se cuenta. Nada más entra, y cada cosa con su forma. */
const QUE: Record<string, RegExp> = { visita: /^(es|en|pt)$/, pagina: /^[a-z0-9/-]{1,80}$/, origen: /^[a-z0-9.-]{1,60}$/, equipo: /^(movil|tableta|pc)$/, pais: /^[A-Z]{2}$/, uso: /^[a-z0-9-]{1,40}$/, baja: /^[a-z0-9/-]{1,80}$/, fallo: /^[a-z0-9-]{1,40}\|(aviso|error|memoria|abrir)$/, rotura: /^[a-z0-9/-]{1,80}$/, dona: /^(ve|va|no)$/ }, TOPE_CLAVES = 400;
const hoy = (t = Date.now()) => new Date(t).toISOString().slice(0, 10), DIA = 864e5, SESION = 30 * DIA;
const huella = async (t: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((x) => x.toString(16).padStart(2, '0')).join('');
const igual = (a: string, b: string) => { if (a.length !== b.length || !a) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const tx = (x: unknown, n: number) => (typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n) : ''), web = (x: unknown) => { try { const u = new URL(tx(x, 400)); return u.protocol === 'https:' && !u.username ? u.href : ''; } catch { return ''; } };
/** Lo que llega del panel se rehace campo a campo: nada desconocido se guarda. */
export function limpia(x: any): Ajustes {
  const d = x?.dona ?? {}, a = x?.aviso ?? {}, v = x?.verifica ?? {}, cod = (s: unknown) => (/content="([^"]+)"/.exec(String(s ?? ''))?.[1] ?? tx(s, 120)).replace(/[^\w-]/g, ''), dos = (t: any, n: number) => ({ es: tx(t?.es, n), en: tx(t?.en, n) });
  return { dona: { on: d.on === true, medios: (Array.isArray(d.medios) ? d.medios : []).slice(0, 4).map((m: any) => ({ n: tx(m?.n, 24), u: web(m?.u) })).filter((m: Medio) => m.n && m.u), cada: ['siempre', 'semana'].includes(d.cada) ? d.cada : 'dia', texto: dos(d.texto, 160) }, aviso: { on: a.on === true, texto: dos(a.texto, 200), u: web(a.u), hasta: /^\d{4}-\d\d-\d\d$/.test(a.hasta) ? a.hasta : '' }, pausadas: [...new Set((Array.isArray(x?.pausadas) ? x.pausadas : []).filter((s: unknown) => typeof s === 'string' && /^[a-z0-9-]{1,40}$/.test(s)))].slice(0, 200) as string[], verifica: { google: cod(v.google), bing: cod(v.bing) } };
}
export interface Quien { pais: string; equipo: string }
export class Panel extends DurableObject<Env> {
  private sql = this.ctx.storage.sql;
  constructor(c: DurableObjectState, e: Env) {
    super(c, e); this.sql.exec('CREATE TABLE IF NOT EXISTS cuentas (dia TEXT, que TEXT, clave TEXT, n INTEGER, PRIMARY KEY (dia, que, clave)) WITHOUT ROWID'); this.sql.exec('CREATE TABLE IF NOT EXISTS sesiones (h TEXT PRIMARY KEY, creada INTEGER, caduca INTEGER) WITHOUT ROWID'); this.sql.exec('CREATE TABLE IF NOT EXISTS diario (t INTEGER, que TEXT, pais TEXT, equipo TEXT)');
  }
  async apunta(xs: [string, string][]): Promise<void> {
    const d = hoy(), vale = xs.filter(([q, c]) => typeof c === 'string' && Object.hasOwn(QUE, q) && QUE[q].test(c)); if (!vale.length) return;
    this.ctx.storage.transactionSync(() => { for (const [q, c] of vale) { const hay = [...this.sql.exec('SELECT 1 FROM cuentas WHERE dia = ? AND que = ? AND clave = ?', d, q, c)].length > 0; let k = c; if (!hay && ['pagina', 'origen', 'uso', 'baja', 'fallo', 'rotura'].includes(q) && this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM cuentas WHERE dia = ? AND que = ?', d, q).one().n >= TOPE_CLAVES) k = 'otros'; this.sql.exec('INSERT INTO cuentas VALUES (?, ?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1', d, q, k); } });
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + DIA);
  }
  /** Una vez al día: fuera lo de hace más de dos años y las sesiones caducadas. */
  async alarm() { this.sql.exec('DELETE FROM cuentas WHERE dia < ?', hoy(Date.now() - 750 * DIA)); this.sql.exec('DELETE FROM sesiones WHERE caduca < ?', Date.now()); this.sql.exec('DELETE FROM diario WHERE t < ?', Date.now() - 180 * DIA); }
  async ajustes(): Promise<Ajustes> { return (await this.ctx.storage.get<Ajustes>('ajustes')) ?? DE_FABRICA; }
  async ponAjustes(x: unknown, q: Quien): Promise<Ajustes> { const a = limpia(x); await this.ctx.storage.put('ajustes', a); this.escribe('Ajustes guardados', q); return a; }
  private escribe(que: string, q: Quien) { this.sql.exec('INSERT INTO diario VALUES (?, ?, ?, ?)', Date.now(), que, q.pais, q.equipo); }
  private cuenta() { return this.ctx.storage.get<{ sal: string; h: string; alta: string }>('cuenta'); }
  async dentro(llave: string): Promise<boolean> { if (!/^[0-9a-f]{64}$/.test(llave)) return false; return [...this.sql.exec('SELECT 1 FROM sesiones WHERE h = ? AND caduca > ?', await huella(llave), Date.now())].length > 0; }
  /** Antes de entrar solo se dice si ya hay cuenta, si queda un código sin gastar y la sal para preparar la contraseña. */
  async estado(llave: string) { const c = await this.cuenta(), a = this.env.ADMIN_ALTA ?? ''; return { hay: !!c, codigo: a.length === 64 && c?.alta !== a, sal: c?.sal ?? '', dentro: await this.dentro(llave) }; }
  private async abre(q: Quien, que: string) { const l = [...crypto.getRandomValues(new Uint8Array(32))].map((x) => x.toString(16).padStart(2, '0')).join(''); this.sql.exec('INSERT INTO sesiones VALUES (?, ?, ?)', await huella(l), Date.now(), Date.now() + SESION); this.escribe(que, q); return l; }
  /** El código de activación sirve una sola vez. Con uno nuevo se recupera el acceso, y se cierran todas las sesiones. */
  async alta(codigo: string, clave: string, sal: string, q: Quien): Promise<string | null> { const a = this.env.ADMIN_ALTA ?? '', c = await this.cuenta(); if (a.length !== 64 || c?.alta === a || !igual(await huella(codigo), a)) { this.escribe('Código de activación incorrecto', q); return null; } await this.ctx.storage.put('cuenta', { sal, h: await huella(clave), alta: a }); this.sql.exec('DELETE FROM sesiones'); return this.abre(q, 'Cuenta activada'); }
  async entra(clave: string, q: Quien): Promise<string | null> { const c = await this.cuenta(); if (!c || !igual(await huella(clave), c.h)) { this.escribe('Contraseña incorrecta', q); return null; } return this.abre(q, 'Entrada'); }
  async cambia(vieja: string, nueva: string, sal: string, q: Quien): Promise<string | null> { const c = await this.cuenta(); if (!c || !igual(await huella(vieja), c.h)) { this.escribe('Cambio de contraseña rechazado', q); return null; } await this.ctx.storage.put('cuenta', { ...c, sal, h: await huella(nueva) }); this.sql.exec('DELETE FROM sesiones'); return this.abre(q, 'Contraseña cambiada'); }
  async sale(llave: string, todas: boolean, q: Quien): Promise<void> { if (todas) this.sql.exec('DELETE FROM sesiones'); else this.sql.exec('DELETE FROM sesiones WHERE h = ?', await huella(llave)); this.escribe(todas ? 'Cerradas todas las sesiones' : 'Salida', q); }
  /** Totales por día y listas del periodo, junto a los del periodo anterior para comparar. */
  async datos(dias: number) {
    const t = Date.now(), de = hoy(t - (dias - 1) * DIA), antes = hoy(t - (2 * dias - 1) * DIA);
    return { hoy: hoy(t), dias, serie: this.sql.exec<{ dia: string; que: string; n: number }>("SELECT dia, que, SUM(n) AS n FROM cuentas WHERE dia >= ? AND que IN ('visita', 'uso', 'baja', 'pagina') GROUP BY dia, que", de).toArray(), listas: this.sql.exec<{ que: string; clave: string; n: number; a: number }>('SELECT que, clave, SUM(CASE WHEN dia >= ? THEN n ELSE 0 END) AS n, SUM(CASE WHEN dia < ? THEN n ELSE 0 END) AS a FROM cuentas WHERE dia >= ? GROUP BY que, clave ORDER BY n DESC', de, de, antes).toArray(), diario: this.sql.exec<{ t: number; que: string; pais: string; equipo: string }>('SELECT * FROM diario ORDER BY t DESC LIMIT 30').toArray(), sesiones: this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM sesiones WHERE caduca > ?', t).one().n };
  }
}
// ───────── Las direcciones
const CAB = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'cross-origin-resource-policy': 'same-origin' }, json = (x: unknown, status = 200, mas: Record<string, string> = {}) => Response.json(x, { status, headers: { ...CAB, ...mas } });
const CLAVE = '__Secure-plego-admin', galleta = (l: string, s = SESION / 1000) => ({ 'set-cookie': `${CLAVE}=${l}; Path=/api/admin; Max-Age=${s}; HttpOnly; Secure; SameSite=Strict` }), llaveDe = (r: Request) => new RegExp(`(?:^|; )${CLAVE}=([0-9a-f]{64})`).exec(r.headers.get('cookie') ?? '')?.[1] ?? '';
const panel = (e: Env) => e.PANEL.get(e.PANEL.idFromName('plego')), HEX = /^[0-9a-f]{64}$/, SAL = /^[0-9a-f]{32}$/, paisDe = (r: Request) => { const p = (r.cf?.country as string | undefined) ?? ''; return /^[A-Z]{2}$/.test(p) ? p : ''; };
const cuerpo = async (r: Request, tope: number) => { const t = await r.text(); if (t.length > tope) return null; try { return JSON.parse(t); } catch { return null; } };
/** En cada copia del servidor se recuerdan un rato: así no se pregunta por ellos en cada página. */
let memo: { a: Ajustes; t: number } | null = null;
export async function ajustes(e: Env): Promise<Ajustes> { if (memo && Date.now() - memo.t < 60e3) return memo.a; try { memo = { a: await panel(e).ajustes(), t: Date.now() }; return memo.a; } catch { return memo?.a ?? DE_FABRICA; } }
/** Lo que necesita saber quien visita la web, y solo eso. */
export async function publicos(e: Env): Promise<Response> { const a = await ajustes(e), v = a.aviso.on && (a.aviso.texto.es || a.aviso.texto.en) && (!a.aviso.hasta || a.aviso.hasta >= hoy()); return json({ dona: a.dona.on && a.dona.medios.length ? { medios: a.dona.medios, cada: a.dona.cada, texto: a.dona.texto } : null, aviso: v ? { texto: a.aviso.texto, u: a.aviso.u } : null, pausadas: a.pausadas }, 200, { 'cache-control': 'public, max-age=60' }); }
/** Usos sueltos: sin dirección de red, sin cookies y sin nada que diga quién es. */
export async function cuenta(r: Request, e: Env): Promise<Response> {
  const x = await cuerpo(r, 4000); if (!Array.isArray(x)) return json({ error: 'Faltan datos.' }, 400); const xs = x.slice(0, 24).filter((p): p is [string, string] => Array.isArray(p) && p.length === 2 && p.every((s) => typeof s === 'string') && p[0] !== 'pais'), p = paisDe(r); if (p && xs.some(([q]) => q === 'visita')) xs.push(['pais', p]);
  await panel(e).apunta(xs); return new Response(null, { status: 204, headers: CAB });
}
export async function admin(r: Request, e: Env, u: URL, frena: () => Promise<void>): Promise<Response> {
  const que = u.pathname.split('/')[3], p = panel(e), l = llaveDe(r), ua = r.headers.get('user-agent') ?? '', q: Quien = { pais: paisDe(r), equipo: /iPad|Tablet/i.test(ua) ? 'tableta' : /Mobi|Android|iPhone/i.test(ua) ? 'movil' : 'pc' };
  if (que === 'estado' && r.method === 'GET') return json(await p.estado(l));
  if (r.method === 'POST' && (que === 'alta' || que === 'entra' || que === 'clave')) {
    await frena(); const x = await cuerpo(r, 2000); if (!x || !HEX.test(x.clave) || (que !== 'entra' && !SAL.test(x.sal))) return json({ error: 'Faltan datos.' }, 400);
    if (que === 'clave' && !(await p.dentro(l))) return json({ error: 'La sesión ha caducado. Entra otra vez.' }, 401);
    const n = que === 'alta' ? await p.alta(String(x.codigo ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 64), x.clave, x.sal, q) : que === 'entra' ? await p.entra(x.clave, q) : await p.cambia(String(x.vieja ?? ''), x.clave, x.sal, q);
    return n ? json({ ok: true }, 200, galleta(n)) : json({ error: que === 'alta' ? 'Ese código no vale o ya se usó.' : que === 'entra' ? 'La contraseña no es esa.' : 'La contraseña actual no es esa.' }, 403);
  }
  if (!(await p.dentro(l))) return json({ error: 'La sesión ha caducado. Entra otra vez.' }, 401);
  if (que === 'sale' && r.method === 'POST') { await p.sale(l, u.searchParams.has('todas'), q); return json({ ok: true }, 200, galleta('', 0)); }
  if (que === 'datos' && r.method === 'GET') { const d = +(u.searchParams.get('dias') ?? 30); return json(await p.datos([7, 30, 90, 365].includes(d) ? d : 30)); }
  if (que === 'ajustes' && r.method === 'GET') return json(await p.ajustes());
  if (que === 'ajustes' && r.method === 'PUT') { const x = await cuerpo(r, 40000); if (!x || typeof x !== 'object') return json({ error: 'Faltan datos.' }, 400); const a = await p.ponAjustes(x, q); memo = { a, t: Date.now() }; return json(a); }
  return json({ error: 'No existe.' }, 404);
}
