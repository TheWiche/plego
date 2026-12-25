// Trazado suavizado de una línea dibujada a mano.
const r = (v: number) => Math.round(v * 100) / 100;
export function suave(t: number[]) {
  if (t.length < 4) return `M${t[0]} ${t[1]}l0.01 0.01`; let d = `M${r(t[0])} ${r(t[1])}`;
  for (let i = 2; i < t.length - 2; i += 2) d += `Q${r(t[i])} ${r(t[i + 1])} ${r((t[i] + t[i + 2]) / 2)} ${r((t[i + 1] + t[i + 3]) / 2)}`;
  return d + `L${r(t[t.length - 2])} ${r(t[t.length - 1])}`;
}
