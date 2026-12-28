// Marco común: soltar → ajustar → llevárselo.
import { cuenta } from '../nucleo/cuenta';
import { Component, type ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { CATEGORIAS, PRODUCTOS, porId, productoDe, type Herramienta as H } from '../herramientas/catalogo';
import { abrir, type Doc } from '../nucleo/documento';
import { apunta, recoge } from '../nucleo/bandeja';
import { enlace } from '../nucleo/ruta';
import { Aviso, Cancelado, peso, plural } from '../nucleo/util';
import { cancelarMotor } from '../motor/cliente';
import { Soltar, criba, useVentana } from '../ui/Soltar';
import { LineaHerramienta } from '../ui/Cabecera';
import { Ayuda } from '../ui/Ayuda';
import { Pila } from '../ui/Pila';
import { Plegado } from '../ui/Plegado';
import { Resultado } from '../ui/Resultado';
import { avisar, limpiaAvisos } from '../ui/piezas';
import { Icono } from '../ui/Icono';
import { Escena } from '../escenas/Escena';
import { TALLERES } from '../taller';
import type { Salida, Taller } from '../taller/tipos';
import { conEjemplo } from '../nucleo/ejemplo';
import '../estilos/herramienta.css';
import '../estilos/visor.css';

/** Herramientas con su propia hoja de inicio: se espera a tenerla para no cambiarla en las manos. */
const PROPIO = new Set(['escanear', 'firmar', 'comparar', 'html-a-pdf', 'i-html', 'i-meme', 'a-grabar', 'v-grabar']);
/** Un vídeo se abre distinto según interese su imagen o su sonido. */
const aSuModo = async (ds: Doc[], id: string) => { if (!ds.some((d) => d.tipo === 'video')) return ds; const video = id.startsWith('v-'), { visto } = await import('../video/video'), o: Doc[] = []; for (const d of ds) try { o.push(d.tipo !== 'video' || visto(d) === video ? d : await abrir(d.datos, d.nombre, { video })); } catch (e) { avisar(e instanceof Aviso ? e.message : `No se ha podido abrir «${d.nombre}».`, { mal: true }); } return o; };
type Fase = 'soltar' | 'ajustar' | 'haciendo' | 'hecho';
class Red extends Component<{ children: ComponentChildren; al: () => void }, { mal: boolean }> { state = { mal: false }; static getDerivedStateFromError() { return { mal: true }; } componentDidCatch(e: unknown) { console.error(e); } render() { return this.state.mal ? <div class="taller-mesa tapete" style="display:grid;place-content:center;gap:14px;text-align:center;padding:30px"><h2>Algo se ha torcido aquí</h2><p>El archivo sigue intacto en tu dispositivo.</p><button class="boton coral" onClick={() => { this.setState({ mal: false }); this.props.al(); }}>Empezar de nuevo</button></div> : this.props.children; } }

export default function Herramienta({ h }: { h: H }) {
  const [t, ponT] = useState<Taller | null>(null), [docs, ponDocs] = useState<Doc[]>([]), [op, ponOp] = useState<any>(null), [fase, ponFase] = useState<Fase>('soltar'), [abriendo, ponAb] = useState(false), [av, ponAv] = useState<{ f: number | null; t: string }>({ f: null, t: '' }), [salida, ponS] = useState<Salida | null>(null), [panel, ponPanel] = useState(false), corta = useRef<AbortController | null>(null), color = CATEGORIAS[h.cat].color;
  const fuera = useRef(false), estado = useRef({ docs, op, t }); estado.current = { docs, op, t };
  useEffect(() => { let vivo = true; TALLERES[h.id]().then((m) => { if (!vivo) return; ponT(m.default); estado.current.t = m.default; const b = recoge(); if (b.length) void aSuModo(b, h.id).then((x) => { if (vivo && x.length) void entraDocs(x, m.default); }); }); return () => { vivo = false; fuera.current = true; corta.current?.abort(); }; }, []);
  useEffect(() => { document.documentElement.toggleAttribute('data-taller', fase !== 'soltar'); scrollTo(0, 0); return () => document.documentElement.removeAttribute('data-taller'); }, [fase === 'soltar']);
  useEffect(() => { if (fase !== 'ajustar' && fase !== 'haciendo') return; const f = (e: BeforeUnloadEvent) => { e.preventDefault(); }; if (fase === 'haciendo') { addEventListener('beforeunload', f); return () => removeEventListener('beforeunload', f); } }, [fase]);
  const entraDocs = async (ds: Doc[], tl = estado.current.t!) => { const x = estado.current.docs.length ? [...estado.current.docs, ...ds] : ds, r = tl.maximo ? x.slice(0, tl.maximo) : x; if (tl.maximo && x.length > tl.maximo) avisar(`Aquí caben ${tl.maximo} archivos como mucho.`); if (!estado.current.docs.length || !estado.current.op) ponOp(await tl.ini(r)); ponDocs(r); ponFase('ajustar'); if (tl.panelAbierto) ponPanel(true); };
  const entra = async (fs: File[]) => { if (abriendo) return; limpiaAvisos(); ponAb(true); const ok: Doc[] = []; try { const tl = estado.current.t ?? (await TALLERES[h.id]()).default; ponT(tl); for (const f of fs) { try { ok.push(await abrir(f, f.name, { conBloqueo: tl.conBloqueo, sinRevisar: tl.sinRevisar, video: h.id.startsWith('v-') })); } catch (e) { if (fuera.current) return; if (e instanceof Cancelado) continue; cuenta('fallo', h.id + '|abrir'); if (!(e instanceof Aviso)) console.error(e); avisar(e instanceof Aviso ? e.message : `No se ha podido abrir «${f.name}».`, { mal: true }); } } if (ok.length && !fuera.current) await entraDocs(ok, tl); } finally { ponAb(false); } };
  const anade = (fs: File[]) => { if (h.varios) entra(fs); else { ponDocs([]); estado.current.docs = []; entra(fs.slice(0, 1)); } };
  const cambia = (d: Doc[]) => { ponDocs(d); if (!d.length) { ponFase('soltar'); ponOp(null); } }, pon = (p: any) => ponOp((o: any) => ({ ...o, ...p }));
  const otra = () => { limpiaAvisos(); corta.current?.abort(); ponS(null); ponDocs([]); ponOp(null); ponFase('soltar'); estado.current = { ...estado.current, docs: [], op: null }; };
  const lanza = async () => {
    const { docs: ds, op: o, t: tl } = estado.current; if (!tl) return; limpiaAvisos(); const f = tl.falta?.(ds, o); if (f) { avisar(f, { mal: true }); if (matchMedia('(max-width: 900px)').matches) ponPanel(true); return; } const c = new AbortController(); corta.current = c; ponAv({ f: null, t: '' }); ponPanel(false); ponFase('haciendo');
    try { const s = await tl.hace(ds, o, { senal: c.signal, avance: (x, tx) => { if (!c.signal.aborted) ponAv((a) => ({ f: x, t: tx ?? a.t })); } }); if (c.signal.aborted) return; ponS(s); ponFase('hecho'); apunta(h.id); }
    catch (e) { if (c.signal.aborted || e instanceof Cancelado) { ponFase('ajustar'); return; } cuenta('fallo', `${h.id}|${e instanceof Aviso ? 'aviso' : /memory|allocation|quota/i.test(String(e)) ? 'memoria' : 'error'}`); if (!(e instanceof Aviso)) console.error(e); ponFase('ajustar'); avisar(e instanceof Aviso ? e.message : /memory|allocation|quota/i.test(String(e)) ? 'A este dispositivo no le queda memoria para un archivo así. Prueba con uno más pequeño.' : 'No ha salido bien. Tu archivo está intacto: cambia algún ajuste y vuelve a intentarlo.', { mal: true }); }
  };
  const cancela = () => { corta.current?.abort(); cancelarMotor(); ponFase('ajustar'); };
  useVentana((fs) => { const x = criba(fs, h.acepta, h.varios); if (x.length) anade(x); }, fase === 'ajustar');
  if (fase === 'soltar') return <Entrada {...{ h, t, entra, abriendo, ponDocs: (d: Doc[]) => { entraDocs(d); } }} />;
  const p = { h, docs, op, pon, cambia, anade, lanza }, Mesa = t!.Mesa, Panel = t!.Panel, falta = op ? t!.falta?.(docs, op) : null, Final = t!.Final;
  return <Red al={otra}><main id="principal" class={`taller c-${color} f-${fase} ${Panel && fase !== 'hecho' ? 'con-panel' : ''} ${panel ? 'panel-abierto' : ''} ${t!.fija ? 'fija' : ''}`}>
    <div class="taller-barra"><button class="redondo" aria-label="Salir de la herramienta" onClick={otra}><Icono n="atras" /></button><span class="taller-escena"><Escena id={h.id} alto={34} /></span><h1>{h.nombre}</h1><span class="taller-info">{docs.length === 1 ? docs[0].nombre : docs.every((d) => d.tipo === 'imagen') ? plural(docs.length, 'imagen', 'imágenes') : docs.every((d) => d.tipo === 'audio') ? plural(docs.length, 'audio') : docs.every((d) => d.tipo === 'video') ? plural(docs.length, 'vídeo') : plural(docs.length, 'archivo')}<small>{docs.some((d) => d.tipo !== 'imagen' && d.paginas.value) && ` · ${plural(docs.reduce((a, d) => a + d.paginas.value, 0), 'página')}`} · {peso(docs.reduce((a, d) => a + d.peso, 0))}</small></span></div>
    <div class="taller-mesa tapete" data-corre>{fase === 'hecho' && salida ? Final ? <Final {...{ salida, docs, op, pon, otra, h, ajusta: () => ponFase('ajustar') }} /> : <Resultado salida={salida} h={h} otra={otra} ajusta={() => ponFase('ajustar')} /> : <div class="taller-dentro" inert={fase === 'haciendo'}>{op && (Mesa ? <Mesa {...p} /> : <Pila {...p} />)}</div>}{fase === 'haciendo' && <div class="taller-velo"><Plegado f={av.f} texto={av.t} cancela={cancela} /></div>}</div>
    {fase !== 'hecho' && op && <aside class={`taller-panel ${Panel ? '' : 'solo-boton'}`} aria-label="Ajustes" inert={fase === 'haciendo'}>{Panel && <div class="panel-ops" id="ops"><div><div class="panel-dentro"><Panel {...p} /></div></div></div>}<div class="panel-pie">{Panel && <button class="boton panel-abre" aria-expanded={panel} aria-controls="ops" onClick={() => ponPanel(!panel)}><Icono n={panel ? 'abajo' : 'ajustes'} />{panel ? 'Cerrar' : 'Ajustes'}</button>}<button class={`boton pri grande crece ${falta ? 'falta' : ''}`} onClick={lanza}>{t!.etiqueta?.(docs, op) ?? h.accion}<Icono n="sigue" /></button></div></aside>}
  </main></Red>;
}
function Entrada({ h, t, entra, abriendo, ponDocs }: { h: H; t: Taller | null; entra: (f: File[]) => void; abriendo: boolean; ponDocs: (d: Doc[]) => void }) {
  const c = CATEGORIAS[h.cat], Inicio = t?.Inicio, relacionadas = useMemo(() => h.luego.map((i) => porId.get(i)!), [h]);
  return <main id="principal" class={`entrada c-${c.color}`}><section class="entrada-cab"><div class="ancho"><div class="entrada-texto"><p class="entrada-cat"><a href={enlace(PRODUCTOS[productoDe(h)].ruta + '#' + h.cat)}>{c.nombre}</a></p><h1>{h.nombre}</h1><p class="entrada-intro">{h.intro}</p><Escena id={h.id} alto={150} izq viva /></div>
    <div class="entrada-hoja">{!t && PROPIO.has(h.id) ? <div class="soltar sombra"><div class="hoja" /></div> : Inicio ? <Inicio alSoltar={entra} ocupado={abriendo} ponDocs={ponDocs} /> : <Soltar acepta={h.acepta} varios={h.varios} alSoltar={entra} ocupado={abriendo} ejemplo={() => conEjemplo(h, entra)} />}</div></div></section>
    <section class="ancho triptico-s" aria-label="Cómo funciona"><ol class="triptico">{h.pasos.map((p, i) => <li key={i}><span>{i + 1}</span><p>{p}</p></li>)}</ol></section>
    <section class="ancho entrada-mas"><div><h2>Bueno saberlo</h2><ul class="trucos">{h.consejos.map((x) => <li key={x}>{x}</li>)}</ul>{h.red && <p class="nota" style="margin-top:22px;background:var(--papel)"><Icono n="mundo" t={20} /><span>{h.red}</span></p>}</div><div><h2>Suele venir después</h2><div class="entrada-luego">{relacionadas.map((x) => <LineaHerramienta key={x.id} h={x} />)}</div></div></section><Ayuda h={h} /></main>;
}
