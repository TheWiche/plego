// De un diseño a sus hojas: plantilla con los datos, retoques encima y lo añadido a mano.
import type { Diseno, Hoja, Pieza } from './tipos';
import { PLANTILLAS } from './plantillas';
import { Obra } from './obra';
import { llegadas } from './letras';
export const plantillaDe = (d: Pick<Diseno, 'plantilla' | 'tipo'>) => PLANTILLAS.find((p) => p.id === d.plantilla && p.tipo === d.tipo) ?? PLANTILLAS.find((p) => p.tipo === d.tipo) ?? null;
const guardadas = new WeakMap<Diseno, { v: number; hs: Hoja[] }>();
/** Lo que pone la plantilla, sin retoques. */
export function base(d: Pick<Diseno, 'plantilla' | 'tipo' | 'w' | 'h' | 'datos' | 'estilo'>): Hoja[] { const p = plantillaDe(d); if (!p) return Array.from({ length: d.datos.hojas ?? 1 }, () => ({ fondo: '#ffffff', ps: [] })); try { return p.hace({ w: d.w, h: d.h, d: d.datos, e: d.estilo }); } catch (e) { console.error(e); return new Obra({ w: d.w, h: d.h, d: d.datos, e: d.estilo }).hoja('p').hs; } }
export function monta(d: Diseno): Hoja[] {
  const v = llegadas.value, g = guardadas.get(d); if (g?.v === v) return g.hs; const c = d.cambios[d.plantilla] ?? {};
  const hs = base(d).map((h, i) => { const ps: Pieza[] = []; for (const p of h.ps) { const k = c[p.id]; if (!k) { ps.push(p); continue; } if (k.fuera) continue; const { dx = 0, dy = 0, fuera, ...r } = k; ps.push({ ...p, ...r, x: p.x + dx, y: p.y + dy } as Pieza); } const f = d.fondos?.[i]; return { ...h, ...(f ? { fondo: f.fondo, gr: f.gr } : {}), ps }; });
  for (const { hoja, ...p } of d.extras) hs[Math.min(hoja, hs.length - 1)]?.ps.push({ ...p, extra: true } as Pieza);
  for (const h of hs) if (h.ps.some((p) => p.z !== undefined)) h.ps = h.ps.map((p, i) => [p.z ?? i, i, p] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
  guardadas.set(d, { v, hs }); return hs;
}
