// Lee una página con pdf.js y la reduce a palabras con estilo, líneas, rellenos, trazados e imágenes.
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import { pdfjs, V, absoluto } from '../../nucleo/pdfjs';
import { colorHex } from '../../nucleo/util';

export type M6 = [number, number, number, number, number, number];
const por = (m: M6, n: number[]): M6 => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const pt = (m: M6, x: number, y: number): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

export interface Tipo { nombre: string; familia: string; negrita: boolean; cursiva: boolean; mono: boolean; serif: boolean; /** Anchura real frente a la tipografía que la sustituye, en % */ ancho?: number }
export interface Palabra { t: string; x0: number; x1: number; y0: number; y1: number; base: number; tam: number; tipo: Tipo; color: string; giro: number; esp: boolean; fondo?: string; url?: string; sub?: boolean; tach?: boolean; pos?: 'sup' | 'inf'; et?: string; oculto?: boolean; o: number; /** Aire añadido entre letras, en puntos */ sep?: number; aire?: number[]; blanco?: boolean; p0?: [number, number]; p1?: [number, number] }
export interface Regla { h: boolean; x0: number; y0: number; x1: number; y1: number; color: string; grosor: number; virtual?: boolean; usada?: boolean }
export interface Relleno { x0: number; y0: number; x1: number; y1: number; color: string; usado?: boolean; z: number; redondo?: boolean; /** Radio de las esquinas */ radio?: number; borde?: { color: string; grosor: number } }
export interface Trazado { ops: number[]; relleno: string | null; borde: string | null; grosor: number; alfa: number; x0: number; y0: number; x1: number; y1: number; z: number; simple: boolean }
export interface Imagen { x0: number; y0: number; x1: number; y1: number; px: number; py: number; id: string; z: number; m: M6; alfa: number; lienzo: () => Promise<HTMLCanvasElement | null>; raster?: boolean }
const ESCRITURAS = ['Latin', 'Greek', 'Cyrillic', 'Arabic', 'Hebrew', 'Devanagari', 'Bengali', 'Gurmukhi', 'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Thai', 'Myanmar', 'Georgian', 'Ethiopic', 'Hangul', 'Han', 'Armenian', 'Khmer', 'Sinhala', 'Tibetan', 'Oriya', 'Gujarati'].map((n) => new RegExp(`\\p{Script=${n}}`, 'u'));
export interface PaginaLeida { casillas: { x0: number; y0: number; x1: number; y1: number }[]; puntos: { x0: number; y0: number; x1: number; y1: number; color: string; hueco: boolean }[]; n: number; ancho: number; alto: number; palabras: Palabra[]; reglas: Regla[]; rellenos: Relleno[]; trazados: Trazado[]; imagenes: Imagen[]; dificil: { x0: number; y0: number; x1: number; y1: number }[]; escaneada: boolean; capa: boolean; ilegible: boolean; /** Hay capas translúcidas sobre lo demás */ velada?: boolean; proxy: PDFPageProxy }

/** Abre el documento con los datos de tipografía que necesita el análisis. */
export async function abrirAnalisis(b: Blob): Promise<PDFDocumentProxy> {
  const l = await pdfjs();
  return l.getDocument({ data: new Uint8Array(await b.arrayBuffer()), fontExtraProperties: true, cMapUrl: absoluto(V + 'pdfjs/cmaps/'), cMapPacked: true, standardFontDataUrl: absoluto(V + 'pdfjs/standard_fonts/'), wasmUrl: absoluto(V + 'pdfjs/wasm/'), iccUrl: absoluto(V + 'pdfjs/iccs/'), verbosity: 0 }).promise;
}

const CONOCIDAS: [RegExp, string][] = [
  [/^arial\s*narrow/i, 'Arial Narrow'], [/^(arial|helvetica|liberationsans|nimbussan|arimo|freesans|cmss|sfss|lmsans)/i, 'Arial'], [/^(timesnewroman|times|liberationserif|nimbusrom|tinos|freeserif|stix|texgyretermes)/i, 'Times New Roman'], [/^(couriernew|courier|liberationmono|cousine|nimbusmon|cmtt|sftt|lmmono)/i, 'Courier New'], [/^(cm(r|bx|ti|sl|b|csc|mi|sy|u)|sf(r|bx|ti|rm|sl|cc)|ec(rm|bx|ti)|lmroman)\d/i, 'Cambria'],
  [/^(calibri|carlito)/i, 'Calibri'], [/^(cambria|caladea)/i, 'Cambria'], [/^georgia/i, 'Georgia'], [/^verdana/i, 'Verdana'], [/^tahoma/i, 'Tahoma'], [/^trebuchet/i, 'Trebuchet MS'], [/^garamond|ebgaramond/i, 'Garamond'], [/^segoeui/i, 'Segoe UI'], [/^consolas/i, 'Consolas'], [/^aptos/i, 'Aptos'], [/^century\s*gothic/i, 'Century Gothic'], [/^(symbol|opensymbol|wingdings|zapfdingbats)/i, 'Arial'],
];
export function tipoDeFuente(f: any, id: string): Tipo {
  const crudo = String(f?.name || f?.loadedName || id).replace(/^[A-Z]{6}\+/, ''), bajo = crudo.replace(/[\s_]/g, '');
  const negrita = !!(f?.bold || f?.black) || /bold|black|heavy|semibold|demi|-bd|-medi(ital|obli)?\b|^cmbx|^sfbx|^ecbx|^cmssbx/i.test(crudo), cursiva = !!f?.italic || /ital|obliq|^cmti|^cmsl|^sfti|^ecti|-it\b/i.test(crudo), mono = !!f?.isMonospace || /mono|courier|consol/i.test(crudo), serif = !!f?.isSerifFont;
  let familia = CONOCIDAS.find(([r]) => r.test(bajo))?.[1] ?? '';
  if (!familia) { const b = crudo.split(/[-,]/)[0].replace(/(PS)?MT$/, '').replace(/(Bold|Italic|Oblique|Regular|Medium|Light|SemiBold|Black|Book|Roman)+$/i, '').replace(/([a-z])([A-Z])/g, '$1 $2').trim(); familia = /^(g_d|CMR|CMB|SFR|F\d|TT\d|T3|Type3)/i.test(b) || b.length < 3 ? (mono ? 'Courier New' : serif || /^(CM|SF)/.test(b) ? 'Times New Roman' : 'Arial') : b; }
  return { nombre: crudo, familia, negrita, cursiva, mono, serif };
}
const PUA: Record<string, string> = { '\uf0b7': '•', '\uf0a7': '▪', '\uf0d8': '➢', '\uf0fc': '✓', '\uf076': '❖', '\uf0a8': '☐', '\uf06f': '☐', '\uf0fe': '☒', '\uf0e0': '→', '\uf02d': '-', '\uf020': ' ', '\uf0a0': ' ' };
const LIGA: Record<string, string> = { '\ufb00': 'ff', '\ufb01': 'fi', '\ufb02': 'fl', '\ufb03': 'ffi', '\ufb04': 'ffl', '\ufb05': 'st', '\ufb06': 'st' }, ACENTO: Record<string, string> = { '´': '\u0301', '`': '\u0300', '¨': '\u0308', '^': '\u0302', 'ˆ': '\u0302', '~': '\u0303', '˜': '\u0303', '¸': '\u0327', '˚': '\u030a', 'ˇ': '\u030c' };
const limpio = (s: string) => s.replace(/[\ufb00-\ufb06]/g, (c) => LIGA[c]).replace(/[\uf000-\uf8ff]/g, (c) => PUA[c] ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u200b\ufeff\ufffe\uffff\ufffd]/g, '').replace(/\u00ad/g, '-');

export async function leerPagina(doc: PDFDocumentProxy, n: number): Promise<PaginaLeida> {
  const L = await pdfjs(), O = L.OPS as Record<string, number>, p = await doc.getPage(n), vp = p.getViewport({ scale: 1 }), ol = await p.getOperatorList();
  const base = vp.transform as M6, W = vp.width, H = vp.height;
  const r: PaginaLeida = { casillas: [], puntos: [], n, ancho: W, alto: H, palabras: [], reglas: [], rellenos: [], trazados: [], imagenes: [], dificil: [], escaneada: false, capa: false, ilegible: false, proxy: p };
  const objeto = (id: string) => new Promise<any>((ok) => { const c = id.startsWith('g_') ? p.commonObjs : p.objs; let ya = false; const t = setTimeout(() => { if (!ya) { ya = true; ok(null); } }, 8000); try { (c as any).get(id, (x: any) => { if (!ya) { ya = true; clearTimeout(t); ok(x); } }); } catch { ok(null); } });
  const tipos = new Map<string, Tipo & { fm: number }>();
  for (let i = 0; i < ol.fnArray.length; i++) if (ol.fnArray[i] === O.setFont) { const id = ol.argsArray[i][0]; if (!tipos.has(id)) { const f = await objeto(id); tipos.set(id, { ...tipoDeFuente(f, id), fm: f?.fontMatrix?.[0] || 0.001 }); } }

  interface E { m: M6; rell: string | null; borde: string | null; gl: number; alfaR: number; alfaB: number; clip: number[]; mascara: { ops: number[]; c: number[] } | null; velo: boolean; tipo: Tipo & { fm: number }; tam: number; cs: number; ws: number; hs: number; lead: number; rise: number; modo: number }
  const nula = { nombre: '', familia: 'Arial', negrita: false, cursiva: false, mono: false, serif: false, fm: 0.001 };
  let e: E = { m: base, rell: '#000000', borde: '#000000', gl: 1, alfaR: 1, alfaB: 1, clip: [0, 0, W, H], mascara: null, velo: false, tipo: nula, tam: 0, cs: 0, ws: 0, hs: 1, lead: 0, rise: 0, modo: 0 };
  const pila: E[] = []; let tm: M6 = [1, 0, 0, 1, 0, 0], x = 0, y = 0, lx = 0, ly = 0, recorta = false, z = 0, salta = 0; const marcas: string[] = [];
  let abierta: Palabra | null = null; const cierra = () => { if (abierta && abierta.t) r.palabras.push(abierta); abierta = null; };
  const corta = (a: number[]) => [Math.max(a[0], e.clip[0]), Math.max(a[1], e.clip[1]), Math.min(a[2], e.clip[2]), Math.min(a[3], e.clip[3])];
  const guarda = () => { pila.push(e); e = { ...e }; }, saca = () => { e = pila.pop() ?? e; };
  const color = (a: any[]) => { const c = a[0]; return typeof c === 'string' && c.startsWith('#') ? c.slice(0, 7) : a.length >= 3 ? colorHex(a[0], a[1], a[2]) : '#000000'; };

  const texto = (gs: any[]) => {
    const tipo = e.tipo, t = e.tam, k = t * tipo.fm;
    let ax = 0;
    for (const g of gs) {
      if (g === null || g === undefined) continue;
      if (typeof g === 'number') { ax -= (g * t) / 1000; continue; }
      const adv = g.width * k + e.cs + (g.isSpace ? e.ws : 0), u = limpio(g.unicode ?? ''), T = por(por(e.m, tm), [e.hs, 0, 0, 1, x + ax * e.hs, y + e.rise]);
      const [px, py] = pt(T, 0, 0), [qx, qy] = pt(T, g.width * k, 0), tam = Math.abs(t) * Math.hypot(T[2], T[3]), giro = Math.round((Math.atan2(T[1], T[0]) * 180) / Math.PI), f = Math.abs(T[1]) < 0.01 && T[0] > 0 && T[3] < 0 && T[2] / -T[3] > 0.12 && T[2] / -T[3] < 0.5 && !tipo.cursiva ? (tumbada.get(tipo) ?? tumbada.set(tipo, { ...tipo, cursiva: true }).get(tipo)!) : tipo;
      ax += adv; { const mx = (px + qx) / 2, my = (py + qy) / 2 - tam * 0.25; if (mx < e.clip[0] - 1 || mx > e.clip[2] + 1 || my < e.clip[1] - 2 || my > e.clip[3] + 2) { cierra(); espacio = true; ultimo = null; continue; } } if (f.familia === 'Courier New' && f.ancho === undefined && g.width) { const a = Math.round((g.width * f.fm) / 0.006); f.ancho = a > 55 && a < 97 || a > 103 && a < 140 ? a : 0; } if (!tam) continue; if (g.width > 0 && g.unicode !== ' ' && g.unicode !== '\u00a0') { glifos++; if (!u && g.unicode !== '\u00ad') malos++; }
      if (!u.trim()) { if (abierta) { cierra(); } espacio = true; ultimo = null; continue; }
      const oculto = e.modo === 3 || e.modo === 7, c = (e.modo === 1 || e.modo === 5 ? e.borde : e.rell) ?? '#808080', recto = Math.abs(giro) < 2;
      const dist = abierta && recto ? px - abierta.x1 : 0, junto = abierta && abierta.tipo === f && Math.abs(abierta.tam - tam) < 0.3 && abierta.color === c && Math.abs(abierta.giro - giro) < 2 && abierta.oculto === oculto && (recto ? Math.abs(abierta.base - py) < tam * 0.12 && dist < tam * 0.17 && dist > -tam * 0.7 : ultimo && Math.hypot(px - ultimo[0], py - ultimo[1]) < tam * 0.2);
      if (!junto) { const hueco = abierta && recto && Math.abs(abierta.base - py) < tam * 0.5 ? dist > tam * 0.17 || dist < -tam : true; cierra(); const as = tam * 0.76, ds = tam * 0.23; abierta = { t: '', x0: px, x1: px, y0: recto ? py - as : Math.min(py, qy) - as, y1: recto ? py + ds : Math.max(py, qy) + ds, base: py, tam, tipo: f, color: c, giro: recto ? 0 : giro, esp: espacio || hueco, blanco: espacio, aire: [], et: marcas.findLast((m) => m) || undefined, oculto, o: orden++ }; espacio = false; }
      const a = abierta!; if (junto && recto) a.aire!.push(dist); if (acento && ultimo && px < ultimo[0] - 0.05 * tam && /^\p{L}/u.test(u)) a.t = a.t.slice(0, -1) + ({ ı: 'i', ȷ: 'j' }[u[0]] ?? u[0]) + ACENTO[acento] + u.slice(1); else if (ACENTO[u] === '\u0327' && ultimo && px < ultimo[0] - 0.1 * tam) a.t += ACENTO[u]; else a.t += u; a.t = a.t.normalize('NFC'); acento = ACENTO[u] ? u : ''; if (recto) { a.x0 = Math.min(a.x0, px); a.x1 = Math.max(a.x1, qx); } else { a.x0 = Math.min(a.x0, px, qx); a.x1 = Math.max(a.x1, px, qx); a.y0 = Math.min(a.y0, py, qy); a.y1 = Math.max(a.y1, py, qy); a.p0 ??= [px, py]; a.p1 = [qx, qy]; } ultimo = [qx, qy];
    }
    x += ax * e.hs;
  };
  const tumbada = new Map<E['tipo'], E['tipo']>(); let glifos = 0, malos = 0, espacio = true, orden = 0, ultimo: number[] | null = null, acento = '';

  const trazar = (op: number, datos: Float32Array | null) => {
    if (!datos) return; let rell = [O.fill, O.eoFill, O.fillStroke, O.eoFillStroke, O.closeFillStroke, O.closeEOFillStroke].includes(op) ? e.rell : null; const borde = [O.stroke, O.closeStroke, O.fillStroke, O.eoFillStroke, O.closeFillStroke, O.closeEOFillStroke].includes(op) ? e.borde : null, sombra = e.rell === null && [O.fill, O.eoFill, O.fillStroke, O.eoFillStroke].includes(op);
    const esc = Math.sqrt(Math.abs(e.m[0] * e.m[3] - e.m[1] * e.m[2])) || 1, gr = Math.max(0.25, e.gl * esc), subs: { ps: [number, number][]; curva: boolean; cerrado: boolean; ops: number[] }[] = []; let s: (typeof subs)[0] | null = null;
    for (let i = 0; i < datos.length; ) {
      const c = datos[i++];
      if (c === 0) { const q = pt(e.m, datos[i], datos[i + 1]); i += 2; s = { ps: [q], curva: false, cerrado: false, ops: [0, q[0], q[1]] }; subs.push(s); }
      else if (c === 1) { const q = pt(e.m, datos[i], datos[i + 1]); i += 2; s?.ps.push(q); s?.ops.push(1, q[0], q[1]); }
      else if (c === 2) { const a = pt(e.m, datos[i], datos[i + 1]), b = pt(e.m, datos[i + 2], datos[i + 3]), d = pt(e.m, datos[i + 4], datos[i + 5]); i += 6; if (s) { s.curva = true; s.ps.push(a, b, d); s.ops.push(2, ...a, ...b, ...d); } }
      else if (c === 3) { const u = s?.ps.at(-1) ?? [0, 0], a = pt(e.m, datos[i], datos[i + 1]), d = pt(e.m, datos[i + 2], datos[i + 3]); i += 4; if (s) { s.curva = true; s.ps.push(a, d); s.ops.push(2, u[0] + (2 / 3) * (a[0] - u[0]), u[1] + (2 / 3) * (a[1] - u[1]), d[0] + (2 / 3) * (a[0] - d[0]), d[1] + (2 / 3) * (a[1] - d[1]), ...d); } }
      else if (c === 4) { if (s) { s.cerrado = true; s.ops.push(4); } } else break;
    }
    const cajas = subs.map((q) => { const xs = q.ps.map((a) => a[0]), ys = q.ps.map((a) => a[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }), todo = cajas.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])], [1e9, 1e9, -1e9, -1e9]);
    if (recorta) { recorta = false; if (subs.length) { e.clip = corta(todo); if (subs.some((q) => q.curva || q.ps.some(([u, v], i) => i && Math.abs(u - q.ps[i - 1][0]) > 1 && Math.abs(v - q.ps[i - 1][1]) > 1))) e.mascara = { ops: subs.flatMap((q) => q.ops), c: todo }; } }
    if ((!rell && !borde && !sombra) || !subs.length) return; z++;
    if (sombra) { const c = corta(todo); if (c[2] - c[0] > 2 && c[3] - c[1] > 2) r.dificil.push({ x0: c[0], y0: c[1], x1: c[2], y1: c[3] }); return; }
    const alfa = rell ? e.alfaR : e.alfaB; if (alfa < 0.02) return; let simple = true; const puro = rell; if (rell && alfa < 0.98) { const c = corta(todo), d = r.rellenos.findLast((q) => q.color && q.x0 <= c[0] + 1 && q.x1 >= c[2] - 1 && q.y0 <= c[1] + 1 && q.y1 >= c[3] - 1); rell = mezcla(rell, d?.color ?? '#ffffff', alfa); }
    if (rell && subs.length === 2 && !borde) { const [A, B] = (cajas[0][2] - cajas[0][0] >= cajas[1][2] - cajas[1][0] ? [0, 1] : [1, 0]).map((k) => cajas[k]), ds = [B[0] - A[0], B[1] - A[1], A[2] - B[2], A[3] - B[3]], g = Math.max(...ds); if (ds.every((d) => d > 0.05 && d < 5) && A[2] - A[0] > 12 && A[3] - A[1] > 8 && subs.every((q, k) => (q.curva ? esquinas(q.ops, cajas[k][0], cajas[k][1], cajas[k][2], cajas[k][3]) : q.ps.length <= 5))) { const red = subs[0].curva, m = g / 2, c: [number, number, number, number] = [A[0] + m, A[1] + m, A[2] - m, A[3] - m], prev = r.rellenos.findLast((q) => !q.borde && Math.abs(q.x0 - c[0]) < g + 1 && Math.abs(q.y0 - c[1]) < g + 1 && Math.abs(q.x1 - c[2]) < g + 1 && Math.abs(q.y1 - c[3]) < g + 1); if (prev) { prev.borde = { color: rell, grosor: g }; prev.redondo ||= red; } else r.rellenos.push({ x0: c[0], y0: c[1], x1: c[2], y1: c[3], color: '', z, redondo: red, borde: { color: rell, grosor: g } }); return; } }
    subs.forEach((q, i) => {
      const [a, b, c, d] = cajas[i], w = c - a, h = d - b, recta = !q.curva && q.ps.length <= 9 && q.ps.every(([u, v]) => (Math.abs(u - a) < 0.6 || Math.abs(u - c) < 0.6) && (Math.abs(v - b) < 0.6 || Math.abs(v - d) < 0.6)) && (w < 2.5 || h < 2.5 || Math.abs(q.ps.reduce((k, [u, v], j) => { const [u2, v2] = q.ps[(j + 1) % q.ps.length]; return k + u * v2 - u2 * v; }, 0)) / 2 > w * h * 0.96);
      const redondo = q.curva && w > 14 && h > 9 && esquinas(q.ops, a, b, c, d);
      if (w < 7.5 && h < 7.5 && w > 1.2 && h > 1.2 && Math.abs(w - h) < 0.9 && (q.curva || recta) && (rell || borde)) { r.puntos.push({ x0: a, y0: b, x1: c, y1: d, color: rell ?? borde!, hueco: !rell }); if (q.curva) { simple = false; return; } }
      if (borde && recta && q.ps.length >= 4 && !(rell && rell !== '#ffffff') && w > 5 && w < 17 && Math.abs(w - h) < 1.6) { r.casillas.push({ x0: a, y0: b, x1: c, y1: d }); return; }
      if (redondo) { const k = corta([a, b, c, d]); if (rell) r.rellenos.push({ x0: k[0], y0: k[1], x1: k[2], y1: k[3], color: rell, z, redondo: true, radio: radioDe(q.ops) }); if (borde && !rell) r.rellenos.push({ x0: k[0], y0: k[1], x1: k[2], y1: k[3], color: '', z, redondo: true, radio: radioDe(q.ops), borde: { color: borde, grosor: gr } }); else if (borde) r.rellenos.at(-1)!.borde = { color: borde, grosor: gr }; return; }
      if (rell && recta && q.ps.length >= 4) { const k = corta([a, b, c, d]); if (k[2] <= k[0] || k[3] <= k[1]) { if (!(w < 0.3 || h < 0.3)) return; } if (h <= 2.4 && w > h * 2.5) r.reglas.push({ h: true, x0: Math.max(a, e.clip[0]), x1: Math.min(c, e.clip[2]), y0: b, y1: d, color: rell, grosor: Math.max(0.25, h) }); else if (w <= 2.4 && h > w * 2.5) r.reglas.push({ h: false, x0: a, x1: c, y0: Math.max(b, e.clip[1]), y1: Math.min(d, e.clip[3]), color: rell, grosor: Math.max(0.25, w) }); else r.rellenos.push({ x0: k[0], y0: k[1], x1: k[2], y1: k[3], color: rell, z }); } else if (rell) simple = false;
      if (borde) { if (recta && q.ps.length >= 4 && w > 3 && h > 3) { for (const v of [b, d]) r.reglas.push({ h: true, x0: a, x1: c, y0: v - gr / 2, y1: v + gr / 2, color: borde, grosor: gr }); for (const u of [a, c]) r.reglas.push({ h: false, x0: u - gr / 2, x1: u + gr / 2, y0: b, y1: d, color: borde, grosor: gr }); }
        else if (!q.curva) { for (let j = 1; j < q.ps.length + (q.cerrado ? 1 : 0); j++) { const [u1, v1] = q.ps[j - 1], [u2, v2] = q.ps[j % q.ps.length]; if (Math.abs(v1 - v2) < 0.5 && Math.abs(u1 - u2) > 2) r.reglas.push({ h: true, x0: Math.min(u1, u2), x1: Math.max(u1, u2), y0: v1 - gr / 2, y1: v1 + gr / 2, color: borde, grosor: gr }); else if (Math.abs(u1 - u2) < 0.5 && Math.abs(v1 - v2) > 2) r.reglas.push({ h: false, x0: u1 - gr / 2, x1: u1 + gr / 2, y0: Math.min(v1, v2), y1: Math.max(v1, v2), color: borde, grosor: gr }); else if (Math.hypot(u1 - u2, v1 - v2) > 1) simple = false; } } else simple = false; }
    });
    const c = corta(todo); if (c[2] >= c[0] && c[3] >= c[1]) r.trazados.push({ ops: subs.flatMap((q) => q.ops), relleno: puro, borde, grosor: gr, alfa, x0: c[0], y0: c[1], x1: c[2], y1: c[3], z, simple });
  };
  const imagen = (id: string, dir: any, raster = false) => {
    z++; const q = [pt(e.m, 0, 0), pt(e.m, 1, 0), pt(e.m, 0, 1), pt(e.m, 1, 1)], c = corta([Math.min(...q.map((a) => a[0])), Math.min(...q.map((a) => a[1])), Math.max(...q.map((a) => a[0])), Math.max(...q.map((a) => a[1]))]), m = e.m, alfa = e.alfaR, mk = e.mascara && Math.max(c[0] - e.mascara.c[0], c[1] - e.mascara.c[1], e.mascara.c[2] - c[2], e.mascara.c[3] - c[3]) < 3 ? e.mascara.ops : null; raster ||= e.velo; if (c[2] - c[0] < 1 || c[3] - c[1] < 1) return;
    const im: Imagen = { x0: c[0], y0: c[1], x1: c[2], y1: c[3], px: dir?.width ?? 0, py: dir?.height ?? 0, id, z, m, alfa, raster, lienzo: async () => {
      if (raster) return recorte(p, im.x0, im.y0, im.x1, im.y1); const o = dir?.bitmap || dir?.data ? dir : await objeto(id), f = o?.bitmap ?? (o?.data ? aLienzo(o) : null); if (!f) return recorte(p, im.x0, im.y0, im.x1, im.y1);
      const w = im.x1 - im.x0, h = im.y1 - im.y0, k = Math.min(mk ? 1100 / Math.max(w, h) : 8, 8, Math.max(o.width / Math.max(1, Math.hypot(m[0], m[1])), o.height / Math.max(1, Math.hypot(m[2], m[3])))), l = document.createElement('canvas'); l.width = Math.max(1, Math.round(w * k)); l.height = Math.max(1, Math.round(h * k)); const g = l.getContext('2d')!; g.imageSmoothingQuality = 'high'; if (mk) { g.setTransform(k, 0, 0, k, -im.x0 * k, -im.y0 * k); g.beginPath(); for (let i = 0; i < mk.length; ) { const o = mk[i++]; if (o === 0) g.moveTo(mk[i++], mk[i++]); else if (o === 1) g.lineTo(mk[i++], mk[i++]); else if (o === 2) { g.bezierCurveTo(mk[i], mk[i + 1], mk[i + 2], mk[i + 3], mk[i + 4], mk[i + 5]); i += 6; } else g.closePath(); } g.clip(); } g.setTransform(m[0] * k, m[1] * k, -m[2] * k, -m[3] * k, (m[4] + m[2] - im.x0) * k, (m[5] + m[3] - im.y0) * k); g.drawImage(f, 0, 0, 1, 1); return l; } };
    r.imagenes.push(im);
  };

  for (let i = 0; i < ol.fnArray.length; i++) {
    const fn = ol.fnArray[i], a = ol.argsArray[i];
    if (salta) { if (fn === O.beginGroup) salta++; else if (fn === O.endGroup) salta--; continue; }
    switch (fn) {
      case O.save: guarda(); break; case O.restore: saca(); break;
      case O.transform: e.m = por(e.m, a); break;
      case O.paintFormXObjectBegin: guarda(); if (a[0]) e.m = por(e.m, a[0]); break; case O.paintFormXObjectEnd: saca(); break;
      case O.beginGroup: if (a[0]?.smask) { salta = 1; r.velada = true; } else guarda(); break; case O.endGroup: saca(); break;
      case O.beginAnnotation: guarda(); e = { ...e, m: base, clip: [0, 0, W, H], mascara: null }; if (a[2]) e.m = por(e.m, a[2]); if (a[3]) e.m = por(e.m, a[3]); break; case O.endAnnotation: saca(); break;
      case O.setGState: for (const [k, v] of a[0]) { if (k === 'ca') e.alfaR = v; else if (k === 'CA') e.alfaB = v; else if (k === 'SMask') e.velo = !!v; else if (k === 'LW') e.gl = v; else if (k === 'Font') { e.tipo = tipos.get(v[0]) ?? nula; e.tam = v[1]; } } break;
      case O.setLineWidth: e.gl = a[0]; break;
      case O.setFillRGBColor: case O.setFillGray: case O.setFillCMYKColor: case O.setFillColor: e.rell = color(a); break; case O.setStrokeRGBColor: case O.setStrokeGray: case O.setStrokeCMYKColor: case O.setStrokeColor: e.borde = color(a); break;
      case O.setFillColorN: e.rell = typeof a[0] === 'string' && a[0][0] === '#' ? a[0] : null; break; case O.setStrokeColorN: e.borde = typeof a[0] === 'string' && a[0][0] === '#' ? a[0] : '#808080'; break;
      case O.setFillTransparent: e.rell = null; break; case O.setStrokeTransparent: e.borde = null; break;
      case O.beginText: tm = [1, 0, 0, 1, 0, 0]; x = y = lx = ly = 0; break;
      case O.setCharSpacing: e.cs = a[0]; break; case O.setWordSpacing: e.ws = a[0]; break; case O.setHScale: e.hs = a[0] / 100; break; case O.setLeading: e.lead = -a[0]; break; case O.setTextRise: e.rise = a[0]; break; case O.setTextRenderingMode: e.modo = a[0]; break;
      case O.setFont: e.tipo = tipos.get(a[0]) ?? nula; e.tam = a[1]; break;
      case O.setTextMatrix: tm = [...(a[0]?.length ? a[0] : a)] as M6; x = y = lx = ly = 0; break;
      case O.moveText: x = lx += a[0]; y = ly += a[1]; break; case O.setLeadingMoveText: e.lead = a[1]; x = lx += a[0]; y = ly += a[1]; break; case O.nextLine: x = lx; y = ly += e.lead; break;
      case O.showText: case O.showSpacedText: texto(a[0]); break; case O.nextLineShowText: x = lx; y = ly += e.lead; texto(a[0]); break; case O.nextLineSetSpacingShowText: e.ws = a[0]; e.cs = a[1]; x = lx; y = ly += e.lead; texto(a[2]); break;
      case O.clip: case O.eoClip: recorta = true; break;
      case O.constructPath: trazar(a[0], a[1]?.[0] ?? null); break;
      case O.shadingFill: r.dificil.push({ x0: e.clip[0], y0: e.clip[1], x1: e.clip[2], y1: e.clip[3] }); z++; break;
      case O.paintImageXObject: imagen(a[0], { width: a[1], height: a[2] }); break; case O.paintInlineImageXObject: imagen('en-' + i, a[0]); break;
      case O.paintImageMaskXObject: case O.paintSolidColorImageMask: imagen('ma-' + i, a[0] ?? { width: 1, height: 1 }, true); break;
      case O.paintImageXObjectRepeat: case O.paintInlineImageXObjectGroup: case O.paintImageMaskXObjectRepeat: case O.paintImageMaskXObjectGroup: r.dificil.push({ x0: e.clip[0], y0: e.clip[1], x1: e.clip[2], y1: e.clip[3] }); break;
      case O.beginMarkedContentProps: marcas.push(typeof a[0] === 'string' ? a[0] : a[0]?.name ?? ''); break; case O.beginMarkedContent: marcas.push(a[0]?.name ?? ''); break; case O.endMarkedContent: marcas.pop(); break;
    }
  }
  cierra();
  // Escaneo con capa de texto: manda el texto invisible; si hay texto visible, el invisible sobra
  const area = W * H, grande = r.imagenes.filter((q) => (q.x1 - q.x0) * (q.y1 - q.y0) > area * 0.6), vis = r.palabras.filter((q) => !q.oculto), ocu = r.palabras.filter((q) => q.oculto);
  r.escaneada = grande.length > 0 && vis.length < 12; r.capa = r.escaneada && ocu.length > 3; r.palabras = r.capa ? [...vis, ...ocu.map((q) => ({ ...q, color: '#000000' }))] : vis; r.palabras = r.palabras.filter((q) => q.x1 > -2 && q.x0 < W + 2 && q.y1 > -2 && q.y0 < H + 2); sinDobles(r); espaciadas(r);
  const esc = new Map<string, number>(); let let_ = 0; for (const q of r.palabras) for (const c of q.t) { const e = ESCRITURAS.findIndex((x) => x.test(c)); if (e >= 0) { let_++; esc.set(String(e), (esc.get(String(e)) ?? 0) + 1); } } const revuelta = let_ > 40 && [...esc.values()].filter((v) => v > let_ * 0.03).length > 5; // letras de seis alfabetos mezcladas: el mapa de la fuente miente
  r.ilegible = revuelta || malos > 25 && malos > glifos * 0.15; // sin mapa a Unicode: solo el OCR puede leerla
  // Enlaces y subrayados
  for (const an of await p.getAnnotations().catch(() => [] as any[])) if (an.subtype === 'Link' && an.url) { const [a, b] = pt(base, an.rect[0], an.rect[1]), [c, d] = pt(base, an.rect[2], an.rect[3]), x0 = Math.min(a, c), x1 = Math.max(a, c), y0 = Math.min(b, d), y1 = Math.max(b, d); for (const q of r.palabras) if ((q.x0 + q.x1) / 2 > x0 && (q.x0 + q.x1) / 2 < x1 && (q.y0 + q.y1) / 2 > y0 && (q.y0 + q.y1) / 2 < y1) q.url = an.url; }
  for (const g of r.reglas) { if (!g.h || g.grosor > 2.4) continue; const yy = (g.y0 + g.y1) / 2, ps = r.palabras.filter((q) => !q.giro && q.x0 > g.x0 - 2.5 && q.x1 < g.x1 + 2.5 && yy > q.base - q.tam * 0.45 && yy < q.base + q.tam * 0.28); if (!ps.length) continue; const u0 = Math.min(...ps.map((q) => q.x0)), u1 = Math.max(...ps.map((q) => q.x1)); if (g.x1 - g.x0 > (u1 - u0) * 1.12 + 4) continue; for (const q of ps) { if (yy > q.base + q.tam * 0.015) q.sub = true; else if (yy > q.base - q.tam * 0.42 && yy < q.base - q.tam * 0.16) q.tach = true; } g.usada = true; }
  return r;
}
const mezcla = (a: string, b: string, k: number) => { const n = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16); return colorHex(...([1, 3, 5].map((i) => Math.round(n(a, i) * k + n(b, i) * (1 - k))) as [number, number, number])); };
function radioDe(ops: number[]) { const ps: [number, number][] = []; for (let i = 0; i < ops.length; ) { const c = ops[i++]; if (c === 0 || c === 1) ps.push([ops[i++], ops[i++]]); else if (c === 2) { ps.push([ops[i + 4], ops[i + 5]]); i += 6; } } const x0 = Math.min(...ps.map((q) => q[0])), y0 = Math.min(...ps.map((q) => q[1])), y1 = Math.max(...ps.map((q) => q[1])); return Math.min((y1 - y0) / 2, Math.max(0, Math.min(...ps.filter((q) => q[1] - y0 < 0.2).map((q) => q[0])) - x0)); }
/** ¿Es un rectángulo con las esquinas redondeadas? */
function esquinas(ops: number[], x0: number, y0: number, x1: number, y1: number) {
  const mx = (x1 - x0) * 0.5 + 0.5, my = (y1 - y0) * 0.5 + 0.5; let px = 0, py = 0, curvas = 0, largo = 0;
  const r = Math.min(x1 - x0, y1 - y0) / 2 + 0.8, esq = (x: number, y: number) => Math.min(x - x0, x1 - x) < r && Math.min(y - y0, y1 - y) < r, lado = (x: number, y: number) => Math.min(Math.abs(x - x0), Math.abs(x - x1)) < 0.8 || Math.min(Math.abs(y - y0), Math.abs(y - y1)) < 0.8;
  for (let i = 0; i < ops.length; ) { const c = ops[i++]; if (c === 0 || c === 1) { const x = ops[i++], y = ops[i++]; if (!lado(x, y)) return false; if (c === 1) { if (Math.abs(x - px) > 0.8 && Math.abs(y - py) > 0.8) return false; largo += Math.hypot(x - px, y - py); } px = x; py = y; } else if (c === 2) { const x = ops[i + 4], y = ops[i + 5]; i += 6; if ((!lado(x, y) && !esq(x, y)) || Math.abs(x - px) > mx || Math.abs(y - py) > my) return false; curvas++; px = x; py = y; } }
  return curvas >= 2 && curvas <= 72 && largo > (x1 - x0 + y1 - y0) * 0.55;
}
/** Texto pintado dos veces para simular negrita o sombra: se queda una sola copia. */
function sinDobles(r: PaginaLeida) { const m = new Map<string, Palabra[]>(), out: Palabra[] = []; for (const q of r.palabras) { const k = q.t + '|' + Math.round(q.base / 4), l = [...(m.get(k) ?? []), ...(m.get(q.t + '|' + (Math.round(q.base / 4) - 1)) ?? []), ...(m.get(q.t + '|' + (Math.round(q.base / 4) + 1)) ?? [])], d = l.find((w) => Math.abs(w.x0 - q.x0) < q.tam * 0.14 && Math.abs(w.base - q.base) < q.tam * 0.14 && Math.abs(w.tam - q.tam) < 0.5); if (d) { if (d.x0 !== q.x0 && d.color === q.color) d.tipo = { ...d.tipo, negrita: true }; else d.color = q.color; continue; } m.set(k, [...(m.get(k) ?? []), q]); out.push(q); } r.palabras = out; }
/** Títulos con las letras separadas: junta las que forman palabra y guarda el aire que llevaban. */
function espaciadas(r: PaginaLeida) {
  const media = (xs: number[]) => [...xs].sort((a, b) => a - b)[xs.length >> 1] ?? 0, out: Palabra[] = []; let g: Palabra[] = [];
  const cierra = () => {
    const q = g; g = []; if (q.length < 3 || q.filter((p) => p.t.length === 1).length < q.length * 0.5 || q.filter((p) => /[\p{L}\p{M}]/u.test(p.t)).length < q.length * 0.6) { out.push(...q); return; }
    const t = q[0].tam, hs = q.slice(1).map((p, i) => p.x0 - q[i].x1), aire = media(hs.filter((_, i) => !q[i + 1].blanco).concat(q.flatMap((p) => p.aire ?? []))); if (hs.filter((_, i) => !q[i + 1].blanco).length < 2) { out.push(...q); return; }
    let u: Palabra | null = null; q.forEach((p, i) => { if (u && !p.blanco && hs[i - 1] < aire + 0.15 * t) { u.t = (u.t + p.t).normalize('NFC'); u.x1 = p.x1; u.sep = aire; } else { u = { ...p, sep: aire }; out.push(u); } });
  };
  for (const p of r.palabras) { const u = g.at(-1); if (u && (p.giro || u.o + 1 !== p.o || p.tipo !== u.tipo || Math.abs(p.tam - u.tam) > 0.3 || p.color !== u.color || Math.abs(p.base - u.base) > 0.1 * p.tam || p.x0 - u.x1 > (p.blanco ? 2.6 : 1.1) * p.tam || p.x0 < u.x1 - 0.3 * p.tam)) cierra(); if (p.giro || p.oculto) { cierra(); out.push(p); } else g.push(p); } cierra();
  for (const p of out) { if (p.sep === undefined && (p.aire?.length ?? 0) >= 2) { const m = media(p.aire!); if (m > 0.035 * p.tam) p.sep = m; } delete p.aire; }
  for (const v of [1, -1]) for (let i = v > 0 ? 1 : out.length - 2; i >= 0 && i < out.length; i += v) { const p = out[i], u = out[i - v]; if (p.sep === undefined && u.sep && p.t.length < 3 && p.tipo === u.tipo && Math.abs(p.tam - u.tam) < 0.3 && Math.abs(p.base - u.base) < 1) p.sep = u.sep; }
  r.palabras = out;
}
function aLienzo(o: any): HTMLCanvasElement | null { const l = document.createElement('canvas'); l.width = o.width; l.height = o.height; const g = l.getContext('2d')!, im = g.createImageData(o.width, o.height), d = o.data, n = o.width * o.height; if (d.length >= n * 4) im.data.set(d.subarray(0, n * 4)); else if (d.length >= n * 3) for (let i = 0; i < n; i++) { im.data[i * 4] = d[i * 3]; im.data[i * 4 + 1] = d[i * 3 + 1]; im.data[i * 4 + 2] = d[i * 3 + 2]; im.data[i * 4 + 3] = 255; } else { const f = (o.width + 7) >> 3; for (let y = 0; y < o.height; y++) for (let x = 0; x < o.width; x++) { const v = (d[y * f + (x >> 3)] >> (7 - (x & 7))) & 1 ? 255 : 0, k = (y * o.width + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = v; im.data[k + 3] = 255; } } g.putImageData(im, 0, 0); return l; }

const pintadas = new WeakMap<PDFPageProxy, Promise<HTMLCanvasElement>>(), sinTexto = new WeakMap<PDFPageProxy, Promise<HTMLCanvasElement>>(), soloFormas = new WeakMap<PDFPageProxy, Promise<HTMLCanvasElement>>();
export const ESCALA = 200 / 72;
/** Página pintada una sola vez, con o sin su texto (y sin fotos), para recortar zonas de ella. */
export function pintada(p: PDFPageProxy, texto = true, fondo = '#ffffff', fotos = true): Promise<HTMLCanvasElement> {
  const c = texto ? pintadas : fotos ? sinTexto : soloFormas; let q = c.get(p);
  if (!q) { q = (async () => { const L = await pdfjs(), O = L.OPS as Record<string, number>, vp = p.getViewport({ scale: ESCALA }), l = document.createElement('canvas'); l.width = Math.round(vp.width); l.height = Math.round(vp.height); const ol = await p.getOperatorList(), fuera = new Set([O.showText, O.showSpacedText, O.nextLineShowText, O.nextLineSetSpacingShowText, ...(fotos ? [] : [O.paintImageXObject, O.paintInlineImageXObject])]); await p.render({ canvas: l, viewport: vp, background: fondo, ...(texto ? {} : { operationsFilter: (i: number) => !fuera.has(ol.fnArray[i]) }) } as any).promise; return l; })(); c.set(p, q); }
  return q;
}
export async function recorte(p: PDFPageProxy, x0: number, y0: number, x1: number, y1: number, texto = false, fotos = true) { const f = await pintada(p, texto, '#ffffff', fotos), l = document.createElement('canvas'); l.width = Math.max(1, Math.round((x1 - x0) * ESCALA)); l.height = Math.max(1, Math.round((y1 - y0) * ESCALA)); l.getContext('2d')!.drawImage(f, -Math.round(x0 * ESCALA), -Math.round(y0 * ESCALA)); return l; }
export function aBlob(l: HTMLCanvasElement): Promise<Blob> {
  // Fotos en JPEG; gráficos con pocos colores o transparencia, en PNG
  const g = l.getContext('2d', { willReadFrequently: true })!, w = l.width, h = l.height, d = g.getImageData(0, 0, w, h).data, s = new Set<number>(); let alfa = false; const paso = Math.max(1, Math.floor((w * h) / 20000)) * 4; for (let i = 0; i < d.length; i += paso) { if (d[i + 3] < 250) { alfa = true; break; } s.add((d[i] >> 2 << 12) | (d[i + 1] >> 2 << 6) | (d[i + 2] >> 2)); }
  return new Promise((ok) => l.toBlob((b) => ok(b!), alfa || s.size < 220 ? 'image/png' : 'image/jpeg', 0.92));
}
