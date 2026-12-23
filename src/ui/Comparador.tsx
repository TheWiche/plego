// Antes y después en la misma página, con una cortina que se arrastra.
import { useEffect, useRef, useState } from 'preact/hooks';
import { pdfDe } from '../nucleo/documento';
import { pintar } from '../nucleo/pdfjs';
import { Icono } from './Icono';
export function Comparador({ antes, despues }: { antes: Blob; despues: Blob }) {
  const a = useRef<HTMLCanvasElement>(null), b = useRef<HTMLCanvasElement>(null), [n, ponN] = useState(1), [total, ponT] = useState(1), [x, ponX] = useState(50), [z, ponZ] = useState(1);
  useEffect(() => { let vivo = true; (async () => { const [p, q] = await Promise.all([pdfDe({ datos: antes }), pdfDe({ datos: despues })]); ponT(Math.min(p.numPages, q.numPages)); const w = Math.min(2600, 720 * z * Math.min(2, devicePixelRatio || 1)); await pintar(await p.getPage(n), a.current!, w, { vivo: () => vivo }); await pintar(await q.getPage(n), b.current!, w, { vivo: () => vivo }); })().catch(() => {}); return () => { vivo = false; }; }, [n, z, antes, despues]);
  return <div class="comparador"><div class="fila lados"><h3>Compara antes y después</h3><div class="fila junta"><button class="redondo" aria-label="Página anterior" disabled={n <= 1} onClick={() => ponN(n - 1)}><Icono n="izq" /></button><span class="cifra">{n} / {total}</span><button class="redondo" aria-label="Página siguiente" disabled={n >= total} onClick={() => ponN(n + 1)}><Icono n="der" /></button><button class="redondo" aria-label={z > 1 ? 'Alejar' : 'Acercar'} onClick={() => ponZ(z > 1 ? 1 : 2.5)}><Icono n={z > 1 ? 'lupan' : 'lupam'} /></button></div></div>
    <div class="comparador-v"><div class="comparador-h" style={{ width: `${z * 100}%`, '--x': x + '%' }}><canvas ref={a} /><canvas ref={b} class="encima" /><span class="comparador-l" /><span class="comparador-r r1">Antes</span><span class="comparador-r r2">Después</span></div></div><label class="comparador-d"><span class="ver">Posición de la cortina</span><input type="range" min={0} max={100} value={x} style={{ '--v': x + '%' }} onInput={(e) => ponX(+e.currentTarget.value)} /></label></div>;
}
