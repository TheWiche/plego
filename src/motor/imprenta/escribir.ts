// Escribe en PDF las órdenes de impresión: texto seleccionable con sus letras incrustadas, vectores, fotos y enlaces.
import { PDFDocument, PDFHexString, PDFName, PDFString, type PDFFont, type PDFImage, type PDFRef } from '@cantoo/pdf-lib';
import { N, fuente, guardar, type Familia } from '../base';
import { fuenteInvisible } from '../capa';
import { escribirMarcadores, type Marcador } from '../marcadores';
import type { Impresion, Op } from './tipos';
import { LENG } from '../../nucleo/idioma';

const f3 = (v: number) => { const r = Math.round(v * 1000) / 1000; return Number.isFinite(r) ? String(r) : '0'; }, K = 0.5522847;
const rgb = (h: string) => { const v = parseInt(h.slice(1), 16); return `${f3((v >> 16) / 255)} ${f3(((v >> 8) & 255) / 255)} ${f3((v & 255) / 255)}`; };
function camino(x: number, y: number, w: number, h: number, r?: number[]) {
  if (!r?.some((v) => v > 0.05)) return `${f3(x)} ${f3(y)} ${f3(w)} ${f3(h)} re`; const [a, b, c, d] = r, X = x + w, Y = y + h, p = (...v: number[]) => v.map(f3).join(' ');
  return `${p(x + a, y)} m ${p(X - b, y)} l ${p(X - b + b * K, y, X, y + b - b * K, X, y + b)} c ${p(X, Y - c)} l ${p(X, Y - c + c * K, X - c + c * K, Y, X - c, Y)} c ${p(x + d, Y)} l ${p(x + d - d * K, Y, x, Y - d + d * K, x, Y - d)} c ${p(x, y + a)} l ${p(x, y + a - a * K, x + a - a * K, y, x + a, y)} c h`;
}
/** Trazado en proporciones 0..1 (M L H V C Q Z absolutos) llevado a su caja. */
function trazo(d: string, x: number, y: number, w: number, h: number) {
  let o = '', cx = 0, cy = 0; for (const m of d.matchAll(/([MLHVCQZ])([^MLHVCQZ]*)/gi)) { const c = m[1].toUpperCase(), v = (m[2].match(/-?(?:\d*\.\d+|\d+)(?:e-?\d+)?/gi) ?? []).map(Number), P = (a: number, b: number) => `${f3(x + a * w)} ${f3(y + b * h)}`; let i = 0; if (c === 'Z') { o += 'h '; continue; }
    do { if (c === 'M' || c === 'L') { o += `${P(v[i], v[i + 1])} ${c === 'M' && !i ? 'm' : 'l'} `; cx = v[i++]; cy = v[i++]; } else if (c === 'H') { cx = v[i++]; o += `${P(cx, cy)} l `; } else if (c === 'V') { cy = v[i++]; o += `${P(cx, cy)} l `; } else if (c === 'C') { o += `${P(v[i], v[i + 1])} ${P(v[i + 2], v[i + 3])} ${P(v[i + 4], v[i + 5])} c `; cx = v[i + 4]; cy = v[i + 5]; i += 6; } else { const [a, b, e, g] = v.slice(i); o += `${P(cx + (2 / 3) * (a - cx), cy + (2 / 3) * (b - cy))} ${P(e + (2 / 3) * (a - e), g + (2 / 3) * (b - g))} ${P(e, g)} c `; cx = e; cy = g; i += 4; } } while (i < v.length); } return o;
}
class Letra { m = new Map<string, { h: string; a: number }>(); hay: Set<number>; clave = ''; constructor(public f: PDFFont) { this.hay = new Set(f.getCharacterSet()); } de(c: string) { let g = this.m.get(c); if (!g) { g = { h: this.f.encodeText(c).asString(), a: this.f.widthOfTextAtSize(c, 1000) }; this.m.set(c, g); } return g; } sabe(s: string) { for (const c of s) if (!this.hay.has(c.codePointAt(0)!)) return false; return !/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/.test(s); } }

export async function imprimir(I: Impresion, avance: (f: number, t?: string) => void = () => {}): Promise<Uint8Array> {
  const d = await PDFDocument.create(), c = d.context, letras = new Map<string, Letra>(), fotos: (PDFImage | null | undefined)[] = [], gs = new Map<string, PDFRef>(), ps = I.hojas.map((h) => d.addPage([h.ancho * h.esc, h.alto * h.esc])); d.setProducer('Plego'); d.setCreator('Plego'); if (I.titulo) d.setTitle(I.titulo, { showInWindowTitleBar: true }); d.setLanguage(I.idioma ?? LENG);
  const letra = async (f: Familia, b: boolean, i: boolean) => { const k = `${f}${+b}${+i}`; let l = letras.get(k); if (!l) { l = new Letra(await fuente(d, f, b, i, true)); l.clave = 'F' + letras.size; letras.set(k, l); } return l; };
  const invisible = () => fuenteInvisible(d), pinta: Record<string, Promise<PDFImage>> = {};
  for (let q = 0; q < I.hojas.length; q++) {
    if (q % 5 === 0) avance(q / I.hojas.length, I.hojas.length > 1 ? `Página ${q + 1} de ${I.hojas.length}` : undefined); const h = I.hojas[q], P = ps[q], s: string[] = [`q ${f3(h.esc)} 0 0 ${f3(-h.esc)} 0 ${f3(h.alto * h.esc)} cm`], FN: Record<string, PDFRef> = {}, XO: Record<string, PDFRef> = {}, GS: Record<string, PDFRef> = {}, an: PDFRef[] = [];
    const alfa = (a: number) => { const v = Math.round(Math.min(1, Math.max(0, a)) * 100), k = 'G' + v; if (v >= 100) return ''; let r = gs.get(k); if (!r) { r = c.register(c.obj({ Type: 'ExtGState', ca: v / 100, CA: v / 100 })); gs.set(k, r); } GS[k] = r; return `/${k} gs `; }, con = (a: number, t: string) => { const g = alfa(a); s.push(g ? `q ${g}${t} Q` : t); };
    const imagen = (im: PDFImage, x: number, y: number, w: number, hh: number, a: number) => { const k = 'I' + im.ref.objectNumber; XO[k] = im.ref; s.push(`q ${alfa(a)}${f3(w)} 0 0 ${f3(-hh)} ${f3(x)} ${f3(y + hh)} cm /${k} Do Q`); };
    for (const o of h.ops) switch (o.k) {
      case 'caja': con(o.a, `${rgb(o.c)} rg ${camino(o.x, o.y, o.w, o.h, o.r)} f`); break;
      case 'marco': con(o.a, `${o.d ? `q [${o.d.map(f3).join(' ')}] 0 d ${o.d[0] < 0.1 ? '1 J ' : ''}` : ''}${rgb(o.c)} RG ${f3(o.g)} w ${camino(o.x, o.y, o.w, o.h, o.r)} S${o.d ? ' Q' : ''}`); break;
      case 'raya': con(o.a, `${o.d ? `q [${o.d.map(f3).join(' ')}] 0 d ${o.d[0] < 0.1 ? '1 J ' : ''}` : ''}${rgb(o.c)} RG ${f3(o.g)} w ${f3(o.x)} ${f3(o.y)} m ${f3(o.x2)} ${f3(o.y2)} l S${o.d ? ' Q' : ''}`); break;
      case 'poli': { const t = trazo(o.d, o.x, o.y, o.w, o.h); if (o.c) con(o.a, `${rgb(o.c)} rg ${t}f${o.nz ? '' : '*'}`); if (o.bc && o.g) con(o.ba ?? 1, `${o.t ? `q [${o.t.map(f3).join(' ')}] 0 d ` : ''}${rgb(o.bc)} RG ${f3(o.g)} w 1 j ${t}S${o.t ? ' Q' : ''}`); break; }
      case 'mete': s.push(o.p ? `q ${trazo(o.p, o.x, o.y, o.w, o.h)}W${o.nz ? '' : '*'} n` : `q ${camino(o.x, o.y, o.w, o.h, o.r)} W n`); break;
      case 'gira': { const a = (o.g * Math.PI) / 180, C = Math.cos(a), S = Math.sin(a), sx = o.sx ?? 1, sy = o.sy ?? 1; s.push(`q ${[C * sx, S * sx, -S * sy, C * sy, o.x - C * sx * o.x + S * sy * o.y, o.y - S * sx * o.x - C * sy * o.y].map((v) => (Math.abs(v) < 1e-6 ? '0' : v.toFixed(5))).join(' ')} cm`); break; }
      case 'saca': s.push('Q'); break;
      case 'foto': { let im = fotos[o.n]; if (im === undefined) { const b = I.fotos[o.n]; im = b ? await (b[0] === 0xff ? d.embedJpg(b) : d.embedPng(b)).catch(() => null) : null; fotos[o.n] = im; } if (im) imagen(im, o.x, o.y, o.w, o.h, o.a); break; }
      case 'url': { const E = h.esc, H = h.alto * E, R = [o.x * E, H - (o.y + o.h) * E, (o.x + o.w) * E, H - o.y * E]; let A: Record<string, any> | null = null; if (o.u.startsWith('#')) { const t = I.anclas?.[decodeURIComponent(o.u.slice(1))]; if (t && ps[t[0]]) A = { Dest: [ps[t[0]].ref, 'XYZ', null, (I.hojas[t[0]].alto - t[1]) * I.hojas[t[0]].esc + 6, null] }; } else A = { A: c.obj({ S: 'URI', URI: PDFString.of(encodeURI(decodeURI2(o.u))) }) }; if (A) an.push(c.register(c.obj({ Type: 'Annot', Subtype: 'Link', Rect: R, Border: [0, 0, 0], F: 4, ...A }))); break; }
      case 'texto': {
        const L = await letra(o.f, o.b, o.i), sp = L.de(' ').a, sep = o.sep ?? 0, T = o.tam / 1000; let arr: string[] = [], x0 = 0, x = 0, esc = 100; const dir = o.v ?? 0;
        const Tm = (X: number) => (dir > 0 ? `0 1 1 0 ${f3(o.y)} ${f3(X)} Tm` : dir < 0 ? `0 -1 -1 0 ${f3(o.y)} ${f3(X)} Tm` : `1 0 0 -1 ${f3(X)} ${f3(o.y)} Tm`), signo = dir < 0 ? -1 : 1;
        const suelta = () => { if (!arr.length) return; FN[L.clave] = L.f.ref; con(o.a, `BT ${rgb(o.c)} rg /${L.clave} ${f3(o.tam)} Tf ${sep ? f3(sep) + ' Tc ' : ''}${esc !== 100 ? f3(esc) + ' Tz ' : ''}${Tm(x0)} [${arr.join('')}] TJ${sep ? ' 0 Tc' : ''}${esc !== 100 ? ' 100 Tz' : ''} ET`); arr = []; };
        for (let i = 0; i < o.t.length; i++) {
          let [X, tx, w] = o.t[i]; tx = tx.normalize('NFC'); if (!L.sabe(tx)) { suelta(); let j = i, fin = X + signo * w, junto = tx;  while (j + 1 < o.t.length && !L.sabe(o.t[j + 1][1].normalize('NFC')) && !dir) { j++; junto += ' ' + o.t[j][1].normalize('NFC'); const [xj, , wj] = o.t[j]; fin = Math.max(fin, xj + wj); X = Math.min(X, xj); } i = j; w = Math.abs(fin - X); if (w < 0.2 || dir) continue; const k = [junto, o.f, +o.b, +o.i, o.c, f3(o.tam), f3(w)].join('|'); try { const im = await (pinta[k] ??= aFoto(junto, o, w).then((b) => d.embedPng(b))); imagen(im, X - o.tam * 0.1, o.y - o.tam * 1.05, w + o.tam * 0.2, o.tam * 1.45, o.a); FN.FI = invisible(); s.push(`BT 3 Tr /FI ${f3(o.tam)} Tf ${f3((200 * w) / Math.max(0.01, junto.length * o.tam))} Tz 1 0 0 -1 ${f3(X)} ${f3(o.y)} Tm <${hex16(junto)}> Tj 0 Tr 100 Tz ET`); } catch { /* sin lienzo no hay letra de repuesto */ } continue; }
          let nat = 0, hx = ''; for (const ch of tx) { const g = L.de(ch); nat += g.a * T + sep; hx += g.h; } const q2 = w > 0 && nat > 0 ? ((w - sep * 0) / nat) * 100 : 100, e = Math.abs(q2 - 100) > 3.5 && Math.abs(w - nat) > 0.6 ? Math.round(Math.min(160, Math.max(60, q2)) * 10) / 10 : 100;
          if (arr.length && (e !== esc || esc !== 100)) suelta(); if (!arr.length) { x0 = X; x = X; esc = e; } const salto = ((X - x) * signo) / T; if (Math.abs(salto) > 0.5) arr.push(f3(-salto)); const ult = i === o.t.length - 1; arr.push(`<${hx}${ult ? '' : L.de(' ').h}>`); x = X + signo * (nat + (ult ? 0 : sp * T + sep));
        } suelta(); break;
      }
    }
    s.push('Q'); const cont = c.register(c.flateStream(s.join('\n'))); P.node.set(N('Contents'), cont); const R: Record<string, any> = {}; if (Object.keys(FN).length) R.Font = FN; if (Object.keys(XO).length) R.XObject = XO; if (Object.keys(GS).length) R.ExtGState = GS; P.node.set(N('Resources'), c.obj(R)); if (an.length) P.node.set(N('Annots'), c.obj(an));
  }
  if (I.marcas?.length) { const raiz: Marcador[] = [], pila: { n: number; h: Marcador[] }[] = [{ n: 0, h: raiz }]; for (const m of I.marcas) { while (pila.length > 1 && pila.at(-1)!.n >= m.n) pila.pop(); const k: Marcador = { titulo: m.t, pagina: m.hoja, hijos: [] }; pila.at(-1)!.h.push(k); pila.push({ n: m.n, h: k.hijos }); } escribirMarcadores(d, raiz); }
  avance(0.98); return guardar(d);
}
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;
const decodeURI2 = (u: string) => { try { return decodeURI(u); } catch { return u; } };
const hex16 = (t: string) => { let s = ''; for (let i = 0; i < t.length; i++) s += t.charCodeAt(i).toString(16).padStart(4, '0'); return s; };
/** Escrituras que las tipografías propias no cubren (chino, árabe, emojis): el navegador las dibuja a mucha resolución. */
async function aFoto(t: string, o: Extract<Op, { k: 'texto' }>, w: number): Promise<Uint8Array> {
  const Z = Math.min(5, 6000 / Math.max(1, w), Math.max(3, 60 / o.tam)), l = new OffscreenCanvas(Math.max(1, Math.ceil((w + o.tam * 0.2) * Z)), Math.max(1, Math.ceil(o.tam * 1.45 * Z))), x = l.getContext('2d')!, g = o.f === 'mono' ? 'monospace' : o.f === 'serif' || o.f === 'caladea' ? 'serif' : 'sans-serif'; x.font = `${o.i ? 'italic ' : ''}${o.b ? 700 : 400} ${o.tam * Z}px ${g}`; x.fillStyle = o.c; if (RTL.test(t)) { x.direction = 'rtl'; x.textAlign = 'left'; } const m = x.measureText(t).width; x.translate(o.tam * 0.1 * Z, o.tam * 1.05 * Z); if (m > 0) x.scale((w * Z) / m, 1); x.fillText(t, 0, 0); return new Uint8Array(await (await l.convertToBlob({ type: 'image/png' })).arrayBuffer());
}
export { PDFHexString, PDFName };
