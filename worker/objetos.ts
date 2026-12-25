import { DurableObject } from 'cloudflare:workers';
import type { Env } from './index';
const CAB = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'cross-origin-resource-policy': 'same-origin' }, json = (x: unknown, status = 200) => Response.json(x, { status, headers: CAB });
/** Une la mesa y el móvil. Pasa los mensajes, que ya vienen cifrados, y no guarda ninguno. */
export class Sala extends DurableObject<Env> {
  async fetch(r: Request): Promise<Response> {
    const papel = new URL(r.url).searchParams.get('papel') === 'mesa' ? 'mesa' : 'movil', [a, b] = Object.values(new WebSocketPair()); for (const w of this.ctx.getWebSockets(papel)) w.close(4001, 'relevo'); this.ctx.acceptWebSocket(b, [papel]); this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); await this.ctx.storage.setAlarm(Date.now() + 3600e3); this.avisa(); return new Response(null, { status: 101, webSocket: a });
  }
  private otros(w: WebSocket) { return this.ctx.getWebSockets(this.ctx.getTags(w)[0] === 'mesa' ? 'movil' : 'mesa'); }
  private avisa(sin?: WebSocket) { const hay = (p: string) => this.ctx.getWebSockets(p).some((w) => w !== sin && w.readyState === 1), m = hay('mesa'), v = hay('movil'); for (const w of this.ctx.getWebSockets()) if (w !== sin) try { w.send(JSON.stringify({ t: 'hay', mesa: m, movil: v })); } catch { /* se fue */ } }
  async webSocketMessage(w: WebSocket, m: string | ArrayBuffer) { if ((typeof m === 'string' ? m.length : m.byteLength) > 900000) return w.close(1009, 'grande'); for (const o of this.otros(w)) try { o.send(m); } catch { /* se fue */ } }
  async webSocketClose(w: WebSocket) { this.avisa(w); } async webSocketError(w: WebSocket) { this.avisa(w); }
  async alarm() { for (const w of this.ctx.getWebSockets()) w.close(4000, 'tiempo'); await this.ctx.storage.deleteAll(); }
}
const TOPE = 25e6, TROZO = 1.5e6, DIAS = 14;
const igual = (a: string, b: string) => { if (a.length !== b.length || !a) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const huella = async (t: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((x) => x.toString(16).padStart(2, '0')).join('');
/** Un documento cifrado a la espera de firma. La llave solo está en el enlace; aquí hay bytes ilegibles que caducan. */
export class Sobre extends DurableObject<Env> {
  private lee(que: string): Response { const xs = [...this.ctx.storage.sql.exec<{ b: ArrayBuffer }>('SELECT b FROM trozos WHERE que = ? ORDER BY n', que)]; return xs.length ? new Response(new Blob(xs.map((x) => x.b)), { headers: { ...CAB, 'content-type': 'application/octet-stream' } }) : json({ error: 'Ya no está disponible.' }, 404); }
  private async guarda(que: string, r: Request): Promise<boolean> { if (+(r.headers.get('content-length') ?? 0) > TOPE) return false; const b = new Uint8Array(await r.arrayBuffer()); if (!b.length || b.length > TOPE) return false; this.ctx.storage.transactionSync(() => { this.ctx.storage.sql.exec('DELETE FROM trozos WHERE que = ?', que); for (let i = 0, n = 0; i < b.length; i += TROZO, n++) this.ctx.storage.sql.exec('INSERT INTO trozos VALUES (?, ?, ?)', que, n, b.slice(i, i + TROZO).buffer); }); return true; }
  async fetch(r: Request): Promise<Response> {
    const sub = new URL(r.url).pathname.split('/')[4], cab = (n: string) => r.headers.get(n) ?? '', meta = await this.ctx.storage.get<{ dueno: string; firma: string; creado: number; firmado?: number }>('meta');
    if (r.method === 'PUT' && !sub) { if (meta) return json({ error: 'Ese sobre ya existe.' }, 409); const dueno = cab('x-dueno'), firma = cab('x-firma'); if (!/^[0-9a-f]{64}$/.test(dueno) || !/^[0-9a-f]{64}$/.test(firma)) return json({ error: 'Faltan datos.' }, 400); this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS trozos (que TEXT, n INTEGER, b BLOB, PRIMARY KEY (que, n))'); if (!(await this.guarda('doc', r))) return json({ error: 'El documento es demasiado grande para enviarlo. El límite son 24 MB.' }, 413); await this.ctx.storage.put('meta', { dueno, firma, creado: Date.now() }); await this.ctx.storage.setAlarm(Date.now() + DIAS * 864e5); return json({ ok: true, caduca: Date.now() + DIAS * 864e5 }); }
    if (!meta) return json({ error: 'Este enlace ha caducado o ya no existe.' }, 404); const mando = igual(await huella(cab('x-llave')), meta.dueno), firma = igual(await huella(cab('x-llave')), meta.firma); if (!mando && !firma) return json({ error: 'El enlace está incompleto.' }, 403);
    if (r.method === 'GET') return sub === 'estado' ? json({ creado: meta.creado, firmado: meta.firmado ?? null, caduca: meta.creado + DIAS * 864e5 }) : this.lee(sub === 'firmado' ? 'firmado' : 'doc');
    if (r.method === 'PUT' && sub === 'firmado') { if (!firma) return json({ error: 'No permitido.' }, 403); if (meta.firmado) return json({ error: 'Este documento ya se firmó.' }, 409); if (!(await this.guarda('firmado', r))) return json({ error: 'El documento firmado es demasiado grande.' }, 413); await this.ctx.storage.put('meta', { ...meta, firmado: Date.now() }); return json({ ok: true }); }
    if (r.method === 'DELETE' && !sub) { if (!mando) return json({ error: 'No permitido.' }, 403); await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); return json({ ok: true }); } return json({ error: 'No existe.' }, 404);
  }
  async alarm() { await this.ctx.storage.deleteAll(); }
}
