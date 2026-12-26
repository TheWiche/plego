// Página en pequeño: se pinta cuando va a verse y gira sin volver a pintarse.
import { useEffect, useRef, useState } from 'preact/hooks';
import { pdfDe, type Doc } from '../nucleo/documento';
import { pintar } from '../nucleo/pdfjs';
import { Icono } from './Icono';

const vistas = new WeakMap<Blob, Map<string, { c: HTMLCanvasElement; w: number; h: number }>>();
export function useVisible<T extends Element>(margen = '500px') { const r = useRef<T>(null), [v, pon] = useState(false); useEffect(() => { if (v || !r.current) return; const o = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { pon(true); o.disconnect(); } }, { rootMargin: margen }); o.observe(r.current); return () => o.disconnect(); }, [v]); return [r, v] as const; }
export function Miniatura({ doc, n, giro = 0, ancho = 220, llena }: { doc: Doc; n: number; giro?: number; ancho?: number; llena?: boolean }) {
  const [caja, visible] = useVisible<HTMLDivElement>(), lz = useRef<HTMLCanvasElement>(null), [med, ponMed] = useState<{ w: number; h: number } | null>(null), [mal, ponMal] = useState(false), [ya, ponYa] = useState(false), px = Math.round(ancho * Math.min(2, devicePixelRatio || 1));
  useEffect(() => {
    if (!visible) return; let vivo = true; const cache = vistas.get(doc.datos) ?? vistas.set(doc.datos, new Map()).get(doc.datos)!, k = `${n}|${px}`;
    const muestra = (c: HTMLCanvasElement | ImageBitmap, w: number, h: number) => { const l = lz.current; if (!l || !vivo) return; l.width = c.width; l.height = c.height; l.getContext('2d')!.drawImage(c, 0, 0); ponMed({ w, h }); ponYa(true); };
    (async () => {
      const y = cache.get(k); if (y) return muestra(y.c, y.w, y.h);
      if (doc.tipo === 'pdf') { const pdf = await pdfDe(doc), p = await pdf.getPage(n), v = p.getViewport({ scale: 1 }); if (vivo) ponMed({ w: v.width, h: v.height }); const c = document.createElement('canvas'); if (await pintar(p, c, Math.min(px, (px * v.width) / v.height * 1.3), { vivo: () => vivo })) { if (cache.size < 400) cache.set(k, { c, w: v.width, h: v.height }); muestra(c, v.width, v.height); } p.cleanup(); }
      else if (doc.tipo === 'imagen') { const { aMapa } = await import('../nucleo/fotos'), b = await aMapa(doc.datos, doc.nombre, px * 1.4); const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; c.getContext('2d')!.drawImage(b, 0, 0); cache.set(k, { c, w: b.width, h: b.height }); muestra(c, b.width, b.height); b.close(); }
    })().catch(() => vivo && ponMal(true));
    return () => { vivo = false; };
  }, [visible, doc.datos, n, px]);
  const otro = doc.tipo !== 'pdf' && doc.tipo !== 'imagen', r = med ? med.w / med.h : 0.7071, q = ((giro % 360) + 360) % 360, tumbada = q === 90 || q === 270, [cw, ch] = [1, llena ? 1 / r : 1.28], esc = (w: number, h: number) => Math.min(cw / w, ch / h), s0 = esc(r, 1), s = tumbada ? esc(1, r) / s0 : 1;
  return <div ref={caja} class={`mini ${med || otro ? (ya || otro || mal ? '' : 'pintando') : 'cargando'}`} style={{ aspectRatio: `${cw}/${ch}` }}>{otro || mal || doc.bloqueado ? <div class={`mini-tipo t-${doc.tipo}`}><Icono n={doc.bloqueado ? 'candado' : mal ? 'ojo' : doc.tipo === 'audio' ? 'onda' : doc.tipo === 'video' ? 'reproducir' : 'fichero'} t={34} g={1.8} /><b>{doc.nombre.split('.').pop()!.slice(0, 5).toUpperCase()}</b></div> : <canvas ref={lz} style={{ width: `${((r * s0) / cw) * 100}%`, height: `${(s0 / ch) * 100}%`, transform: `rotate(${giro}deg) scale(${s})` }} />}</div>;
}
