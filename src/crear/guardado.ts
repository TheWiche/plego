// Los diseños y sus fotos se quedan en este dispositivo (IndexedDB).
import type { Diseno, Tipo } from './tipos';
export interface Ficha { id: string; tipo: Tipo; nombre: string; t: number; mini: Blob | null; d: Diseno }
let base: Promise<IDBDatabase> | null = null;
const abre = () => (base ??= new Promise((ok, no) => { const r = indexedDB.open('plego-crear', 1); r.onupgradeneeded = () => { r.result.createObjectStore('disenos', { keyPath: 'id' }); r.result.createObjectStore('fotos'); }; r.onsuccess = () => ok(r.result); r.onerror = () => { base = null; no(r.error); }; }));
const hace = async <T>(a: 'disenos' | 'fotos', m: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => { const b = await abre(); return new Promise((ok, no) => { const r = f(b.transaction(a, m).objectStore(a)); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
export const guarda = (f: Ficha) => hace('disenos', 'readwrite', (s) => s.put(f)), lee = (id: string) => hace<Ficha | undefined>('disenos', 'readonly', (s) => s.get(id)), borra = (id: string) => hace('disenos', 'readwrite', (s) => s.delete(id));
export const todos = async (tipo?: Tipo) => { try { return (await hace<Ficha[]>('disenos', 'readonly', (s) => s.getAll())).filter((f) => !tipo || f.tipo === tipo).sort((a, b) => b.t - a.t); } catch { return []; } };
export const guardaFoto = (id: string, b: Blob) => hace('fotos', 'readwrite', (s) => s.put(b, id)), leeFoto = (id: string) => hace<Blob | undefined>('fotos', 'readonly', (s) => s.get(id));
/** Quita las fotos que ya no usa ningún diseño. */
export async function limpiaFotos() { const ds = await todos(), usa = new Set(JSON.stringify(ds.map((f) => f.d)).match(/foto-[\w-]+/g) ?? []); for (const k of (await hace<IDBValidKey[]>('fotos', 'readonly', (s) => s.getAllKeys())) as string[]) if (!usa.has(k)) await hace('fotos', 'readwrite', (s) => s.delete(k)); }
