// Lectura y escritura del índice (marcadores) de un PDF.
import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNumber, PDFRef, PDFString, type PDFObject } from '@cantoo/pdf-lib';
import { N } from './base';

export interface Marcador { titulo: string; pagina: number | null; hijos: Marcador[] }

export function leerMarcadores(d: PDFDocument): Marcador[] {
  const ctx = d.context, idx = new Map(d.getPages().map((p, i) => [p.ref.toString(), i]));
  const nombres = new Map<string, PDFObject>();
  const texto = (o: unknown) => (o instanceof PDFString || o instanceof PDFHexString ? o.decodeText() : o instanceof PDFName ? o.decodeText() : '');
  const arbol = (n: unknown, prof = 0) => {
    if (!(n instanceof PDFDict) || prof > 12) return;
    const ns = n.lookup(N('Names')); if (ns instanceof PDFArray) for (let i = 0; i + 1 < ns.size(); i += 2) nombres.set(texto(ns.lookup(i)), ns.lookup(i + 1) as PDFObject);
    const k = n.lookup(N('Kids')); if (k instanceof PDFArray) for (let i = 0; i < k.size(); i++) arbol(k.lookup(i), prof + 1);
  };
  const cn = d.catalog.lookup(N('Names')); if (cn instanceof PDFDict) arbol(cn.lookup(N('Dests')));
  const cd = d.catalog.lookup(N('Dests')); if (cd instanceof PDFDict) for (const [k, v] of cd.entries()) nombres.set(k.decodeText(), ctx.lookup(v) as PDFObject);
  const destino = (o: unknown, prof = 0): number | null => {
    if (prof > 4) return null;
    if (o instanceof PDFArray) { const r = o.get(0); return r instanceof PDFRef ? idx.get(r.toString()) ?? null : r instanceof PDFNumber ? r.asNumber() : null; }
    if (o instanceof PDFDict) return destino(o.lookup(N('D')), prof + 1);
    const t = texto(o); return t ? destino(nombres.get(t), prof + 1) : null;
  };
  const vistos = new Set<unknown>();
  const nivel = (o: unknown, prof: number): Marcador[] => {
    const r: Marcador[] = [];
    while (o instanceof PDFDict && !vistos.has(o) && r.length < 5000 && prof < 20) {
      vistos.add(o); let dst = o.lookup(N('Dest')); const a = o.lookup(N('A')); if (!dst && a instanceof PDFDict) dst = a.lookup(N('D'));
      r.push({ titulo: texto(o.lookup(N('Title'))).trim(), pagina: destino(dst), hijos: nivel(o.lookup(N('First')), prof + 1) }); o = o.lookup(N('Next'));
    }
    return r;
  };
  const raiz = d.catalog.lookup(N('Outlines')); return raiz instanceof PDFDict ? nivel(raiz.lookup(N('First')), 0) : [];
}
export function escribirMarcadores(d: PDFDocument, ms: Marcador[]) {
  const ctx = d.context, pags = d.getPages(); if (!ms.length) { d.catalog.delete(N('Outlines')); return; }
  const raiz = ctx.nextRef(); const cuenta = (x: Marcador[]): number => x.reduce((a, m) => a + 1 + cuenta(m.hijos), 0);
  const nivel = (xs: Marcador[], padre: PDFRef, abierto: boolean): [PDFRef, PDFRef] => {
    const refs = xs.map(() => ctx.nextRef());
    xs.forEach((m, i) => {
      const o = ctx.obj({}) as PDFDict; o.set(N('Title'), PDFHexString.fromText(m.titulo || 'Sin título')); o.set(N('Parent'), padre);
      if (m.pagina !== null && pags[m.pagina]) o.set(N('Dest'), ctx.obj([pags[m.pagina].ref, N('Fit')]));
      if (i) o.set(N('Prev'), refs[i - 1]); if (i < xs.length - 1) o.set(N('Next'), refs[i + 1]);
      if (m.hijos.length) { const [a, z] = nivel(m.hijos, refs[i], false); o.set(N('First'), a); o.set(N('Last'), z); o.set(N('Count'), PDFNumber.of((abierto ? 1 : -1) * cuenta(m.hijos))); }
      ctx.assign(refs[i], o);
    });
    return [refs[0], refs[refs.length - 1]];
  };
  const [a, z] = nivel(ms, raiz, false);
  ctx.assign(raiz, ctx.obj({ Type: 'Outlines', First: a, Last: z, Count: ms.length })); d.catalog.set(N('Outlines'), raiz);
}
