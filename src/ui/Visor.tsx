// Visor de páginas y fotos: desplazamiento continuo, ampliación con pellizco o Ctrl + rueda y una capa por página para trabajar encima.
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { pdfDe, type Doc } from '../nucleo/documento';
import { pintar } from '../nucleo/pdfjs';
import { acota, esMovil } from '../nucleo/util';
import { Icono } from './Icono';

/** De dónde salen las páginas: un PDF o una imagen. Las imágenes se miden en milésimas de su lado mayor, para que un texto o un trazo valga igual en todas. */
export interface Fuente { n: number; medida: (n: number) => Promise<{ w: number; h: number }>; pinta: (n: number, c: HTMLCanvasElement, px: number, vivo: () => boolean) => Promise<boolean>; foto?: boolean }
export const MIL = 1000;
export const enMil = (w: number, h: number) => { const k = MIL / Math.max(w, h); return { w: w * k, h: h * k }; };
export const fuenteMapa = (m: ImageBitmap | HTMLCanvasElement): Fuente => ({ n: 1, foto: true, medida: async () => enMil(m.width, m.height), pinta: async (_, c, px) => { const w = Math.max(1, Math.min(px, m.width * 2)), h = Math.max(1, Math.round((w * m.height) / m.width)); c.width = w; c.height = h; const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(m, 0, 0, w, h); return true; } });
async function fuenteDe(doc: Doc, sinCampos?: boolean): Promise<Fuente> {
  if (doc.tipo === 'imagen') return fuenteMapa(await (await import('../imagen/foto')).vista(doc)); const p = await pdfDe(doc);
  return { n: p.numPages, medida: async (n) => { const v = (await p.getPage(n)).getViewport({ scale: 1 }); return { w: v.width, h: v.height }; }, pinta: async (n, c, px, vivo) => !!(await pintar(await p.getPage(n), c, px, { vivo, sinCampos })) };
}
/** Página tal como se ve: medidas en puntos y píxeles CSS por punto. */
export interface Vista { n: number; ancho: number; alto: number; esc: number }
export interface Mando { ir: (n: number, fy?: number) => void; zoom: (z: number) => void; caja: HTMLDivElement; pagina: () => number; esc: (n: number) => number; medida: (n: number) => { w: number; h: number } | undefined }
/** true mientras hay dos dedos ampliando: lo que se estuviera dibujando debe abandonarse. */
export const pellizco = { activo: false };
interface P { doc: Doc; capa?: (v: Vista) => ComponentChildren; bajo?: (v: Vista) => ComponentChildren; columnas?: number; maximo?: number; mando?: { current: Mando | null }; alPagina?: (n: number) => void; dibuja?: boolean; sinCampos?: boolean; clase?: string; alPulsarFondo?: () => void; paginas?: number[]; sinMando?: boolean; alZoom?: (z: number) => void; hoja?: (v: Vista) => string; /** otra imagen de fondo que la del documento */ fuente?: Fuente | null }

function Lamina({ pdf, n, w, h, esc, raiz, capa, bajo, clase }: { pdf: Fuente; n: number; w: number; h: number; esc: number; raiz: { current: HTMLDivElement | null }; capa?: P['capa']; bajo?: P['bajo']; clase?: string }) {
  const caja = useRef<HTMLDivElement>(null), lz = useRef<HTMLCanvasElement>(null), [cerca, pon] = useState(false), pintada = useRef(0), dePdf = useRef(pdf);
  useEffect(() => { const o = new IntersectionObserver((e) => pon(e.at(-1)!.isIntersecting), { root: raiz.current, rootMargin: '700px 200px' }); o.observe(caja.current!); return () => o.disconnect(); }, []);
  useEffect(() => {
    if (!cerca) { const l = lz.current; if (l) { l.width = l.height = 0; } pintada.current = 0; return; }
    let vivo = true; const lim = esMovil() ? 9e6 : 22e6, px = Math.round(Math.min(w * esc * Math.min(2.5, devicePixelRatio || 1), Math.sqrt((lim * w) / h))); if (px === pintada.current && dePdf.current === pdf) return; const cambio = dePdf.current !== pdf;
    const t = setTimeout(async () => { try { if (await pdf.pinta(n, lz.current!, px, () => vivo)) { pintada.current = px; dePdf.current = pdf; caja.current?.classList.add('lista'); } } catch { /* página ilegible: queda en blanco */ } }, pintada.current && !cambio && !pdf.foto ? 170 : 0);
    return () => { vivo = false; clearTimeout(t); };
  }, [cerca, esc, pdf, n, w, h]);
  const v = { n, ancho: w, alto: h, esc };
  return <section class={`visor-hoja ${clase ?? ''}`} data-n={n} aria-label={pdf.foto ? 'Imagen' : `Página ${n}`}><div ref={caja} class="visor-papel" style={{ width: w * esc + 'px', height: h * esc + 'px' }}><canvas ref={lz} />{cerca && capa && <div class="visor-capa">{capa(v)}</div>}</div>{bajo?.(v)}</section>;
}
export function Visor({ doc, capa, bajo, columnas = 1, maximo = 840, mando, alPagina, dibuja, sinCampos, clase = '', alPulsarFondo, paginas, sinMando, alZoom, hoja, fuente }: P) {
  const s = useRef<HTMLDivElement>(null), [pdf, ponPdf] = useState<Fuente | null>(null), [ms, ponMs] = useState<{ w: number; h: number }[]>([]), [libre, ponLibre] = useState(0), [altura, ponAlt] = useState(0), [zoom, ponZ] = useState(1), [pag, ponPag] = useState(paginas?.[0] ?? 1), ancla = useRef<{ el: Element; fx: number; fy: number; cx: number; cy: number } | null>(null), z = useRef(zoom); z.current = zoom;
  const total = doc.tipo === 'imagen' ? 1 : doc.paginas.value, lista = (paginas ?? Array.from({ length: total }, (_, i) => i + 1)).filter((n) => !pdf || n <= ms.length); // al cambiar de documento, las medidas llegan un momento después
  useEffect(() => {
    let vivo = true; (async () => { if (fuente === null) return; const p = fuente ?? (await fuenteDe(doc, sinCampos)); const v = await p.medida(1); if (!vivo) return; const l = Array.from({ length: p.n }, () => ({ ...v })); ponMs(l); ponPdf(p); for (let i = 2; i <= p.n; i++) { const q = await p.medida(i); if (!vivo) return; l[i - 1] = q; if (i % 60 === 0) ponMs([...l]); } if (p.n > 1) ponMs([...l]); })().catch(() => {}); return () => { vivo = false; };
  }, [doc.datos, fuente]);
  useLayoutEffect(() => { const e = s.current!, m = () => { ponLibre(e.clientWidth); ponAlt(e.clientHeight); }; m(); const o = new ResizeObserver(m); o.observe(e); return () => o.disconnect(); }, []);
  const cuenta = new Map<number, number>(); for (const m of ms) cuenta.set(Math.round(m.w), (cuenta.get(Math.round(m.w)) ?? 0) + 1); const wr = [...cuenta].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 595, hr = ms.find((m) => Math.round(m.w) === wr)?.h ?? 842, mg = libre < 700 ? 12 : 26, dispo = Math.max(120, libre - mg * 2), cols = Math.min(columnas, lista.length);
  const cabe = pdf?.foto && altura ? (Math.max(160, altura - mg * 2 - (sinMando ? 0 : 62)) * wr) / hr : 1e6, base = cols > 1 ? Math.min(Math.floor((dispo - 20 * (cols - 1)) / cols) - 1, 420) : pdf?.foto ? Math.min(dispo, cabe) : Math.min(dispo, wr > hr * 1.1 ? maximo * 1.3 : maximo), esc = (n: number) => { const m = ms[n - 1]; return m ? Math.min((base * zoom) / wr, (dispo * Math.max(1, zoom)) / m.w) : 1; }, varias = (base * zoom) * 2 + 20 <= dispo && lista.length > 1;
  const pon = (nz: number, cx?: number, cy?: number) => { const e = s.current!, r = e.getBoundingClientRect(); nz = acota(nz, cols > 1 ? 0.5 : 0.3, 6); if (Math.abs(nz - z.current) < 0.001) return; cx ??= r.left + r.width / 2; cy ??= r.top + r.height / 2; let el: Element | null = null, d = 1e9; for (const h of e.querySelectorAll('.visor-papel')) { const q = h.getBoundingClientRect(), x = Math.hypot(Math.max(q.left - cx, 0, cx - q.right), Math.max(q.top - cy, 0, cy - q.bottom)); if (x < d) { d = x; el = h; } if (q.top > r.bottom + 200) break; } if (el) { const q = el.getBoundingClientRect(); ancla.current = { el, fx: (cx - q.left) / q.width, fy: (cy - q.top) / q.height, cx, cy }; } ponZ(nz); alZoom?.(nz); };
  useLayoutEffect(() => { const a = ancla.current; if (!a) return; const r = a.el.getBoundingClientRect(), e = s.current!; e.scrollLeft += r.left + a.fx * r.width - a.cx; e.scrollTop += r.top + a.fy * r.height - a.cy; ancla.current = null; }, [zoom]);
  const ir = (n: number, fy = 0) => { const e = s.current!, h = e.querySelector(`[data-n="${n}"] .visor-papel`); if (!h) return; const r = h.getBoundingClientRect(), q = e.getBoundingClientRect(); e.scrollTo({ top: e.scrollTop + r.top - q.top - (fy ? q.height * 0.35 - fy * r.height : 16), behavior: Math.abs(r.top - q.top) < 3000 ? 'smooth' : 'auto' }); };
  if (mando) mando.current = { ir, zoom: pon, caja: s.current!, pagina: () => pag, esc, medida: (n) => ms[n - 1] };
  const sube = useRef(pon); sube.current = pon;
  useEffect(() => { if (mando?.current) mando.current.caja = s.current!; }, []);
  useEffect(() => { // página que se está mirando
    const e = s.current!; let raf = 0; const mira = () => { raf = 0; const r = e.getBoundingClientRect(), y = r.top + r.height * 0.42; let m = 0, d = 1e9; for (const h of e.querySelectorAll<HTMLElement>('.visor-hoja')) { const q = h.getBoundingClientRect(), x = Math.max(q.top - y, 0, y - q.bottom); if (x < d) { d = x; m = +h.dataset.n!; } else if (q.top > r.bottom) break; } if (m) ponPag(m); }; const f = () => { raf ||= requestAnimationFrame(mira); }; e.addEventListener('scroll', f, { passive: true }); return () => { e.removeEventListener('scroll', f); cancelAnimationFrame(raf); };
  }, []);
  useEffect(() => { alPagina?.(pag); }, [pag]);
  useEffect(() => { // Ctrl + rueda y pellizco
    const e = s.current!; let d0 = 0, z0 = 1; const rueda = (v: WheelEvent) => { if (!v.ctrlKey && !v.metaKey) return; v.preventDefault(); sube.current(z.current * Math.exp(-v.deltaY * (Math.abs(v.deltaY) > 40 ? 0.002 : 0.01)), v.clientX, v.clientY); };
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); let mx = 0, my = 0;
    const baja = (v: TouchEvent) => { if (v.touches.length === 2) { pellizco.activo = true; d0 = dist(v.touches); z0 = z.current; mx = (v.touches[0].clientX + v.touches[1].clientX) / 2; my = (v.touches[0].clientY + v.touches[1].clientY) / 2; } };
    const mueve = (v: TouchEvent) => { if (v.touches.length !== 2 || !d0) return; v.preventDefault(); const cx = (v.touches[0].clientX + v.touches[1].clientX) / 2, cy = (v.touches[0].clientY + v.touches[1].clientY) / 2; e.scrollLeft -= cx - mx; e.scrollTop -= cy - my; mx = cx; my = cy; sube.current((z0 * dist(v.touches)) / d0, cx, cy); };
    const alza = (v: TouchEvent) => { if (v.touches.length < 2) { d0 = 0; if (!v.touches.length) setTimeout(() => (pellizco.activo = false), 30); } };
    e.addEventListener('wheel', rueda, { passive: false }); e.addEventListener('touchstart', baja, { passive: true }); e.addEventListener('touchmove', mueve, { passive: false }); e.addEventListener('touchend', alza); e.addEventListener('touchcancel', alza);
    return () => { e.removeEventListener('wheel', rueda); e.removeEventListener('touchstart', baja); e.removeEventListener('touchmove', mueve); e.removeEventListener('touchend', alza); e.removeEventListener('touchcancel', alza); pellizco.activo = false; };
  }, []);
  const i = lista.indexOf(pag);
  return <div class={`visor ${clase} ${dibuja ? 'dibuja' : ''} ${pdf?.foto ? 'de-foto' : ''}`}><div class="visor-s" ref={s} tabIndex={-1} onPointerDown={(e) => { const t = e.target as Element; if (t === s.current || t.classList.contains('visor-tira') || t.classList.contains('visor-hoja')) alPulsarFondo?.(); }}><div class={`visor-tira ${varias ? 'varias' : ''}`} style={{ padding: `${mg}px ${mg}px ${mg + 62}px` }}>{pdf && libre > 0 ? lista.map((n) => <Lamina key={n} {...{ pdf, n, w: ms[n - 1].w, h: ms[n - 1].h, esc: esc(n), raiz: s, capa, bajo }} clase={hoja?.({ n, ancho: ms[n - 1].w, alto: ms[n - 1].h, esc: esc(n) })} />) : <div class="visor-papel espera" style={{ width: Math.min(dispo, 520) + 'px', aspectRatio: '1/1.41' }} />}</div></div>
    {!sinMando && <div class="visor-mando">{lista.length > 1 && <><button class="redondo chico" aria-label="Página anterior" disabled={i <= 0} onClick={() => ir(lista[i - 1])}><Icono n="arriba" t={20} /></button><label><span class="ver">Página</span><input inputMode="numeric" value={pag} onFocus={(e) => e.currentTarget.select()} onChange={(e) => { const n = parseInt(e.currentTarget.value); if (lista.includes(n)) ir(n); else e.currentTarget.value = String(pag); }} /><span>/ {total}</span></label><button class="redondo chico" aria-label="Página siguiente" disabled={i >= lista.length - 1} onClick={() => ir(lista[i + 1])}><Icono n="abajo" t={20} /></button><i /></>}<button class="redondo chico" aria-label="Alejar" disabled={zoom <= 0.31} onClick={() => pon(zoom / 1.25)}><Icono n="menos" t={20} /></button><button class="visor-z cifra" title="Ajustar a la mesa" aria-label={`Ampliación ${Math.round(zoom * 100)} %. Ajustar a la mesa`} onClick={() => pon(1)}>{Math.round(zoom * 100)} %</button><button class="redondo chico" aria-label="Acercar" disabled={zoom >= 5.99} onClick={() => pon(zoom * 1.25)}><Icono n="mas" t={20} /></button></div>}</div>;
}
