// Vocabulario del vídeo: lo que sabemos de un archivo, cómo se monta y cómo se guarda. El tiempo se cuenta igual que en el sonido.
import { duraMontado, type Parte, type Plan } from '../sonido/tipos';
export type Giro = 0 | 90 | 180 | 270;
export interface InfoV {
  dur: number; /** tal como se ve, ya girado */ w: number; h: number; fps: number; /** avc, hevc, vp9… */ codec: string; kbps: number; /** segundo en que empieza la imagen dentro del archivo */ ini: number;
  /** giro que lleva apuntado el archivo */ giro: Giro; f: 'mp4' | 'mov' | 'mkv' | 'webm' | 'ts'; hdr: boolean; /** este navegador sabe leer la imagen */ lee: boolean; sonido: { codec: string; kbps: number } | null;
}
/** Cómo cae la imagen original dentro del cuadro final. */
export interface Lienzo {
  w: number; h: number; giro?: Giro; /** reflejos después de girar */ espejo?: boolean; volteo?: boolean;
  /** lo que se conserva, de 0 a 1, ya girado */ recorte?: { x: number; y: number; w: number; h: number };
  ajuste?: 'cabe' | 'llena'; /** qué parte se ve al llenar, de 0 a 1 */ cx?: number; cy?: number; /** con «cabe», lo que rodea a la imagen */ fondo?: 'difumina' | string;
}
/** Dibujo que se pone encima, en píxeles del cuadro final. */
export interface Capa { b: Blob | ImageBitmap; x: number; y: number; w: number; h: number; a?: number; z?: number }
export interface PlanV { partes: Parte[]; vel?: number; lienzo: Lienzo; /** fotogramas por segundo como mucho */ fps?: number; /** abre y cierra desde negro */ entra?: number; sale?: number; /** null: sin sonido */ sonido: Plan | null }
export interface GuardaV { f: 'mp4' | 'mov' | 'webm'; kbps: number; /** del sonido */ akbps?: number }
export const duraV = (p: Pick<PlanV, 'partes' | 'vel'>) => duraMontado(p) / (p.vel ?? 1);
export const par = (n: number) => Math.max(2, Math.round(n / 2) * 2);
/** Tasa con la que un H.264 se ve bien a ese tamaño. */
export const kbpsBuena = (w: number, h: number, fps: number) => 8000 * ((w * h) / 2073600) ** 0.85 * (Math.max(10, fps) / 30) ** 0.55;
/** Para volver a guardar sin que se note: algo más que el original, sin pasarse de lo razonable. */
export const kbpsComo = (i: InfoV, w = i.w, h = i.h, fps = i.fps) => { const k = (w * h) / (i.w * i.h), f = /hevc|vp9|av1/.test(i.codec) ? 1.7 : 1.15; return Math.round(Math.max(300, Math.min(kbpsBuena(w, h, fps) * 1.5, Math.max(i.kbps * f * Math.min(1, k) ** 0.8, kbpsBuena(w, h, fps) * 0.35)))); };
/** Qué parte se ve en un instante del resultado y, si se está fundiendo con la siguiente, cuánto. */
export function enQue(p: Pick<PlanV, 'partes' | 'vel'>, t: number): { i: number; t: number; con?: { i: number; t: number; k: number } } {
  t *= p.vel ?? 1; const xs = p.partes; let k = 0; for (let i = 0; i < xs.length; i++) {
    const x = xs[i], l = x.b - x.a, sg = xs[i + 1], c = sg ? Math.min(sg.cruce ?? 0, l, sg.b - sg.a) : 0, en = t - k;
    if (en < l || i === xs.length - 1) { const q = Math.max(0, Math.min(l, en)); return { i, t: x.a + q, ...(c && q > l - c ? { con: { i: i + 1, t: sg.a + q - (l - c), k: (q - (l - c)) / c } } : {}) }; } k += l - c + (sg.hueco ?? 0);
  } return { i: 0, t: 0 };
}
