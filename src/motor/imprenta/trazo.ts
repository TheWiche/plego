// Trazados SVG a partir de cajas y proporciones.
const n = (v: number) => String(Math.round(v * 100) / 100), K = 0.5522847;
/** Rectángulo, con esquinas redondas si las lleva, como trazado SVG. */
export function caja(x: number, y: number, w: number, h: number, r?: number[]) {
  if (!r?.some((v) => v > 0.05)) return `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}Z`; const [a, b, c, d] = r, X = x + w, Y = y + h, p = (...v: number[]) => v.map(n).join(' ');
  return `M${p(x + a, y)}L${p(X - b, y)}C${p(X - b + b * K, y, X, y + b - b * K, X, y + b)}L${p(X, Y - c)}C${p(X, Y - c + c * K, X - c + c * K, Y, X - c, Y)}L${p(x + d, Y)}C${p(x + d - d * K, Y, x, Y - d + d * K, x, Y - d)}L${p(x, y + a)}C${p(x, y + a - a * K, x + a - a * K, y, x + a, y)}Z`;
}
/** Trazado en proporciones 0..1 llevado a su caja. */
export function lleva(d: string, x: number, y: number, w: number, h: number) { let o = ''; for (const m of d.matchAll(/([MLHVCQZ])([^MLHVCQZ]*)/gi)) { const c = m[1].toUpperCase(), v = (m[2].match(/-?(?:\d*\.\d+|\d+)(?:e-?\d+)?/gi) ?? []).map(Number); o += c + v.map((q, i) => n(c === 'H' ? x + q * w : c === 'V' ? y + q * h : i % 2 ? y + q * h : x + q * w)).join(' '); } return o; }
