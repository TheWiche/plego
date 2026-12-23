import type { ComponentChildren, FunctionComponent } from 'preact';
import type { Doc } from '../nucleo/documento';
import type { Archivo } from '../nucleo/entrega';
import type { Herramienta } from '../herramientas/catalogo';

export interface Contexto { /** null = no se sabe cuánto falta */ avance: (f: number | null, texto?: string) => void; senal: AbortSignal }
export interface Salida {
  archivos: Archivo[]; titulo?: string; nota?: ComponentChildren; antes?: number; despues?: number; informe?: ComponentChildren;
  /** Nombre del ZIP cuando hay varios */ zip?: string;
  /** Para comparar a ojo: documento original y resultado, ambos PDF */ compara?: [Blob, Blob];
}
export interface Props<O = any> { h: Herramienta; docs: Doc[]; op: O; pon: (p: Partial<O>) => void; cambia: (d: Doc[]) => void; anade: (f: File[]) => void; lanza: () => void }
export interface Taller<O = any> {
  ini: (docs: Doc[]) => O | Promise<O>;
  /** Lo que se guarda como parte de un flujo (herramientas que no necesitan mirar el documento) */
  flujo?: boolean;
  Mesa?: FunctionComponent<Props<O>>;
  Panel?: FunctionComponent<Props<O>>;
  /** Sustituye el interior de la hoja inicial */
  Inicio?: FunctionComponent<{ alSoltar: (f: File[]) => void; ocupado: boolean; ponDocs: (d: Doc[]) => void }>;
  /** Pantalla propia en lugar del resultado normal */
  Final?: FunctionComponent<{ salida: Salida; docs: Doc[]; op: O; pon: (p: Partial<O>) => void; otra: () => void; ajusta: () => void; h: Herramienta }>;
  falta?: (docs: Doc[], op: O) => string | null | undefined | false;
  etiqueta?: (docs: Doc[], op: O) => string;
  hace: (docs: Doc[], op: O, c: Contexto) => Promise<Salida>;
  conBloqueo?: boolean; sinRevisar?: boolean; minimo?: number; maximo?: number;
  /** En el móvil, abrir las opciones al empezar */ panelAbierto?: boolean;
  /** La mesa ocupa todo y no se desplaza (visores) */ fija?: boolean;
}
export const reparte = (avance: Contexto['avance'], i: number, n: number, texto?: string) => (f: number | null, t?: string) => avance(f === null ? null : (i + f) / n, n > 1 ? `${texto ? texto + ' · ' : ''}${i + 1} de ${n}` : t);
