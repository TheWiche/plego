// Órdenes de impresión: lo que se dibuja en cada página, en píxeles CSS con el origen arriba a la izquierda.
import type { Familia } from '../base';
export type Op =
  | { k: 'caja'; x: number; y: number; w: number; h: number; c: string; a: number; r?: number[] }
  | { k: 'marco'; x: number; y: number; w: number; h: number; g: number; c: string; a: number; r?: number[]; d?: number[] }
  | { k: 'raya'; x: number; y: number; x2: number; y2: number; g: number; c: string; a: number; d?: number[] }
  | { k: 'poli'; x: number; y: number; w: number; h: number; d: string; c?: string; a: number; bc?: string; g?: number; ba?: number; t?: number[]; /** relleno sin huecos entre trazados que se pisan */ nz?: boolean }
  /** `y` es la línea base; cada trozo lleva su posición y su anchura en pantalla */
  | { k: 'texto'; y: number; tam: number; f: Familia; b: boolean; i: boolean; c: string; a: number; t: [x: number, s: string, w: number][]; sep?: number; /** texto en vertical: x e y intercambian su papel */ v?: 1 | -1; alto: number }
  | { k: 'foto'; x: number; y: number; w: number; h: number; n: number; a: number }
  | { k: 'url'; x: number; y: number; w: number; h: number; u: string }
  | { k: 'mete'; x: number; y: number; w: number; h: number; r?: number[]; /** trazado en proporción 0..1 */ p?: string; nz?: boolean }
  | { k: 'gira'; g: number; x: number; y: number; sx?: number; sy?: number }
  | { k: 'saca' };
export interface Hoja { ancho: number; alto: number; /** puntos por píxel */ esc: number; ops: Op[] }
export interface Marca { t: string; n: number; hoja: number; y: number }
export interface Impresion { hojas: Hoja[]; fotos: Uint8Array[]; titulo?: string; idioma?: string; marcas?: Marca[]; /** destinos internos: id → hoja e y */ anclas?: Record<string, [number, number]> }
