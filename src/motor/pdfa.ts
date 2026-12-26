// Conversión a PDF/A: incorpora fuentes, fija el color y retira lo que el estándar prohíbe.
import { PDFArray, PDFBool, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNumber, PDFRawStream, PDFRef, PDFStream, PDFString, type PDFObject, type PDFPage } from '@cantoo/pdf-lib';
import fontkit from '@cantoo/fontkit';
import { N, bytesFuente, cargar, dicDe, guardar, nombre, num, type Familia } from './base';
import { descomprime, filtros, aJpeg, lienzo } from './imagenes';
import { ponerCapa, type Palabra } from './capa';
import { DocPdfium } from './pdfium';
import { qpdfUno } from './qpdf';
import { LENG, RAIZ } from '../nucleo/idioma';

export type NivelA = '1B' | '2B' | '2U' | '3B';
export interface InformeA { bytes: Uint8Array; notas: string[]; rasterizadas: number[] }

const familia = (n: string, flags: number): Familia => /cour|mono|consol|typewriter/i.test(n) || flags & 1 ? 'mono' : /calibri|carlito/i.test(n) ? 'carlito' : /cambria|caladea/i.test(n) ? 'caladea' : /times|serif|roman|georgia|garamond|palat|book|minion/i.test(n) && !/sans/i.test(n) ? 'serif' : flags & 2 && !/arial|helv|sans/i.test(n) ? 'serif' : 'sans';
const W1252 = [...Array(256).keys()].map((i) => (i >= 128 && i < 160 ? '€\u0000‚ƒ„…†‡ˆ‰Š‹Œ\u0000Ž\u0000\u0000‘’“”•–—˜™š›œ\u0000žŸ'.charCodeAt(i - 128) : i));

export async function aPdfA(b: Uint8Array, nivel: NivelA, avance?: (f: number, t?: string) => void): Promise<InformeA> {
  const d = await cargar(b), c = d.context, notas = new Set<string>(), malas = new Set<number>(), v1 = nivel[0] === '1', cat = d.catalog;
  avance?.(0.05, 'Retirando elementos no permitidos');
  // Catálogo y nombres
  for (const k of ['AA', 'JavaScript', 'Requirements', 'Perms', 'Legal', 'NeedsRendering']) if (cat.get(N(k))) { cat.delete(N(k)); notas.add('Se han retirado acciones automáticas'); }
  const oa = cat.lookup(N('OpenAction')); if (oa instanceof PDFDict && !/^GoTo$/.test(nombre(oa.lookup(N('S')) as PDFObject))) { cat.delete(N('OpenAction')); notas.add('Se han retirado acciones automáticas'); }
  const nm = cat.lookup(N('Names')); if (nm instanceof PDFDict) { if (nm.get(N('JavaScript'))) { nm.delete(N('JavaScript')); notas.add('Se ha retirado código JavaScript'); } if (nm.get(N('EmbeddedFiles')) && nivel[0] !== '3') { nm.delete(N('EmbeddedFiles')); notas.add('Se han retirado archivos adjuntos'); } for (const k of ['AlternatePresentations', 'Renditions', 'XFAImages', 'XFAResources']) nm.delete(N(k)); }
  if (nivel[0] !== '3') cat.delete(N('AF'));
  const af = cat.lookup(N('AcroForm')); if (af instanceof PDFDict) { af.delete(N('XFA')); af.delete(N('NeedAppearances')); }
  const oc = cat.lookup(N('OCProperties')); if (oc instanceof PDFDict) { if (v1) { cat.delete(N('OCProperties')); notas.add('Se han fijado las capas opcionales'); } else { const cfg: unknown[] = [oc.lookup(N('D'))]; const cs = oc.lookup(N('Configs')); if (cs instanceof PDFArray) for (let i = 0; i < cs.size(); i++) cfg.push(cs.lookup(i)); cfg.forEach((x, i) => { if (x instanceof PDFDict) { x.delete(N('AS')); if (!x.get(N('Name'))) x.set(N('Name'), PDFHexString.fromText('Vista ' + (i + 1))); } }); } }

  avance?.(0.15, 'Incorporando fuentes');
  const objs = c.enumerateIndirectObjects(), sinArreglo = new Set<string>(); const programas = new Map<string, PDFRef>();
  for (const [ref, o] of objs) {
    const x = dicDe(o); if (!x) continue; const tipo = nombre(x.lookup(N('Type')) as PDFObject), sub = nombre(x.lookup(N('Subtype')) as PDFObject);
    if (tipo === 'Font' && sub !== 'Type3' && sub !== 'CIDFontType0' && sub !== 'CIDFontType2') { if (!(await fuenteLista(x, sub))) sinArreglo.add(ref.toString()); }
    if (tipo === 'FontDescriptor') { x.delete(N('CIDSet')); x.delete(N('CharSet')); }
    if (tipo === 'ExtGState' || x.get(N('TR')) || x.get(N('TR2'))) { for (const k of ['TR', 'HTP', 'HTO']) x.delete(N(k)); if (nombre(x.lookup(N('TR2')) as PDFObject) !== 'Default') x.delete(N('TR2')); }
    if (sub === 'Image') { x.delete(N('Alternates')); x.delete(N('OPI')); if (x.lookup(N('Interpolate')) === PDFBool.True) x.delete(N('Interpolate')); }
    if (sub === 'Form') { x.delete(N('OPI')); x.delete(N('PS')); if (nombre(x.lookup(N('Subtype2')) as PDFObject) === 'PS') x.delete(N('Subtype2')); }
    if (o instanceof PDFRawStream) { for (const k of ['F', 'FFilter', 'FDecodeParms']) x.delete(N(k)); if (filtros(x).some((f) => f === 'LZWDecode' || f === 'LZW')) try { const { datos, resto } = descomprime(o); if (!resto) { const n = c.flateStream(datos); for (const [k, v] of x.entries()) if (!['Filter', 'DecodeParms', 'Length'].includes(k.decodeText())) n.dict.set(k, v); c.assign(ref, n); } } catch { /* se deja */ } }
  }
  // CMYK sin perfil: se define uno por defecto en cada conjunto de recursos
  let cmyk: PDFRef | null = null; const usaCmyk = objs.some(([, o]) => { const x = dicDe(o); return !!x && [...x.entries()].some(([, v]) => v instanceof PDFName && v.decodeText() === 'DeviceCMYK'); }) || (await tieneOperadorK(d));
  if (usaCmyk) { const p = new Uint8Array(await (await fetch(RAIZ + 'vendor/pdfjs/iccs/CGATS001Compat-v2-micro.icc')).arrayBuffer()); cmyk = c.register(c.flateStream(p, { N: 4 })); notas.add('Se ha definido el perfil de color de la tinta CMYK'); }
  const pone = (r: unknown) => { if (!(r instanceof PDFDict) || !cmyk) return; let cs = r.lookup(N('ColorSpace')); if (!(cs instanceof PDFDict)) { cs = c.obj({}); r.set(N('ColorSpace'), cs as PDFDict); } if (!(cs as PDFDict).get(N('DefaultCMYK'))) (cs as PDFDict).set(N('DefaultCMYK'), c.obj([N('ICCBased'), cmyk])); };

  avance?.(0.4, 'Revisando páginas y anotaciones');
  const ps = d.getPages();
  ps.forEach((p, i) => {
    const res = p.node.Resources(); pone(res); p.node.delete(N('AA')); p.node.delete(N('PresSteps')); const vis = new Set<unknown>();
    const mira = (r: unknown, prof = 0) => { if (!(r instanceof PDFDict) || vis.has(r) || prof > 8) return; vis.add(r); const f = r.lookup(N('Font')); if (f instanceof PDFDict) for (const [, v] of f.entries()) if (v instanceof PDFRef && sinArreglo.has(v.toString())) malas.add(i); else if (v instanceof PDFDict && !v.lookup(N('FontDescriptor')) && nombre(v.lookup(N('Subtype')) as PDFObject) !== 'Type3' && nombre(v.lookup(N('Subtype')) as PDFObject) !== 'Type0') malas.add(i);
      const xo = r.lookup(N('XObject')); if (xo instanceof PDFDict) for (const [, v] of xo.entries()) { const s = c.lookup(v); if (s instanceof PDFStream) { if (v1 && (s.dict.get(N('SMask')) || nombre((s.dict.lookup(N('Group')) as PDFDict | undefined)?.lookup?.(N('S')) as PDFObject) === 'Transparency')) malas.add(i); if (v1 && filtros(s.dict).includes('JPXDecode')) malas.add(i); const r2 = s.dict.lookup(N('Resources')); pone(r2); mira(r2, prof + 1); } }
      if (v1) { const g = r.lookup(N('ExtGState')); if (g instanceof PDFDict) for (const [, v] of g.entries()) { const e = c.lookup(v); if (e instanceof PDFDict) { const bm = e.lookup(N('BM')), sm = e.lookup(N('SMask')); if ((bm && !/^(Normal|Compatible)$/.test(nombre(bm as PDFObject))) || (sm && nombre(sm as PDFObject) !== 'None') || num(e.lookup(N('ca')) as PDFObject, 1) < 1 || num(e.lookup(N('CA')) as PDFObject, 1) < 1) malas.add(i); } } } };
    mira(res); if (v1) { const g = p.node.lookup(N('Group')); if (g instanceof PDFDict) p.node.delete(N('Group')); }
    const an = p.node.Annots(); if (!an) return;
    for (let k = an.size() - 1; k >= 0; k--) {
      const a = an.lookup(k); if (!(a instanceof PDFDict)) { an.remove(k); continue; } const s = nombre(a.lookup(N('Subtype')) as PDFObject);
      const vetadas = ['Sound', 'Movie', 'Screen', '3D', 'RichMedia', 'TrapNet', ...(nivel[0] !== '3' ? ['FileAttachment'] : [])]; if (vetadas.includes(s)) { an.remove(k); notas.add('Se han retirado elementos multimedia o adjuntos'); continue; }
      const ac = a.lookup(N('A')); if (ac instanceof PDFDict && !['GoTo', 'GoToR', 'GoToE', 'Thread', 'URI', 'SubmitForm', 'Named'].includes(nombre(ac.lookup(N('S')) as PDFObject))) { a.delete(N('A')); notas.add('Se han retirado acciones no permitidas'); } a.delete(N('AA')); if (s === 'Widget') a.delete(N('A'));
      let F = num(a.lookup(N('F')) as PDFObject); F = (F | 4) & ~(1 | 2 | 32 | 256); if (s === 'Text') F |= 24; a.set(N('F'), PDFNumber.of(F)); if (v1) { a.delete(N('CA')); }
      const ap = a.lookup(N('AP')); if (ap instanceof PDFDict) { ap.delete(N('D')); ap.delete(N('R')); if (s !== 'Widget' && !(ap.lookup(N('N')) instanceof PDFStream)) a.delete(N('AP')); }
      const r = a.lookup(N('Rect')); const nula = r instanceof PDFArray && r.size() === 4 && num(r.lookup(0) as PDFObject) === num(r.lookup(2) as PDFObject) && num(r.lookup(1) as PDFObject) === num(r.lookup(3) as PDFObject);
      if (!a.lookup(N('AP')) && s !== 'Popup' && s !== 'Link' && !nula) { if (s === 'Widget') { const cj = r instanceof PDFArray ? r.asArray().map((x) => num(x)) : [0, 0, 1, 1]; a.set(N('AP'), c.obj({ N: c.register(c.flateStream('', { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, Math.abs(cj[2] - cj[0]), Math.abs(cj[3] - cj[1])] })) })); } else { an.remove(k); notas.add('Se han retirado anotaciones sin apariencia'); } }
    }
  });
  // Páginas que no se pueden arreglar: imagen fiel más texto invisible
  const ras = [...malas].sort((a, z) => a - z);
  if (ras.length) { const fiel = await DocPdfium.abrir(b); try { for (let i = 0; i < ras.length; i++) { avance?.(0.45 + 0.4 * (i / ras.length), `Fijando la página ${ras[i] + 1}`); await fijar(d, ps[ras[i]], fiel, ras[i]); } } finally { fiel.cerrar(); } notas.add(`Se ${ras.length === 1 ? 'ha fijado 1 página' : `han fijado ${ras.length} páginas`} como imagen con texto buscable`); }
  avance?.(0.88, 'Añadiendo perfil de color y metadatos');
  cat.delete(N('Metadata')); cat.delete(N('OutputIntents'));
  for (const [r, o] of c.enumerateIndirectObjects()) { const x = dicDe(o); if (x && r !== c.trailerInfo.Root) { x.delete(N('Metadata')); x.delete(N('PieceInfo')); } }
  const titulo = d.getTitle() || 'Documento'; d.setTitle(titulo); const ah = new Date(); d.setProducer('Plego'); if (!d.getCreator()) d.setCreator('Plego'); if (!d.getCreationDate()) d.setCreationDate(ah); d.setModificationDate(ah);
  const inf = c.lookup(c.trailerInfo.Info) as PDFDict | undefined; if (inf instanceof PDFDict) for (const [k, v] of inf.entries()) if (!['Title', 'Author', 'Subject', 'Keywords', 'Creator', 'Producer', 'CreationDate', 'ModDate'].includes(k.decodeText()) || !(c.lookup(v) instanceof PDFString || c.lookup(v) instanceof PDFHexString)) inf.delete(k);
  if (!cat.lookup(N('Lang'))) cat.set(N('Lang'), PDFString.of(LENG)); const mi = cat.lookup(N('MarkInfo')); if (mi instanceof PDFDict) mi.delete(N('Suspects'));
  (d as any).convertToPDFA({ conformance: nivel }); let out: Uint8Array = await guardar(d, !v1);
  if (v1) out = await qpdfUno(['e.pdf', '--object-streams=disable', '--newline-before-endstream', '--force-version=1.4'], { 'e.pdf': out }).catch(() => out);
  if (!notas.size) notas.add('El documento ya cumplía casi todo: solo faltaban los metadatos y el perfil de color');
  return { bytes: out, notas: [...notas], rasterizadas: ras.map((x) => x + 1) };

  async function fuenteLista(f: PDFDict, sub: string): Promise<boolean> {
    const incorporada = (x: PDFDict | undefined) => { const fd = x?.lookup(N('FontDescriptor')); return fd instanceof PDFDict && ['FontFile', 'FontFile2', 'FontFile3'].some((k) => fd.lookup(N(k)) instanceof PDFStream); };
    if (sub === 'Type0') { const h = f.lookup(N('DescendantFonts')), x = h instanceof PDFArray ? (h.lookup(0) as PDFDict) : undefined; if (!incorporada(x)) return false; if (nombre(x!.lookup(N('Subtype')) as PDFObject) === 'CIDFontType2' && !x!.get(N('CIDToGIDMap'))) x!.set(N('CIDToGIDMap'), N('Identity')); return true; }
    if (incorporada(f)) return true;
    const bn = nombre(f.lookup(N('BaseFont')) as PDFObject).replace(/^[A-Z]{6}\+/, ''), fd = f.lookup(N('FontDescriptor')), fl = fd instanceof PDFDict ? num(fd.lookup(N('Flags')) as PDFObject) : 0;
    if (/symbol|dingbat|wingding|webding/i.test(bn) || (fl & 4 && !(fl & 32) && !/arial|helv|times|cour/i.test(bn))) return false;
    const neg = /bold|black|heavy|semib/i.test(bn) || !!(fl & (1 << 18)), cur = /ital|obli/i.test(bn) || !!(fl & 64), fam = familia(bn, fl), k = `${fam}${+neg}${+cur}`, ttf = await bytesFuente(fam, neg, cur), fk: any = fontkit.create(ttf as any);
    // Codificación: base WinAnsi más las diferencias que traiga el documento
    const enc = f.lookup(N('Encoding')), dif: Record<number, string> = {}; let baseEnc = 'WinAnsiEncoding';
    if (enc instanceof PDFName && enc.decodeText() === 'MacRomanEncoding') baseEnc = 'MacRomanEncoding'; else if (enc instanceof PDFDict) { const be = nombre(enc.lookup(N('BaseEncoding')) as PDFObject); if (be === 'MacRomanEncoding') baseEnc = be; const df = enc.lookup(N('Differences')); if (df instanceof PDFArray) { let q = 0; for (let i = 0; i < df.size(); i++) { const o = df.lookup(i); if (o instanceof PDFNumber) q = o.asNumber(); else if (o instanceof PDFName) dif[q++] = o.decodeText(); } } } else if (!enc) { dif[39] = 'quoteright'; dif[96] = 'quoteleft'; }
    if (baseEnc === 'MacRomanEncoding') return false; const AGL = await glifos();
    const anchos: number[] = []; for (let q = 32; q < 256; q++) { const cp = dif[q] ? AGL(dif[q]) : W1252[q]; let g = null; try { g = cp ? fk.glyphForCodePoint(cp) : null; } catch { g = null; } anchos.push(g && g.id ? Math.round((g.advanceWidth * 1000) / fk.unitsPerEm) : 0); }
    const viejos = f.lookup(N('Widths')), fc = num(f.lookup(N('FirstChar')) as PDFObject); if (viejos instanceof PDFArray) { let malos = 0, tot = 0; for (let i = 0; i < viejos.size(); i++) { const w = num(viejos.lookup(i) as PDFObject), q = fc + i; if (w && q >= 32 && anchos[q - 32]) { tot++; if (Math.abs(w - anchos[q - 32]) > 12) malos++; } } if (tot && malos / tot > 0.15) return false; }
    let prog = programas.get(k); if (!prog) { prog = c.register(c.flateStream(ttf, { Length1: ttf.length })); programas.set(k, prog); }
    const e = 1000 / fk.unitsPerEm, ps2 = (fk.postscriptName || fam).replace(/\s/g, ''), nfd = c.register(c.obj({ Type: 'FontDescriptor', FontName: ps2, Flags: 32 | (cur ? 64 : 0) | (fam === 'mono' ? 1 : 0) | (['serif', 'caladea'].includes(fam) ? 2 : 0), FontBBox: [fk.bbox.minX * e, fk.bbox.minY * e, fk.bbox.maxX * e, fk.bbox.maxY * e].map(Math.round), ItalicAngle: Math.round(fk.italicAngle || 0), Ascent: Math.round(fk.ascent * e), Descent: Math.round(fk.descent * e), CapHeight: Math.round((fk.capHeight || 716) * e), StemV: neg ? 140 : 80, FontFile2: prog }));
    f.set(N('Subtype'), N('TrueType')); f.set(N('BaseFont'), N(ps2)); f.set(N('FirstChar'), PDFNumber.of(32)); f.set(N('LastChar'), PDFNumber.of(255)); f.set(N('Widths'), c.obj(anchos)); f.set(N('FontDescriptor'), nfd);
    if (Object.keys(dif).length) { const arr = c.obj([]) as PDFArray; for (const [q, g] of Object.entries(dif)) { arr.push(PDFNumber.of(+q)); arr.push(N(g)); } const de = c.obj({ Type: 'Encoding', BaseEncoding: 'WinAnsiEncoding' }) as PDFDict; de.set(N('Differences'), arr); f.set(N('Encoding'), de); } else f.set(N('Encoding'), N('WinAnsiEncoding'));
    notas.add('Se han incorporado las fuentes que faltaban'); return true;
  }
}
async function tieneOperadorK(d: PDFDocument) { for (const [, o] of d.context.enumerateIndirectObjects()) if (o instanceof PDFRawStream && !o.dict.get(N('Subtype')) && !o.dict.get(N('FunctionType')) && !o.dict.get(N('Length1')) && o.contents.length < 3e6) try { const { datos, resto } = descomprime(o); if (!resto && /(?:^|\s)(?:[\d.]+\s+){4}[kK]\s/.test(new TextDecoder('latin1').decode(datos.subarray(0, 400000)))) return true; } catch { /* no es contenido */ } return false; }
/** Sustituye el contenido de la página por su imagen y le añade el texto en una capa invisible. */
export async function fijar(d: PDFDocument, p: PDFPage, fiel: DocPdfium, i: number, ppp = 200) {
  const im = fiel.pintar(i, ppp / 72), l = lienzo(im.width, im.height); l.getContext('2d')!.putImageData(im, 0, 0); const j = await d.embedJpg(await aJpeg(l, 0.9)), { ancho, alto } = fiel.medida(i), letras = fiel.letras(i);
  p.node.set(N('MediaBox'), d.context.obj([0, 0, ancho, alto])); for (const k of ['CropBox', 'Rotate', 'TrimBox', 'BleedBox', 'ArtBox', 'Annots', 'Contents', 'Group']) p.node.delete(N(k)); p.node.set(N('Rotate'), PDFNumber.of(0)); p.node.set(N('Resources'), d.context.obj({})); p.node.set(N('Contents'), d.context.obj([]));
  (p as any).contentStream = undefined; (p as any).contentStreamRef = undefined; p.drawImage(j, { x: 0, y: 0, width: ancho, height: alto }); ponerCapa(d, p, palabrasDe(letras));
}
export function palabrasDe(ls: { c: string; x0: number; y0: number; x1: number; y1: number }[]): Palabra[] {
  const out: Palabra[] = []; let a: Palabra | null = null;
  for (const l of ls) { if (/\s/.test(l.c)) { a = null; continue; } if (a && l.x0 - (a.x + a.w) < a.h * 0.35 && l.x0 >= a.x + a.w - a.h && Math.abs(l.y1 - (a.y + a.h)) < a.h * 0.6) { const x1 = Math.max(a.x + a.w, l.x1), y0 = Math.min(a.y, l.y0), y1 = Math.max(a.y + a.h, l.y1); a.texto += l.c; a.w = x1 - a.x; a.y = y0; a.h = y1 - y0; } else out.push((a = { texto: l.c, x: l.x0, y: l.y0, w: Math.max(0.5, l.x1 - l.x0), h: Math.max(1, l.y1 - l.y0) })); }
  for (let i = 0; i + 1 < out.length; i++) { const p = out[i], q = out[i + 1], h = q.x - (p.x + p.w); if (h >= 0 && h < p.h * 3 && Math.abs(p.y + p.h - q.y - q.h) < p.h) p.sigue = h; } return out;
}
let agl: ((n: string) => number) | null = null;
async function glifos() { if (agl) return agl; const extra: Record<string, number> = { space: 32, quoteright: 0x2019, quoteleft: 0x2018, quotesingle: 39, quotedblleft: 0x201c, quotedblright: 0x201d, bullet: 0x2022, endash: 0x2013, emdash: 0x2014, ellipsis: 0x2026, Euro: 0x20ac, fi: 0xfb01, fl: 0xfb02, minus: 0x2212, trademark: 0x2122, nbspace: 160 }; const base = 'space exclam quotedbl numbersign dollar percent ampersand quotesingle parenleft parenright asterisk plus comma hyphen period slash zero one two three four five six seven eight nine colon semicolon less equal greater question at A B C D E F G H I J K L M N O P Q R S T U V W X Y Z bracketleft backslash bracketright asciicircum underscore grave a b c d e f g h i j k l m n o p q r s t u v w x y z braceleft bar braceright asciitilde'.split(' '), alto = 'exclamdown cent sterling currency yen brokenbar section dieresis copyright ordfeminine guillemotleft logicalnot softhyphen registered macron degree plusminus twosuperior threesuperior acute mu paragraph periodcentered cedilla onesuperior ordmasculine guillemotright onequarter onehalf threequarters questiondown Agrave Aacute Acircumflex Atilde Adieresis Aring AE Ccedilla Egrave Eacute Ecircumflex Edieresis Igrave Iacute Icircumflex Idieresis Eth Ntilde Ograve Oacute Ocircumflex Otilde Odieresis multiply Oslash Ugrave Uacute Ucircumflex Udieresis Yacute Thorn germandbls agrave aacute acircumflex atilde adieresis aring ae ccedilla egrave eacute ecircumflex edieresis igrave iacute icircumflex idieresis eth ntilde ograve oacute ocircumflex otilde odieresis divide oslash ugrave uacute ucircumflex udieresis yacute thorn ydieresis'.split(' '); const m = new Map<string, number>(Object.entries(extra)); base.forEach((n, i) => m.set(n, 32 + i)); alto.forEach((n, i) => m.set(n, 161 + i)); return (agl = (n) => m.get(n) ?? (/^uni[0-9A-F]{4}$/.test(n) ? parseInt(n.slice(3), 16) : 0)); }
