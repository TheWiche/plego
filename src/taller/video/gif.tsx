// Vídeo a GIF, GIF a vídeo y fotos sacadas del vídeo.
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Props, Taller } from '../tipos';
import type { Doc } from '../../nucleo/documento';
import { MIME, archivo, type Archivo } from '../../nucleo/entrega';
import { Aviso, acota, peso, plural } from '../../nucleo/util';
import { info } from '../../imagen/foto';
import { minutos } from '../../sonido/sonido';
import { Mandos, useSuena, type Suena } from '../../ui/Tira';
import { Pantalla, relojDe } from '../../ui/Pantalla';
import { useVentanaTira } from '../../ui/Ventana';
import { Rollo, useUrl } from '../../ui/Fotos';
import { Icono } from '../../ui/Icono';
import { Cartas, Color, Desliza, Grupo, Interruptor, Nota, Tiras } from '../../ui/piezas';
import { cartel, infoV, trabajoV } from '../../video/video';
import { duraV, par, type InfoV, type PlanV } from '../../video/tipos';
import { MesaVideo, Peli, aVideo, despierta, enteroV, useWebm, videos } from './comun';

// ───────── A GIF
interface OGif { ini: number; largo: number; lado: number; fps: number; q: 'ligero' | 'bueno' | 'mejor'; vel: number; vaiven: boolean; una: boolean }
const TOPE = 30, Q = { ligero: { colores: 64, perdida: 30 }, bueno: { colores: 160, perdida: 12 }, mejor: { colores: 256, perdida: 0 } }, talla = (i: InfoV, lado: number) => { const e = Math.min(1, lado / Math.max(i.w, i.h)); return { w: par(i.w * e), h: par(i.h * e) }; };
const planG = (d: Doc, o: OGif): PlanV => ({ partes: [{ d: d.id, a: o.ini, b: Math.min(infoV(d).dur, o.ini + o.largo) }], vel: o.vel, lienzo: talla(infoV(d), o.lado), sonido: null });
const MesaG = ({ docs: [d], op, pon }: Props<OGif>) => {
  const { dur } = infoV(d), plan = useMemo(() => planG(d, op), [d.id, op.ini, op.largo, op.lado, op.vel]), s = useSuena(useMemo(() => relojDe(plan), [plan]), [d], { bucle: true }), { trozos, asas, capa } = useVentanaTira({ ini: op.ini, largo: op.largo, dur, min: Math.min(0.3, dur), max: Math.min(TOPE, dur), nombre: 'del GIF', pon });
  return <div class="mesa-video"><Pantalla {...{ s, plan, docs: [d] }} /><div class="mv-pie"><Peli d={d} s={s} tira={{ trozos, asas, capa, alIr: (t) => { if (t < op.ini || t > op.ini + op.largo) pon({ ini: acota(t - op.largo / 2, 0, dur - op.largo) }); else s.ve((t - op.ini) / op.vel); } }} /><Mandos s={s} total={duraV(plan)} fin={<span class="medida-v">{plan.lienzo.w} × {plan.lienzo.h}</span>} /></div></div>;
};
const PanelG = ({ docs: [d], op, pon }: Props<OGif>) => { const i = infoV(d), M = Math.max(i.w, i.h), n = Math.round((op.largo / op.vel) * op.fps * (op.vaiven ? 2 : 1)); return <>
  <Grupo rotulo="Tamaño"><Tiras rotulo="Tamaño" valor={op.lado} pon={(lado) => pon({ lado })} ops={([[320, 'Pequeño'], [480, 'Medio'], [720, 'Grande']] as const).map(([l, t]) => [l, t, l > M && l !== 320] as const)} /></Grupo>
  <Grupo rotulo="Movimiento"><Tiras rotulo="Movimiento" valor={op.fps} pon={(fps) => pon({ fps })} ops={[[8, 'A saltos'], [12, 'Normal'], [20, 'Fluido']]} /></Grupo>
  <Grupo rotulo="Color"><Tiras rotulo="Color" valor={op.q} pon={(q) => pon({ q })} ops={[['ligero', 'Ligero'], ['bueno', 'Bueno'], ['mejor', 'El mejor']]} /></Grupo>
  <Grupo rotulo="Velocidad"><Tiras rotulo="Velocidad" valor={op.vel} pon={(vel) => pon({ vel })} ops={[[0.5, '0,5×'], [1, '1×'], [1.5, '1,5×'], [2, '2×']]} /></Grupo>
  <Grupo><Interruptor on={op.vaiven} pon={(vaiven) => pon({ vaiven })} t="De ida y vuelta" d="Al llegar al final vuelve hacia atrás, sin salto." /><div style="height:14px" /><Interruptor on={!op.una} pon={(x) => pon({ una: !x })} t="Repetir sin parar" /></Grupo>
  {n * op.lado > 150000 && <Grupo><Nota>Va a pesar bastante. Un trozo más corto o más pequeño se comparte mejor.</Nota></Grupo>}</>; };
export const aGif: Taller<OGif> = {
  fija: true, ini: ([d]) => { const i = infoV(d); return { ini: 0, largo: Math.min(4, i.dur), lado: Math.max(i.w, i.h) < 480 ? 320 : 480, fps: 12, q: 'bueno', vel: 1, vaiven: false, una: false }; }, Mesa: MesaG, Panel: PanelG, etiqueta: () => 'Crear el GIF',
  async hace([d], o, c) { const p = planG(d, o), luz = await despierta(); try { const b = await trabajoV((x) => x !== null && c.avance(x, 'Dibujando el GIF'), c.senal).gif(p, [cartel(d)], { fps: o.fps, ...Q[o.q], vaiven: o.vaiven && o.largo / o.vel > 0.3, vueltas: o.una ? null : 0 }, []); return { archivos: [aVideo(d, b, '', 'gif')], titulo: 'Tu GIF está listo', nota: `${p.lienzo.w} × ${p.lienzo.h} píxeles, ${peso(b.size)}` }; } finally { luz(); } },
};

// ───────── De GIF
interface ODe { f: 'mp4' | 'webm'; minimo: number; fondo: string; grande: boolean }
const Vivo = ({ d }: { d: Doc }) => { const u = useUrl(d.datos); return <img src={u} alt="" class="gif-vivo" />; };
export const deGif: Taller<ODe> = {
  ini: () => ({ f: 'mp4', minimo: 0, fondo: '#ffffff', grande: true }), etiqueta: (d) => (d.length > 1 ? `Convertir ${d.length} a vídeo` : 'Convertir a vídeo'),
  Mesa: ({ h, docs, cambia, anade }) => <div class="pasa-v"><Rollo {...{ h, docs, cambia, anade }} marco={(d) => <Vivo d={d} />} pie={(d, i) => (i ? `${i.w} × ${i.h} · ${peso(d.peso)}${i.anima ? '' : ' · No se mueve'}` : '…')} /></div>,
  Panel: ({ op, pon }) => { const webm = useWebm(); return <><Grupo rotulo="Que dure al menos" ayuda="El GIF se repite las veces que haga falta. Instagram pide 3 segundos."><Tiras rotulo="Que dure al menos" valor={op.minimo} pon={(minimo) => pon({ minimo })} ops={[[0, 'Una vez'], [3, '3 s'], [10, '10 s'], [30, '30 s']]} /></Grupo>
    <Grupo rotulo="Formato"><Tiras rotulo="Formato" valor={op.f} pon={(f) => pon({ f })} ops={[['mp4', 'MP4'], ['webm', 'WebM', !webm]]} /></Grupo><Grupo><Interruptor on={op.grande} pon={(grande) => pon({ grande })} t="Agrandar los pequeños" d="Hasta 720 píxeles, para que las redes no lo emborronen." /></Grupo><Grupo rotulo="Donde era transparente"><Color valor={op.fondo} pon={(fondo) => pon({ fondo })} ops={['#ffffff', '#000000', '#0c2064', '#ffc53d', '#fd6d42']} /></Grupo></>; },
  async hace(docs, o, c) { const as: Archivo[] = []; for (const [k, d] of docs.entries()) { const di = (x: number) => c.avance((k + x) / docs.length, docs.length > 1 ? `${k + 1} de ${docs.length}` : 'Montando el vídeo'); di(0); const i = await info(d), r = await trabajoV((x) => x !== null && di(x), c.senal).deGif(d.datos, { f: o.f, minimo: o.minimo, fondo: o.fondo, escala: o.grande ? acota(720 / Math.max(i.w, i.h), 1, 4) : 1 }); if (!r) throw new Aviso(`«${d.nombre}» no se mueve: solo tiene una imagen.`); as.push(aVideo(d, r.b, '', o.f)); } return { archivos: as, antes: docs.reduce((a, d) => a + d.peso, 0), titulo: as.length > 1 ? `${videos(as.length)} listos` : 'Tu vídeo está listo', zip: 'videos.zip' }; },
};

// ───────── Fotos
interface OF { modo: 'mano' | 'cada'; ts: number[]; cada: number; f: 'jpg' | 'png' }
const topeCada = (dur: number) => [0.5, 1, 2, 5, 10, 30, 60].filter((n) => n < dur && dur / n <= 400), marcas = (dur: number, n: number) => Array.from({ length: Math.max(1, Math.ceil(dur / n - 0.01)) }, (_, k) => Math.min(dur - 0.02, k * n));
function Captura({ d, t, s, quita }: { d: Doc; t: number; s: Suena; quita: () => void }) { const [b, pon] = useState<Blob | null>(null), u = useUrl(b); useEffect(() => { let v = true; trabajoV().fotos(cartel(d), [t], { type: 'image/jpeg', q: 0.8, lado: 260 }).then((r) => v && pon(r[0]?.b ?? null), () => {}); return () => { v = false; }; }, [d.id, t]); return <div class="captura"><button aria-label={`Ir a ${minutos(t, true)}`} onClick={() => s.ve(t)}>{u ? <img src={u} alt="" /> : <i />}<small>{minutos(t, true)}</small></button><button class="cuadro-x" aria-label={`Quitar la foto de ${minutos(t, true)}`} onClick={quita}><Icono n="x" t={14} g={2.8} /></button></div>; }
const planes = new WeakMap<Doc, PlanV>(), planF = (d: Doc) => { let p = planes.get(d); if (!p) planes.set(d, (p = enteroV(d))); return p; };
const MesaF = (p: Props<OF>) => { const { docs: [d], op, pon } = p, i = infoV(d), v = { s: null as Suena | null }, pasa = (n: number) => { const s = v.s!; s.para(); s.ve(acota((Math.floor(s.t.peek() * i.fps + 0.01) + n + 0.5) / i.fps, 0, i.dur - 0.01)); }, mano = op.modo === 'mano';
  return <MesaVideo p={p} d={d} plan={planF(d)} alSonar={(s) => { v.s = s; }} tira={mano ? { capa: (x) => <>{op.ts.map((t) => <i key={t} class="chincheta" style={{ left: `${x(t)}px` }} />)}</> } : { capa: (x) => <>{marcas(i.dur, op.cada).map((t) => <i key={t} class="chincheta" style={{ left: `${x(t)}px` }} />)}</> }} fin={<><button class="redondo" aria-label="Fotograma anterior" onClick={() => pasa(-1)}><Icono n="izq" /></button><button class="redondo" aria-label="Fotograma siguiente" onClick={() => pasa(1)}><Icono n="der" /></button></>} mandos={mano && <button class="boton coral" onClick={() => { const t = Math.min(i.dur - 0.01, v.s!.t.peek()); if (!op.ts.some((x) => Math.abs(x - t) < 0.5 / i.fps)) pon({ ts: [...op.ts, t].sort((a, b) => a - b) }); }}><Icono n="camara" t={21} />Esta foto</button>}>{(s) => mano && op.ts.length > 0 && <div class="capturas">{op.ts.map((t) => <Captura key={t} {...{ d, t, s }} quita={() => pon({ ts: op.ts.filter((x) => x !== t) })} />)}</div>}</MesaVideo>; };
const PanelF = ({ docs: [d], op, pon }: Props<OF>) => { const { dur, w, h } = infoV(d), ns = topeCada(dur); return <><Grupo><Cartas rotulo="Qué fotos" valor={op.modo} pon={(modo) => pon({ modo })} ops={[{ v: 'mano', t: 'Las que yo elija', d: 'Para el vídeo donde quieras y toca «Esta foto».' }, { v: 'cada', t: 'Una cada cierto tiempo', d: 'Plego las reparte por todo el vídeo.', no: !ns.length }]} /></Grupo>
  {op.modo === 'cada' && ns.length > 0 && <Grupo ayuda={`Saldrán ${plural(marcas(dur, op.cada).length, 'foto')}.`}><Desliza t="Una cada" v={ns.indexOf(op.cada)} min={0} max={Math.max(1, ns.length - 1)} pon={(k) => pon({ cada: ns[Math.min(k, ns.length - 1)] })} dice={(k) => { const n = ns[k] ?? ns[0]; return n >= 60 ? `${n / 60} min` : `${String(n).replace('.', ',')} s`; }} /></Grupo>}
  <Grupo rotulo="Guardar como" ayuda={`A su tamaño: ${w} × ${h} píxeles.`}><Tiras rotulo="Guardar como" valor={op.f} pon={(f) => pon({ f })} ops={[['jpg', 'JPG'], ['png', 'PNG']]} /></Grupo></>; };
export const fotogramas: Taller<OF> = {
  fija: true, ini: ([d]) => { const ns = topeCada(infoV(d).dur); return { modo: 'mano', ts: [], cada: ns.find((n) => infoV(d).dur / n <= 24) ?? ns.at(-1) ?? 1, f: 'jpg' }; }, Mesa: MesaF, Panel: PanelF, falta: (_, o) => o.modo === 'mano' && !o.ts.length && 'Para el vídeo donde quieras y toca «Esta foto».', etiqueta: ([d], o) => { const n = o.modo === 'mano' ? o.ts.length : marcas(infoV(d).dur, o.cada).length; return n > 1 ? `Guardar ${n} fotos` : 'Guardar la foto'; },
  async hace([d], o, c) { const ts = o.modo === 'mano' ? o.ts : marcas(infoV(d).dur, o.cada), r = await trabajoV((x) => x !== null && c.avance(x, 'Revelando'), c.senal).fotos(cartel(d), ts, { type: MIME[o.f], q: 0.94, lado: 0 }), base = d.nombre.replace(/\.[^.]+$/, ''), as = r.map((x) => archivo(`${base}-${minutos(x.t, true).replace(':', 'm').replace(/[.,]/, 's')}.${o.f}`, x.b)); if (!as.length) throw new Aviso('No se ha podido sacar ninguna foto de ahí.'); return { archivos: as, titulo: as.length > 1 ? `${as.length} fotos listas` : 'Foto lista', nota: `${r[0].w} × ${r[0].h} píxeles`, zip: `${base}-fotos.zip` }; },
};
