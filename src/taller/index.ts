// Cada herramienta se descarga solo cuando se abre.
import type { Taller } from './tipos';
type M = Promise<{ default: Taller }>;
const de = (f: () => Promise<Record<string, unknown>>, k: string) => () => f().then((m) => ({ default: m[k] as Taller })) as M;
const org = () => import('./organizar'), paso = () => import('./paso'), marcar = () => import('./marcar');
export const TALLERES: Record<string, () => M> = {
  unir: de(org, 'unir'), dividir: de(org, 'dividir'), ordenar: de(org, 'ordenar'), extraer: de(org, 'extraer'), eliminar: de(org, 'eliminar'), rotar: de(org, 'rotar'),
  numerar: de(marcar, 'numerarT'), 'marca-de-agua': de(marcar, 'marcaT'), recortar: de(marcar, 'recortarT'),
  comprimir: de(paso, 'comprimir'), reparar: de(paso, 'reparar'), proteger: de(paso, 'proteger'), desbloquear: de(paso, 'desbloquear'), 'pdf-a-pdfa': de(paso, 'pdfa'),
};
