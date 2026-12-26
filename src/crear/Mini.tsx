// Vista en pequeño de una hoja, siempre al día con las letras y fotos que van llegando.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Diseno, Hoja } from './tipos';
import { monta } from './monta';
import { cargaQr, pintaHoja } from './pluma';
import { llegadas } from './letras';
import { fotoLista } from './fotos';
export function Mini({ d, hoja = 0, ancho, alto, hs }: { d: Diseno; hoja?: number; ancho: number; alto?: number; hs?: Hoja[] }) {
  const r = useRef<HTMLCanvasElement>(null), [ve, ponVe] = useState(false), v = llegadas.value + fotoLista.value, k = alto ? Math.min(ancho / d.w, alto / d.h) : ancho / d.w;
  useEffect(() => { const o = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { ponVe(true); o.disconnect(); } }, { rootMargin: '120px' }); o.observe(r.current!); return () => o.disconnect(); }, []);
  useEffect(() => { if (!ve) return; const t = setTimeout(() => { const c = r.current; if (!c) return; const h = (hs ?? monta(d))[hoja]; if (!h) return; const e = Math.min(2, devicePixelRatio || 1) * k, x = c.getContext('2d')!; c.width = Math.max(1, Math.round(d.w * e)); c.height = Math.max(1, Math.round(d.h * e)); x.scale(e, e); if (h.ps.some((p) => p.k === 'q')) void cargaQr().then(() => { x.setTransform(e, 0, 0, e, 0, 0); pintaHoja(x, h, d.w, d.h, d.estilo); }); pintaHoja(x, h, d.w, d.h, d.estilo); }, 60); return () => clearTimeout(t); }, [ve, d, hoja, v, k, hs]);
  return <canvas ref={r} class="cr-mini" style={{ width: d.w * k + 'px', height: d.h * k + 'px' }} width={1} height={1} />;
}
