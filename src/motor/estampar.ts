// Dibuja sobre las páginas lo que la persona ha colocado en el editor.
import { BlendMode, LineCapStyle, PDFDocument, degrees, rgb, type PDFImage } from '@cantoo/pdf-lib';
import { cargar, enVisual, fuente, guardar, legible, type Familia } from './base';
import { hexRgb } from '../nucleo/util';
import { DocPdfium, type Caja } from './pdfium';

interface Comun { pag: number; x: number; y: number; w: number; h: number; giro?: number; opacidad?: number }
export type Elemento =
  | (Comun & { t: 'texto'; lineas: string[]; familia: Familia; tam: number; color: string; negrita?: boolean; cursiva?: boolean; subrayado?: boolean; alinea?: 'izq' | 'centro' | 'der'; interlinea?: number; fondo?: string | null; relleno?: number })
  | (Comun & { t: 'imagen'; datos: Uint8Array })
  | (Comun & { t: 'forma'; forma: 'rect' | 'elipse' | 'linea' | 'flecha' | 'visto' | 'cruz'; borde?: string | null; relleno?: string | null; grosor: number; /** línea: de esquina a esquina invertida */ inv?: boolean; inicio?: boolean })
  | (Comun & { t: 'trazo'; puntos: number[][]; color: string; grosor: number; resalta?: boolean })
  | (Comun & { t: 'resalte'; cajas: Caja[]; color: string; modo: 'fondo' | 'subrayado' | 'tachado' })
  | (Comun & { t: 'tapa'; cajas: Caja[] });

const color = (h: string) => { const [r, g, b] = hexRgb(h); return rgb(r / 255, g / 255, b / 255); };
export const esJpg = (b: Uint8Array) => b[0] === 0xff && b[1] === 0xd8;

export async function estampar(b: Uint8Array, xs: Elemento[]): Promise<Uint8Array> {
  // El texto que se reescribe se elimina antes del contenido, para que no quede debajo
  const tapas = xs.filter((x) => x.t === 'tapa');
  if (tapas.length) { const p = await DocPdfium.abrir(b); try { const por = new Map<number, Caja[]>(); for (const t of tapas) por.set(t.pag, [...(por.get(t.pag) ?? []), ...t.cajas]); for (const [i, c] of por) p.censurar(i - 1, c, false); b = p.guardar(); } finally { p.cerrar(); } }
  const d = await cargar(b); await dibujar(d, xs); return guardar(d);
}
export async function dibujar(d: PDFDocument, xs: Elemento[]) {
  const ps = d.getPages(), imgs = new Map<Uint8Array, PDFImage>();
  for (const e of xs) {
    const p = ps[e.pag - 1]; if (!p || e.t === 'tapa') continue; const op = e.opacidad ?? 1;
    const f = e.t === 'texto' ? await fuente(d, e.familia, e.negrita, e.cursiva) : null;
    let im: PDFImage | undefined; if (e.t === 'imagen') { im = imgs.get(e.datos); if (!im) { im = esJpg(e.datos) ? await d.embedJpg(e.datos) : await d.embedPng(e.datos); imgs.set(e.datos, im); } }
    enVisual(p, (v) => {
      const a = ((e.giro ?? 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), cx = e.x + e.w / 2, cy = e.y + e.h / 2, H = v.alto;
      // punto local (arriba-izquierda) → visual (abajo-izquierda) girando alrededor del centro
      const q = (x: number, y: number): [number, number] => { const dx = x - cx, dy = y - cy; return [cx + dx * c - dy * s, H - (cy + dx * s + dy * c)]; };
      const rot = degrees(-(e.giro ?? 0));
      if (e.t === 'texto') {
        const lh = e.tam * (e.interlinea ?? 1.2), pad = e.relleno ?? 0;
        if (e.fondo) { const [x, y] = q(e.x, e.y + e.h); p.drawRectangle({ x, y, width: e.w, height: e.h, color: color(e.fondo), opacity: op, rotate: rot }); }
        e.lineas.forEach((l, i) => {
          const t = legible(f!, l); if (!t) return; const w = f!.widthOfTextAtSize(t, e.tam), x0 = e.x + pad + (e.alinea === 'centro' ? (e.w - 2 * pad - w) / 2 : e.alinea === 'der' ? e.w - 2 * pad - w : 0);
          const y0 = e.y + pad + i * lh + lh / 2 + e.tam * 0.34, [x, y] = q(x0, y0);
          p.drawText(t, { x, y, size: e.tam, font: f!, color: color(e.color), opacity: op, rotate: rot });
          if (e.subrayado) { const [x1, y1] = q(x0, y0 + e.tam * 0.13), [x2, y2] = q(x0 + w, y0 + e.tam * 0.13); p.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: Math.max(0.5, e.tam * 0.06), color: color(e.color), opacity: op }); }
        });
      } else if (e.t === 'imagen') { const [x, y] = q(e.x, e.y + e.h); p.drawImage(im!, { x, y, width: e.w, height: e.h, rotate: rot, opacity: op }); }
      else if (e.t === 'forma') {
        const b2 = e.borde ? color(e.borde) : undefined, r2 = e.relleno ? color(e.relleno) : undefined, g = e.grosor;
        const raya = (x1: number, y1: number, x2: number, y2: number) => { const A = q(x1, y1), B = q(x2, y2); p.drawLine({ start: { x: A[0], y: A[1] }, end: { x: B[0], y: B[1] }, thickness: g, color: b2 ?? rgb(0, 0, 0), opacity: op, lineCap: LineCapStyle.Round }); };
        if (e.forma === 'rect') { const [x, y] = q(e.x + g / 2, e.y + e.h - g / 2); p.drawRectangle({ x, y, width: e.w - g, height: e.h - g, color: r2, borderColor: b2, borderWidth: b2 ? g : 0, opacity: r2 ? op : undefined, borderOpacity: op, rotate: rot }); }
        else if (e.forma === 'elipse') p.drawEllipse({ x: cx, y: H - cy, xScale: (e.w - g) / 2, yScale: (e.h - g) / 2, color: r2, borderColor: b2, borderWidth: b2 ? g : 0, opacity: r2 ? op : undefined, borderOpacity: op, rotate: rot });
        else if (e.forma === 'visto') { raya(e.x + e.w * 0.12, e.y + e.h * 0.55, e.x + e.w * 0.4, e.y + e.h * 0.84); raya(e.x + e.w * 0.4, e.y + e.h * 0.84, e.x + e.w * 0.9, e.y + e.h * 0.16); }
        else if (e.forma === 'cruz') { raya(e.x + e.w * 0.14, e.y + e.h * 0.14, e.x + e.w * 0.86, e.y + e.h * 0.86); raya(e.x + e.w * 0.86, e.y + e.h * 0.14, e.x + e.w * 0.14, e.y + e.h * 0.86); }
        else {
          let [x1, y1, x2, y2] = e.inv ? [e.x, e.y + e.h, e.x + e.w, e.y] : [e.x, e.y, e.x + e.w, e.y + e.h]; if (e.inicio) [x1, y1, x2, y2] = [x2, y2, x1, y1];
          if (e.forma === 'flecha') { const an = Math.atan2(y2 - y1, x2 - x1), L = Math.min(Math.hypot(x2 - x1, y2 - y1), 6 + g * 3.2); for (const k of [-0.5, 0.5]) raya(x2, y2, x2 - L * Math.cos(an + k), y2 - L * Math.sin(an + k)); }
          raya(x1, y1, x2, y2);
        }
      } else if (e.t === 'trazo') {
        for (const t of e.puntos) { const d2 = suave(t.map((v2, i) => (i % 2 ? v2 : v2))); p.drawSvgPath(d2, { x: 0, y: H, borderColor: color(e.color), borderWidth: e.grosor, borderOpacity: op, borderLineCap: LineCapStyle.Round, blendMode: e.resalta ? BlendMode.Multiply : undefined }); }
      } else if (e.t === 'resalte') {
        for (const k of e.cajas) {
          if (e.modo === 'fondo') p.drawRectangle({ x: k.x, y: H - k.y - k.h, width: k.w, height: k.h, color: color(e.color), opacity: op, blendMode: BlendMode.Multiply });
          else { const y = e.modo === 'subrayado' ? k.y + k.h * 0.94 : k.y + k.h * 0.56; p.drawLine({ start: { x: k.x, y: H - y }, end: { x: k.x + k.w, y: H - y }, thickness: Math.max(0.8, k.h * 0.07), color: color(e.color), opacity: op }); }
        }
      }
    });
  }
}
/** Puntos [x,y,x,y…] → trazo SVG con curvas intermedias. */
export function suave(t: number[]) {
  if (t.length < 4) return `M${t[0]} ${t[1]}l0.01 0.01`; let d = `M${r(t[0])} ${r(t[1])}`;
  for (let i = 2; i < t.length - 2; i += 2) d += `Q${r(t[i])} ${r(t[i + 1])} ${r((t[i] + t[i + 2]) / 2)} ${r((t[i + 1] + t[i + 3]) / 2)}`;
  return d + `L${r(t[t.length - 2])} ${r(t[t.length - 1])}`;
}
const r = (v: number) => Math.round(v * 100) / 100;
