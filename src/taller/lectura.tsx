// Lo que necesitan las herramientas que leen el contenido: aviso de escaneo, idiomas y análisis de la página.
import { useEffect, useState } from 'preact/hooks';
import type { Contexto } from './tipos';
import { bytes, type Doc } from '../nucleo/documento';
import { IDIOMAS, idiomaPropio, ocrPdf, sinTexto } from '../nucleo/ocr';
import { motor } from '../motor/cliente';
import type { Maqueta } from '../motor/maqueta/analizar';
import { Aviso, Cancelado, escribirPaginas, plural } from '../nucleo/util';
import { Grupo, Interruptor, Lista, Nota } from '../ui/piezas';
import { Icono } from '../ui/Icono';
import { CampoPaginas } from './comun';

export interface OLeer { ocr: boolean; idiomas: string[]; paginas: number[] | null }
export const iniLeer = (): OLeer => ({ ocr: true, idiomas: [idiomaPropio()], paginas: null });
const ya = new WeakMap<Blob, Promise<number[]>>();
/** Páginas de un PDF que son una foto del papel. */
export const mudas = (d: Doc) => { let p = ya.get(d.datos); if (!p) { p = bytes(d.datos).then(sinTexto); ya.set(d.datos, p); p.catch(() => ya.delete(d.datos)); } return p; };
export function useMudas(docs: Doc[]) { const [m, pon] = useState<{ total: number; de: number; listo: boolean }>({ total: 0, de: 0, listo: false }); useEffect(() => { let vivo = true; pon((x) => ({ ...x, listo: false })); Promise.all(docs.filter((d) => d.tipo === 'pdf').map((d) => mudas(d).catch(() => []))).then((r) => vivo && pon({ total: r.reduce((a, x) => a + x.length, 0), de: docs.reduce((a, d) => a + d.paginas.value, 0), listo: true })); return () => { vivo = false; }; }, [docs]); return m; }

export function Idiomas({ valor, pon }: { valor: string[]; pon: (v: string[]) => void }) {
  return <div style="display:grid;gap:12px"><Lista t="Idioma del documento" valor={valor[0]} ops={IDIOMAS as any} pon={(v) => pon([v, ...valor.slice(1).filter((x) => x !== v)])} /><Lista t="Y además (opcional)" valor={valor[1] ?? ''} ops={[['', 'Ningún otro'], ...IDIOMAS.filter(([c]) => c !== valor[0])] as any} pon={(v) => pon(v ? [valor[0], v] : [valor[0]])} /></div>;
}
/** Solo aparece cuando hay páginas escaneadas. */
export function GrupoOcr({ docs, op, pon }: { docs: Doc[]; op: OLeer; pon: (p: any) => void }) {
  const m = useMudas(docs); if (!m.listo) return <p class="ayuda fila junta"><Icono n="girad" t={18} clase="girando" />Mirando si hay páginas escaneadas</p>; if (!m.total) return null;
  return <Grupo rotulo="Es un escaneo"><Interruptor on={op.ocr} pon={(ocr) => pon({ ocr })} t="Reconocer el texto" d={m.total >= m.de ? 'Las páginas son fotos: sin esto saldrían como imágenes.' : `${plural(m.total, 'página es una foto', 'páginas son fotos')}; el resto ya tiene texto.`} />{op.ocr && <div style="margin-top:16px"><Idiomas valor={op.idiomas} pon={(idiomas) => pon({ idiomas })} /></div>}</Grupo>;
}
export function GrupoPaginas({ docs, op, pon }: { docs: Doc[]; op: OLeer; pon: (p: any) => void }) {
  if (docs.length !== 1 || docs[0].paginas.value < 2) return null; const n = docs[0].paginas.value, todas = Array.from({ length: n }, (_, i) => i + 1);
  return <Grupo rotulo="Páginas" ayuda={op.paginas && !op.paginas.length ? undefined : `Escribe, por ejemplo, 1-${Math.min(3, n)}${n > 4 ? `, ${n}` : ''}.`}><CampoPaginas total={n} valor={op.paginas ?? todas} pon={(p) => pon({ paginas: p.length === n ? null : p })} /></Grupo>;
}

const hechas = new WeakMap<Blob, Map<string, Promise<Blob>>>();
/** El PDF con texto en todas sus páginas (pasa el OCR si hace falta y se ha pedido). */
export async function conTexto(d: Doc, op: OLeer, avance: Contexto['avance'], senal: AbortSignal): Promise<{ datos: Blob; mudas: number[] }> {
  const m = (await mudas(d)).filter((p) => !op.paginas || op.paginas.includes(p)); if (!m.length || !op.ocr) return { datos: d.datos, mudas: m };
  const k = op.idiomas.join('+') + '|' + escribirPaginas(m), c = hechas.get(d.datos) ?? hechas.set(d.datos, new Map()).get(d.datos)!; let p = c.get(k);
  if (!p) { p = (async () => { let b = await bytes(d.datos); const cuenta = await motor().cuentaTexto(b, Math.max(...m)), raras = m.filter((x) => (cuenta[x - 1] ?? 0) > 30); if (raras.length) b = await motor().rasterizar(b, raras, 200); /* texto sin equivalencia: la página pasa a imagen */ const r = await ocrPdf(b, { idiomas: op.idiomas, paginas: m, avance, senal }); return new Blob([r.bytes as BlobPart], { type: 'application/pdf' }); })(); c.set(k, p); p.catch(() => c.delete(k)); }
  return { datos: await p, mudas: m };
}
/** Lee el documento entero: texto, tablas, imágenes y orden de lectura. */
export async function analiza(d: Doc, op: OLeer, avance: Contexto['avance'], senal: AbortSignal): Promise<{ M: Maqueta; mudas: number[] }> {
  const pre = (await mudas(d)).length > 0 && op.ocr ? 0.6 : 0, { datos, mudas: m } = await conTexto(d, op, (f, t) => avance((f ?? 0) * pre, t), senal); if (senal.aborted) throw new Cancelado();
  const [{ abrirAnalisis }, { analizar }] = await Promise.all([import('../motor/maqueta/leer'), import('../motor/maqueta/analizar')]), pdf = await abrirAnalisis(datos);
  try { const M = await analizar(pdf, { paginas: op.paginas ?? undefined, senal, avance: (f) => avance(pre + (1 - pre) * f, 'Leyendo la maquetación') }); if (!M.paginas.length) throw new Aviso('No hay ninguna página elegida.'); return { M, mudas: m }; } catch (e) { if (senal.aborted) throw new Cancelado(); throw e; }
}
export const AvisoMudas = ({ n }: { n: number }) => <Nota icono="ojo">{plural(n, 'página es una foto', 'páginas son fotos')} del papel y se {n === 1 ? 'ha quedado' : 'han quedado'} como imagen. Activa «Reconocer el texto» para poder {n === 1 ? 'editarla' : 'editarlas'}.</Nota>;
