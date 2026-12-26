// Lo que sale: descargar, renombrar, comparar y seguir trabajando con ello.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { lazy, Suspense } from 'preact/compat';
import { CATEGORIAS, porId, type Herramienta } from '../herramientas/catalogo';
import { abrir, type Doc } from '../nucleo/documento';
import { compartir, comprimirZip, descargar, puedeCompartir, type Archivo } from '../nucleo/entrega';
import { llevar } from '../nucleo/bandeja';
import { limpiaNombre, peso, plural } from '../nucleo/util';
import type { Salida } from '../taller/tipos';
import { Icono } from './Icono';
import { Miniatura } from './Miniatura';
import { avisar, recogeAvisos } from './piezas';
import { Escena } from '../escenas/Escena';
import { Comparador } from './Comparador';
import { ComparaFotos, useUrl } from './Fotos';

const OFIMATICA: Record<string, string> = { docx: 'word', xlsx: 'excel', pptx: 'powerpoint' };
const Oye = lazy(() => import('./Oye').then((m) => ({ default: m.Oye }))), Ve = lazy(() => import('./Ve').then((m) => ({ default: m.Ve }))), VIDEO = /^(mp4|mov|webm|mkv)$/, SONIDO = /^(mp3|m4a|m4r|ogg|wav|flac|aac)$/;
const ext = (n: string) => n.split('.').pop()!.toLowerCase();
const IMAGEN = /^(jpe?g|png|webp|gif|avif|svg)$/;
function Foto({ a, chica }: { a: Archivo; chica?: boolean }) { const u = useUrl(a.datos), [mal, pon] = useState(false); return mal ? <Icono n="imagen" t={20} /> : <img class={chica ? 'res-mini' : 'res-foto'} src={u} alt={chica ? '' : 'Resultado'} loading="lazy" onError={() => pon(true)} />; }
export function Resultado({ salida, h, otra, ajusta, vuelve }: { salida: Salida; h: Herramienta; otra: () => void; ajusta: () => void; vuelve?: string }) {
  const [as, pon] = useState<Archivo[]>(salida.archivos), [abiertos, ponDocs] = useState<Doc[] | null>(null), docs = abiertos ?? [], uno = as.length === 1 ? as[0] : null, [bajando, ponB] = useState(false), total = useMemo(() => as.reduce((a, x) => a + x.datos.size, 0), [as]), antes = salida.antes, ahora = salida.despues ?? total;
  const [ven] = useState(() => as.filter((a) => /^(pdf|jpg|jpeg|png|webp|gif|avif|svg)$/.test(ext(a.nombre))).slice(0, 3)); useEffect(recogeAvisos, []);
  useEffect(() => { let vivo = true; Promise.all(ven.map((a) => abrir(a.datos, a.nombre, { conBloqueo: true }).catch(() => null))).then((d) => vivo && ponDocs(d.filter(Boolean) as Doc[])); return () => { vivo = false; }; }, []);
  const baja = async () => { ponB(true); try { if (uno) descargar(uno); else descargar(await comprimirZip(salida.zip ?? 'plego.zip', as)); } finally { ponB(false); } };
  const sigue = async (id: string) => { const t = porId.get(id)!, vale: Doc[] = []; for (const a of as) { const d = await abrir(a.datos, a.nombre, { video: id.startsWith('v-') }).catch(() => null); if (d && t.acepta.includes(d.tipo)) vale.push(d); } if (vale.length) llevar(id, t.varios ? vale : vale.slice(0, 1)); else avisar('Ese archivo no se puede usar en la siguiente herramienta.', { mal: true }); };
  const tipos = new Set(as.map((a) => ({ pdf: 'pdf', jpg: 'imagen', jpeg: 'imagen', png: 'imagen', webp: 'imagen', gif: 'imagen', avif: 'imagen', svg: 'imagen', docx: 'word', xlsx: 'excel', pptx: 'powerpoint', mp3: 'audio', m4a: 'audio', ogg: 'audio', wav: 'audio', flac: 'audio', aac: 'audio', mp4: 'video', mov: 'video', webm: 'video', mkv: 'video' } as Record<string, string>)[ext(a.nombre)])), luego = h.luego.map((i) => porId.get(i)!).filter((t) => t.acepta.some((a) => tipos.has(a)));
  const [base, e] = uno ? [uno.nombre.replace(/\.[^.]+$/, ''), ext(uno.nombre)] : ['', ''], menos = antes ? Math.min(99, Math.round((1 - ahora / antes) * 100)) : 0;
  return <div class="resultado"><div class="sombra"><div class={`hoja res-hoja ${salida.informe ? 'con-informe' : ''}`}>
    <div class="res-cab">{uno && IMAGEN.test(e) ? <Foto a={uno} /> : !abiertos && ven.length > 0 ? <div class="res-abanico n1"><div><div class="mini cargando" style="aspect-ratio:1/1.28"><canvas /></div></div></div> : docs.length > 0 && <div class={`res-abanico n${docs.length}`}>{docs.map((d) => <div key={d.id}><Miniatura doc={d} n={1} ancho={170} /></div>)}</div>}{uno && OFIMATICA[e] && <div class="res-tipo"><div class="mini" style="aspect-ratio:1/1.28"><div class={`mini-tipo t-${OFIMATICA[e]}`}><Icono n="fichero" t={34} g={1.8} /><b>{e.toUpperCase()}</b></div></div></div>}
      <div class="res-dato"><h2>{salida.titulo ?? (uno ? 'Tu archivo está listo' : `${plural(as.length, 'archivo listo', 'archivos listos')}`)}</h2>
        {antes && menos > 0 ? <div class="res-peso"><p><b class="cifra">{peso(ahora)}</b><span>antes {peso(antes)} · {menos} % menos</span></p><div class="res-barras"><i style={{ width: '100%' }} /><i style={{ width: `${Math.max(2, 100 - menos)}%` }} /></div></div> : <p class="ayuda" style="font-size:1rem">{peso(total)}{uno && docs[0]?.tipo === 'pdf' && docs[0].paginas.value > 0 ? ` · ${plural(docs[0].paginas.value, 'página')}` : ''}</p>}
        {salida.nota && <div class="res-nota">{salida.nota}</div>}</div></div>
    {uno && VIDEO.test(e) && <Suspense fallback={<div class="res-ve-hueco" />}><Ve a={uno} /></Suspense>}
    {uno && SONIDO.test(e) && <Suspense fallback={<div class="res-oye-hueco" />}><Oye a={uno} /></Suspense>}
    {uno ? <label class="res-nombre"><span class="ver">Nombre del archivo</span><input value={base} spellcheck={false} onChange={(ev) => { const n = limpiaNombre(ev.currentTarget.value) || base; ev.currentTarget.value = n; pon([{ ...uno, nombre: `${n}.${e}` }]); }} onKeyDown={(ev) => { if (ev.key === 'Enter') ev.currentTarget.blur(); }} /><span>.{e}</span><Icono n="lapiz" t={19} /></label>
      : <ul class="res-lista">{as.map((a, i) => <li key={i}>{IMAGEN.test(ext(a.nombre)) && as.length < 200 ? <Foto a={a} chica /> : SONIDO.test(ext(a.nombre)) ? <Suspense fallback={<span style="width:44px" />}><Oye a={a} chica /></Suspense> : <Icono n={VIDEO.test(ext(a.nombre)) ? 'reproducir' : 'fichero'} t={20} />}<span class="crece">{a.nombre}</span><small class="cifra">{peso(a.datos.size)}</small><button class="redondo chico" aria-label={`Descargar ${a.nombre}`} onClick={() => descargar(a)}><Icono n="bajar" t={20} /></button></li>)}</ul>}
    <div class="res-ac"><button class="boton pri grande" disabled={bajando} onClick={baja}><Icono n="bajar" />{uno ? 'Descargar' : `Descargar todo (ZIP)`}</button>{puedeCompartir(as) && <button class="boton grande" onClick={async () => { if (!(await compartir(as))) avisar('No se ha podido compartir.', { mal: true }); }}><Icono n="compartir" />Compartir</button>}{uno && (e === 'pdf' || IMAGEN.test(e) || VIDEO.test(e)) && !docs[0]?.bloqueado && <button class="boton plano grande" onClick={() => { const u = URL.createObjectURL(uno.datos); if (!open(u, '_blank')) descargar(uno); setTimeout(() => URL.revokeObjectURL(u), 120000); }}><Icono n="ver" />Abrir</button>}</div>
    {salida.informe && <div class="res-informe">{salida.informe}</div>}
  </div></div>
    {salida.compara && (docs[0]?.tipo === 'imagen' ? <ComparaFotos antes={salida.compara[0]} despues={salida.compara[1]} /> : <Comparador antes={salida.compara[0]} despues={salida.compara[1]} />)}
    <Seguir ts={luego} titulo={`Sigue con ${uno ? 'este archivo' : 'estos archivos'}`} elige={sigue} otra={otra} ajusta={ajusta} vuelve={vuelve} />
  </div>;
}
/** Herramientas que suelen venir después y salidas de la pantalla. */
export function Seguir({ ts, titulo, elige, otra, ajusta, vuelve = 'Cambiar los ajustes' }: { ts: Herramienta[]; titulo: string; elige: (id: string) => void; otra: () => void; ajusta?: () => void; vuelve?: string }) {
  return <div class="res-sigue">{ts.length > 0 && <><h3>{titulo}</h3><div>{ts.map((t) => <button key={t.id} class={`linea anima c-${CATEGORIAS[t.cat].color}`} onClick={() => elige(t.id)}><span class="linea-escena"><Escena id={t.id} alto={42} /></span><span class="crece"><b>{t.nombre}</b><small>{t.corto}</small></span><Icono n="sigue" t={20} /></button>)}</div></>}<div class="fila" style="margin-top:14px">{ajusta && <button class="boton mesa" onClick={ajusta}><Icono n="ajustes" t={20} />{vuelve}</button>}<button class="boton mesa" onClick={otra}><Icono n="ficheromas" t={20} />Empezar con otro</button></div></div>;
}
