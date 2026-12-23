import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { CATEGORIAS, HERRAMIENTAS, ORDEN_CATEGORIAS, buscar, type Herramienta } from '../herramientas/catalogo';
import { enlace, ir, ruta } from '../nucleo/ruta';
import { Logo, Marca } from './Logo';
import { Icono } from './Icono';
import { Escena } from '../escenas/Escena';

export const paleta = signal(false);
export const LineaHerramienta = ({ h, por, sel, id }: { h: Herramienta; por?: string; sel?: boolean; id?: string }) => <a id={id} role={id ? 'option' : undefined} aria-selected={id ? !!sel : undefined} class={`linea anima c-${CATEGORIAS[h.cat].color} ${sel ? 'mira' : ''}`} href={enlace('/' + h.slug)}><span class="linea-escena"><Escena id={h.id} alto={42} /></span><span class="crece"><b>{h.nombre}</b><small>{por ?? h.corto}</small></span><Icono n="sigue" t={20} /></a>;

/** Buscador por intención con teclado. */
export function Buscador({ foco, alIr, sugeridas = [], marcador = 'quitar la contraseña, juntar facturas…', max = 6 }: { foco?: boolean; alIr?: () => void; sugeridas?: string[]; marcador?: string; max?: number }) {
  const [q, pon] = useState(''), [i, ponI] = useState(0), r = useRef<HTMLInputElement>(null), rs = useMemo(() => buscar(q).slice(0, max), [q]); useEffect(() => { if (foco) r.current?.focus(); }, []); useEffect(() => ponI(0), [q]);
  const va = (h: Herramienta) => { alIr?.(); ir('/' + h.slug); };
  return <div class="buscador"><div class="buscador-caja"><Icono n="buscar" /><input {...({ role: 'combobox' } as any)} ref={r} type="search" aria-expanded={rs.length > 0} aria-controls="resultados" aria-activedescendant={rs.length ? 'res' + i : undefined} aria-label="¿Qué necesitas hacer?" placeholder={marcador} value={q} enterkeyhint="go" autoComplete="off" onInput={(e) => pon(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); ponI((i + 1) % Math.max(1, rs.length)); } else if (e.key === 'ArrowUp') { e.preventDefault(); ponI((i - 1 + rs.length) % Math.max(1, rs.length)); } else if (e.key === 'Enter' && rs[i]) va(rs[i]); else if (e.key === 'Escape' && q) { e.stopPropagation(); e.preventDefault(); pon(''); } }} /></div>
    {q.trim() ? <div class="buscador-res" id="resultados" role="listbox" aria-label="Herramientas" onClick={() => alIr?.()}>{rs.length ? rs.map((h, k) => <LineaHerramienta key={h.id} h={h} sel={k === i} id={'res' + k} />) : <p class="buscador-nada">Nada con esas palabras. Prueba con lo que quieres conseguir: «que pese menos», «pasar a Word»…</p>}</div>
      : sugeridas.length > 0 && <div class="buscador-sug"><span>Prueba con</span>{sugeridas.map((s) => <button key={s} onClick={() => { pon(s); r.current?.focus(); }}>{s}</button>)}</div>}</div>;
}
export function Cabecera() {
  const [menu, pon] = useState(false), caja = useRef<HTMLDivElement>(null), r = ruta.value; useEffect(() => pon(false), [r]);
  useEffect(() => { const t = (e: KeyboardEvent) => { if ((e.key === '/' || (e.key === 'k' && (e.ctrlKey || e.metaKey))) && !(e.target as Element).closest?.('input,textarea,select,[contenteditable]')) { e.preventDefault(); paleta.value = true; } if (e.key === 'Escape') pon(false); }; addEventListener('keydown', t); return () => removeEventListener('keydown', t); }, []);
  useEffect(() => { if (!menu) return; const f = (e: PointerEvent) => { if (!caja.current?.contains(e.target as Node)) pon(false); }; document.addEventListener('pointerdown', f); return () => document.removeEventListener('pointerdown', f); }, [menu]);
  return <header class="cabecera" ref={caja}><a class="saltar" href="#principal">Ir al contenido</a><div class="cabecera-fila">
    <a class="cabecera-logo" href={enlace('/')} aria-label="Plego, inicio"><span class="solo-ancho"><Logo alto={38} /></span><span class="solo-movil"><Marca alto={36} /></span></a>
    <nav class="cabecera-nav" aria-label="Principal"><button class="boton plano" aria-expanded={menu} aria-controls="menu" onClick={() => pon(!menu)}>Herramientas<Icono n={menu ? 'arriba' : 'abajo'} t={17} g={2.6} /></button><a class="boton plano" href={enlace('/flujos')} aria-current={r === '/flujos' ? 'page' : undefined}>Flujos</a></nav>
    <button class="cabecera-busca" onClick={() => (paleta.value = true)}><Icono n="buscar" t={20} /><span>¿Qué necesitas hacer?</span><kbd>/</kbd></button></div>
    {menu && <div class="menu" id="menu"><div class="menu-dentro">{ORDEN_CATEGORIAS.map((c) => <section key={c} class={`c-${CATEGORIAS[c].color}`}><h2>{CATEGORIAS[c].nombre}</h2><ul>{HERRAMIENTAS.filter((h) => h.cat === c).map((h) => <li key={h.id}><a href={enlace('/' + h.slug)} aria-current={r === '/' + h.slug ? 'page' : undefined} onClick={() => pon(false)}>{h.nombre}</a></li>)}</ul></section>)}</div></div>}
  </header>;
}
export function Paleta() {
  const d = useRef<HTMLDialogElement>(null); useEffect(() => { d.current!.showModal(); }, []); const cierra = () => (paleta.value = false);
  return <dialog ref={d} class="dialogo paleta" aria-label="Buscar herramienta" onCancel={cierra} onPointerDown={(e) => { if (e.target === d.current) cierra(); }}><div class="paleta-dentro"><Buscador foco alIr={cierra} max={7} sugeridas={['que pese menos', 'firmar un contrato', 'pasar a Word', 'borrar datos personales']} /></div></dialog>;
}
