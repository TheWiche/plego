// Lo que viaja de una herramienta a otra sin salir de la memoria.
import { signal } from '@preact/signals';
import type { Doc } from './documento';
import { porId } from '../herramientas/catalogo';
import { ir } from './ruta';
import { cuenta } from './cuenta';

export const bandeja = signal<Doc[]>([]);
export function llevar(id: string, docs: Doc[]) { bandeja.value = docs; ir('/' + porId.get(id)!.slug); }
export const recoge = () => { const d = bandeja.value; bandeja.value = []; return d; };

const CLAVE = 'plego-usos';
export const usos = signal<Record<string, number>>((() => { try { return JSON.parse(localStorage.getItem(CLAVE) || '{}'); } catch { return {}; } })());
export function apunta(id: string) { cuenta('uso', id); usos.value = { ...usos.value, [id]: (usos.value[id] ?? 0) + 1 }; try { localStorage.setItem(CLAVE, JSON.stringify(usos.value)); } catch { /* sin almacenamiento */ } }
export const guardado = { lee<T>(k: string, def: T): T { try { const v = localStorage.getItem('plego-' + k); return v === null ? def : JSON.parse(v); } catch { return def; } }, pon(k: string, v: unknown) { try { if (v === null) localStorage.removeItem('plego-' + k); else localStorage.setItem('plego-' + k, JSON.stringify(v)); } catch { /* lleno o bloqueado */ } } };
