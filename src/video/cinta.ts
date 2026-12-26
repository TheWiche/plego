// La cinta: abre un vídeo, saca sus fotogramas hacia delante y los coloca en el cuadro final. Lo comparten la vista previa y el hilo que guarda.
import { BlobSource, Input, MATROSKA, MP4, MPEG_TS, QTFF, VideoSampleSink, WEBM, type InputVideoTrack, type VideoSample } from 'mediabunny';
import { largo } from '../nucleo/largo';
import type { Capa, Giro, InfoV, Lienzo, PlanV } from './tipos';
import { duraV, enQue } from './tipos';
type Lz = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export interface Abierto { inp: Input; pista: InputVideoTrack; info: InfoV }
export const entrada = (b: Blob) => new Input({ source: new BlobSource(b), formats: [MP4, QTFF, MATROSKA, WEBM, MPEG_TS] });
export async function abreVideo(b: Blob): Promise<Abierto> {
  const inp = entrada(b); let pista: InputVideoTrack | null; try { pista = await inp.getPrimaryVideoTrack(); } catch { throw new Error('formato'); } if (!pista) throw new Error('sinimagen');
  const codec = (await pista.getCodec()) ?? '', son = await inp.getPrimaryAudioTrack().catch(() => null), [w, h, giro, ini0, lee, fmt, hdr] = await Promise.all([pista.getDisplayWidth(), pista.getDisplayHeight(), pista.getRotation(), pista.getFirstTimestamp(), typeof VideoDecoder === 'undefined' ? false : pista.canDecode().catch(() => false), inp.getFormat(), pista.hasHighDynamicRange().catch(() => false)]), ini = Math.max(0, ini0);
  const mp4 = /mp4|quick/i.test(fmt.name), fv = await largo(pista, mp4), fa = son ? await largo(son, mp4).catch(() => 0) : 0, dur = Math.max(0.04, Math.max(fv, fa) - ini);
  let fps = 30, kbps = Math.round((b.size * 8) / dur / 1000); try { const e = await pista.computePacketStats(240); if (e.averagePacketRate > 0) fps = Math.min(240, e.averagePacketRate); if (e.averageBitrate) kbps = Math.min(kbps, Math.round(e.averageBitrate / 1000)); } catch { /* se queda lo del archivo */ }
  let sonido: InfoV['sonido'] = null; if (son) { let k = 128; try { k = Math.round((await son.computePacketStats(200)).averageBitrate / 1000); } catch { /* no lo dice */ } sonido = { codec: (await son.getCodec()) ?? '', kbps: k }; }
  const n = fmt.name.toLowerCase(); return { inp, pista, info: { dur, w: Math.round(w), h: Math.round(h), fps, codec, kbps, ini, giro: giro as Giro, hdr, lee, sonido, f: /quick/.test(n) ? 'mov' : /webm/.test(n) ? 'webm' : /matroska/.test(n) ? 'mkv' : /ts|transport/.test(n) ? 'ts' : 'mp4' } };
}
/** Fotogramas hacia delante sin volver a empezar. El que devuelve vale hasta la próxima llamada. */
export class Cinta {
  private it: AsyncGenerator<VideoSample, void, unknown> | null = null; private ya: VideoSample | null = null; private luego: VideoSample | null = null; private sk: VideoSampleSink;
  constructor(public v: Abierto) { this.sk = new VideoSampleSink(v.pista); }
  private toma = async () => { const r = await this.it!.next(); return r.done ? null : r.value; };
  async en(t: number): Promise<VideoSample | null> {
    t += this.v.info.ini + 1e-4; if (!this.it || !this.ya || t < this.ya.timestamp - 0.0005 || (this.luego && t > this.luego.timestamp + 2.5)) { if (!(this.ya && !this.luego && this.it && t >= this.ya.timestamp)) { this.para(); this.it = this.sk.samples(Math.max(t, await this.primero())); this.ya = await this.toma(); this.luego = this.ya && (await this.toma()); } }
    while (this.luego && this.luego.timestamp <= t) { this.ya?.close(); this.ya = this.luego; this.luego = await this.toma(); } return this.ya;
  }
  private pri: number | null = null; private async primero() { return (this.pri ??= await this.v.pista.getFirstTimestamp()); }
  /** Todos los fotogramas de un tramo, con su segundo. */
  async *tramo(a: number, b: number): AsyncGenerator<{ s: VideoSample; t: number }> { const { ini } = this.v.info; for await (const s of this.sk.samples(Math.max(a + ini, await this.primero()), b + ini)) yield { s, t: Math.max(a, s.timestamp - ini) }; }
  para() { void this.it?.return(undefined); this.it = null; this.ya?.close(); this.luego?.close(); this.ya = this.luego = null; }
  cierra() { this.para(); }
}
const mini = (w: number, h: number) => (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h })) as OffscreenCanvas;
let borrosos: [OffscreenCanvas, OffscreenCanvas] | null = null;
export interface Figura { w: number; h: number; draw(g: Lz, x: number, y: number, w: number, h: number): void }
export const figura = (s: VideoSample): Figura => ({ w: s.displayWidth, h: s.displayHeight, draw: (g, x, y, w, h) => s.draw(g as CanvasRenderingContext2D, x, y, w, h) });
export const deLienzo = (c: CanvasImageSource, w: number, h: number): Figura => ({ w, h, draw: (g, x, y, a, b) => g.drawImage(c, x, y, a, b) });
/** Dónde cae la imagen: rectángulo de destino y escala, sobre un cuadro de W × H. */
export function cae(L: Lienzo, w: number, h: number, W: number, H: number, ajuste = L.ajuste ?? 'cabe') { const t = (L.giro ?? 0) % 180 !== 0, ow = t ? h : w, oh = t ? w : h, r = L.recorte ?? { x: 0, y: 0, w: 1, h: 1 }, rw = r.w * ow, rh = r.h * oh, llena = ajuste === 'llena', s = llena ? Math.max(W / rw, H / rh) : Math.min(W / rw, H / rh); let dw = rw * s, dh = rh * s; if (Math.abs(dw - W) < 2.5) dw = W; if (Math.abs(dh - H) < 2.5) dh = H; return { x: llena ? (W - dw) * (L.cx ?? 0.5) : (W - dw) / 2, y: llena ? (H - dh) * (L.cy ?? 0.5) : (H - dh) / 2, w: dw, h: dh, ow, oh, r }; }
function pon(g: Lz, f: Figura, L: Lienzo, W: number, H: number, ajuste?: 'cabe' | 'llena') {
  const c = cae(L, f.w, f.h, W, H, ajuste), kx = c.w / (c.r.w * c.ow), ky = c.h / (c.r.h * c.oh), giro = L.giro ?? 0; g.save(); if (L.recorte) { g.beginPath(); g.rect(c.x, c.y, c.w, c.h); g.clip(); } g.translate(c.x - c.r.x * c.ow * kx, c.y - c.r.y * c.oh * ky); g.scale(kx, ky); g.translate(c.ow / 2, c.oh / 2); g.scale(L.espejo ? -1 : 1, L.volteo ? -1 : 1); g.rotate((giro * Math.PI) / 180); f.draw(g, -f.w / 2, -f.h / 2, f.w, f.h); g.restore(); return c;
}
/** Un fotograma en su sitio. Lo que sobra alrededor se rellena con color o con la propia imagen difuminada. */
export function coloca(g: Lz, f: Figura, L: Lienzo, W: number, H: number) {
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'medium'; const c = cae(L, f.w, f.h, W, H), falta = c.x > 0.5 || c.y > 0.5;
  if (falta) { if (L.fondo === 'difumina') { const e = Math.max(W, H), a = Math.max(4, Math.round((W / e) * 26)), b = Math.max(4, Math.round((H / e) * 26)); if (!borrosos || borrosos[0].width !== a || borrosos[0].height !== b) borrosos = [mini(a, b), mini(a * 4, b * 4)]; const [m, n] = borrosos, x = m.getContext('2d')!, y = n.getContext('2d')!; x.imageSmoothingQuality = y.imageSmoothingQuality = 'high'; pon(x, f, L, a, b, 'llena'); y.drawImage(m, 0, 0, a * 4, b * 4); x.globalAlpha = 0.5; x.drawImage(n, 0, 0, a, b); x.globalAlpha = 1; y.drawImage(m, 0, 0, a * 4, b * 4); g.imageSmoothingQuality = 'high'; g.drawImage(n, 0, 0, W, H); g.fillStyle = '#0003'; g.fillRect(0, 0, W, H); } else { g.fillStyle = L.fondo ?? '#000'; g.fillRect(0, 0, W, H); } }
  pon(g, f, L, W, H);
}
/** El cuadro final de un instante cualquiera: fotograma, fundidos y capas. */
export async function compone(g: Lz, W: number, H: number, p: PlanV, t: number, cinta: (d: string) => Cinta | undefined | Promise<Cinta | undefined>, sobre?: (g: Lz, W: number, H: number, t: number) => void | Promise<void>, vale: () => boolean = () => true): Promise<boolean> {
  const q = enQue(p, t), a = p.partes[q.i]; if (!a) return false; const ca = await cinta(a.d), s = await ca?.en(q.t); if (!s || !vale()) return false; let s2: VideoSample | null = null; if (q.con) { const b = p.partes[q.con.i], cb = await cinta(b.d); if (cb && cb !== ca) s2 = await cb.en(q.con.t); if (!vale()) return false; }
  coloca(g, figura(s), p.lienzo, W, H); if (s2 && q.con) { g.save(); g.globalAlpha = q.con.k; coloca(g, figura(s2), p.lienzo, W, H); g.restore(); } const n = negro(p, t); if (n > 0) { g.fillStyle = `rgba(0,0,0,${n})`; g.fillRect(0, 0, W, H); } await sobre?.(g, W, H, t); return true;
}
export const negro = (p: PlanV, t: number) => { const D = duraV(p), e = p.entra ?? 0, s = p.sale ?? 0; return Math.max(e ? 1 - t / e : 0, s ? 1 - (D - t) / s : 0, 0); };
/** Pinta las capas que tocan en cada momento, abriéndolas según hacen falta. */
export function capero(xs: Capa[]) { const m = new Map<Capa, ImageBitmap>(); return { async pinta(g: Lz, t: number) { for (const c of xs) { if ((c.a !== undefined && t < c.a - 1e-3) || (c.z !== undefined && t >= c.z - 1e-3)) { const b = m.get(c); if (b && c.b instanceof Blob) { b.close(); m.delete(c); } continue; } let b = m.get(c); if (!b) { b = c.b instanceof Blob ? await createImageBitmap(c.b) : c.b; m.set(c, b); } g.drawImage(b, c.x, c.y, c.w, c.h); } } }; }
