// Pedir una firma: el documento se cierra aquí, se guarda ilegible y vuelve firmado.
import { API } from './servidor';
import { abreSobre, azar, cierra, huella, permiso } from './cifra';
import { enlace } from './ruta';
import { guardado } from './bandeja';
import { Aviso } from './util';
export interface Pedida { id: string; k: string; dueno: string; nombre: string; creado: number }
export interface Peticion { id: string; k: string; nombre: string; de: string; mensaje: string; datos: Blob }
export const pedidas = { todas: () => guardado.lee<Pedida[]>('pedidas', []).filter((p) => p.creado > Date.now() - 14 * 864e5), pon: (p: Pedida) => guardado.pon('pedidas', [p, ...pedidas.todas()].slice(0, 30)), quita: (id: string) => guardado.pon('pedidas', pedidas.todas().filter((p) => p.id !== id)) };
async function va(ruta: string, o: RequestInit): Promise<Response> { let r: Response; try { r = await fetch(API + 'sobre/' + ruta, o); } catch { throw new Aviso('No hay conexión con el servidor de Plego. Comprueba tu red e inténtalo otra vez.'); } if (!r.ok) throw new Aviso((await r.json().catch(() => null))?.error ?? 'El servidor no ha podido hacerlo.'); return r; }
export const direccionDe = (p: Pick<Pedida, 'id' | 'k'>) => new URL(enlace('/docs/firmar-pdf') + `#firma=${p.id}.${p.k}`, location.href).href;
export async function pide(doc: Blob, nombre: string, de: string, mensaje: string): Promise<Pedida> { if (doc.size > 24e6) throw new Aviso('Para enviarlo a firmar, el PDF no puede pasar de 24 MB. Prueba a comprimirlo antes.'); const p: Pedida = { id: azar(18), k: azar(24), dueno: azar(24), nombre, creado: Date.now() }; await va(p.id, { method: 'PUT', headers: { 'x-dueno': await huella(p.dueno), 'x-firma': await huella(await permiso(p.k)), 'content-type': 'application/octet-stream' }, body: await cierra(p.k, 'documento', doc, { nombre, tipo: 'application/pdf', de, mensaje }) }); pedidas.pon(p); return p; }
export async function recibe(id: string, k: string): Promise<Peticion> { const r = await va(id, { headers: { 'x-llave': await permiso(k) } }); try { const { cab, datos } = await abreSobre(k, 'documento', new Uint8Array(await r.arrayBuffer())); return { id, k, nombre: String(cab.nombre), de: String(cab.de ?? ''), mensaje: String(cab.mensaje ?? ''), datos }; } catch { throw new Aviso('El enlace está incompleto. Pide que te lo envíen otra vez.'); } }
export async function devuelve(p: Peticion, b: Blob) { await va(`${p.id}/firmado`, { method: 'PUT', headers: { 'x-llave': await permiso(p.k), 'content-type': 'application/octet-stream' }, body: await cierra(p.k, 'firmado', b, { nombre: p.nombre, tipo: 'application/pdf' }) }); }
export const estado = async (p: Pedida) => (await (await va(`${p.id}/estado`, { headers: { 'x-llave': p.dueno } })).json()) as { firmado: number | null; caduca: number };
export async function recoge(p: Pedida): Promise<Blob> { const r = await va(`${p.id}/firmado`, { headers: { 'x-llave': p.dueno } }); return (await abreSobre(p.k, 'firmado', new Uint8Array(await r.arrayBuffer()))).datos; }
export async function anula(p: Pedida) { await va(p.id, { method: 'DELETE', headers: { 'x-llave': p.dueno } }).catch((e) => { if (!/caducado|expired/.test(e.message)) throw e; }); pedidas.quita(p.id); }
