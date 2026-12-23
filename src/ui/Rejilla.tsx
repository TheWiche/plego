// Todas las páginas extendidas: se tocan, se eligen, se mueven y se giran.
import type { ComponentChildren } from 'preact';
import { useRef } from 'preact/hooks';
import type { Doc } from '../nucleo/documento';
import { recoloca, useArrastre } from './arrastre';
import { Miniatura } from './Miniatura';
import { Icono } from './Icono';

export interface Hojita { id: string; doc?: Doc; pag: number; giro: number; ancho?: number; alto?: number }
export const hojitas = (docs: Doc[]): Hojita[] => docs.flatMap((d) => Array.from({ length: d.paginas.value }, (_, i) => ({ id: `${d.id}-${i + 1}`, doc: d, pag: i + 1, giro: 0 })));
interface P { hs: Hojita[]; elegidas?: Set<string>; elige?: (s: Set<string>) => void; mueve?: (h: Hojita[]) => void; toca?: (h: Hojita) => void; acciones?: (h: Hojita) => ComponentChildren; clase?: (h: Hojita) => string; marca?: string; rotulo?: (h: Hojita, i: number) => ComponentChildren; entre?: (h: Hojita, i: number) => ComponentChildren; tam?: number; modo?: 'elegir' | 'quitar'; decir?: (h: Hojita, i: number) => string }
export function Rejilla({ hs, elegidas, elige, mueve, toca, acciones, clase, rotulo, entre, tam = 148, modo = 'elegir', decir }: P) {
  const ult = useRef<string | null>(null), { caja, tecla } = useArrastre<HTMLDivElement>({ ids: hs.map((h) => h.id), activo: !!mueve, mueve: (ids, a) => mueve?.(recoloca(hs, ids, a)), grupo: (id) => (elegidas?.has(id) ? hs.filter((h) => elegidas.has(h.id)).map((h) => h.id) : [id]) });
  const pulsa = (h: Hojita, e: { shiftKey: boolean }) => { if (toca) return toca(h); if (!elige || !elegidas) return; const s = new Set(elegidas); if (e.shiftKey && ult.current) { const a = hs.findIndex((x) => x.id === ult.current), b = hs.findIndex((x) => x.id === h.id), pon = elegidas.has(ult.current); for (let i = Math.min(a, b); i <= Math.max(a, b); i++) if (pon) s.add(hs[i].id); else s.delete(hs[i].id); } else if (s.has(h.id)) s.delete(h.id); else s.add(h.id); ult.current = h.id; elige(s); };
  return <div class={`rejilla ${mueve ? 'movible' : ''} m-${modo}`} style={{ '--tam': tam + 'px' }} ref={caja} role={elige ? 'listbox' : undefined} aria-multiselectable={elige ? true : undefined} aria-label="Páginas">{hs.map((h, i) => { const si = elegidas?.has(h.id); return <div key={h.id} data-id={h.id} class={`hojita ${si ? 'si' : ''} ${clase?.(h) ?? ''}`} tabIndex={0} role={elige ? 'option' : toca ? 'button' : undefined} aria-selected={elige ? !!si : undefined} aria-label={decir?.(h, i) ?? `Página ${i + 1}`} onClick={(e) => { if (!(e.target as Element).closest('button')) pulsa(h, e); }} onKeyDown={(e) => { if (e.target !== e.currentTarget) return; if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); pulsa(h, e); } else if (mueve) tecla(e, h.id); else if (/^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); const f = [...caja.current!.querySelectorAll<HTMLElement>('[data-id]')]; f[i + (e.key === 'ArrowRight' ? 1 : -1)]?.focus(); } }}>
    {h.doc ? <Miniatura doc={h.doc} n={h.pag} giro={h.giro} ancho={tam + 20} /> : <div class="mini blanca" style={{ aspectRatio: '1/1.28' }}><span style={{ aspectRatio: `${h.ancho ?? 595}/${h.alto ?? 842}`, [(h.ancho ?? 595) > (h.alto ?? 842) * 0.78 ? 'width' : 'height']: '100%', transform: `rotate(${h.giro}deg)` }}>en blanco</span></div>}
    <span class="hojita-n">{rotulo ? rotulo(h, i) : i + 1}</span>{elige && <i class="hojita-m"><Icono n={modo === 'quitar' ? 'x' : 'bien'} t={17} g={3} /></i>}{acciones && <div class="hojita-ac">{acciones(h)}</div>}{entre?.(h, i)}</div>; })}</div>;
}
