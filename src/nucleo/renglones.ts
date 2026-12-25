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
export async function reescribe(r: Renglon, pag: number, fondo: string, tinta?: string): Promise<PTexto> {
  const letra = letraDe(r); if (r.oculto && tinta) letra.color = tinta; await cargaLetra(letra).catch(() => {}); let f = r.w / Math.max(1, mide(r.t, letra)); if (r.oculto) letra.tam = Math.round(letra.tam * Math.min(1.6, Math.max(0.6, f)) * 4) / 4; else if (f < 0.985) letra.tam *= Math.max(0.78, f); if (f < 0.985 || f > 2 || r.oculto) f = 1; const cajas: Caja[] = []; for (let i = 0; i < r.c.length; i += 4) if (r.c[i + 2] > r.c[i]) cajas.push({ x: r.c[i], y: r.c[i + 1], w: r.c[i + 2] - r.c[i], h: r.c[i + 3] - r.c[i + 1] });
  const lh = letra.tam * INTER; return { id: uid(), t: 'texto', pag, x: r.x0, y: r.base - lh / 2 - letra.tam * 0.34, w: r.w, h: lh, texto: r.t, letra, alinea: 'izq', fondo: '', libre: true, de: { texto: r.t, cajas, ancho: r.w, f, fondo, foto: r.oculto } };
}
/** Color de fondo de una zona tal como está pintada (el que más se repite) y el de su tinta. */
export function coloresEn(papel: Element, c: Caja, esc: number, soloBorde = false): { fondo: string; tinta: string } {
  const l = papel.querySelector('canvas'), r = { fondo: '#ffffff', tinta: '#111111' }; if (!l?.width) return r; const k = l.width / (papel as HTMLElement).clientWidth, m = soloBorde ? 3 : 1, x = Math.max(0, Math.floor((c.x * esc - m) * k)), y = Math.max(0, Math.floor((c.y * esc - m) * k)), w = Math.min(l.width - x, Math.ceil((c.w * esc + 2 * m) * k)), h = Math.min(l.height - y, Math.ceil((c.h * esc + 2 * m) * k)); if (w < 1 || h < 1) return r;
  const q = l.getContext('2d')!.getImageData(x, y, w, h).data, n = new Map<number, [number, number, number, number]>(), g = Math.max(2, Math.round(3 * k)); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (soloBorde && i > g && j > g && i < w - g && j < h - g) continue; const o = (j * w + i) * 4, z = ((q[o] >> 3) << 10) | ((q[o + 1] >> 3) << 5) | (q[o + 2] >> 3), e = n.get(z); if (e) { e[0]++; e[1] += q[o]; e[2] += q[o + 1]; e[3] += q[o + 2]; } else n.set(z, [1, q[o], q[o + 1], q[o + 2]]); }
  const l2 = [...n.values()].sort((a, b) => b[0] - a[0]), a = l2[0]; if (!a) return r; const F = [a[1] / a[0], a[2] / a[0], a[3] / a[0]]; r.fondo = colorHex(F[0], F[1], F[2]); let t = [0, 0, 0], s = 0; for (const e of l2) { const v = [e[1] / e[0], e[2] / e[0], e[3] / e[0]], d = Math.abs(v[0] - F[0]) + Math.abs(v[1] - F[1]) + Math.abs(v[2] - F[2]); if (d > 210) { const p = e[0] * d; t = t.map((z, i) => z + v[i] * p); s += p; } } if (s) r.tinta = colorHex(t[0] / s, t[1] / s, t[2] / s); return r;
}
