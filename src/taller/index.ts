// Cada herramienta se descarga solo cuando se abre.
import type { Taller } from './tipos';
type M = Promise<{ default: Taller }>;
const de = (f: () => Promise<Record<string, unknown>>, k: string) => () => f().then((m) => ({ default: m[k] as Taller })) as M;
const org = () => import('./organizar'), paso = () => import('./paso'), marcar = () => import('./marcar'), desde = () => import('./desde'), apdf = () => import('./apdf'), ocr = () => import('./ocr'), escanear = () => import('./escanear'), censurar = () => import('./censurar'), editar = () => import('./editar'), formularios = () => import('./formularios'), firmar = () => import('./firmar'), comparar = () => import('./comparar'), traducir = () => import('./traducir'), resumir = () => import('./resumir');
export const TALLERES: Record<string, () => M> = {
  unir: de(org, 'unir'), dividir: de(org, 'dividir'), ordenar: de(org, 'ordenar'), extraer: de(org, 'extraer'), eliminar: de(org, 'eliminar'), rotar: de(org, 'rotar'),
  'word-a-pdf': de(apdf, 'word'), 'powerpoint-a-pdf': de(apdf, 'powerpoint'), 'excel-a-pdf': de(apdf, 'excel'), 'jpg-a-pdf': de(apdf, 'fotos'), 'html-a-pdf': de(apdf, 'web'),
  numerar: de(marcar, 'numerarT'), 'marca-de-agua': de(marcar, 'marcaT'), recortar: de(marcar, 'recortarT'),
  'pdf-a-word': de(desde, 'aWord'), 'pdf-a-powerpoint': de(desde, 'aPowerpoint'), 'pdf-a-excel': de(desde, 'aExcel'), 'pdf-a-jpg': de(desde, 'aImagen'), 'pdf-a-markdown': de(desde, 'aMd'),
  ocr: de(ocr, 'ocr'), escanear: de(escanear, 'escanear'), censurar: de(censurar, 'censurar'), editar: de(editar, 'editar'), formularios: de(formularios, 'formularios'), firmar: de(firmar, 'firmar'), comparar: de(comparar, 'comparar'), traducir: de(traducir, 'traducir'), resumir: de(resumir, 'resumir'),
  comprimir: de(paso, 'comprimir'), reparar: de(paso, 'reparar'), proteger: de(paso, 'proteger'), desbloquear: de(paso, 'desbloquear'), 'pdf-a-pdfa': de(paso, 'pdfa'),
};
