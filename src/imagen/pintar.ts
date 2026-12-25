// Pinta en un lienzo las piezas colocadas (textos, pegatinas, formas y trazos) igual que se ven en pantalla.
import { INTER, aire, cajaDe, fijo, mideTexto, puntosDe, type PTexto, type Pieza } from '../nucleo/colocar';
import { cargaLetra, cssFamilia } from '../nucleo/letras';
import { suave } from '../nucleo/suave';
import { cargaDibujo, dibujos } from './pegatinas';
type X = CanvasRenderingContext2D;
/** Letras e imágenes que hacen falta antes de pintar. */
export const prepara = (ps: Pieza[]) => Promise.allSettled(ps.map((p) => (p.t === 'texto' ? cargaLetra(p.letra) : p.t === 'imagen' ? cargaDibujo(p.url) : null)));
function letras(x: X, o: PTexto) {
  const p = fijo(o), m = mideTexto(o), T = p.letra.tam, lh = T * (p.inter ?? INTER), a = o.cabe ? (p.fondo ? 6 : 2) : aire(p), w = m.w, h = m.h, y0 = a + (o.cabe ? Math.max(0, (h - 2 * a - m.ls.length * lh) / 2) : 0); if (p.fondo) { x.fillStyle = p.fondo; x.fillRect(0, 0, w, h); }
  x.font = `${T}px ${cssFamilia(p.letra)}`; x.textBaseline = 'alphabetic'; x.textAlign = p.alinea === 'centro' ? 'center' : p.alinea === 'der' ? 'right' : 'left'; x.lineJoin = 'round'; const X0 = p.alinea === 'centro' ? w / 2 : p.alinea === 'der' ? w - a : a, base = (lh - 1.12 * T) / 2 + 0.9 * T, k = x.getTransform(), esc = Math.hypot(k.a, k.b);
  const cada = (f: (l: string, y: number) => void) => m.ls.forEach((l, i) => f(l.trimEnd(), y0 + i * lh + base)); x.save(); if (p.sombra) { x.shadowColor = '#000a'; x.shadowBlur = T * 0.14 * esc * 2; x.shadowOffsetY = T * 0.05 * esc; } if (p.contorno) { x.strokeStyle = p.contorno; x.lineWidth = T * (p.borde ?? 0.12); cada((l, y) => x.strokeText(l, X0, y)); x.shadowColor = '#0000'; } x.fillStyle = p.letra.color; cada((l, y) => x.fillText(l, X0, y)); x.restore();
  if (p.letra.subrayado) cada((l, y) => { const n = x.measureText(l).width, q = p.alinea === 'centro' ? X0 - n / 2 : p.alinea === 'der' ? X0 - n : X0; x.fillStyle = p.letra.color; x.fillRect(q, y + T * 0.1, n, T * 0.07); });
}
/** `k`: píxeles por unidad. El lienzo ya debe estar recortado a la imagen. */
export function pintaPiezas(x: X, ps: Pieza[], k: number) {
  x.save(); x.scale(k, k); x.imageSmoothingQuality = 'high'; for (const p of ps) {
    x.save(); x.globalAlpha = p.opacidad ?? 1; if (p.t === 'trazo' && p.resalta) x.globalCompositeOperation = 'multiply';
    if (p.t === 'forma' && p.p) { const [x1, y1, x2, y2] = p.p, an = Math.atan2(y2 - y1, x2 - x1), L = Math.min(Math.hypot(x2 - x1, y2 - y1), 6 + p.grosor * 3.2); x.strokeStyle = p.borde || '#111'; x.lineWidth = p.grosor; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); if (p.forma === 'flecha') { x.moveTo(x2 - L * Math.cos(an - 0.5), y2 - L * Math.sin(an - 0.5)); x.lineTo(x2, y2); x.lineTo(x2 - L * Math.cos(an + 0.5), y2 - L * Math.sin(an + 0.5)); } x.stroke(); x.restore(); continue; }
    const c = cajaDe(p), { w, h } = c; x.translate(c.x + w / 2, c.y + h / 2); if (p.giro) x.rotate((p.giro * Math.PI) / 180); if (p.t === 'imagen' && p.espejo) x.scale(-1, 1); x.translate(-w / 2, -h / 2);
    if (p.t === 'texto') { if (p.texto.trim()) letras(x, p); } else if (p.t === 'imagen') { const i = dibujos.get(p.url); if (i) x.drawImage(i, 0, 0, w, h); }
    else if (p.t === 'trazo') { x.translate(-p.x, -p.y); x.strokeStyle = p.color; x.lineWidth = p.grosor; x.lineCap = x.lineJoin = 'round'; for (const t of puntosDe(p)) x.stroke(new Path2D(suave(t))); }
    else if (p.t === 'forma') { const g = p.borde ? p.grosor : 0; x.beginPath(); if (p.forma === 'rect') x.rect(g / 2, g / 2, Math.max(0.1, w - g), Math.max(0.1, h - g)); else if (p.forma === 'elipse') x.ellipse(w / 2, h / 2, Math.max(0.1, (w - g) / 2), Math.max(0.1, (h - g) / 2), 0, 0, 7); else { if (p.forma === 'visto') { x.moveTo(w * 0.12, h * 0.55); x.lineTo(w * 0.4, h * 0.84); x.lineTo(w * 0.9, h * 0.16); } else { x.moveTo(w * 0.14, h * 0.14); x.lineTo(w * 0.86, h * 0.86); x.moveTo(w * 0.86, h * 0.14); x.lineTo(w * 0.14, h * 0.86); } x.lineCap = x.lineJoin = 'round'; } if (p.relleno && (p.forma === 'rect' || p.forma === 'elipse')) { x.fillStyle = p.relleno; x.fill(); } if (p.borde || p.forma === 'visto' || p.forma === 'cruz') { x.strokeStyle = p.borde || '#111'; x.lineWidth = p.grosor; x.stroke(); } }
    x.restore();
  } x.restore();
}
