// Capa de texto invisible: hace buscable un escaneo sin alterar lo que se ve.
import { PDFDict, PDFDocument, PDFHexString, PDFRef, type PDFPage } from '@cantoo/pdf-lib';
import { N, enVisual } from './base';
import { fmt } from './flujo';

// Fuente propia de 368 bytes con un único glifo vacío de medio cuadratín
const INVISIBLE = 'AAEAAAAIAIAAAwAAY21hcAAMAHMAAAEQAAAANGdseWYAAAAAAAABTAAAAAFoZWFkLbl89gAAAIwAAAA2aGhlYQMiAS4AAADEAAAAJGhtdHgB9AAAAAABCAAAAAZsb2NhAAAAAAAAAUQAAAAGbWF4cAADAAIAAADoAAAAIHBvc3QAAwAAAAABUAAAACAAAQAAAAEAAP2MQ6VfDzz1AAMD6AAAAADnUZ4LAAAAAOdRngsAAAAAAAAAAAAAAAMAAgAAAAAAAAABAAADIP84AAAB9AAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAQABAAAAAgAAAAAAAAAAAAIAAAAAAAAAAAAAAAAAAAAAAfQAAAAAAAAAAAACAAAAAwAAABQAAwABAAAAFAAEACAAAAAEAAQAAQAAACD//wAAACD////hAAEAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';

/** Palabra con su caja en puntos, origen arriba-izquierda de la página tal como se ve. */
export interface Palabra { texto: string; x: number; y: number; w: number; h: number; /** línea base, si se conoce */ base?: number; sigue?: number }

const cache = new WeakMap<PDFDocument, PDFRef>();
export function fuenteInvisible(d: PDFDocument): PDFRef {
  const ya = cache.get(d); if (ya) return ya; const c = d.context;
  const ttf = Uint8Array.from(atob(INVISIBLE), (x) => x.charCodeAt(0));
  const mapa = new Uint8Array(131072); for (let i = 1; i < mapa.length; i += 2) mapa[i] = 1;
  const cmap = '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n1 beginbfrange\n<0000> <FFFF> <0000>\nendbfrange\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend';
  const desc = c.register(c.obj({ Type: 'FontDescriptor', FontName: 'PlegoInvisible', Flags: 4, FontBBox: [0, 0, 500, 800], ItalicAngle: 0, Ascent: 800, Descent: -200, CapHeight: 700, StemV: 80, FontFile2: c.register(c.flateStream(ttf, { Length1: ttf.length })) }));
  const cid = c.register(c.obj({ Type: 'Font', Subtype: 'CIDFontType2', BaseFont: 'PlegoInvisible', CIDSystemInfo: { Registry: PDFHexString.of('41646f6265'), Ordering: PDFHexString.of('4964656e74697479'), Supplement: 0 }, FontDescriptor: desc, DW: 500, CIDToGIDMap: c.register(c.flateStream(mapa)) } as any));
  const ref = c.register(c.obj({ Type: 'Font', Subtype: 'Type0', BaseFont: 'PlegoInvisible', Encoding: 'Identity-H', DescendantFonts: [cid], ToUnicode: c.register(c.flateStream(cmap)) }));
  cache.set(d, ref); return ref;
}
const hex = (t: string) => { let s = ''; for (let i = 0; i < t.length; i++) s += t.charCodeAt(i).toString(16).padStart(4, '0'); return s; };

export function ponerCapa(d: PDFDocument, p: PDFPage, palabras: Palabra[]) {
  if (!palabras.length) return;
  const clave = p.node.newFontDictionary('PlegoInv', fuenteInvisible(d));
  let s = '';
  enVisual(p, (v) => {
    for (const q of palabras) {
      if (!q.texto || q.w <= 0 || q.h <= 0) continue;
      const t = q.texto + (q.sigue !== undefined ? ' ' : ''), ancho = q.w + (q.sigue ?? 0), tam = Math.max(1, q.h), nat = t.length * 0.5 * tam;
      s += `/${clave.decodeText()} ${fmt(tam)} Tf ${fmt((100 * ancho) / nat)} Tz 1 0 0 1 ${fmt(q.x)} ${fmt(v.alto - (q.base ?? q.y + q.h * 0.8))} Tm <${hex(t)}> Tj\n`;
    }
    const cont = d.context.register(d.context.flateStream(`q ${v.aUsuario.map(fmt).join(' ')} cm BT 3 Tr\n${s}ET Q`));
    p.node.addContentStream(cont);
  });
}
export type { PDFDict };
