// PDFium (el motor de Chrome) en WebAssembly: pintado fiel, texto con posición y censura real.
import { init, type WrappedPdfiumModule } from '@embedpdf/pdfium';
import { RAIZ } from '../nucleo/idioma';

let inst: Promise<WrappedPdfiumModule> | null = null;
export const pdfium = () => (inst ??= fetch(RAIZ + 'vendor/pdfium.wasm').then(async (r) => { const m = await init({ wasmBinary: await r.arrayBuffer() } as any); m.PDFiumExt_Init(); return m; }));

export class DocPdfium {
  private constructor(public m: WrappedPdfiumModule, public ptr: number, private mem: number) {}
  static async abrir(b: Uint8Array, clave = '') {
    const m = await pdfium(), h = m.pdfium as any;
    const mem = h.wasmExports.malloc(b.length); h.HEAPU8.set(b, mem);
    const ptr = m.FPDF_LoadMemDocument(mem, b.length, clave);
    if (!ptr) { h.wasmExports.free(mem); throw new Error('PDFium no puede abrir el archivo (' + m.FPDF_GetLastError() + ')'); }
    return new DocPdfium(m, ptr, mem);
  }
  get paginas() { return this.m.FPDF_GetPageCount(this.ptr); }
  cerrar() { this.m.FPDF_CloseDocument(this.ptr); (this.m.pdfium as any).wasmExports.free(this.mem); }
  conPagina<T>(i: number, f: (p: number) => T): T {
    const p = this.m.FPDF_LoadPage(this.ptr, i); if (!p) throw new Error(`No se puede leer la página ${i + 1}`);
    try { return f(p); } finally { this.m.FPDF_ClosePage(p); }
  }
  medida(i: number) { return this.conPagina(i, (p) => ({ ancho: this.m.FPDF_GetPageWidthF(p), alto: this.m.FPDF_GetPageHeightF(p) })); }
  /** Pinta la página a RGBA. `escala` = píxeles por punto. */
  pintar(i: number, escala: number, { transparente = false, anotaciones = true, maxPx = 40e6 } = {}): ImageData {
    return this.conPagina(i, (p) => {
      const m = this.m, h = m.pdfium as any;
      let w = m.FPDF_GetPageWidthF(p) * escala, a = m.FPDF_GetPageHeightF(p) * escala;
      const k = Math.min(1, Math.sqrt(maxPx / (w * a))); w = Math.max(1, Math.round(w * k)); a = Math.max(1, Math.round(a * k));
      const mem = h.wasmExports.malloc(w * a * 4); if (!mem) throw new Error('Memoria insuficiente para esta página');
      const bmp = m.FPDFBitmap_CreateEx(w, a, 4, mem, w * 4);
      m.FPDFBitmap_FillRect(bmp, 0, 0, w, a, transparente ? 0 : 0xffffffff);
      m.FPDF_RenderPageBitmap(bmp, p, 0, 0, w, a, 0, (anotaciones ? 1 : 0) | 0x10);
      const src = h.HEAPU8.subarray(mem, mem + w * a * 4), out = new Uint8ClampedArray(w * a * 4);
      out.set(src); m.FPDFBitmap_Destroy(bmp); h.wasmExports.free(mem);
      return new ImageData(out, w, a);
    });
  }
  /** Caracteres de la página en coordenadas visuales (origen arriba-izquierda, en puntos). */
  letras(i: number): Letra[] {
    return this.conPagina(i, (p) => {
      const m = this.m, h = m.pdfium as any, t = m.FPDFText_LoadPage(p), n = m.FPDFText_CountChars(t), out: Letra[] = [];
      const alto = m.FPDF_GetPageHeightF(p), ancho = m.FPDF_GetPageWidthF(p), mem = h.wasmExports.malloc(32), v = () => new Float64Array(h.HEAPU8.buffer, mem, 4), dev = h.wasmExports.malloc(8);
      for (let k = 0; k < n; k++) {
        const u = m.FPDFText_GetUnicode(t, k);
        if (!u || !m.FPDFText_GetCharBox(t, k, mem, mem + 8, mem + 16, mem + 24)) continue;
        const [l, r, b, s] = v();
        const a1 = this.aVista(p, l, s, ancho, alto, dev), a2 = this.aVista(p, r, b, ancho, alto, dev);
        out.push({ c: String.fromCodePoint(u), x0: Math.min(a1[0], a2[0]), y0: Math.min(a1[1], a2[1]), x1: Math.max(a1[0], a2[0]), y1: Math.max(a1[1], a2[1]) });
      }
      h.wasmExports.free(mem); h.wasmExports.free(dev); m.FPDFText_ClosePage(t);
      return out;
    });
  }
  private aVista(p: number, x: number, y: number, w: number, a: number, dev: number): [number, number] {
    const E = 100, h = this.m.pdfium as any;
    this.m.FPDF_PageToDevice(p, 0, 0, Math.round(w * E), Math.round(a * E), 0, x, y, dev, dev + 4);
    const q = new Int32Array(h.HEAPU8.buffer, dev, 2); return [q[0] / E, q[1] / E];
  }
  /** Rectángulo visual (arriba-izquierda, puntos) → FS_RECTF en espacio de página. */
  private rectPagina(p: number, r: Caja): [number, number, number, number] {
    const m = this.m, h = m.pdfium as any, E = 100, w = Math.round(m.FPDF_GetPageWidthF(p) * E), a = Math.round(m.FPDF_GetPageHeightF(p) * E), mem = h.wasmExports.malloc(16);
    const q = (x: number, y: number) => { m.FPDF_DeviceToPage(p, 0, 0, w, a, 0, Math.round(x * E), Math.round(y * E), mem, mem + 8); const v = new Float64Array(h.HEAPU8.buffer, mem, 2); return [v[0], v[1]]; };
    const [x1, y1] = q(r.x, r.y), [x2, y2] = q(r.x + r.w, r.y + r.h); h.wasmExports.free(mem);
    return [Math.min(x1, x2), Math.max(y1, y2), Math.max(x1, x2), Math.min(y1, y2)];
  }
  /** Elimina de verdad texto, imágenes y trazos dentro de los rectángulos. */
  censurar(i: number, cajas: Caja[], negro: boolean) {
    return this.conPagina(i, (p) => {
      const m = this.m, h = m.pdfium as any, mem = h.wasmExports.malloc(16); let ok = true;
      for (const c of cajas) { new Float32Array(h.HEAPU8.buffer, mem, 4).set(this.rectPagina(p, c)); ok = m.EPDFText_RedactInRect(p, mem, true, negro) && ok; }
      h.wasmExports.free(mem); m.FPDFPage_GenerateContent(p); return ok;
    });
  }
  /** Quita solo las letras cuyo centro cae en cada cajita (varias de una vez). */
  quitarLetras(i: number, cajas: Caja[]) {
    return this.conPagina(i, (p) => {
      const m = this.m, h = m.pdfium as any, mem = h.wasmExports.malloc(cajas.length * 32), q = new Float32Array(cajas.length * 8);
      cajas.forEach((c, k) => { const [l, t, r, b] = this.rectPagina(p, c); q.set([l, t, r, t, l, b, r, b], k * 8); }); new Float32Array(h.HEAPU8.buffer, mem, q.length).set(q);
      const ok = m.EPDFText_RedactInQuads(p, mem, cajas.length, true, false); h.wasmExports.free(mem); m.FPDFPage_GenerateContent(p); return ok;
    });
  }
  /** Renglones con su letra, tamaño, color y línea de base: lo que hace falta para reescribirlos. */
  renglones(i: number): Renglon[] {
    return this.conPagina(i, (p) => {
      const m = this.m, h = m.pdfium as any, t = m.FPDFText_LoadPage(p), n = m.FPDFText_CountChars(t), alto = m.FPDF_GetPageHeightF(p), ancho = m.FPDF_GetPageWidthF(p), mem = h.wasmExports.malloc(400), dev = h.wasmExports.malloc(8), out: Renglon[] = [];
      const f64 = (k: number) => new Float64Array(h.HEAPU8.buffer, mem, k), f32 = (k: number) => new Float32Array(h.HEAPU8.buffer, mem, k), u32 = (k: number) => new Uint32Array(h.HEAPU8.buffer, mem, k); let r: (Renglon & { bs: number[] }) | null = null, hueco = false; const cierra = () => { if (r && r.t.trim()) { const z = r.t.length - r.t.trimEnd().length; r.t = r.t.trimEnd(); r.bs.length -= z * 4; r.c = Float32Array.from(r.bs); delete (r as any).bs; out.push(r); } r = null; hueco = false; };
      for (let k = 0; k < n; k++) {
        const u = m.FPDFText_GetUnicode(t, k); if (u === 13 || u === 10 || !u) { cierra(); continue; } if (u === 0xfffe || u === 2) continue; if (u === 32 || u === 0xa0 || u === 9) { hueco = true; continue; }
        if (!m.FPDFText_GetCharBox(t, k, mem, mem + 8, mem + 16, mem + 24)) continue; const [l, d, b, a] = f64(4), a1 = this.aVista(p, l, a, ancho, alto, dev), a2 = this.aVista(p, d, b, ancho, alto, dev); if (!m.FPDFText_GetCharOrigin(t, k, mem, mem + 8)) continue; const [ox, oy] = f64(2), o1 = this.aVista(p, ox, oy, ancho, alto, dev);
        m.FPDFText_GetMatrix(t, k, mem); const M = [...f32(6)], cu = m.FPDFText_GetFontSize(t, k), v1 = this.aVista(p, ox + M[0] * 100, oy + M[1] * 100, ancho, alto, dev), giro = Math.round((Math.atan2(v1[1] - o1[1], v1[0] - o1[0]) * 180) / Math.PI), tam = Math.round(cu * Math.hypot(M[2], M[3]) * 20) / 20 || cu;
        m.FPDFText_GetFillColor(t, k, mem, mem + 4, mem + 8, mem + 12); const [R, G, B] = u32(3), color = '#' + [R, G, B].map((x) => (x & 255).toString(16).padStart(2, '0')).join(''), ln = m.FPDFText_GetFontInfo(t, k, mem + 16, 380, mem), marcas = u32(1)[0], f = ln > 1 ? new TextDecoder().decode(h.HEAPU8.slice(mem + 16, mem + 16 + Math.min(379, ln - 1))) : '', ob = m.FPDFText_GetTextObject(t, k), oculto = !!ob && m.FPDFTextObj_GetTextRenderMode(ob) === 3, grueso = m.FPDFText_GetFontWeight(t, k);
        const x0 = Math.min(a1[0], a2[0]), y0 = Math.min(a1[1], a2[1]), x1 = Math.max(a1[0], a2[0]), y1 = Math.max(a1[1], a2[1]), c = String.fromCodePoint(u);
        const q: any = r; if (q && (q.f !== f || Math.abs(q.tam - tam) > (oculto ? q.tam * 0.45 : 0.3) || q.color !== color || q.giro !== giro || q.oculto !== oculto || (giro === 0 && (Math.abs((q.ub ?? q.base) - o1[1]) > tam * (oculto ? 0.4 : 0.12) || x0 - (q.x + q.w) > tam * (oculto ? 1.6 : 1.3) || x0 < q.x + q.w - tam * 0.8)))) cierra(); /* el texto de un OCR viene palabra a palabra: se junta con más holgura */
        if (!r) r = { t: '', x: x0, y: y0, w: 0, h: 0, base: o1[1], x0: o1[0], tam, f, giro, color, oculto, grueso, cursiva: !!(marcas & 64), serif: !!(marcas & 2), mono: !!(marcas & 1), c: new Float32Array(), bs: [] };
        const s = r as Renglon & { bs: number[]; ub?: number }; if (oculto) s.ub = o1[1]; if (s.t && (hueco || (giro === 0 && x0 - (s.x + s.w) > tam * 0.2))) { s.t += ' '; s.bs.push(0, 0, 0, 0); } hueco = false; s.t += c; for (let z = 0; z < c.length; z++) s.bs.push(x0, y0, x1, y1); const X = Math.max(s.x + s.w, x1), Y = Math.max(s.y + s.h, y1); s.x = Math.min(s.x, x0); s.y = Math.min(s.y, y0); s.w = X - s.x; s.h = Y - s.y;
      }
      cierra(); h.wasmExports.free(mem); h.wasmExports.free(dev); m.FPDFText_ClosePage(t); return out;
    });
  }
  aplanar(i: number) { return this.conPagina(i, (p) => this.m.FPDFPage_Flatten(p, 0)); }
  guardar(): Uint8Array {
    const m = this.m, h = m.pdfium as any, w = m.PDFiumExt_OpenFileWriter();
    m.PDFiumExt_SaveAsCopy(this.ptr, w);
    const n = m.PDFiumExt_GetFileWriterSize(w), mem = h.wasmExports.malloc(n); m.PDFiumExt_GetFileWriterData(w, mem, n);
    const out = h.HEAPU8.slice(mem, mem + n); h.wasmExports.free(mem); m.PDFiumExt_CloseFileWriter(w);
    if (!out.length) throw new Error('PDFium no pudo guardar el archivo');
    return out;
  }
}
/** Renglón de un mismo estilo. `c`: caja (x0, y0, x1, y1) de cada letra. */
export interface Renglon extends Caja { t: string; base: number; /** origen de la primera letra */ x0: number; tam: number; f: string; giro: number; color: string; oculto: boolean; grueso: number; cursiva: boolean; serif: boolean; mono: boolean; c: Float32Array }
export interface Letra { c: string; x0: number; y0: number; x1: number; y1: number }
export interface Caja { x: number; y: number; w: number; h: number }
