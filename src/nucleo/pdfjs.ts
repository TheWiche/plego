// Carga perezosa de pdf.js y lectura por trozos desde el Blob (no duplica memoria con archivos grandes).
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import urlObrero from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

type Lib = typeof import('pdfjs-dist');
let lib: Promise<Lib> | null = null;
export const V = import.meta.env.BASE_URL + 'vendor/';
export function pdfjs(): Promise<Lib> {
  return (lib ??= import('pdfjs-dist/legacy/build/pdf.min.mjs').then((m) => {
    const l = m as unknown as Lib;
    l.GlobalWorkerOptions.workerSrc = urlObrero;
    return l;
  }));
}
export const absoluto = (r: string) => new URL(r, location.href).href;

export async function abrirPdfjs(datos: Blob, clave?: string): Promise<PDFDocumentProxy> {
  const l = await pdfjs();
  const comun = {
    password: clave, cMapUrl: absoluto(V + 'pdfjs/cmaps/'), cMapPacked: true, standardFontDataUrl: absoluto(V + 'pdfjs/standard_fonts/'),
    wasmUrl: absoluto(V + 'pdfjs/wasm/'), iccUrl: absoluto(V + 'pdfjs/iccs/'), isEvalSupported: false, verbosity: 0,
  };
  const TROZO = 1 << 20;
  if (datos.size > 8 * TROZO) {
    class Rango extends l.PDFDataRangeTransport {
      requestDataRange(a: number, b: number) { datos.slice(a, b).arrayBuffer().then((x) => this.onDataRange(a, new Uint8Array(x))); }
    }
    const inicio = new Uint8Array(await datos.slice(0, TROZO).arrayBuffer());
    return l.getDocument({ ...comun, range: new Rango(datos.size, inicio), rangeChunkSize: TROZO, disableStream: true, disableAutoFetch: true }).promise;
  }
  return l.getDocument({ ...comun, data: new Uint8Array(await datos.arrayBuffer()) }).promise;
}

let turno: Promise<unknown> = Promise.resolve();
/** Pinta una página en un lienzo con el ancho dado (en píxeles reales). Los pintados van en fila. */
export function pintar(pagina: PDFPageProxy, lienzo: HTMLCanvasElement, ancho: number, { giro = 0, fondo = '#fff', conAnotaciones = true, sinCampos = false, vivo = () => true as boolean } = {}): Promise<boolean> {
  const tarea = async () => {
    if (!vivo()) return false;
    const l = await pdfjs();
    const base = pagina.getViewport({ scale: 1, rotation: (pagina.rotate + giro) % 360 });
    const vp = pagina.getViewport({ scale: ancho / base.width, rotation: (pagina.rotate + giro) % 360 });
    const tmp = document.createElement('canvas');
    tmp.width = Math.max(1, Math.round(vp.width)); tmp.height = Math.max(1, Math.round(vp.height));
    await pagina.render({ canvas: tmp, viewport: vp, background: fondo, annotationMode: !conAnotaciones ? l.AnnotationMode.DISABLE : sinCampos ? l.AnnotationMode.ENABLE_FORMS : l.AnnotationMode.ENABLE }).promise;
    if (!vivo()) return false;
    lienzo.width = tmp.width; lienzo.height = tmp.height;
    lienzo.getContext('2d')!.drawImage(tmp, 0, 0);
    tmp.width = tmp.height = 0;
    return true;
  };
  const r = turno.then(tarea, tarea);
  turno = r.catch(() => {});
  return r;
}
