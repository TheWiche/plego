// Estado del editor: el diseño, lo elegido, deshacer y las operaciones sobre las piezas.
import { signal, computed } from '@preact/signals';
import type { Cambio, Datos, Diseno, Estilo, Hoja, PTexto, Pieza, Tipo } from './tipos';
import { FICHAS, clave, medida } from './fichas';
import { base, monta, plantillaDe } from './monta';
import { PLANTILLAS } from './plantillas';
import { altoDe, compon } from './letras';
import { lee } from './obra';
const copia = <T>(x: T): T => structuredClone(x), igual = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
export const muestraDe = (tipo: Tipo, plantilla: string): Datos => ({ ...FICHAS[tipo].muestra, ...PLANTILLAS.find((p) => p.tipo === tipo && p.id === plantilla)?.muestra });
export function nuevo(tipo: Tipo, plantilla: string, med?: string): Diseno { const f = FICHAS[tipo], p = PLANTILLAS.find((x) => x.tipo === tipo && x.id === plantilla), m = medida(med ?? p?.medida ?? f.medida)!, datos = copia(muestraDe(tipo, plantilla)); return { v: 1, id: crypto.randomUUID().slice(0, 13), tipo, nombre: '', plantilla, medida: m.id, w: m.w, h: m.h, datos, estilo: { pal: p?.pal ?? 'marina', par: p?.par ?? 'plego' }, cambios: {}, extras: [], t: Date.now() }; }
/** Escribe un dato por su ruta sin tocar el original. */
export function escribe(d: Datos, k: string, v: unknown): Datos { const [a, ...r] = k.split('.'); if (!r.length) return { ...d, [a]: v }; const x = d[a]; if (Array.isArray(x)) { const [i, ...q] = r; return { ...d, [a]: x.map((e, j) => (e._ === i || (!e._ && String(j) === i) ? escribe(e, q.join('.'), v) : e)) }; } return { ...d, [a]: escribe(x ?? {}, r.join('.'), v) }; }
export type Pestana = 'datos' | 'estilo' | 'poner' | 'pieza';
export class Mesa {
  d; sel = signal<string | null>(null); hoja = signal(0); escribiendo = signal<string | null>(null); encuadra = signal<string | null>(null); foco = signal<string | null>(null); pestana = signal<Pestana>('datos'); panel = signal(true); hs; puede = signal([false, false]); sucio = signal(false);
  private antes: Diseno[] = []; private luego: Diseno[] = []; private marca = ''; private cuando = 0;
  constructor(d: Diseno) { this.d = signal(d); this.hs = computed<Hoja[]>(() => monta(this.d.value)); if (d.tipo === 'libre') this.pestana.value = 'poner'; }
  /** `marca`: los cambios seguidos con la misma se deshacen de una vez. */
  cambia(p: Partial<Diseno>, marca = '') { const y = performance.now(); if (!marca || marca !== this.marca || y - this.cuando > 1200) { this.antes.push(this.d.value); if (this.antes.length > 120) this.antes.shift(); } this.marca = marca; this.cuando = y; this.luego = []; this.d.value = { ...this.d.value, ...p, t: Date.now() }; this.sucio.value = true; this.pon(); }
  private pon() { this.puede.value = [!!this.antes.length, !!this.luego.length]; const n = this.hs.value.length; if (this.hoja.value >= n) this.hoja.value = n - 1; if (this.sel.value && !this.pieza(this.sel.value) && !this.escribiendo.value) this.sel.value = null; }
  deshace() { const a = this.antes.pop(); if (!a) return; this.luego.push(this.d.value); this.marca = ''; this.escribiendo.value = null; this.d.value = { ...a, t: Date.now() }; this.sucio.value = true; this.pon(); }
  rehace() { const a = this.luego.pop(); if (!a) return; this.antes.push(this.d.value); this.marca = ''; this.d.value = { ...a, t: Date.now() }; this.sucio.value = true; this.pon(); }
  get ps() { return this.hs.value[this.hoja.value]?.ps ?? []; }
  pieza(id: string | null) { return id ? this.ps.find((p) => p.id === id) ?? null : null; }
  dato(k: string, v: unknown) { this.cambia({ datos: escribe(this.d.value.datos, k, v) }, 'dato:' + k); }
  /** Aplica cambios a una pieza; x e y van en absoluto. */
  retoca(id: string, r: Cambio, marca = '') {
    const d = this.d.value, p = this.pieza(id); if (!p) return; let c = { ...r } as any;
    if (p.k === 't' && ['s', 'w', 'l', 'n', 'i', 'int', 'esp', 'may', 't'].some((k) => k in c)) { const q = { ...p, ...c } as PTexto; if (c.s === undefined && !('w' in c)) { /* conserva el tamaño que se ve */ const v = compon(p, d.estilo).s; if (v < p.s * 0.99) { c.s = v; q.s = v; } } const h = altoDe(q.t, q.l, q.s, q.w, d.estilo, q); if (p.extra || h > (c.h ?? p.h)) c.h = h; c.min = p.extra ? 1 : 0.5; }
    if (p.extra) { this.cambia({ extras: d.extras.map((e) => (e.id === id ? ({ ...e, ...c } as any) : e)) }, marca); return; }
    const k = { ...(d.cambios[d.plantilla]?.[id] ?? {}) } as Cambio; if ('x' in c) { k.dx = (k.dx ?? 0) + c.x - p.x; delete c.x; } if ('y' in c) { k.dy = (k.dy ?? 0) + c.y - p.y; delete c.y; }
    this.cambia({ cambios: { ...d.cambios, [d.plantilla]: { ...d.cambios[d.plantilla], [id]: { ...k, ...c } } } }, marca);
  }
  /** Escribir en una pieza: si sale de un dato, cambia el dato. */
  texto(p: PTexto, t: string) { if (p.campo) this.dato(p.campo, t); else this.retoca(p.id, { t }, 'texto:' + p.id); }
  quita(id: string) { const d = this.d.value, p = this.pieza(id); if (!p) return; this.sel.value = null; if (p.extra) this.cambia({ extras: d.extras.filter((e) => e.id !== id) }); else this.retoca(id, { fuera: true }); }
  tocada(id: string) { const d = this.d.value; return !!d.cambios[d.plantilla]?.[id]; }
  devuelve(id: string) { const d = this.d.value, { [id]: _, ...r } = d.cambios[d.plantilla] ?? {}; this.cambia({ cambios: { ...d.cambios, [d.plantilla]: r } }); }
  get quitadas() { const d = this.d.value; return Object.entries(d.cambios[d.plantilla] ?? {}).filter(([, c]) => c.fuera).length; }
  recupera() { const d = this.d.value; this.cambia({ cambios: { ...d.cambios, [d.plantilla]: Object.fromEntries(Object.entries(d.cambios[d.plantilla] ?? {}).map(([k, { fuera, ...c }]) => [k, c])) } }); }
  pone(p: Omit<Pieza, 'id'> & { id?: string }) { const id = 'x' + clave() + clave(), d = this.d.value; const q = { ...(p as any), id, hoja: this.hoja.value }, cerca = () => d.extras.some((e) => e.hoja === q.hoja && Math.hypot(e.x + e.w / 2 - q.x - q.w / 2, e.y + e.h / 2 - q.y - q.h / 2) < Math.min(d.w, d.h) * 0.04); /* que lo nuevo no tape lo recién puesto */ for (let i = 1; i < 9 && cerca(); i++) q.y = p.y + d.h * 0.09 * (i % 2 ? (i + 1) / 2 : -i / 2); this.cambia({ extras: [...d.extras, q] }); this.sel.value = id; return id; }
  duplica(id: string) { const p = this.pieza(id); if (!p) return; const { campo, extra, fijo, z, sujeto, ...r } = copia(p) as any, a = this.d.value.w * 0.03; if (r.k === 't') { r.s = compon(p as PTexto, this.d.value.estilo).s; r.min = 1; } this.pone({ ...r, x: p.x + a, y: p.y + a }); }
  orden(id: string, a: 'delante' | 'detras' | 'sube' | 'baja') { const ps = this.ps, i = ps.findIndex((p) => p.id === id); if (i < 0) return; const zs = ps.map((p, j) => p.z ?? j), r = [...ps]; const [q] = r.splice(i, 1); const j = a === 'delante' ? r.length : a === 'detras' ? 0 : a === 'sube' ? Math.min(r.length, i + 1) : Math.max(0, i - 1); r.splice(j, 0, q); const A = r[j - 1], B = r[j + 1], v = (p?: Pieza) => (p ? zs[ps.indexOf(p)] : undefined), za = v(A), zb = v(B); this.retoca(id, { z: za === undefined ? (zb ?? 0) - 1 : zb === undefined ? za + 1 : (za + zb) / 2 }); }
  estilo(e: Partial<Estilo>, marca = '') { this.cambia({ estilo: { ...this.d.value.estilo, ...e } }, marca); }
  /** Otra plantilla con los mismos datos; lo que sigue siendo muestra pasa a la muestra de la nueva. */
  plantilla(id: string) {
    const d = this.d.value, n = PLANTILLAS.find((p) => p.tipo === d.tipo && p.id === id), v = plantillaDe(d); if (!n || !v || n.id === d.plantilla) return; const a = muestraDe(d.tipo, v.id), b = muestraDe(d.tipo, n.id), datos: Datos = {}; const esMuestra = Object.keys(a).every((k) => igual(d.datos[k], a[k])); for (const k of new Set([...Object.keys(d.datos), ...Object.keys(b)])) datos[k] = esMuestra || (igual(d.datos[k], a[k]) && /^(foto|logo)$/.test(k) && !d.datos[k]) ? copia(b[k] ?? null) : d.datos[k]; if (!esMuestra) for (const k of ['foto']) if (igual(d.datos[k], a[k]) && a[k]) datos[k] = d.datos[k];
    const suyo = d.estilo.pal === v.pal && d.estilo.par === v.par && !d.estilo.col && !d.estilo.a && !d.estilo.b; this.sel.value = null; this.cambia({ plantilla: id, datos, estilo: suyo ? { pal: n.pal, par: n.par } : d.estilo, fondos: undefined });
  }
  medida(id: string, w?: number, h?: number) { const d = this.d.value, m = medida(id), W = m?.w ?? w!, H = m?.h ?? h!, rx = W / d.w, ry = H / d.h, k = Math.min(rx, ry), esc = (p: any) => { const q = { ...p }; for (const a of ['dx', 'x'] as const) if (q[a] !== undefined) q[a] *= rx; for (const a of ['dy', 'y'] as const) if (q[a] !== undefined) q[a] *= ry; for (const a of ['w', 'h', 's', 'bg', 'rad'] as const) if (typeof q[a] === 'number') q[a] *= k; return q; }, ex = (p: any) => { const q = esc(p); q.x = (p.x + p.w / 2) * rx - q.w / 2; q.y = (p.y + p.h / 2) * ry - q.h / 2; return q; }; this.sel.value = null; this.cambia({ medida: id, w: W, h: H, cambios: Object.fromEntries(Object.entries(d.cambios).map(([p, c]) => [p, Object.fromEntries(Object.entries(c).map(([i, x]) => [i, esc(x)]))])), extras: d.extras.map(ex) }); }
  // ── diapositivas y hojas en blanco
  lamina(que: 'anade' | 'duplica' | 'quita' | 'sube' | 'baja', tipo = 'puntos') {
    const d = this.d.value, i = this.hoja.value; if (d.tipo === 'libre') return this.pagina(que); const l = [...(d.datos.lam ?? [])]; let j = i;
    if (que === 'anade') { const c = FICHAS.presentacion.grupos[1].campos[0] as any; l.splice(++j, 0, { ...c.nuevo(), tipo }); } else if (que === 'duplica') l.splice(++j, 0, { ...copia(l[i]), _: clave() }); else if (que === 'quita') { if (l.length < 2) return; l.splice(i, 1); j = Math.min(i, l.length - 1); } else { j = que === 'sube' ? i - 1 : i + 1; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; }
    const pasa = (h: number): number | null => que === 'anade' || que === 'duplica' ? (h > i ? h + 1 : h) : que === 'quita' ? (h === i ? null : h > i ? h - 1 : h) : h === i ? j : h === j ? i : h; this.sel.value = null; this.cambia({ datos: { ...d.datos, lam: l }, extras: d.extras.flatMap((e) => { const h = pasa(e.hoja); return h === null ? [] : [{ ...e, hoja: h }]; }) }); this.hoja.value = j;
  }
  private pagina(que: string) { const d = this.d.value, i = this.hoja.value, n = d.datos.hojas ?? 1; let j = i, m = n, ex = d.extras, f: Record<number, any> = { ...d.fondos }; const mueve = (g: (h: number) => number | null) => { ex = ex.flatMap((e) => { const h = g(e.hoja); return h === null ? [] : [{ ...e, hoja: h }]; }); f = Object.fromEntries(Object.entries(f).flatMap(([k, v]) => { const h = g(+k); return h === null ? [] : [[h, v]]; })); };
    if (que === 'anade' || que === 'duplica') { m++; j = i + 1; const dup = que === 'duplica' ? ex.filter((e) => e.hoja === i).map((e) => ({ ...copia(e), id: 'x' + clave() + clave(), hoja: j })) : [], ff = f[i]; mueve((h) => (h > i ? h + 1 : h)); ex = [...ex, ...dup]; if (ff) f[j] = ff; } else if (que === 'quita') { if (n < 2) return; m--; mueve((h) => (h === i ? null : h > i ? h - 1 : h)); j = Math.min(i, m - 1); } else { j = que === 'sube' ? i - 1 : i + 1; if (j < 0 || j >= n) return; mueve((h) => (h === i ? j : h === j ? i : h)); }
    this.sel.value = null; this.cambia({ datos: { ...d.datos, hojas: m }, extras: ex, fondos: f }); this.hoja.value = j; }
  /** ¿Sigue siendo la muestra? */
  deMuestra(k: string) { const d = this.d.value; return !!lee(d.datos, k) && igual(lee(d.datos, k), lee(muestraDe(d.tipo, d.plantilla), k)); }
}
export { base };
/** Nombre para el archivo y la lista. */
export const nombreDe = (d: Diseno) => (d.nombre || FICHAS[d.tipo].nombre(d.datos) || 'Diseño').replace(/\s+/g, ' ').trim().slice(0, 80);
