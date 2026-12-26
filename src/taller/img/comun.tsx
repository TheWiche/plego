// Lo que comparten las herramientas de imagen.
import type { Doc } from '../../nucleo/documento';
import { Aviso, Cancelado, enCola, plural } from '../../nucleo/util';
import { aArchivo, procesa, type Cambio, type Guardar, type Lista } from '../../imagen/foto';
import { MAX } from '../../imagen/taller';
import type { Archivo } from '../../nucleo/entrega';
import type { Contexto, Salida } from '../tipos';
export const NOMBRE_F: Record<string, string> = { jpg: 'JPG', png: 'PNG', webp: 'WebP', avif: 'AVIF', gif: 'GIF', svg: 'SVG', otro: '' };
export const varias = (n: number, uno: string, muchos: (n: number) => string) => (n > 1 ? muchos(n) : uno);
/** Pasa todas las fotos por el mismo camino, varias a la vez, y arma la salida. */
export async function todas(docs: Doc[], { avance, senal }: Contexto, f: (d: Doc, av: (f: number) => void, i: number) => Promise<Lista>, sufijo = ''): Promise<{ as: Archivo[]; ls: Lista[] }> {
  const pr = new Array(docs.length).fill(0), pon = () => avance(pr.reduce((a, b) => a + b, 0) / docs.length, docs.length > 1 ? `${pr.filter((x) => x >= 1).length} de ${docs.length}` : undefined); avance(docs.length > 1 ? 0 : null, docs.length > 1 ? `0 de ${docs.length}` : 'Trabajando la imagen');
  const ls = await enCola(docs, MAX(), async (d, i) => { if (senal.aborted) throw new Cancelado(); const l = await f(d, (x) => { pr[i] = Math.min(0.99, x); pon(); }, i).catch((e) => { throw e instanceof Aviso && docs.length > 1 ? new Aviso(`${e.message} Quítala de la lista para seguir con las demás.`) : e; }); pr[i] = 1; pon(); return l; }); return { ls, as: ls.map((l, i) => aArchivo(docs[i], l, sufijo)) };
}
/** Herramienta que aplica un cambio a cada foto. */
export const aplica = (cambio: (d: Doc, i: number) => Cambio | Promise<Cambio>, g: Guardar, sufijo: string, zip: string, titulo: (n: number) => string) => async (docs: Doc[], c: Contexto): Promise<Salida> => { const { as, ls } = await todas(docs, c, async (d, av, i) => procesa(d, await cambio(d, i), g, c.senal, av), sufijo); return { archivos: as, zip, titulo: titulo(as.length), nota: ls.length === 1 ? `${ls[0].w} × ${ls[0].h} píxeles` : undefined }; };
export const imagenes = (n: number) => plural(n, 'imagen', 'imágenes');
