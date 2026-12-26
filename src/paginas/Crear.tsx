// Entrada de cada herramienta de Plego Crear: tus diseños, las plantillas y, al elegir, el editor.
import { useEffect, useRef, useState } from 'preact/hooks';
import { CATEGORIAS, PRODUCTOS, porId, type Herramienta } from '../herramientas/catalogo';
import type { Diseno, Tipo } from '../crear/tipos';
import { borra, guarda, lee, limpiaFotos, todos, type Ficha } from '../crear/guardado';
import { FICHAS, MEDIDAS } from '../crear/fichas';
import { PLANTILLAS } from '../crear/plantillas';
import { nuevo } from '../crear/estado';
import { deProyecto } from '../crear/proyecto';
import Editor from '../crear/Editor';
import { enlace, ir } from '../nucleo/ruta';
import { Aviso } from '../nucleo/util';
import { LineaHerramienta } from '../ui/Cabecera';
import { Ayuda } from '../ui/Ayuda';
import { Icono } from '../ui/Icono';
import { avisar, confirmar } from '../ui/piezas';
import { Escena } from '../escenas/Escena';
import '../estilos/herramienta.css';
import '../estilos/visor.css';
import '../estilos/util.css';
import '../estilos/crear.css';
import { LOCAL } from '../nucleo/idioma';
/** Un proyecto abierto desde otra herramienta espera aquí mientras cambia la página. */
let espera: Diseno | null = null;
/** Lo guardado o, si aún no se ha tocado nada, lo que se abrió en esta pestaña. */
const busca = async (id: string): Promise<Diseno | null> => (await lee(id).catch(() => null))?.d ?? (history.state?.d?.id === id ? history.state.d : null);
const idDe = () => /^#d=([\w-]+)$/.exec(location.hash)?.[1] ?? null;
export default function Crear({ h }: { h: Herramienta }) {
  const tipo = h.id.slice(2) as Tipo, c = CATEGORIAS[h.cat], [d, ponD] = useState<Diseno | null>(null), [mios, ponMios] = useState<Ficha[]>([]), [listo, ponListo] = useState(() => !idDe()), abreP = useRef<HTMLInputElement>(null), empujada = useRef(false), ps = PLANTILLAS.filter((p) => p.tipo === tipo);
  const recarga = () => void todos(tipo).then(ponMios); useEffect(recarga, [d]);
  useEffect(() => { if (espera?.tipo === tipo) { const x = espera; espera = null; abre(x); } else { const pl = /^#p=([\w-]+)$/.exec(location.hash)?.[1], id = idDe(); if (pl && ps.some((x) => x.id === pl)) { history.replaceState(null, '', location.pathname); abre(nuevo(tipo, pl)); } else if (id) void busca(id).then((x) => { if (x?.tipo === tipo) ponD(x); else history.replaceState(null, '', location.pathname); }).finally(() => ponListo(true)); } const f = () => { const id = idDe(); if (!id) { empujada.current = false; ponD(null); } else void busca(id).then((x) => x && ponD(x)); }; addEventListener('popstate', f); setTimeout(() => void limpiaFotos().catch(() => {}), 6000); return () => removeEventListener('popstate', f); }, []);
  useEffect(() => { document.documentElement.toggleAttribute('data-taller', !!d); document.documentElement.toggleAttribute('data-editor', !!d); scrollTo(0, 0); return () => { document.documentElement.removeAttribute('data-taller'); document.documentElement.removeAttribute('data-editor'); }; }, [!!d]);
  const abre = (x: Diseno) => { history.pushState({ d: x }, '', location.pathname + '#d=' + x.id); empujada.current = true; ponD(x); }, sale = () => { if (empujada.current) history.back(); else { history.replaceState(null, '', location.pathname); ponD(null); } };
  const proyecto = async (f: File) => { try { const x = await deProyecto(f); await guarda({ id: x.id, tipo: x.tipo, nombre: x.nombre, t: x.t, mini: null, d: x }); if (x.tipo === tipo) abre(x); else { espera = x; ir('/' + porId.get('c-' + x.tipo)!.slug); } } catch (e) { avisar(e instanceof Aviso ? e.message : 'No se ha podido abrir ese proyecto.', { mal: true }); } };
  if (d) return <Editor key={d.id} d={d} h={h} sale={sale} />; if (!listo) return <main id="principal" style="min-height:70vh" />;
  return <main id="principal" class={`entrada cr-entrada c-${c.color}`}><section class="entrada-cab"><div class="ancho"><div class="entrada-texto"><p class="entrada-cat"><a href={enlace(PRODUCTOS.crear.ruta + '#' + h.cat)}>{c.nombre}</a></p><h1>{h.nombre}</h1><p class="entrada-intro">{h.intro}</p></div><Escena id={h.id} alto={170} viva /></div></section>
    <section class="ancho cr-galeria" aria-label={tipo === 'libre' ? 'Tamaños' : 'Plantillas'}>
      {mios.length > 0 && <div class="cr-mios"><h2>Tus diseños</h2><div class="cr-rejilla chica">{mios.map((f) => <Mio key={f.id} f={f} abre={() => abre(f.d)} recarga={recarga} />)}</div></div>}
      <div class="cr-cab"><h2>{tipo === 'libre' ? 'Elige un tamaño' : `Elige entre ${ps.length} plantillas`}</h2><button type="button" class="boton" onClick={() => { abreP.current!.value = ''; abreP.current!.click(); }}><Icono n="carpeta" t={20} />Abrir un proyecto</button><input ref={abreP} type="file" hidden accept=".plego,application/octet-stream" onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) void proyecto(f); }} /></div>
      {tipo === 'libre' ? <div class="cr-medidas">{MEDIDAS.map((m) => { const k = 78 / Math.max(m.w, m.h); return <button type="button" key={m.id} onClick={() => abre(nuevo('libre', '', m.id))}><i style={{ width: Math.max(16, m.w * k) + 'px', height: Math.max(16, m.h * k) + 'px' }} /><b>{m.n}</b><small>{m.nota}</small></button>; })}</div>
        : <div class={`cr-rejilla ${FORMA[tipo] ?? ''}`} style={{ '--n': ps.length === 6 ? 3 : ps.length % 5 === 0 || ps.length === 9 ? 5 : 4 }}>{ps.map((p, i) => <button type="button" class="cr-plantilla" key={p.id} onClick={() => abre(nuevo(tipo, p.id))}><img src={enlace(`/plantillas/${tipo}-${p.id}.webp`)} alt="" loading={i < 4 ? 'eager' : 'lazy'} decoding="async" style={{ aspectRatio: prop(tipo, p.medida) }} /><b>{p.n}</b></button>)}</div>}
    </section>
    <section class="ancho triptico-s" aria-label="Cómo funciona"><ol class="triptico">{h.pasos.map((p, i) => <li key={i}><span>{i + 1}</span><p>{p}</p></li>)}</ol></section>
    <section class="ancho entrada-mas"><div><h2>Bueno saberlo</h2><ul class="trucos">{h.consejos.map((x) => <li key={x}>{x}</li>)}</ul></div><div><h2>Suele venir después</h2><div class="entrada-luego">{h.luego.map((i) => <LineaHerramienta key={i} h={porId.get(i)!} />)}</div></div></section><Ayuda h={h} /></main>;
}
const FORMA: Partial<Record<Tipo, string>> = { tarjeta: 'ancha', presentacion: 'ancha', certificado: 'ancha', historia: 'chica' };
const prop = (t: Tipo, m?: string) => { const x = MEDIDAS.find((q) => q.id === (m ?? FICHAS[t].medida))!; return `${x.w} / ${x.h}`; };
function Mio({ f, abre, recarga }: { f: Ficha; abre: () => void; recarga: () => void }) {
  const [u, ponU] = useState(''); useEffect(() => { if (!f.mini) { ponU(''); return; } const x = URL.createObjectURL(f.mini); ponU(x); return () => URL.revokeObjectURL(x); }, [f]); const dup = async () => { const id = crypto.randomUUID().slice(0, 13), n = (f.d.nombre || f.nombre || 'Diseño') + ' (copia)'; await guarda({ ...f, id, nombre: n, t: Date.now(), d: { ...f.d, id, nombre: n } }); recarga(); };
  return <div class="cr-mio"><button type="button" class="cr-plantilla" onClick={abre}>{u ? <img src={u} alt="" style={{ aspectRatio: `${f.d.w} / ${f.d.h}` }} /> : <i class="cr-sin" style={{ aspectRatio: `${f.d.w} / ${f.d.h}` }} />}<b>{f.nombre || 'Sin nombre'}</b><small>{new Date(f.t).toLocaleDateString(LOCAL, { day: 'numeric', month: 'short' })}</small></button><div class="cr-mio-ac"><button type="button" class="redondo" aria-label={`Duplicar ${f.nombre}`} title="Duplicar" onClick={() => void dup()}><Icono n="copiar" t={18} /></button><button type="button" class="redondo" aria-label={`Borrar ${f.nombre}`} title="Borrar" onClick={async () => { if (await confirmar('¿Borrar este diseño?', `«${f.nombre || 'Sin nombre'}» se borrará de este dispositivo.`, 'Borrar')) { await borra(f.id); recarga(); } }}><Icono n="borrar" t={18} /></button></div></div>;
}
