// qpdf 12 en WebAssembly. Cada llamada usa una instancia nueva: el binario se compila una sola vez.
import crear from '@neslinesli93/qpdf-wasm';
import { Aviso } from '../nucleo/util';
import { RAIZ } from '../nucleo/idioma';

const RUTA = RAIZ + 'vendor/qpdf.wasm';
let modulo: Promise<WebAssembly.Module> | null = null;
const compilar = () => (modulo ??= fetch(RUTA).then(async (r) => WebAssembly.compile(await r.arrayBuffer())));
// El paquete siempre vuelve a compilar su binario; aquí se le entrega el módulo ya compilado.
const original = WebAssembly.instantiateStreaming;
if (original) WebAssembly.instantiateStreaming = async (fuente: any, imp?: WebAssembly.Imports) => {
  const r: Response = await fuente;
  if (!r.url.endsWith('vendor/qpdf.wasm')) return original.call(WebAssembly, r, imp);
  r.body?.cancel().catch(() => {});
  const module = await compilar();
  return { module, instance: await WebAssembly.instantiate(module, imp) };
};

export interface SalidaQpdf { codigo: number; texto: string; archivos: Record<string, Uint8Array> }
export async function qpdf(args: string[], entradas: Record<string, Uint8Array>, salidas: string[] = []): Promise<SalidaQpdf> {
  await compilar();
  const lineas: string[] = [];
  const q: any = await (crear as any)({
    noInitialRun: true,
    print: (t: string) => lineas.push(t),
    printErr: (t: string) => lineas.push(t),
    locateFile: () => new URL(RUTA, self.location.origin).href,
  });
  for (const [k, v] of Object.entries(entradas)) q.FS.writeFile(k, v);
  let codigo: number;
  const calla = console.error; console.error = (...x: unknown[]) => { lineas.push(x.join(' ')); };
  try { codigo = q.callMain(args); } catch (e: any) { codigo = typeof e?.status === 'number' ? e.status : 2; } finally { console.error = calla; }
  const archivos: Record<string, Uint8Array> = {};
  for (const s of salidas) try { archivos[s] = q.FS.readFile(s); } catch { /* no se generó */ }
  return { codigo, texto: lineas.join('\n'), archivos };
}
/** Ejecuta qpdf con un único resultado; código 3 = terminado con avisos, que es válido. */
export async function qpdfUno(args: string[], entradas: Record<string, Uint8Array>): Promise<Uint8Array> {
  const r = await qpdf([...args, 'salida.pdf'], entradas, ['salida.pdf']);
  const out = r.archivos['salida.pdf'];
  if (!out || !(r.codigo === 0 || r.codigo === 3)) {
    if (/password/i.test(r.texto)) throw new Aviso('La contraseña no es correcta.');
    throw new Error(r.texto || 'No se ha podido procesar el PDF');
  }
  return out;
}
