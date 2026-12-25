// Las órdenes de impresión llevadas a un lienzo, para guardar páginas web como imagen.
import { cargaLetra, cssFamilia } from '../../nucleo/letras';
import type { Hoja, Impresion, Op } from './tipos';
const n = (v: number) => String(Math.round(v * 100) / 100), K = 0.5522847;
/** Rectángulo, con esquinas redondas si las lleva, como trazado SVG. */
export function caja(x: number, y: number, w: number, h: number, r?: number[]) {
  if (!r?.some((v) => v > 0.05)) return `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}Z`; const [a, b, c, d] = r, X = x + w, Y = y + h, p = (...v: number[]) => v.map(n).join(' ');
  return `M${p(x + a, y)}L${p(X - b, y)}C${p(X - b + b * K, y, X, y + b - b * K, X, y + b)}L${p(X, Y - c)}C${p(X, Y - c + c * K, X - c + c * K, Y, X - c, Y)}L${p(x + d, Y)}C${p(x + d - d * K, Y, x, Y - d + d * K, x, Y - d)}L${p(x, y + a)}C${p(x, y + a - a * K, x + a - a * K, y, x + a, y)}Z`;
}
/** Trazado en proporciones 0..1 llevado a su caja. */
export function lleva(d: string, x: number, y: number, w: number, h: number) { let o = ''; for (const m of d.matchAll(/([MLHVCQZ])([^MLHVCQZ]*)/gi)) { const c = m[1].toUpperCase(), v = (m[2].match(/-?(?:\d*\.\d+|\d+)(?:e-?\d+)?/gi) ?? []).map(Number); o += c + v.map((q, i) => n(c === 'H' ? x + q * w : c === 'V' ? y + q * h : i % 2 ? y + q * h : x + q * w)).join(' '); } return o; }
export async function preparaDibujo(I: Impresion): Promise<(ImageBitmap | null)[]> { const fs = new Map<string, Op & { k: 'texto' }>(); for (const h of I.hojas) for (const o of h.ops) if (o.k === 'texto') fs.set(`${o.f}${+o.b}${+o.i}`, o); await Promise.allSettled([...fs.values()].map((o) => cargaLetra({ familia: o.f, negrita: o.b, cursiva: o.i }))); return Promise.all(I.fotos.map((b) => createImageBitmap(new Blob([b as BlobPart])).catch(() => null))); }
export function dibuja(x: CanvasRenderingContext2D, h: Hoja, fotos: (ImageBitmap | null)[], y0 = -1e9, y1 = 1e9) {
  x.imageSmoothingQuality = 'high'; x.lineJoin = 'round'; let hondo = 0; for (const o of h.ops) {
    if (o.k === 'saca') { x.restore(); hondo--; continue; } if (o.k === 'mete') { x.save(); hondo++; x.clip(new Path2D(o.p ? lleva(o.p, o.x, o.y, o.w, o.h) : caja(o.x, o.y, o.w, o.h, o.r)), o.p && !o.nz ? 'evenodd' : 'nonzero'); continue; } if (o.k === 'gira') { x.save(); hondo++; x.translate(o.x, o.y); x.rotate((o.g * Math.PI) / 180); x.scale(o.sx ?? 1, o.sy ?? 1); x.translate(-o.x, -o.y); continue; } if (o.k === 'url') continue;
    if (!hondo && (o.k === 'texto' ? !o.v && (o.y < y0 - 5 || o.y - o.alto * 1.5 - o.tam > y1) : o.k !== 'raya' && (o.y > y1 + 10 || o.y + o.h < y0 - 10))) continue; x.globalAlpha = Math.min(1, Math.max(0, o.a));
    if (o.k === 'caja') { x.fillStyle = o.c; x.fill(new Path2D(caja(o.x, o.y, o.w, o.h, o.r))); }
    else if (o.k === 'marco' || o.k === 'raya') { x.strokeStyle = o.c; x.lineWidth = o.g; x.setLineDash(o.d ?? []); x.lineCap = o.d && o.d[0] < 0.1 ? 'round' : 'butt'; if (o.k === 'marco') { x.lineJoin = 'miter'; x.stroke(new Path2D(caja(o.x, o.y, o.w, o.h, o.r))); x.lineJoin = 'round'; } else { x.beginPath(); x.moveTo(o.x, o.y); x.lineTo(o.x2, o.y2); x.stroke(); } x.setLineDash([]); }
    else if (o.k === 'poli') { const p = new Path2D(lleva(o.d, o.x, o.y, o.w, o.h)); if (o.c) { x.fillStyle = o.c; x.fill(p, o.nz ? 'nonzero' : 'evenodd'); } if (o.bc && o.g) { x.globalAlpha = o.ba ?? 1; x.strokeStyle = o.bc; x.lineWidth = o.g; x.setLineDash(o.t ?? []); x.stroke(p); x.setLineDash([]); } }
    else if (o.k === 'foto') { const m = fotos[o.n]; if (m) x.drawImage(m, o.x, o.y, o.w, o.h); }
    else if (o.k === 'texto') { x.font = `${o.tam}px ${cssFamilia({ familia: o.f, negrita: o.b, cursiva: o.i })}`; x.fillStyle = o.c; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; const e = 'letterSpacing' in x; if (e) (x as any).letterSpacing = `${o.sep ?? 0}px`; for (const [X, t, w] of o.t) { const nat = x.measureText(t).width - (e ? (o.sep ?? 0) : 0), k = w > 0 && nat > 0 && Math.abs(w - nat) > 0.3 ? Math.min(1.6, Math.max(0.6, w / nat)) : 1; if (!o.v && k === 1) { x.fillText(t, X, o.y); continue; } x.save(); if (o.v) { x.translate(o.y, X); x.rotate(o.v > 0 ? Math.PI / 2 : -Math.PI / 2); } else x.translate(X, o.y); x.scale(k, 1); x.fillText(t, 0, 0); x.restore(); } if (e) (x as any).letterSpacing = '0px'; }
  } x.globalAlpha = 1; while (hondo-- > 0) x.restore();
}
