// Vocabulario del sonido: lo que sabemos de un archivo, lo que se quiere hacer con él y cómo guardarlo.
export interface Etiquetas { titulo?: string; autor?: string; album?: string; caratula?: { data: Uint8Array; mimeType: string } }
export interface Info { dur: number; sr: number; ch: number; /** mp3, aac, opus, pcm… */ codec: string; kbps: number; video: boolean; tags: Etiquetas }
/** Dibujo del sonido: pico y volumen medio de cada paso, de 0 a 1. */
export interface Onda { pasos: number; n: number; pico: Float32Array; rms: Float32Array; lista: boolean; /** volumen percibido (LUFS) y pico máximo (dB) */ lufs: number; techo: number }
export interface Parte {
  /** fuente (id del documento) y tramo en segundos */ d: string; a: number; b: number;
  entra?: number; sale?: number; gana?: number;
  /** segundos de silencio antes, o de mezcla con la anterior */ hueco?: number; cruce?: number;
}
export interface Plan {
  partes: Parte[]; ch?: 1 | 2; sr?: number;
  /** voz: red neuronal; fondo: ruido constante. k de 0 a 1 */ ruido?: { modo: 'voz' | 'fondo'; k: number };
  /** 1 = normal */ vel?: number; /** semitonos */ tono?: number; /** el tono cambia con la velocidad, como una cinta */ cinta?: boolean;
  /** iguala partes flojas y fuertes, 0 a 1 */ nivela?: number; /** decibelios */ gana?: number; limita?: boolean;
  entra?: number; sale?: number;
  /** otro sonido que va por debajo, como una música */ fondo?: Plan;
}
export type Formato = 'mp3' | 'm4a' | 'ogg' | 'wav' | 'flac' | 'm4r';
export interface Guardar { f: Formato; kbps?: number; bits?: 16 | 24; tags?: Etiquetas }
export interface Bloque { c: Float32Array[]; n: number }
export const PASOS = 100;
export const db = (x: number) => 20 * Math.log10(Math.max(1e-7, x)), lineal = (d: number) => 10 ** (d / 20);
/** Lo que dura un plan una vez montado. */
export function duraMontado(p: Plan) { let t = 0; p.partes.forEach((x, i) => { t += x.b - x.a + (i ? (x.hueco ?? 0) - Math.min(x.cruce ?? 0, x.b - x.a, p.partes[i - 1].b - p.partes[i - 1].a) : 0); }); return Math.max(0, t); }
export const dura = (p: Plan) => duraMontado(p) / (p.vel ?? 1);
/** Del reloj del resultado al punto del original que suena. */
export function dondeSuena(p: Plan, t: number): { i: number; t: number } { t *= p.vel ?? 1; let k = 0; for (let i = 0; i < p.partes.length; i++) { const x = p.partes[i], l = x.b - x.a, c = i ? Math.min(x.cruce ?? 0, l, p.partes[i - 1].b - p.partes[i - 1].a) : 0; k += i ? (x.hueco ?? 0) - c : 0; if (t < k + l || i === p.partes.length - 1) return { i, t: x.a + Math.max(0, Math.min(l, t - k)) }; k += l; } return { i: 0, t: 0 }; }
/** Y al revés. Si ese punto no sale en el resultado, el siguiente que sí. */
export function cuandoSuena(p: Plan, d: string, s: number): number { let k = 0; for (let i = 0; i < p.partes.length; i++) { const x = p.partes[i], l = x.b - x.a, c = i ? Math.min(x.cruce ?? 0, l, p.partes[i - 1].b - p.partes[i - 1].a) : 0; k += i ? (x.hueco ?? 0) - c : 0; if (x.d === d && s < x.b) return (k + Math.max(0, s - x.a)) / (p.vel ?? 1); k += l; } return k / (p.vel ?? 1); }
