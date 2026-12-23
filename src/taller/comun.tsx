// Piezas que comparten varias herramientas.
import { useEffect, useRef, useState } from 'preact/hooks';
import { bytes, type Doc } from '../nucleo/documento';
import { normaliza } from '../nucleo/fotos';
import { motor } from '../motor/cliente';
import { escribirPaginas, leerPaginas, sinExt } from '../nucleo/util';
import { archivo, type Archivo } from '../nucleo/entrega';
import { Icono } from '../ui/Icono';

/** Bytes de un documento como PDF: las imágenes se convierten en una página. */
export async function comoPdf(d: Doc): Promise<Uint8Array> {
  if (d.tipo === 'pdf') return bytes(d.datos); const xs = await normaliza(d.datos, d.nombre);
  return (await motor().imagenes(xs.map((b) => ({ bytes: b, giro: 0 })), { papel: { ancho: 595.28, alto: 841.89 }, orientacion: 'auto', margen: 0, separar: false }))[0];
}
export const pdfDeBytes = (nombre: string, b: Uint8Array): Archivo => archivo(nombre, b);
export const base = (d: Doc) => sinExt(d.nombre);

/** Campo «1, 4-7» que elige páginas; avisa si no se entiende. */
export function CampoPaginas({ total, valor, pon, rotulo = 'Páginas', marcador = 'Ej.: 1, 4-7' }: { total: number; valor: number[]; pon: (p: number[]) => void; rotulo?: string; marcador?: string }) {
  const [t, ponT] = useState(escribirPaginas(valor)), [mal, ponMal] = useState(false), mio = useRef(false);
  useEffect(() => { if (!mio.current) { ponT(escribirPaginas(valor)); ponMal(false); } mio.current = false; }, [valor.join()]);
  return <input class="campo num" inputMode="numeric" aria-label={rotulo} aria-invalid={mal ? 'true' : undefined} title={mal ? `Escribe números entre 1 y ${total}, por ejemplo 1, 4-7` : undefined} placeholder={marcador} value={t} onInput={(e) => { const v = e.currentTarget.value; ponT(v); const p = leerPaginas(v, total); ponMal(!p); if (p) { mio.current = true; pon([...new Set(p)]); } }} />;
}
/** Historial con deshacer y rehacer (Ctrl + Z). */
export function useHistoria<T>(valor: T, pon: (v: T) => void) {
  const h = useRef<{ a: T[]; d: T[] }>({ a: [], d: [] }), [, m] = useState(0), v = useRef(valor); v.current = valor;
  const haz = (n: T) => { h.current.a.push(v.current); if (h.current.a.length > 80) h.current.a.shift(); h.current.d = []; pon(n); m((x) => x + 1); };
  const atras = () => { const x = h.current.a.pop(); if (x === undefined) return; h.current.d.push(v.current); pon(x); m((q) => q + 1); }, delante = () => { const x = h.current.d.pop(); if (x === undefined) return; h.current.a.push(v.current); pon(x); m((q) => q + 1); };
  const f = useRef({ atras, delante }); f.current = { atras, delante };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (!(e.ctrlKey || e.metaKey) || e.altKey || (e.target as Element).closest?.('input:not([type=checkbox],[type=radio],[type=range]),textarea,[contenteditable]')) return; const t = e.key.toLowerCase(); if (t === 'z') { e.preventDefault(); if (e.shiftKey) f.current.delante(); else f.current.atras(); } else if (t === 'y') { e.preventDefault(); f.current.delante(); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const botones = <><button class="redondo" aria-label="Deshacer" title="Deshacer (Ctrl + Z)" disabled={!h.current.a.length} onClick={atras}><Icono n="deshacer" /></button><button class="redondo" aria-label="Rehacer" title="Rehacer" disabled={!h.current.d.length} onClick={delante}><Icono n="rehacer" /></button></>;
  return { haz, atras, delante, botones, hay: h.current.a.length > 0 };
}
