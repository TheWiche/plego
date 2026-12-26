// Lo que cambia la imagen: encuadre, giro, velocidad y marca.
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Props, Taller } from '../tipos';
import type { Doc } from '../../nucleo/documento';
import { acota } from '../../nucleo/util';
import { cargaLetra, useLetra } from '../../nucleo/letras';
import { cargaDibujo, dibujos } from '../../imagen/pegatinas';
import { minutos } from '../../sonido/sonido';
import { Guias, Objeto } from '../../ui/Objeto';
import { Icono } from '../../ui/Icono';
import { Color, Desliza, Grupo, Interruptor, Nota, Tiras } from '../../ui/piezas';
import { Encima, INI_M, PanelMarca, centro, pinta, type OMarca } from '../img/marca';
import { MarcoFoto, TODO, conRazon, lleno, type R4 } from '../img/forma';
import { cartel, infoV, trabajoV } from '../../video/video';
import { duraV, par, type Capa, type Giro, type InfoV, type Lienzo, type PlanV } from '../../video/tipos';
import { INI_V, MesaVideo, PanelV, aVideo, enteroV, guardaDeV, haz, loteV, nota, useCualV, videos, type OV } from './comun';
import { LOCAL } from '../../nucleo/idioma';

// ───────── Encuadre
interface OE extends OV { razon: string; modo: 'recorta' | 'encaja'; r: R4; relleno: 'difumina' | 'color'; color: string }
const FORMAS: [string, number, string][] = [['9:16', 9 / 16, 'Reels'], ['4:5', 0.8, 'Instagram'], ['1:1', 1, 'Cuadrado'], ['16:9', 16 / 9, 'YouTube'], ['4:3', 4 / 3, 'Clásico'], ['Libre', 0, 'A mano']];
const razonDe = (n: string) => FORMAS.find((x) => x[0] === n)![1], tope = (w: number, h: number) => { const e = Math.min(1, 3840 / Math.max(w, h)); return { w: par(w * e), h: par(h * e) }; };
const lienzoE = (i: InfoV, o: OE): Lienzo => { const z = razonDe(o.razon); if (o.modo === 'recorta' || !z) return { ...tope(o.r.w * i.w, o.r.h * i.h), recorte: o.r }; const S = Math.max(Math.min(i.w, i.h), Math.min(720, Math.max(i.w, i.h))); return { ...tope(z >= 1 ? S * z : S, z >= 1 ? S : S / z), ajuste: 'cabe', fondo: o.relleno === 'difumina' ? 'difumina' : o.color }; };
const MesaE = (p: Props<OE>) => { const d = p.docs[0], i = infoV(d), { op, pon } = p, corta = op.modo === 'recorta' || op.razon === 'Libre', L = lienzoE(i, op), plan = useMemo(() => enteroV(d, corta ? {} : L), [d.id, corta, JSON.stringify(corta ? 0 : L)]);
  return <MesaVideo p={p} d={d} plan={plan} capa={corta ? (v) => <MarcoFoto v={v} r={op.r} razon={razonDe(op.razon) || undefined} pon={(r) => pon({ r })} /> : undefined} fin={<span class="medida-v">{L.w} × {L.h}</span>} />; };
const PanelE = ({ docs: [d], op, pon }: Props<OE>) => { const i = infoV(d), a = i.w / i.h; return <><Grupo rotulo="Forma"><div class="razones">{FORMAS.map(([n, r, t]) => <button key={n} aria-pressed={op.razon === n} onClick={() => pon({ razon: n, r: r ? conRazon(op.r, r, a) : op.r, ...(r ? {} : { modo: 'recorta' as const }) })}><i class={r ? '' : 'l'} style={{ '--r': r || 1.2 } as any} />{n}<small>{t}</small></button>)}</div></Grupo>
  {op.razon !== 'Libre' && <Grupo rotulo="Lo que no cabe"><Tiras rotulo="Lo que no cabe" valor={op.modo} pon={(modo) => pon({ modo })} ops={[['recorta', 'Se recorta'], ['encaja', 'Se ve entero']]} /><p class="ayuda" style="margin-top:10px">{op.modo === 'recorta' ? 'Mueve el recuadro a la parte que quieres conservar.' : 'El vídeo sale completo y lo de alrededor se rellena.'}</p></Grupo>}
  {op.razon !== 'Libre' && op.modo === 'encaja' && <Grupo rotulo="Alrededor"><Tiras rotulo="Alrededor" valor={op.relleno} pon={(relleno) => pon({ relleno })} ops={[['difumina', 'Difuminado'], ['color', 'Color']]} />{op.relleno === 'color' && <div style="margin-top:14px"><Color valor={op.color} pon={(color) => pon({ color })} ops={['#000000', '#ffffff', '#0c2064', '#fd6d42', '#ffc53d']} /></div>}</Grupo>}<PanelV {...{ op, pon }} /></>; };
export const encuadre: Taller<OE> = {
  fija: true, ini: ([d]) => { const i = infoV(d), z = i.w > i.h ? '9:16' : '1:1'; return { ...INI_V, razon: z, modo: 'recorta', r: conRazon(TODO, razonDe(z), i.w / i.h), relleno: 'difumina', color: '#000000' }; }, Mesa: MesaE, Panel: PanelE, etiqueta: () => 'Guardar el encuadre',
  falta: ([d], o) => (o.modo === 'recorta' ? lleno(o.r) : Math.abs(razonDe(o.razon) - infoV(d).w / infoV(d).h) < 0.01) && 'Ajusta el recuadro o elige otra forma: así saldría igual.',
  async hace([d], o, c) { const i = infoV(d), plan = enteroV(d, lienzoE(i, o)); let r!: Awaited<ReturnType<typeof haz>>; const as = await loteV([d], c, async (_, av) => { r = await haz(plan, [d], guardaDeV(i, o, plan.lienzo), [], av, c.senal); return aVideo(d, r.b, o.razon === 'Libre' ? 'recortado' : o.razon.replace(':', 'x'), o.f); }, 'Encuadrando'); return { archivos: as, titulo: 'Nuevo encuadre listo', nota: nota(r, i.dur) }; },
};

// ───────── Girar
interface Gv { g: Giro; h: boolean; v: boolean } interface OG extends OV { por: Record<string, Gv>; ver: string; todos: boolean }
const CERO: Gv = { g: 0, h: false, v: false }, quieto = (g?: Gv) => !g || (!g.g && !g.h && !g.v), lienzoG = (i: InfoV, g: Gv = CERO): Lienzo => { const t = g.g % 180 !== 0; return { w: par(t ? i.h : i.w), h: par(t ? i.w : i.h), giro: g.g, espejo: g.h, volteo: g.v }; }, apunta = (i: InfoV, g: Gv) => !g.h && !g.v && /^(mp4|mov)$/.test(i.f) && /^(avc|hevc)$/.test(i.codec);
const MesaG = (p: Props<OG>) => { const { docs, op, pon } = p, d = docs.find((x) => x.id === op.ver) ?? docs[0], g = op.por[d.id] ?? CERO, plan = useMemo(() => enteroV(d, lienzoG(infoV(d), g)), [d.id, g.g, g.h, g.v]); return <MesaVideo p={p} d={d} pon={(x) => pon({ ver: x.id })} plan={plan} pie={(x) => (quieto(op.por[x.id]) ? 'Como estaba' : 'Girado')} />; };
const PanelG = ({ docs, op, pon }: Props<OG>) => { const d = docs.find((x) => x.id === op.ver) ?? docs[0], g = op.por[d.id] ?? CERO, haz1 = (f: (g: Gv) => Gv) => { const por = { ...op.por }; for (const x of op.todos ? docs : [d]) por[x.id] = f(por[x.id] ?? CERO); pon({ por }); }, gira = (n: number) => haz1((x) => ({ ...x, g: ((x.g + n + 360) % 360) as Giro })), cambiados = docs.filter((x) => !quieto(op.por[x.id])), rapido = cambiados.length > 0 && cambiados.every((x) => apunta(infoV(x), op.por[x.id]));
  return <>{docs.length > 1 && <Grupo><Tiras rotulo="Qué vídeos" valor={op.todos ? 't' : 'e'} pon={(x) => pon({ todos: x === 't' })} ops={[['t', 'Todos'], ['e', 'Solo este']]} /></Grupo>}
    <Grupo><div class="giros"><button aria-label="Girar a la izquierda" onClick={() => gira(-90)}><Icono n="girai" />90°</button><button aria-label="Girar a la derecha" onClick={() => gira(90)}><Icono n="girad" />90°</button><button aria-label="Dar la vuelta" onClick={() => gira(180)}><Icono n="deshacer" />180°</button><button aria-label="Reflejar en horizontal" aria-pressed={g.h} onClick={() => haz1((x) => ({ ...x, h: !x.h }))}><Icono n="espejoh" />Espejo</button><button aria-label="Reflejar en vertical" aria-pressed={g.v} onClick={() => haz1((x) => ({ ...x, v: !x.v }))}><Icono n="espejov" />Espejo</button></div></Grupo>
    {rapido ? <Grupo><Nota icono="rayo">Se gira sin tocar la imagen: no pierde calidad y sale en segundos.</Nota></Grupo> : cambiados.length > 0 && <PanelV {...{ op, pon }} />}{cambiados.length > 0 && <Grupo><button class="boton plano" onClick={() => pon({ por: {} })}><Icono n="deshacer" t={19} />Dejarlo como estaba</button></Grupo>}</>; };
export const girar: Taller<OG> = {
  fija: true, ini: ([d]) => ({ ...INI_V, por: {}, ver: d.id, todos: true }), Mesa: MesaG, Panel: PanelG, falta: (docs, o) => !docs.some((d) => !quieto(o.por[d.id])) && 'Usa los botones para girar o reflejar el vídeo.', etiqueta: (d) => (d.length > 1 ? 'Guardar girados' : 'Guardar girado'),
  async hace(docs, o, c) { const ds = docs.filter((d) => !quieto(o.por[d.id])); let n = 0; const as = await loteV(ds, c, async (d, av) => { const i = infoV(d), g = o.por[d.id]; if (apunta(i, g)) { const f = i.f as 'mp4' | 'mov', b = await trabajoV(av, c.senal).copia(cartel(d), { giro: g.g, f }).catch((e) => { if (c.senal.aborted) throw e; return null; }); if (b) { n++; return aVideo(d, b, 'girado', f); } } const p = enteroV(d, lienzoG(i, g)); return aVideo(d, (await haz(p, [d], guardaDeV(i, o, p.lienzo), [], av, c.senal)).b, 'girado', o.f); }, 'Girando'); return { archivos: as, titulo: as.length > 1 ? `${videos(as.length)} en su sitio` : 'Vídeo girado', nota: n === as.length ? 'La imagen es idéntica a la original.' : undefined, zip: 'videos-girados.zip' }; },
};

// ───────── Velocidad
interface OVel extends OV { vel: number; voz: boolean; son: boolean }
const veces = (v: number) => `${v.toLocaleString(LOCAL, { maximumFractionDigits: 2 })}×`, planVel = (d: Doc, o: OVel): PlanV => { const p = enteroV(d); return { ...p, vel: o.vel, fps: 60, sonido: p.sonido && o.son ? { ...p.sonido, vel: o.vel, cinta: !o.voz } : null }; };
const MesaVe = (p: Props<OVel>) => { const [d, pon] = useCualV(p.docs), plan = useMemo(() => planVel(d, p.op), [d.id, p.op.vel, p.op.voz, p.op.son]); return <MesaVideo p={p} d={d} pon={pon} plan={plan} cab={<span class="mv-antes">{minutos(infoV(d).dur, true)} <Icono n="sigue" t={15} g={2.6} /> <b>{minutos(duraV(plan), true)}</b></span>} pie={(x) => `${minutos(infoV(x).dur, true)} → ${minutos(infoV(x).dur / p.op.vel, true)}`} />; };
const PanelVe = ({ docs, op, pon }: Props<OVel>) => { const lento = op.vel < 1 && docs.some((d) => infoV(d).fps * op.vel < 20); return <><Grupo><Desliza t="Velocidad" v={Math.round(Math.log2(op.vel) * 20)} min={-40} max={60} pon={(x) => { const v = 2 ** (x / 20); pon({ vel: Math.abs(x) < 3 ? 1 : v < 2 ? Math.round(v * 20) / 20 : Math.round(v * 4) / 4 }); }} dice={() => veces(op.vel)} /><div class="fila junta fichas">{[0.25, 0.5, 1.5, 2, 4, 8].map((v) => <button type="button" key={v} aria-pressed={op.vel === v} onClick={() => pon({ vel: v })}>{veces(v)}</button>)}</div></Grupo>
  {lento && <Grupo><Nota>A cámara lenta se ve más suave si se grabó a 60 imágenes por segundo o más.</Nota></Grupo>}{docs.some((d) => infoV(d).sonido) && <Grupo><Interruptor on={op.son} pon={(son) => pon({ son })} t="Conservar el sonido" />{op.son && <><div style="height:14px" /><Interruptor on={op.voz} pon={(voz) => pon({ voz })} t="Mantener el tono de la voz" d="Si no, suena grave o a ardilla." /></>}</Grupo>}<PanelV {...{ op, pon }} /></>; };
export const velocidad: Taller<OVel> = {
  fija: true, ini: () => ({ ...INI_V, vel: 2, voz: true, son: true }), Mesa: MesaVe, Panel: PanelVe, falta: (_, o) => o.vel === 1 && 'Mueve la velocidad: ahora mismo saldría igual.', etiqueta: (d, o) => `Guardar a ${veces(o.vel)}`,
  async hace(docs, o, c) { const as = await loteV(docs, c, async (d, av) => { const p = planVel(d, o), fps = Math.min(60, infoV(d).fps * o.vel); return aVideo(d, (await haz(p, [d], guardaDeV(infoV(d), o, p.lienzo, fps), [], av, c.senal)).b, o.vel < 1 ? 'lento' : 'rapido', o.f); }, o.vel < 1 ? 'Ralentizando' : 'Acelerando'); return { archivos: as, titulo: as.length > 1 ? `${videos(as.length)} a ${veces(o.vel)}` : o.vel < 1 ? 'Cámara lenta lista' : 'Cámara rápida lista', nota: as.length === 1 ? `Dura ${minutos(infoV(docs[0]).dur / o.vel, true)}.` : undefined, zip: 'videos-velocidad.zip' }; },
};

// ───────── Marca
type OMV = OV & { m: OMarca };
/** La marca entera, en un dibujo del tamaño del vídeo. */
async function capaMarca(m: OMarca, w: number, h: number): Promise<Capa> { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); pinta(c.getContext('2d')!, w, h, m); const b = await new Promise<Blob>((si, no) => c.toBlob((x) => (x ? si(x) : no(new Error('memory'))))); c.width = 1; return { b, x: 0, y: 0, w, h }; }
const MesaM = (p: Props<OMV>) => { const [d, ver] = useCualV(p.docs), m = p.op.m, pon = (x: Partial<OMarca>) => p.pon({ m: { ...m, ...x } }), lista = useLetra(m.letra), [, r] = useState(0), hay = m.imagen && dibujos.has(m.imagen), plan = useMemo(() => enteroV(d), [d.id]); useEffect(() => { if (m.imagen && !dibujos.has(m.imagen)) cargaDibujo(m.imagen).then(() => r((x) => x + 1)).catch(() => {}); }, [m.imagen]);
  return <MesaVideo p={p} d={d} pon={ver} plan={plan} capa={(v) => { const c = centro(m, v.ancho, v.alto), vacia = m.tipo === 'imagen' ? !m.imagen : !m.texto.trim(); return <div class="lamina"><Encima v={v} pinta={(x, w, h) => pinta(x, w, h, m)} claves={[m, lista, hay]} />{!m.mosaico && !vacia && <Objeto v={v} r={{ x: c.x - c.w / 2, y: c.y - c.h / 2, w: c.w, h: c.h, giro: m.giro }} sel elige={() => {}} nombre="Marca de agua" asas="esquinas" razon gira min={12} clase="marca-ob" cambia={(q) => { const e = Math.max(v.ancho, v.alto) / 1000; pon({ sitio: null, x: (q.x + q.w / 2) / v.ancho, y: (q.y + q.h / 2) / v.alto, giro: ((((q.giro ?? 0) + 180) % 360) + 360) % 360 - 180, escala: acota((q.w / e / 1000) * (m.tipo === 'texto' ? (m.escala * 1000) / c.w : 1), 0.02, 1.5) }); }} />}<Guias v={v} /></div>; }} />; };
export const marca: Taller<OMV> = {
  fija: true, ini: () => ({ ...INI_V, m: { ...INI_M, escala: 0.22, margen: 35 } }), Mesa: MesaM, Panel: ({ op, pon }) => <PanelMarca op={op.m} pon={(x) => pon({ m: { ...op.m, ...x } })} de="vídeo"><PanelV {...{ op, pon }} /></PanelMarca>,
  falta: (_, { m }) => (m.tipo === 'texto' ? !m.texto.trim() && 'Escribe el texto de la marca.' : !m.imagen && 'Elige la imagen de la marca.'), etiqueta: (d) => (d.length > 1 ? `Marcar ${d.length} vídeos` : 'Poner la marca'),
  async hace(docs, o, c) { await cargaLetra(o.m.letra); if (o.m.imagen) await cargaDibujo(o.m.imagen); const as = await loteV(docs, c, async (d, av) => { const p = enteroV(d), { w, h } = p.lienzo; return aVideo(d, (await haz(p, [d], guardaDeV(infoV(d), o, p.lienzo), [await capaMarca(o.m, w, h)], av, c.senal)).b, 'marcado', o.f); }, 'Poniendo la marca'); return { archivos: as, titulo: as.length > 1 ? `${videos(as.length)} con tu marca` : 'Marca puesta', zip: 'videos-marcados.zip' }; },
};
