// PDFium (el motor de Chrome) en WebAssembly: pintado fiel, texto con posición y censura real.
import { init, type WrappedPdfiumModule } from '@embedpdf/pdfium';

let inst: Promise<WrappedPdfiumModule> | null = null;
export const pdfium = () => (inst ??= fetch(import.meta.env.BASE_URL + 'vendor/pdfium.wasm').then(async (r) => { const m = await init({ wasmBinary: await r.arrayBuffer() } as any); m.PDFiumExt_Init(); return m; }));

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
export interface Letra { c: string; x0: number; y0: number; x1: number; y1: number }
export interface Caja { x: number; y: number; w: number; h: number }
