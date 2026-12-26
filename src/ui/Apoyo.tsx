// Lo que se maneja desde /admin y ve quien visita la web: la tarjeta para apoyar a Plego, el aviso y las herramientas en pausa.
import { signal } from '@preact/signals';
import { useEffect, useState } from 'preact/hooks';
import { CATEGORIAS, porId, porSlug, type Herramienta } from '../herramientas/catalogo';
import { ajustes, enEste, type Publicos } from '../nucleo/ajustes';
import { guardado } from '../nucleo/bandeja';
import { cuenta } from '../nucleo/cuenta';
import { BAJADO } from '../nucleo/entrega';
import { ruta } from '../nucleo/ruta';
import { Escena } from '../escenas/Escena';
import { Icono } from './Icono';
import { LineaHerramienta } from './Cabecera';
import '../estilos/apoyo.css';
type Dona = NonNullable<Publicos['dona']>;
const DIA = 864e5, abierta = signal<'' | 'baja' | 'pide'>(''), calla = (ms: number) => guardado.pon('apoyo', Date.now() + ms);
/** Un vasito de papel plegado que se llena. */
const Vaso = () => <svg class="vaso" viewBox="0 0 96 104" width="78" height="84" aria-hidden="true"><path class="vaso-humo" d="M36 26c-6-7 5-10 0-18M50 24c-6-7 5-10 0-18M64 26c-6-7 5-10 0-18" /><clipPath id="vaso-c"><path d="M18 38h62l-9 58a5 5 0 0 1-5 4H32a5 5 0 0 1-5-4Z" /></clipPath><g clip-path="url(#vaso-c)"><path fill="#fff" d="M0 30h96v74H0Z" /><rect class="vaso-lleno" y="50" width="96" height="60" /><path fill="#0c206414" d="M56 30h40v74H48Z" /><path fill="#ff5e33" d="M10 30h34L18 62Z" /><path fill="#c8401a" d="M44 30 18 62l14-2Z" /></g><path class="vaso-cor" d="M49 88c-9-6-13-10-13-15 0-6 9-8 13-2 4-6 13-4 13 2 0 5-4 9-13 15Z" /></svg>;
export function TarjetaApoyo({ d, tras, cierra, va }: { d: Dona; tras: boolean; cierra?: () => void; va?: () => void }) {
  return <aside class="apoyo" aria-label="Apoyar a Plego"><Vaso /><div class="apoyo-t"><h2>{tras ? 'Descargado. ¿Te ha servido?' : 'Echa una mano a Plego'}</h2><p>{enEste(d.texto) || 'Plego es gratis. Si quieres, puedes ayudar a que siga creciendo.'}</p></div>
    <div class="apoyo-b">{d.medios.map((m, i) => <a key={m.u} class={`boton chico ${i ? '' : 'coral'}`} href={m.u} target="_blank" rel="noopener noreferrer" onClick={va}>{d.medios.length === 1 ? `Donar con ${m.n}` : m.n}</a>)}<button type="button" class="boton plano chico" onClick={cierra}>Ahora no</button></div></aside>;
}
/** Sale después de descargar, sin tapar ni frenar nada, y no insiste. */
export function Apoyo() {
  const d = ajustes.value.dona, v = abierta.value;
  useEffect(() => { let t = 0; const f = () => { const h = porSlug.get(ruta.value.slice(1)); cuenta('baja', h?.id ?? (ruta.value.slice(1) || 'inicio')); const x = ajustes.value.dona; if (!x || Date.now() < guardado.lee('apoyo', 0)) return; clearTimeout(t); t = window.setTimeout(() => { if (abierta.value) return; abierta.value = 'baja'; cuenta('dona', 've'); calla({ siempre: 0, dia: DIA, semana: 7 * DIA }[x.cada]); }, 1100); }; addEventListener(BAJADO, f); return () => { clearTimeout(t); removeEventListener(BAJADO, f); }; }, []);
  useEffect(() => { if (!v) return; const f = (e: KeyboardEvent) => { if (e.key === 'Escape') abierta.value = ''; }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [v]);
  useEffect(() => { abierta.value = ''; }, [ruta.value]);
  if (!d || !v) return null; return <div class="apoyo-c"><TarjetaApoyo d={d} tras={v === 'baja'} cierra={() => { cuenta('dona', 'no'); calla(d.cada === 'semana' ? 7 * DIA : DIA); abierta.value = ''; }} va={() => { cuenta('dona', 'va'); calla(30 * DIA); abierta.value = ''; }} /></div>;
}
/** En el pie, para quien lo busca. */
export const ApoyoPie = () => (ajustes.value.dona ? <li><button type="button" class="pie-apoyo" onClick={() => { abierta.value = 'pide'; }}>Apoyar a Plego</button></li> : null);
export function Aviso() {
  const a = ajustes.value.aviso, t = a ? enEste(a.texto) : '', [no, pon] = useState(() => guardado.lee('aviso-visto', '')); if (!a || !t || no === t) return null;
  return <aside class="aviso-web" aria-label="Aviso"><Icono n="info" t={20} /><p>{t}{a.u && <> <a href={a.u} target="_blank" rel="noopener">Saber más</a></>}</p><button type="button" class="redondo chico" aria-label="Cerrar aviso" onClick={() => { guardado.pon('aviso-visto', t); pon(t); }}><Icono n="x" t={18} /></button></aside>;
}
export const Pausada = ({ h }: { h: Herramienta }) => <main id="principal" class={`entrada c-${CATEGORIAS[h.cat].color}`}><section class="entrada-cab"><div class="ancho"><div class="entrada-texto"><h1>{h.nombre}</h1><p class="entrada-intro">La estamos arreglando y vuelve pronto. Mientras, quizá te sirva una de estas.</p><Escena id={h.id} alto={150} izq viva /></div></div></section><section class="ancho pausada-l">{h.luego.map((i) => <LineaHerramienta key={i} h={porId.get(i)!} />)}</section></main>;
