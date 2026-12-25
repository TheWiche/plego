// Las tipografías que Plego incrusta en los PDF, también disponibles en pantalla para que la vista previa sea fiel.
import { useEffect, useState } from 'preact/hooks';
import type { Familia } from '../motor/base';
import { V } from './pdfjs';

export const FAMILIAS: { id: Familia; nombre: string; mano?: boolean; /** sin negrita ni cursiva */ una?: boolean }[] = [
  { id: 'sans', nombre: 'Arial' }, { id: 'serif', nombre: 'Times' }, { id: 'carlito', nombre: 'Calibri' }, { id: 'caladea', nombre: 'Cambria' }, { id: 'mono', nombre: 'Courier' }, { id: 'anton', nombre: 'Cartel', una: true }, { id: 'bangers', nombre: 'Tebeo', una: true },
  { id: 'caveat', nombre: 'Manuscrita', mano: true }, { id: 'dancing', nombre: 'Caligrafía', mano: true }, { id: 'sacramento', nombre: 'Rúbrica', mano: true }, { id: 'apple', nombre: 'Cuaderno', mano: true },
];
const ARCHIVO: Record<Familia, string> = { sans: 'arimo', serif: 'tinos', mono: 'cousine', carlito: 'carlito', caladea: 'caladea', caveat: 'caveat', dancing: 'dancing-script', sacramento: 'sacramento', apple: 'homemade-apple', anton: 'anton', bangers: 'bangers' };
const MANO = new Set<Familia>(['caveat', 'dancing', 'sacramento', 'apple', 'anton', 'bangers']);
export interface Estilo { familia: Familia; tam: number; negrita?: boolean; cursiva?: boolean }
const listas = new Map<string, Promise<void>>(), ya = new Set<string>();
const clave = (f: Familia, n?: boolean, c?: boolean) => `${ARCHIVO[f]}-${MANO.has(f) ? 'R' : (n ? 'B' : '') + (c ? 'I' : '') || 'R'}`;
/** Nombre CSS: cada variante es su propia familia, para que el navegador no invente negritas. */
export const cssFamilia = (e: Pick<Estilo, 'familia' | 'negrita' | 'cursiva'>) => `"pl-${clave(e.familia, e.negrita, e.cursiva)}", ${e.familia === 'serif' || e.familia === 'caladea' ? 'serif' : e.familia === 'mono' ? 'monospace' : MANO.has(e.familia) ? 'cursive' : 'sans-serif'}`;
export function cargaLetra(e: Pick<Estilo, 'familia' | 'negrita' | 'cursiva'>): Promise<void> {
  const k = clave(e.familia, e.negrita, e.cursiva); let p = listas.get(k);
  if (!p) { p = (async () => { const f = new FontFace(`pl-${k}`, `url("${V}fuentes/${k}.ttf")`, { ascentOverride: '90%', descentOverride: '22%', lineGapOverride: '0%' } as any); document.fonts.add(await f.load()); ya.add(k); cx = lienzo(); })(); listas.set(k, p); p.catch(() => listas.delete(k)); }
  return p;
}
/** Cambia cuando la letra termina de cargar, para no recordar medidas de la de repuesto. */
export const cssLista = (e: Pick<Estilo, 'familia' | 'negrita' | 'cursiva'>) => ya.has(clave(e.familia, e.negrita, e.cursiva));
/** Carga la letra y vuelve a pintar cuando está lista. */
export function useLetra(...es: Pick<Estilo, 'familia' | 'negrita' | 'cursiva'>[]) {
  const [, m] = useState(0), ks = es.map((e) => clave(e.familia, e.negrita, e.cursiva)).join();
  useEffect(() => { let vivo = true; Promise.allSettled(es.map(cargaLetra)).then(() => vivo && m((x) => x + 1)); return () => { vivo = false; }; }, [ks]);
  return es.every((e) => ya.has(clave(e.familia, e.negrita, e.cursiva)));
}
/** Se estrena con cada letra que llega: un lienzo viejo puede seguir midiendo con la de repuesto. */
function lienzo() { return document.createElement('canvas').getContext('2d')!; }
let cx = lienzo();
/** Anchura en puntos. */
export function mide(t: string, e: Estilo) { cx.font = `100px ${cssFamilia(e)}`; return (cx.measureText(t.replace(/\t/g, '    ')).width * e.tam) / 100; }
/** Reparte el texto en renglones que caben en `ancho` puntos. */
export function renglones(t: string, e: Estilo, ancho: number): string[] {
  const out: string[] = []; for (const p of t.replace(/\r\n?/g, '\n').split('\n')) {
    let l = ''; for (const w of p.split(/(\s+)/)) { if (!w) continue; const x = l + w; if (mide(x.trimEnd(), e) <= ancho + 0.01 || !l.trim()) { if (mide(x.trimEnd(), e) > ancho + 0.01 && w.length > 1) { let r = l; for (const c of w) { if (mide(r + c, e) > ancho && r) { out.push(r); r = c; } else r += c; } l = r; } else l = x; } else { out.push(l.trimEnd()); l = /^\s+$/.test(w) ? '' : w; if (mide(l, e) > ancho && l.length > 1) { let r = ''; for (const c of l) { if (mide(r + c, e) > ancho && r) { out.push(r); r = c; } else r += c; } l = r; } } }
    out.push(l.trimEnd());
  } return out;
}
