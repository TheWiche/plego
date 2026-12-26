// Cada herramienta se descarga solo cuando se abre.
import type { Taller } from './tipos';
type M = Promise<{ default: Taller }>;
const de = (f: () => Promise<Record<string, unknown>>, k: string) => () => f().then((m) => ({ default: m[k] as Taller })) as M;
const org = () => import('./organizar'), paso = () => import('./paso'), marcar = () => import('./marcar'), desde = () => import('./desde'), apdf = () => import('./apdf'), ocr = () => import('./ocr'), escanear = () => import('./escanear'), censurar = () => import('./censurar'), editar = () => import('./editar'), formularios = () => import('./formularios'), firmar = () => import('./firmar'), comparar = () => import('./comparar'), traducir = () => import('./traducir'), resumir = () => import('./resumir');
const forma = () => import('./img/forma'), formatos = () => import('./img/formatos');
const mejora = () => import('./audio/mejorar'), sonidos = () => import('./audio/formatos');
const imagenV = () => import('./video/imagen'), pesoV = () => import('./video/peso'), gifV = () => import('./video/gif');
export const TALLERES: Record<string, () => M> = {
  unir: de(org, 'unir'), dividir: de(org, 'dividir'), ordenar: de(org, 'ordenar'), extraer: de(org, 'extraer'), eliminar: de(org, 'eliminar'), rotar: de(org, 'rotar'),
  'word-a-pdf': de(apdf, 'word'), 'powerpoint-a-pdf': de(apdf, 'powerpoint'), 'excel-a-pdf': de(apdf, 'excel'), 'jpg-a-pdf': de(apdf, 'fotos'), 'html-a-pdf': de(apdf, 'web'),
  numerar: de(marcar, 'numerarT'), 'marca-de-agua': de(marcar, 'marcaT'), recortar: de(marcar, 'recortarT'),
  'pdf-a-word': de(desde, 'aWord'), 'pdf-a-powerpoint': de(desde, 'aPowerpoint'), 'pdf-a-excel': de(desde, 'aExcel'), 'pdf-a-jpg': de(desde, 'aImagen'), 'pdf-a-markdown': de(desde, 'aMd'),
  ocr: de(ocr, 'ocr'), escanear: de(escanear, 'escanear'), censurar: de(censurar, 'censurar'), editar: de(editar, 'editar'), formularios: de(formularios, 'formularios'), firmar: de(firmar, 'firmar'), comparar: de(comparar, 'comparar'), traducir: de(traducir, 'traducir'), resumir: de(resumir, 'resumir'),
  comprimir: de(paso, 'comprimir'), reparar: de(paso, 'reparar'), proteger: de(paso, 'proteger'), desbloquear: de(paso, 'desbloquear'), 'pdf-a-pdfa': de(paso, 'pdfa'),
  'i-comprimir': de(() => import('./img/comprimir'), 'comprimir'), 'i-redimensionar': de(() => import('./img/redimensionar'), 'redimensionar'), 'i-recortar': de(forma, 'recortar'), 'i-girar': de(forma, 'girar'), 'i-a-jpg': de(formatos, 'aJpg'), 'i-desde-jpg': de(formatos, 'desdeJpg'),
  'i-ampliar': de(() => import('./img/ampliar'), 'ampliar'), 'i-fondo': de(() => import('./img/fondo'), 'fondo'), 'i-caras': de(() => import('./img/caras'), 'caras'), 'i-marca': de(() => import('./img/marca'), 'marca'), 'i-editor': de(() => import('./img/editor'), 'editor'), 'i-meme': de(() => import('./img/meme'), 'meme'), 'i-html': de(() => import('./img/web'), 'web'),
  'a-cortar': de(() => import('./audio/cortar'), 'cortar'), 'a-unir': de(() => import('./audio/unir'), 'unir'), 'a-silencios': de(() => import('./audio/silencios'), 'silenciosT'), 'a-tono': de(() => import('./audio/tono'), 'tono'), 'a-grabar': de(() => import('./audio/grabar'), 'grabar'), 'a-texto': de(() => import('./audio/texto'), 'texto'),
  'a-volumen': de(mejora, 'volumenT'), 'a-ruido': de(mejora, 'ruidoT'), 'a-velocidad': de(mejora, 'velocidadT'), 'a-convertir': de(sonidos, 'convertir'), 'a-comprimir': de(sonidos, 'comprimir'), 'a-video': de(sonidos, 'video'),
  'v-cortar': de(() => import('./video/cortar'), 'cortar'), 'v-unir': de(() => import('./video/unir'), 'unir'), 'v-velocidad': de(imagenV, 'velocidad'), 'v-encuadre': de(imagenV, 'encuadre'), 'v-girar': de(imagenV, 'girar'), 'v-marca': de(imagenV, 'marca'), 'v-subtitulos': de(() => import('./video/subtitulos'), 'subtitulos'), 'v-sonido': de(() => import('./video/sonido'), 'sonido'), 'v-grabar': de(() => import('./video/grabar'), 'grabar'),
  'v-comprimir': de(pesoV, 'comprimir'), 'v-convertir': de(pesoV, 'convertir'), 'v-gif': de(gifV, 'aGif'), 'v-desde-gif': de(gifV, 'deGif'), 'v-fotogramas': de(gifV, 'fotogramas'),
};
