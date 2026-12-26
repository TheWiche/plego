// Un documento que está sobre la mesa: sus bytes, su tipo y lo que sabemos de él.
import { signal, type Signal } from '@preact/signals';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { extension, tipoDe, type Tipo } from '../herramientas/catalogo';
import { abrirPdfjs } from './pdfjs';
import { motor } from '../motor/cliente';
import { Aviso, uid } from './util';

export interface Doc {
  id: string; nombre: string; tipo: Tipo; datos: Blob; peso: number;
  paginas: Signal<number>; giro: Signal<number>;
  /** El original estaba cifrado; `datos` ya va descifrado */
  cifrado?: boolean; clave?: string; bloqueado?: boolean;
}
const pdfs = new WeakMap<Blob, Promise<PDFDocumentProxy>>();
export const pdfDe = (d: { datos: Blob }) => {
  let p = pdfs.get(d.datos);
  if (!p) { p = abrirPdfjs(d.datos); pdfs.set(d.datos, p); p.catch(() => pdfs.delete(d.datos)); }
  return p;
};
export const bytes = async (b: Blob) => new Uint8Array(await b.arrayBuffer());

/** Pide la contraseña con la interfaz; la registra el componente de diálogo. */
export const pedirClave: { fn: (nombre: string, repetida: boolean) => Promise<string | null> } = { fn: async () => null };

async function buscaCifrado(b: Blob) {
  // /Encrypt siempre viaja sin comprimir en el tráiler o en el diccionario de la tabla de referencias
  const PASO = 4 << 20;
  const cola = await b.slice(Math.max(0, b.size - 2048)).text();
  if (cola.includes('/Encrypt')) return true;
  const deco = new TextDecoder('latin1');
  for (let i = 0; i < b.size; i += PASO) if (deco.decode(await b.slice(i, i + PASO + 16).arrayBuffer()).includes('/Encrypt')) return true;
  return false;
}

export interface OpcionesAbrir { conBloqueo?: boolean; sinRevisar?: boolean; /** para las herramientas de vídeo: interesa la imagen, tenga o no sonido */ video?: boolean }
export async function abrir(f: File | Blob, nombre = (f as File).name ?? 'documento.pdf', op: OpcionesAbrir = {}): Promise<Doc> {
  let tipo = tipoDe(nombre, f.type);
  if (!tipo) {
    const cab = new TextDecoder('latin1').decode(await f.slice(0, 1024).arrayBuffer());
    if (cab.includes('%PDF-')) tipo = 'pdf';
    else throw new Aviso(`Plego no reconoce el formato de «${nombre}».`);
  }
  if (!f.size) throw new Aviso(`«${nombre}» está vacío.`);
  const d: Doc = { id: uid(), nombre, tipo, datos: f, peso: f.size, paginas: signal(tipo === 'imagen' ? 1 : 0), giro: signal(0) };
  if (tipo === 'video' && op.video) { if (!op.sinRevisar) await (await import('../video/video')).abreV(d); return d; }
  if (tipo === 'audio' || tipo === 'video') { if (!op.sinRevisar) await (await import('../sonido/sonido')).infoDe(d); return d; }
  if (tipo === 'imagen' && !op.sinRevisar && !(await (await import('./fotos')).esImagen(f, nombre))) throw new Aviso(`«${nombre}» no es una imagen o está dañada.`);
  if (tipo !== 'pdf' || op.sinRevisar) return d;
  if (await buscaCifrado(f)) {
    d.cifrado = true;
    const m = motor(), orig = await bytes(f);
    let abierto: Uint8Array | null = await m.descifrar(orig, '').catch(() => null);
    if (!abierto) {
      d.bloqueado = true;
      if (op.conBloqueo) return d;
      for (let n = 0; !abierto; n++) {
        const clave = await pedirClave.fn(nombre, n > 0);
        if (clave === null) throw new Aviso(`«${nombre}» necesita su contraseña para abrirse.`);
        abierto = await m.descifrar(orig, clave).catch(() => null);
        if (abierto) d.clave = clave;
      }
      d.bloqueado = false;
    }
    d.datos = new Blob([abierto as BlobPart], { type: 'application/pdf' });
  }
  try { d.paginas.value = (await pdfDe(d)).numPages; }
  catch {
    // Último recurso: que qpdf reconstruya la estructura
    const arreglado = await motor().sanear(await bytes(d.datos)).catch(() => null);
    if (!arreglado) throw new Aviso(`«${nombre}» está dañado. Prueba con Reparar PDF.`);
    d.datos = new Blob([arreglado as BlobPart], { type: 'application/pdf' });
    try { d.paginas.value = (await pdfDe(d)).numPages; } catch { throw new Aviso(`«${nombre}» está dañado. Prueba con Reparar PDF.`); }
  }
  return d;
}
export const esPdf = (d: Doc) => d.tipo === 'pdf';
export { extension };
