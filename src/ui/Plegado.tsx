// El progreso es una hoja que se va plegando hasta ser un avión.
import { useEffect, useRef } from 'preact/hooks';
import { acota } from '../nucleo/util';

type P = [number, number]; const pts = (q: P[]) => q.map((p) => p.map((v) => v.toFixed(2)).join(',')).join(' ');
const dobla = (a: P, b: P, t: number): P => { const k = (1 - Math.cos(Math.PI * t)) / 2; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
const esp = (q: P[]): P[] => q.map(([x, y]) => [100 - x, y]);
export function figura(t: number) {
  const t1 = acota(t / 0.32, 0, 1), t2 = acota((t - 0.32) / 0.34, 0, 1), t3 = acota((t - 0.66) / 0.34, 0, 1);
  const N: P = [50, 0], Q: P = [0, 50], S: P = [0, 120.7], cuerpo: P[] = t2 > 0 ? [N, S, [0, 140], [50, 140]] : [N, Q, [0, 140], [50, 140]];
  const s1: P[] = t2 > 0 ? [N, [29.3, 50], [50, 50]] : [N, Q, dobla([0, 0], [50, 50], t1)], s2: P[] | null = t2 > 0 ? [N, S, dobla(Q, [50, 70.7], t2)] : null; return { cuerpo, s1, s2, t1, t2, t3 };
}
export function Avion({ t }: { t: number | null }) {
  const r = useRef<SVGSVGElement>(null), meta = useRef(t); meta.current = t;
  useEffect(() => {
    let vivo = true, v = 0; const s = r.current!, el = (k: string) => [...s.querySelectorAll<SVGElement>(`[data-k="${k}"]`)], ini = performance.now(), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const paso = (ahora: number) => {
      if (!vivo) return; const m = meta.current; if (m === null) { const k = ((ahora - ini) / 3600) % 2; v = quieto ? 0.5 : 0.96 * (k < 1 ? k : 2 - k); } else v += (m - v) * 0.12;
      const f = figura(v); const lado = (n: string, q: P[] | null, c: string) => el(n).forEach((e, i) => { if (!q) { e.style.display = 'none'; return; } e.style.display = ''; e.setAttribute('points', pts(i ? esp(q) : q)); e.setAttribute('fill', c); });
      lado('c', f.cuerpo, '#fff'); lado('a', f.s1, f.t1 < 0.5 ? '#eef1fb' : f.t2 > 0 ? '#e4572c' : '#fd6d42'); lado('b', f.s2, f.t2 < 0.5 ? '#e9edf9' : '#ff8a65');
      const g = s.querySelector<SVGGElement>('[data-k=der]')!, k = Math.cos(Math.PI * f.t3 * 0.86); g.setAttribute('transform', `translate(50 0) scale(${k.toFixed(3)} 1) translate(-50 0)`); s.querySelector<SVGGElement>('[data-k=todo]')!.setAttribute('transform', `rotate(${(f.t3 * 38).toFixed(1)} 50 70)`); requestAnimationFrame(paso);
    }; requestAnimationFrame(paso); return () => { vivo = false; };
  }, []);
  const caras = <><polygon data-k="c" /><polygon data-k="a" /><polygon data-k="b" /></>;
  return <svg ref={r} class="avion" viewBox="-30 -14 160 168" aria-hidden="true"><g data-k="todo"><g>{caras}</g><g data-k="der"><polygon data-k="c" /><polygon data-k="a" /><polygon data-k="b" /></g><path d="M50 0V140" stroke="#0c206433" stroke-width="1" stroke-dasharray="4 4" /></g></svg>;
}
export function Plegado({ f, texto, cancela }: { f: number | null; texto: string; cancela: () => void }) {
  const p = f === null ? null : Math.round(acota(f, 0, 1) * 100);
  return <div class="plegado" role="status"><Avion t={f} /><p class="plegado-t">{texto || 'Trabajando…'}</p><div class="plegado-b" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p ?? undefined} aria-label={texto}><i style={{ width: `${p ?? 100}%` }} class={p === null ? 'sin' : ''} /></div><p class="plegado-p cifra">{p === null ? '\u00a0' : `${p} %`}</p><button class="boton mesa" onClick={cancela}>Cancelar</button></div>;
}
