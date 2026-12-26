import { zipSync } from 'fflate';

export interface Archivo { nombre: string; datos: Blob }
export const MIME: Record<string, string> = {
  mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', mkv: 'video/x-matroska', mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', m4r: 'audio/x-m4r', ogg: 'audio/ogg', flac: 'audio/flac', srt: 'application/x-subrip', vtt: 'text/vtt;charset=utf-8', gif: 'image/gif', avif: 'image/avif', svg: 'image/svg+xml', jpeg: 'image/jpeg', pdf: 'application/pdf', zip: 'application/zip', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', md: 'text/markdown;charset=utf-8', txt: 'text/plain;charset=utf-8', csv: 'text/csv;charset=utf-8', html: 'text/html;charset=utf-8',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};
export const archivo = (nombre: string, bytes: BlobPart | Uint8Array): Archivo =>
  ({ nombre, datos: new Blob([bytes as BlobPart], { type: MIME[nombre.split('.').pop()!.toLowerCase()] ?? 'application/octet-stream' }) });

/** Avisa a la página de que alguien se ha llevado un archivo. */
export const BAJADO = 'plego-bajado';
export function descargar({ nombre, datos }: Archivo) {
  const u = URL.createObjectURL(datos);
  const a = Object.assign(document.createElement('a'), { href: u, download: nombre });
  document.body.append(a); a.click(); a.remove(); dispatchEvent(new Event(BAJADO));
  setTimeout(() => URL.revokeObjectURL(u), 60_000);
}
/** Evita nombres repetidos dentro de un ZIP. */
export function sinRepetir(xs: Archivo[]): Archivo[] {
  const vistos = new Map<string, number>();
  return xs.map((x) => {
    const n = vistos.get(x.nombre) ?? 0; vistos.set(x.nombre, n + 1);
    return n ? { ...x, nombre: x.nombre.replace(/(\.[^.]+)?$/, ` (${n + 1})$1`) } : x;
  });
}
export async function comprimirZip(nombre: string, xs: Archivo[]): Promise<Archivo> {
  const dic: Record<string, [Uint8Array, { level: 0 | 6 }]> = {};
  for (const x of sinRepetir(xs)) dic[x.nombre] = [new Uint8Array(await x.datos.arrayBuffer()), { level: /\.(md|txt|csv|html|xml|srt|vtt|wav)$/i.test(x.nombre) ? 6 : 0 }];
  return archivo(nombre, zipSync(dic));
}
export const puedeCompartir = (xs: Archivo[]) => {
  try { return !!navigator.canShare?.({ files: xs.map((x) => new File([x.datos], x.nombre, { type: x.datos.type.split(';')[0] })) }); } catch { return false; }
};
export async function compartir(xs: Archivo[]) {
  try { await navigator.share({ files: xs.map((x) => new File([x.datos], x.nombre, { type: x.datos.type.split(';')[0] })) }); dispatchEvent(new Event(BAJADO)); return true; }
  catch (e) { return (e as Error).name === 'AbortError'; }
}
