// Renglones del documento listos para reescribirse con la letra más parecida.
import { bytes, type Doc } from './documento';
import { motor } from '../motor/cliente';
import type { Caja, Renglon } from '../motor/pdfium';
import type { Familia } from '../motor/base';
import type { Letra } from '../motor/paginas';
import { tipoDeFuente } from '../motor/maqueta/leer';
import { INTER, type PTexto } from './colocar';
import { cargaLetra, mide } from './letras';
import { colorHex, uid } from './util';
const guardados = new WeakMap<Blob, Map<number, Promise<Renglon[]>>>();
export function renglonesDe(d: Doc, pag: number): Promise<Renglon[]> { let m = guardados.get(d.datos); if (!m) guardados.set(d.datos, (m = new Map())); let p = m.get(pag); if (!p) { p = bytes(d.datos).then((b) => motor().renglones(b, pag)).then((l) => l.filter((r) => /[\p{L}\p{N}]/u.test(r.t) && !/^[\ue000-\uf8ff\ufffd\s]+$/.test(r.t))); m.set(pag, p); p.catch(() => m!.delete(pag)); } return p; }
export function letraDe(r: Renglon): Letra {
  const t = tipoDeFuente({ name: r.f, bold: r.grueso >= 600 && r.grueso < 1000, italic: r.cursiva, isMonospace: r.mono, isSerifFont: r.serif }, r.f), n = `${t.familia} ${r.f}`; const familia: Familia = t.mono ? 'mono' : /calibri|carlito|candara|corbel/i.test(n) ? 'carlito' : /cambria|caladea|constantia/i.test(n) ? 'caladea' : /sans|arial|helvet|verdana|tahoma|segoe|roboto|inter\b|lato|gothic|grotesk/i.test(n) ? 'sans' : t.serif || /times|georgia|garamond|palatino|bookman|minion|roman|serif|century|didot|bodoni|baskerville/i.test(n) ? 'serif' : 'sans'; return { familia, tam: r.tam, color: r.color, negrita: t.negrita, cursiva: t.cursiva };
}
/** En un escaneo, la caja de cada palabra se ajusta a su tinta tal como se ve en la página. */
function tintas(r: Renglon, papel: Element, esc: number) {
  const ps: { a: number; b: number; y1: number }[] = []; let ini = -1; for (let i = 0; i <= r.t.length; i++) { const hay = i < r.t.length && r.t[i] !== ' '; if (hay && ini < 0) ini = i; if (!hay && ini >= 0) { ps.push({ a: r.c[ini * 4], b: r.c[(i - 1) * 4 + 2], y1: r.c[ini * 4 + 3] }); ini = -1; } }
  const l = papel.querySelector('canvas'), g = l?.getContext('2d'), n = ps.length, desvio = ps[0].y1 - r.base; let s = 0, sx = 0, sy = 0, xx = 0, xy = 0; for (const p of ps) { const x = (p.a + p.b) / 2, y = p.y1 - desvio, w = p.b - p.a; s += w; sx += w * x; sy += w * y; xx += w * x * x; xy += w * x * y; } const den = s * xx - sx * sx, m = n > 1 && den > 1 ? (s * xy - sx * sy) / den : 0, base = (x: number) => sy / s + m * (x - sx / s), k = l && g ? l.width / (papel as HTMLElement).clientWidth : 0;
  const cajas = ps.map((p) => {
    const b0 = base((p.a + p.b) / 2); let y0 = b0 - r.tam * 0.95, y1 = b0 + r.tam * 0.3; if (g && l && k) {
      const x = Math.max(0, Math.floor(p.a * esc * k)), y = Math.max(0, Math.floor((b0 - r.tam * 1.3) * esc * k)), w = Math.min(l.width - x, Math.ceil((p.b - p.a) * esc * k)), h = Math.min(l.height - y, Math.ceil(r.tam * 1.95 * esc * k)); if (w > 1 && h > 4) {
        const q = g.getImageData(x, y, w, h).data, lum = (o: number) => q[o] * 0.3 + q[o + 1] * 0.59 + q[o + 2] * 0.11, hist = new Uint32Array(256); for (let o = 0; o < q.length; o += 4) hist[lum(o) | 0]++; let fondo = 0; for (let i = 1; i < 256; i++) if (hist[i] > hist[fondo]) fondo = i; const fila = (j: number) => { let c = 0; for (let i = 0; i < w; i++) if (Math.abs(lum((j * w + i) * 4) - fondo) > 48) c++; return c > w * 0.008 + 0.5; };
        const medio = Math.min(h - 1, Math.round((b0 - r.tam * 0.28) * esc * k - y)), hueco = Math.max(2, r.tam * 0.17 * esc * k); let a = medio, z = medio, v = 0; for (let j = medio; j >= 0 && v < hueco; j--) if (fila(j)) { a = j; v = 0; } else v++; v = 0; for (let j = medio; j < h && v < hueco * 0.8; j++) if (fila(j)) { z = j; v = 0; } else v++; if (z - a > r.tam * 0.25 * esc * k) { y0 = (y + a) / esc / k - 0.6; y1 = (y + z + 1) / esc / k + 0.6; }
      }
    } return { x: p.a, y: y0, w: p.b - p.a, h: y1 - y0 };
  });
  for (let i = 0; i < n - 1; i++) { const h = ps[i + 1].a - cajas[i].x; if (h - cajas[i].w < r.tam * 1.2) cajas[i].w = h; } return { cajas, giro: (Math.atan(m) * 180) / Math.PI, base };
}
/** El renglón `r` convertido en una pieza que se puede reescribir. */
export async function reescribe(r: Renglon, pag: number, papel: Element, esc: number): Promise<PTexto> {
  const { fondo, tinta } = coloresEn(papel, r.oculto ? { x: r.x, y: r.base - r.tam * 1.1, w: r.w, h: r.tam * 1.5 } : r, esc), letra = letraDe(r), f0 = { id: uid(), t: 'texto' as const, pag, texto: r.t, letra, alinea: 'izq' as const, fondo: '', libre: true };
  if (r.oculto) {
    const t = tintas(r, papel, esc), altas = t.cajas.map((c, i) => ({ h: c.h, i })).filter((x) => /[A-ZÁÉÍÓÚÑbdfhklt0-9]/.test(r.t.split(' ')[x.i] ?? '')).map((x) => x.h).sort((a, b) => a - b); letra.color = tinta; letra.familia = 'sans'; letra.negrita = letra.cursiva = false; await cargaLetra(letra).catch(() => {}); const n = mide(r.t, letra) / letra.tam, porAncho = r.w / Math.max(0.1, n), porAlto = altas.length ? altas[altas.length >> 1] / 0.93 : porAncho; letra.tam = Math.round(Math.min(porAncho * 1.03, Math.max(porAncho * 0.86, porAlto)) * 4) / 4; const lh = letra.tam * INTER, w = mide(r.t, letra), medio = t.base(r.x + w / 2), giro = Math.abs(t.giro) > 0.25 && Math.abs(t.giro) < 12 ? Math.round(t.giro * 100) / 100 : undefined;
    return { ...f0, x: r.x, y: medio - lh / 2 - letra.tam * 0.34, w, h: lh, giro, de: { texto: r.t, cajas: t.cajas, ancho: w, f: 1, fondo, foto: true } };
  }
  await cargaLetra(letra).catch(() => {}); let f = r.w / Math.max(1, mide(r.t, letra)); if (f < 0.985) letra.tam *= Math.max(0.78, f); if (f < 0.985 || f > 2) f = 1; const cajas: Caja[] = []; for (let i = 0; i < r.c.length; i += 4) if (r.c[i + 2] > r.c[i]) cajas.push({ x: r.c[i], y: r.c[i + 1], w: r.c[i + 2] - r.c[i], h: r.c[i + 3] - r.c[i + 1] });
  const lh = letra.tam * INTER; return { ...f0, x: r.x0, y: r.base - lh / 2 - letra.tam * 0.34, w: r.w, h: lh, de: { texto: r.t, cajas, ancho: r.w, f, fondo, foto: false } };
}
/** Color de fondo de una zona tal como está pintada (el que más se repite) y el de su tinta (lo que más se aparta de él). */
export function coloresEn(papel: Element, c: Caja, esc: number, soloBorde = false): { fondo: string; tinta: string } {
  const l = papel.querySelector('canvas'), r = { fondo: '#ffffff', tinta: '#111111' }; if (!l?.width) return r; const k = l.width / (papel as HTMLElement).clientWidth, m = soloBorde ? 3 : 1, x = Math.max(0, Math.floor((c.x * esc - m) * k)), y = Math.max(0, Math.floor((c.y * esc - m) * k)), w = Math.min(l.width - x, Math.ceil((c.w * esc + 2 * m) * k)), h = Math.min(l.height - y, Math.ceil((c.h * esc + 2 * m) * k)); if (w < 1 || h < 1) return r;
  const q = l.getContext('2d')!.getImageData(x, y, w, h).data, n = new Map<number, [number, number, number, number]>(), g = Math.max(2, Math.round(3 * k)); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (soloBorde && i > g && j > g && i < w - g && j < h - g) continue; const o = (j * w + i) * 4, z = ((q[o] >> 3) << 10) | ((q[o + 1] >> 3) << 5) | (q[o + 2] >> 3), e = n.get(z); if (e) { e[0]++; e[1] += q[o]; e[2] += q[o + 1]; e[3] += q[o + 2]; } else n.set(z, [1, q[o], q[o + 1], q[o + 2]]); }
  const l2 = [...n.values()].sort((a, b) => b[0] - a[0]), a = l2[0]; if (!a) return r; const F = [a[1] / a[0], a[2] / a[0], a[3] / a[0]]; r.fondo = colorHex(F[0], F[1], F[2]); const vs = l2.map((e) => ({ n: e[0], v: [e[1] / e[0], e[2] / e[0], e[3] / e[0]], d: 0 })); for (const e of vs) e.d = Math.abs(e.v[0] - F[0]) + Math.abs(e.v[1] - F[1]) + Math.abs(e.v[2] - F[2]); const chico = h < 34; const ti = vs.filter((e) => e.d > 120).sort((a, b) => b.d - a.d), tope = ti.reduce((s, e) => s + e.n, 0) * (chico ? 0.1 : 0.3); let t = [0, 0, 0], s = 0; for (const e of ti) { if (s > tope) break; t = t.map((z, i) => z + e.v[i] * e.n); s += e.n; } if (s) r.tinta = colorHex(t[0] / s, t[1] / s, t[2] / s); return r;
}
