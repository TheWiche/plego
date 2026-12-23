// Lo poco que necesita un servidor: abrir direcciones web, conectar el móvil y las firmas a distancia. Si no lo hay, Plego lo dice y sigue.
import { Aviso } from './util';
export interface Estado { /** abre páginas ejecutando su código */ web: 'navegador' | 'simple' | false; salas: boolean; ia: boolean }
export const API = (import.meta.env.VITE_API ?? import.meta.env.BASE_URL.replace(/\/$/, '')) + '/api/';
let est: Promise<Estado | null> | null = null;
export const servidor = () => (est ??= fetch(API + 'estado', { signal: AbortSignal.timeout(6000) }).then((r) => (r.ok && /json/.test(r.headers.get('content-type') ?? '') ? (r.json() as Promise<Estado>) : null)).catch(() => { est = null; return null; }));
export const recurso = (u: string) => new URL(API + 'recurso?u=' + encodeURIComponent(u), document.baseURI).href;
export async function pide<T>(ruta: string, o: RequestInit = {}): Promise<T> {
  let r: Response; try { r = await fetch(API + ruta, o); } catch (e) { if ((e as Error).name === 'AbortError') throw e; throw new Aviso('No hay conexión con el servidor de Plego. Comprueba tu red e inténtalo otra vez.'); }
  if (!/json/.test(r.headers.get('content-type') ?? '')) throw new Aviso('Esta copia de Plego funciona sin servidor, así que aquí no se puede hacer.'); const j = await r.json(); if (!r.ok) throw new Aviso(j.error ?? 'El servidor no ha podido hacerlo.'); return j as T;
}
/** Deja una dirección escrita a mano en condiciones. */
export function direccion(t: string): string | null { let x = t.trim(); if (!x) return null; if (!/^[a-z][a-z0-9+.-]*:/i.test(x)) x = 'https://' + x; try { const u = new URL(x); return /^https?:$/.test(u.protocol) && /\.[a-z0-9-]{2,}$|^localhost$/i.test(u.hostname) ? u.href : null; } catch { return null; } }
