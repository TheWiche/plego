import type { Plantilla } from '../tipos'; import { CV } from './cv'; import { NEGOCIO } from './negocio'; import { FIESTA } from './fiesta'; import { REDES } from './redes'; import { LAMINAS } from './laminas';
export const PLANTILLAS: Plantilla[] = [...CV, ...NEGOCIO, ...FIESTA, ...REDES, ...LAMINAS];
