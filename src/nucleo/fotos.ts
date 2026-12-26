// Abre cualquier imagen: también HEIC del iPhone, TIFF de varias páginas, SVG, Photoshop y RAW de cámara.
import { RAW, extension } from '../herramientas/catalogo';
import { Aviso } from './util';

const JPG = (b: Uint8Array) => b[0] === 0xff && b[1] === 0xd8, PNG = (b: Uint8Array) => b[0] === 0x89 && b[1] === 0x50;
const tipoReal = (b: Uint8Array) => { const s = String.fromCharCode(...b.subarray(0, 16)); return JPG(b) ? 'jpg' : PNG(b) ? 'png' : s.startsWith('8BPS') ? 'psd' : /^FUJIFILM|ftypcrx/.test(s.replace(/^[\s\S]{4}(?=ftyp)/, '')) ? 'raw' : /^(II\*\0|MM\0\*)/.test(s) ? 'tiff' : /ftyp(heic|heix|hevc|heim|heis|hevm|mif1|msf1)/.test(s) ? 'heic' : 'otro'; };
async function heic(b: Uint8Array): Promise<ImageBitmap> {
  const lib = ((await import('libheif-js/wasm-bundle')) as any).default, d = new lib.HeifDecoder(), xs = d.decode(b); if (!xs.length) throw new Aviso('Esta foto HEIC no se puede leer.'); const im = xs[0], w = im.get_width(), h = im.get_height(), datos = new ImageData(w, h);
  await new Promise<void>((ok, no) => im.display(datos, (r: unknown) => (r ? ok() : no(new Aviso('Esta foto HEIC no se puede leer.'))))); return createImageBitmap(datos);
}
async function tiff(b: Uint8Array): Promise<ImageBitmap[]> {
  const U = ((await import('utif2')) as any).default ?? (await import('utif2')), buf = b.slice().buffer, out: ImageBitmap[] = []; for (const f of U.decode(buf)) { if (!f.t256) continue; U.decodeImage(buf, f); if (!f.width) continue; out.push(await createImageBitmap(new ImageData(new Uint8ClampedArray(U.toRGBA8(f)), f.width, f.height))); } if (!out.length) throw new Aviso('Este TIFF no se puede leer.'); return out;
}
const deCuadro = (c: { w: number; h: number; d: Uint8ClampedArray }) => createImageBitmap(new ImageData(c.d as any, c.w, c.h));
/** Todas las imágenes de un TIFF. */
export const hojasTiff = async (b: Blob) => tiff(new Uint8Array(await b.arrayBuffer()));
async function svg(b: Blob): Promise<ImageBitmap> { const u = URL.createObjectURL(new Blob([b], { type: 'image/svg+xml' })); try { const i = new Image(); i.src = u; await i.decode(); const e = Math.max(1, 1600 / Math.max(i.naturalWidth || 800, i.naturalHeight || 800)), c = document.createElement('canvas'); c.width = Math.round((i.naturalWidth || 800) * e); c.height = Math.round((i.naturalHeight || 800) * e); c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height); return createImageBitmap(c); } finally { URL.revokeObjectURL(u); } }

/** Imagen lista para dibujar, ya derecha según la cámara. `max` limita el lado mayor. */
export async function aMapa(f: Blob, nombre = '', max = 0): Promise<ImageBitmap> {
  const b = new Uint8Array(await f.slice(0, 32).arrayBuffer()), t = tipoReal(b); let m: ImageBitmap;
  if (t === 'raw' || RAW.includes(extension(nombre))) m = await (await import('../imagen/crudo')).crudo(f, nombre, max); else if (t === 'psd') m = await deCuadro((await import('../imagen/psd')).psd(new Uint8Array(await f.arrayBuffer())));
  else if (t === 'tiff') m = (await tiff(new Uint8Array(await f.arrayBuffer())))[0]; else if (extension(nombre) === 'svg' || f.type === 'image/svg+xml') m = await svg(f);
  else { const directo = await createImageBitmap(f, { imageOrientation: 'from-image' }).catch(() => null); if (directo) m = directo; else if (t === 'heic') m = await heic(new Uint8Array(await f.arrayBuffer())); else throw new Aviso(`«${nombre || 'La imagen'}» no se puede leer.`); }
  if (max && Math.max(m.width, m.height) > max) { const e = max / Math.max(m.width, m.height), r = await createImageBitmap(m, { resizeWidth: Math.max(1, Math.round(m.width * e)), resizeHeight: Math.max(1, Math.round(m.height * e)), resizeQuality: 'medium' }); m.close(); return r; } return m;
}
/** true si es una imagen de verdad. Se mira la firma; solo se intenta abrir lo que no se reconoce. */
export async function esImagen(f: Blob, nombre: string): Promise<boolean> { const b = new Uint8Array(await f.slice(0, 32).arrayBuffer()), s = String.fromCharCode(...b); if (tipoReal(b) !== 'otro' || RAW.includes(extension(nombre)) || /^(GIF8|RIFF[\s\S]{4}WEBP|[\s\S]{4}ftypavi)/.test(s)) return true; return aMapa(f, nombre, 64).then((m) => (m.close(), true), () => false); }
export async function deMapa(m: ImageBitmap | HTMLCanvasElement | OffscreenCanvas, tipo: 'image/jpeg' | 'image/png' = 'image/jpeg', q = 0.92): Promise<Blob> { const c = document.createElement('canvas'); c.width = m.width; c.height = m.height; const x = c.getContext('2d')!; if (tipo === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } x.drawImage(m as CanvasImageSource, 0, 0); return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('lienzo'))), tipo, q)); }
/** JPG y PNG pasan tal cual; lo demás se convierte. Un TIFF puede dar varias páginas. */
export async function normaliza(f: Blob, nombre: string): Promise<Uint8Array[]> {
  const b = new Uint8Array(await f.arrayBuffer()), t = tipoReal(b); if (t === 'jpg' || t === 'png') return [b];
  const ms = t === 'tiff' && !RAW.includes(extension(nombre)) ? await tiff(b) : [await aMapa(f, nombre)]; const alfa = /^(svg|psd)$/.test(extension(nombre)) || /webp|gif|avif/.test(f.type); const out: Uint8Array[] = []; for (const m of ms) { out.push(new Uint8Array(await (await deMapa(m, alfa ? 'image/png' : 'image/jpeg', 0.93)).arrayBuffer())); m.close(); } return out;
}
