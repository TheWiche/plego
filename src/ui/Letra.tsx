// Controles de tipografía y de sitio en la página.
import { useLetra, cssFamilia, FAMILIAS } from '../nucleo/letras';
import type { Letra } from '../motor/paginas';
import type { Sitio } from '../motor/paginas';
import { Color, Contador } from './piezas';
import { Icono } from './Icono';

export function ControlLetra({ l, pon, mano, sinColor }: { l: Letra; pon: (p: Partial<Letra>) => void; mano?: boolean; sinColor?: boolean }) {
  useLetra(...FAMILIAS.map((f) => ({ familia: f.id }))); const fs = FAMILIAS.filter((f) => mano || !f.mano), esMano = ((f) => !!f?.mano || !!f?.una)(FAMILIAS.find((f) => f.id === l.familia));
  return <div class="letra"><div class="letra-f"><select class="campo" aria-label="Tipografía" value={l.familia} style={{ fontFamily: cssFamilia({ familia: l.familia }) }} onChange={(e) => pon({ familia: e.currentTarget.value as Letra['familia'] })}>{fs.map((f) => <option key={f.id} value={f.id} selected={f.id === l.familia} style={{ fontFamily: cssFamilia({ familia: f.id }) }}>{f.nombre}</option>)}</select>
    <div class="letra-t"><button type="button" class="redondo chico" aria-label="Letra más pequeña" onClick={() => pon({ tam: Math.max(4, l.tam - (l.tam > 24 ? 4 : 1)) })}><Icono n="menos" t={18} /></button><input class="campo num" inputMode="numeric" aria-label="Tamaño de letra" value={Math.round(l.tam * 10) / 10} onChange={(e) => { const n = parseFloat(e.currentTarget.value.replace(',', '.')); if (n >= 3 && n <= 600) pon({ tam: n }); else e.currentTarget.value = String(l.tam); }} /><button type="button" class="redondo chico" aria-label="Letra más grande" onClick={() => pon({ tam: Math.min(600, l.tam + (l.tam >= 24 ? 4 : 1)) })}><Icono n="mas" t={18} /></button></div></div>
    <div class="fila junta letra-e">{([['negrita', 'Negrita'], ['cursiva', 'Cursiva'], ['subrayado', 'Subrayado']] as const).map(([k, t]) => <button type="button" key={k} class="redondo" aria-label={t} title={t} aria-pressed={!!l[k]} disabled={esMano && k !== 'subrayado'} onClick={() => pon({ [k]: !l[k] })}><Icono n={{ negrita: 'negrita', cursiva: 'cursiva', subrayado: 'subraya' }[k]} t={21} /></button>)}</div>
    {!sinColor && <Color valor={l.color} pon={(c) => pon({ color: c })} />}</div>;
}
const NOMBRES: Record<Sitio, string> = { ai: 'Arriba a la izquierda', ac: 'Arriba en el centro', ad: 'Arriba a la derecha', mi: 'En medio a la izquierda', mc: 'En el centro', md: 'En medio a la derecha', bi: 'Abajo a la izquierda', bc: 'Abajo en el centro', bd: 'Abajo a la derecha' };
/** Una hojita con nueve sitios que se tocan. */
export const SelectorSitio = ({ valor, pon, marca = '1', no }: { valor: Sitio; pon: (s: Sitio) => void; marca?: string; no?: boolean }) => <div class="sitios" role="radiogroup" aria-label="Sitio en la página">{(Object.keys(NOMBRES) as Sitio[]).map((s) => <button type="button" key={s} role="radio" aria-checked={valor === s && !no} aria-label={NOMBRES[s]} title={NOMBRES[s]} disabled={no} onClick={() => pon(s)}><span>{marca}</span></button>)}</div>;
export { Contador };
