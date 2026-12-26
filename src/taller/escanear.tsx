// Escanear: de fotos hechas con el móvil a un PDF recto, limpio y con el tamaño de papel correcto.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Props, Taller } from './tipos';
import type { Doc } from '../nucleo/documento';
import { ENTERA, convexa, type Esquinas, type Punto } from '../nucleo/escaner';
import { prepara } from '../nucleo/hoja';
import { ajusteDe, hojaFinal, muestraDe, vistaDe, vuelveABuscar, type Ajuste, type Muestra } from '../nucleo/hojas';
import type { Filtro } from '../nucleo/papel';
import { conEjemplo } from '../nucleo/ejemplo';
import { porId } from '../herramientas/catalogo';
import { idiomaPropio, ocrPdf } from '../nucleo/ocr';
import { motor } from '../motor/cliente';
import { Cancelado, acota, esMovil, esTactil, plural } from '../nucleo/util';
import { BotonArchivo, criba, useVentana } from '../ui/Soltar';
import { Cartas, Grupo, Interruptor, Lista, preguntar } from '../ui/piezas';
import { recoloca, useArrastre } from '../ui/arrastre';
import { Camara } from '../ui/Camara';
import { Icono } from '../ui/Icono';
import { conMovil } from '../ui/Movil';
import { useSalas } from '../ui/Pedir';
import { pdfDeBytes } from './comun';
import { Idiomas } from './lectura';
import '../estilos/escaner.css';

interface OEsc { filtro: Filtro; papel: string; ocr: boolean; idiomas: string[] }
const FILTROS: { v: Filtro; t: string; d: string }[] = [{ v: 'documento', t: 'Documento', d: 'Papel blanco y tinta nítida, con color.' }, { v: 'color', t: 'Color vivo', d: 'Quita sombras sin tocar las fotos.' }, { v: 'gris', t: 'Grises', d: 'Limpio y ligero.' }, { v: 'bn', t: 'Blanco y negro', d: 'Como un fax: pesa poquísimo.' }, { v: 'original', t: 'Sin filtro', d: 'Solo recortada y recta.' }];
function useMuestra(d: Doc | undefined) { const [m, pon] = useState<Muestra | null>(null); useEffect(() => { if (!d) return; let vivo = true; pon(null); muestraDe(d).then((x) => vivo && pon(x)).catch(() => {}); return () => { vivo = false; }; }, [d?.datos]); return m; }
/** La hoja ya recortada, enderezada y limpia, en pequeño. */
function Hojita({ d, a, filtro, papel, tope = 380, clase }: { d: Doc; a: Ajuste; filtro: Filtro; papel: string; tope?: number; clase?: string }) {
  const c = useRef<HTMLCanvasElement>(null), m = useMuestra(d); useEffect(() => { if (!m || a.estado === 'busca') return; const f = requestAnimationFrame(() => { const { im } = prepara(m.im, { esq: a.esq, giro: a.giro, filtro, papel, tope }), l = c.current; if (!l) return; l.width = im.width; l.height = im.height; l.getContext('2d')!.putImageData(im, 0, 0); }); return () => cancelAnimationFrame(f); }, [m, a.esq, a.giro, a.estado, filtro, papel, tope]);
  return <div class={`hojita-esc ${clase ?? ''}`}>{a.estado === 'mal' ? <span class="foto-mal"><Icono n="ojo" t={26} />No se puede leer</span> : a.estado === 'busca' || !m ? <span class="busca-hoja"><i /></span> : <canvas ref={c} />}</div>;
}
function Tarjeta({ d, i, n, op, abre, quita, tecla }: { d: Doc; i: number; n: number; op: OEsc; abre: () => void; quita: () => void; tecla: (e: KeyboardEvent, id: string) => void }) {
  const s = ajusteDe(d), a = s.value; return <article data-id={d.id} class="ficha movible" tabIndex={0} aria-label={`Hoja ${i + 1} de ${n}. Intro para ajustar, Alt y flechas para mover`} onKeyDown={(e) => { if (e.key === 'Enter' && e.target === e.currentTarget) abre(); else tecla(e, d.id); }} onClick={(e) => { if (!(e.target as Element).closest('.ficha-ac')) abre(); }}><div class="ficha-hoja"><Hojita d={d} a={a} filtro={a.filtro ?? op.filtro} papel={op.papel} />{n > 1 && <span class="ficha-n">{i + 1}</span>}<div class="ficha-ac"><button class="redondo chico" aria-label={`Girar la hoja ${i + 1}`} onClick={() => (s.value = { ...a, giro: (a.giro + 90) % 360 })}><Icono n="girad" t={19} /></button><button class="redondo chico" aria-label={`Quitar la hoja ${i + 1}`} onClick={quita}><Icono n="x" t={19} /></button></div></div>
    <button class="ajusta-hoja" tabIndex={-1}><Icono n="recorte" t={17} />{a.estado === 'busca' ? 'Buscando la hoja…' : a.estado === 'entera' ? 'Foto entera: ajústala' : 'Ajustar esquinas'}</button></article>;
}

/** Cuatro esquinas para agarrar, con lupa para afinar. */
function Esquinero({ d, a, pon }: { d: Doc; a: Ajuste; pon: (e: Esquinas) => void }) {
  const [u, ponU] = useState(''), [r, ponR] = useState(0), [mano, ponMano] = useState<number | null>(null), caja = useRef<HTMLDivElement>(null), act = useRef(a.esq); act.current = a.esq; useEffect(() => { let vivo = true; ponU(''); vistaDe(d).then((x) => vivo && ponU(x)).catch(() => {}); return () => { vivo = false; }; }, [d.datos]);
  const q = a.esq, mueve = (k: number, dx: number, dy: number, de: Esquinas) => { const n = de.map((p) => ({ ...p })) as Esquinas, ks = k < 4 ? [k] : [k - 4, (k - 3) % 4]; for (const i of ks) n[i] = { x: acota(de[i].x + dx, 0, 1), y: acota(de[i].y + dy, 0, 1) }; if (convexa(n)) pon(n); };
  const baja = (k: number) => (e: PointerEvent) => { e.preventDefault(); e.stopPropagation(); const t = e.currentTarget as HTMLElement, b = caja.current!.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, de = act.current; t.setPointerCapture(e.pointerId); t.focus({ preventScroll: true }); ponMano(k); const f = (v: PointerEvent) => mueve(k, (v.clientX - x0) / b.width, (v.clientY - y0) / b.height, de), z = () => { ponMano(null); t.removeEventListener('pointermove', f); t.removeEventListener('pointerup', z); t.removeEventListener('pointercancel', z); }; t.addEventListener('pointermove', f); t.addEventListener('pointerup', z); t.addEventListener('pointercancel', z); };
  const teclas = (k: number) => (e: KeyboardEvent) => { const p = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[e.key]; if (!p) return; e.preventDefault(); e.stopPropagation(); const s = e.shiftKey ? 0.02 : 0.002; mueve(k, p[0] * s, p[1] * s * (r || 1), q); };
  const medio = (i: number): Punto => { const b = q[(i + 1) % 4]; return { x: (q[i].x + b.x) / 2, y: (q[i].y + b.y) / 2 }; }, NOM = ['arriba a la izquierda', 'arriba a la derecha', 'abajo a la derecha', 'abajo a la izquierda'], LADO = ['de arriba', 'derecho', 'de abajo', 'izquierdo'], P = q.map((p) => `${p.x * 1000},${p.y * 1000}`).join(' '), lupa = mano === null ? null : mano < 4 ? q[mano] : medio(mano - 4), W = caja.current?.clientWidth ?? 0, Z = 2.6;
  return <div class="esquinero"><div class="esq-marco" ref={caja} style={{ aspectRatio: String(r || 0.75), '--r': String(r || 0.75) } as any}>{u && <img src={u} alt="" draggable={false} onLoad={(e) => ponR(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)} />}
    {r > 0 && <><svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"><path class="esq-fuera" fill-rule="evenodd" d={`M0 0H1000V1000H0Z M${q.map((p) => `${p.x * 1000} ${p.y * 1000}`).join('L')}Z`} /><polygon points={P} /></svg>
      {[0, 1, 2, 3].map((i) => { const m = medio(i), b = q[(i + 1) % 4], g = Math.atan2((b.y - q[i].y) / r, b.x - q[i].x); return <button key={'l' + i} class="esq-lado" aria-label={`Lado ${LADO[i]}`} style={{ left: m.x * 100 + '%', top: m.y * 100 + '%', transform: `rotate(${g}rad)` }} onPointerDown={baja(i + 4)} onKeyDown={teclas(i + 4)} />; })}
      {q.map((p, i) => <button key={i} class={`esq-asa ${mano === i ? 'en' : ''}`} aria-label={`Esquina ${NOM[i]}. Muévela con las flechas`} style={{ left: p.x * 100 + '%', top: p.y * 100 + '%' }} onPointerDown={baja(i)} onKeyDown={teclas(i)}><i style={{ transform: `rotate(${i * 90}deg)` }} /></button>)}
      {lupa && <div class="esq-lupa" style={{ [lupa.x < 0.5 ? 'right' : 'left']: '8px', top: lupa.y < 0.45 ? 'auto' : '8px', bottom: lupa.y < 0.45 ? '8px' : 'auto', backgroundImage: `url(${u})`, backgroundSize: `${W * Z}px ${(W / r) * Z}px`, backgroundPosition: `${66 - lupa.x * W * Z}px ${66 - (lupa.y * W * Z) / r}px` } as any}><svg viewBox="0 0 132 132"><polygon points={q.map((p) => `${66 + (p.x - lupa.x) * W * Z},${66 + ((p.y - lupa.y) * W * Z) / r}`).join(' ')} /></svg></div>}</>}</div></div>;
}
function Editor({ docs, d, op, va, cierra, quita }: { docs: Doc[]; d: Doc; op: OEsc; va: (d: Doc) => void; cierra: () => void; quita: () => void }) {
  const s = ajusteDe(d), a = s.value, i = docs.indexOf(d), f = a.filtro ?? op.filtro, [buscando, ponB] = useState(false), pon = (p: Partial<Ajuste>) => (s.value = { ...s.peek(), ...p }); useMuestra(d);
  const detecta = async () => { ponB(true); try { pon(await vuelveABuscar(d)); } finally { ponB(false); } };
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.target as Element).closest?.('input,textarea,select')) return; if (e.key === 'Escape') cierra(); else if (e.key === 'PageDown' && docs[i + 1]) va(docs[i + 1]); else if (e.key === 'PageUp' && docs[i - 1]) va(docs[i - 1]); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [d, docs]);
  return <div class="editor-hoja"><div class="editor-barra"><button class="boton mesa chico" onClick={cierra}><Icono n="bien" t={19} />Hecho</button><span class="editor-n">{esMovil() ? `${i + 1} / ${docs.length}` : `Hoja ${i + 1} de ${docs.length}`}</span><span class="crece" /><button class="boton mesa chico" disabled={buscando} onClick={detecta}><Icono n={buscando ? 'girad' : 'chispa'} t={19} clase={buscando ? 'girando' : ''} /><span>Detectar</span></button><button class="boton mesa chico" onClick={() => pon({ esq: ENTERA, estado: 'mano' })}><Icono n="aizq" t={19} /><span>Foto entera</span></button><button class="redondo" aria-label="Girar" title="Girar" onClick={() => pon({ giro: (a.giro + 90) % 360 })}><Icono n="girad" /></button><button class="redondo" aria-label="Quitar esta hoja" title="Quitar" onClick={quita}><Icono n="borrar" /></button></div>
    <div class="editor-cuerpo"><div class="editor-foto"><Esquinero key={d.id} d={d} a={a} pon={(esq) => pon({ esq, estado: 'mano' })} />{docs.length > 1 && <><button class="redondo editor-ir izq" aria-label="Hoja anterior" disabled={!i} onClick={() => va(docs[i - 1])}><Icono n="izq" /></button><button class="redondo editor-ir der" aria-label="Hoja siguiente" disabled={i === docs.length - 1} onClick={() => va(docs[i + 1])}><Icono n="der" /></button></>}</div>
      <div class="editor-sale"><p>Así quedará</p><Hojita d={d} a={a} filtro={f} papel={op.papel} tope={560} clase="grande" /><div class="editor-filtros" role="radiogroup" aria-label="Filtro de esta hoja">{FILTROS.map((x) => <button key={x.v} role="radio" aria-checked={f === x.v} onClick={() => pon({ filtro: x.v })}><Hojita d={d} a={a} filtro={x.v} papel={op.papel} tope={150} /><span>{x.t}</span></button>)}</div></div></div></div>;
}
/** Abre la cámara por encima de todo y devuelve las fotos. */
export const conCamara = (al: (f: File[]) => void) => { preguntar<File[]>((r) => <Camara cierra={() => r(null)} termina={(f) => r(f)} />).then((f) => f?.length && al(f)); };
function Mesa({ h, docs, op, cambia, anade }: Props<OEsc>) {
  const salas = useSalas(), { caja, tecla } = useArrastre<HTMLDivElement>({ ids: docs.map((d) => d.id), activo: true, mueve: (ids, a) => cambia(recoloca(docs, ids, a)) }), [id, abre] = useState<string | null>(null), d = docs.find((x) => x.id === id), quita = (x: Doc) => { const i = docs.indexOf(x), l = docs.filter((y) => y !== x); if (id === x.id) abre(l[Math.min(i, l.length - 1)]?.id ?? null); cambia(l); };
  useEffect(() => { for (const x of docs) muestraDe(x).catch(() => {}); }, [docs]); if (d) return <Editor {...{ docs, d, op }} va={(x) => abre(x.id)} cierra={() => abre(null)} quita={() => quita(d)} />;
  return <>{docs.length > 1 && <div class="utiles"><span class="cuenta">{plural(docs.length, 'hoja')}</span><button class="boton mesa chico" onClick={() => cambia([...docs].reverse())}>Invertir</button><button class="boton mesa chico" onClick={() => docs.forEach((x) => { const s = ajusteDe(x); s.value = { ...s.value, giro: (s.value.giro + 90) % 360 }; })}><Icono n="girad" t={19} />Girar todas</button></div>}
    <div class="pila hojas" ref={caja}>{docs.map((x, i) => <Tarjeta key={x.id} d={x} i={i} n={docs.length} op={op} tecla={tecla} abre={() => abre(x.id)} quita={() => quita(x)} />)}<div class="mas-hojas"><button class="ficha-mas" onClick={() => conCamara(anade)}><Icono n="camara" t={28} /><span>Otra con la cámara</span></button>{salas && !esTactil() && <button class="ficha-mas" onClick={async () => { const f = await conMovil(); if (f?.length) anade(f); }}><Icono n="movil" t={28} /><span>Con el móvil</span></button>}<BotonArchivo acepta={h.acepta} varios alElegir={(fs) => { const x = criba(fs, h.acepta, true); if (x.length) anade(x); }} clase="ficha-mas"><Icono n="imagen" t={26} /><span>Añadir fotos</span></BotonArchivo></div></div></>;
}
function Panel({ docs, op, pon }: Props<OEsc>) {
  const d = docs[0], a = d && ajusteDe(d).value, propios = docs.filter((x) => ajusteDe(x).value.filtro && ajusteDe(x).value.filtro !== op.filtro).length;
  return <><Grupo rotulo="Filtro" ayuda={propios ? `${plural(propios, 'hoja tiene', 'hojas tienen')} un filtro propio.` : undefined}><Cartas rotulo="Filtro" valor={op.filtro} pon={(filtro) => { for (const x of docs) { const s = ajusteDe(x); if (s.value.filtro) s.value = { ...s.value, filtro: null }; } pon({ filtro }); }} ops={FILTROS.map((f) => ({ ...f, extra: a ? <Hojita d={d} a={a} filtro={f.v} papel={op.papel} tope={130} clase="muestra-f" /> : undefined }))} /></Grupo>
    <Grupo rotulo="Papel"><Lista valor={op.papel} pon={(papel) => pon({ papel })} ops={[['auto', 'Reconocerlo solo'], ['a4', 'A4'], ['carta', 'Carta'], ['foto', 'El de cada hoja']]} /></Grupo>
    <Grupo><Interruptor on={op.ocr} pon={(ocr) => pon({ ocr })} t="Reconocer el texto" d="Podrás buscar y copiar dentro del PDF." />{op.ocr && <div style="margin-top:16px"><Idiomas valor={op.idiomas} pon={(idiomas) => pon({ idiomas })} /></div>}</Grupo></>;
}
function Inicio({ alSoltar, ocupado }: { alSoltar: (f: File[]) => void; ocupado: boolean }) {
  const pasa = (fs: File[]) => { const x = criba(fs, ['imagen'], true); if (x.length) alSoltar(x); }, encima = useVentana(pasa, !ocupado), tactil = useMemo(esTactil, []), salas = useSalas(), movil = async () => { const f = await conMovil(); if (f?.length) alSoltar(f); }, prueba = () => conEjemplo(porId.get('escanear')!, alSoltar);
  return <div class={`soltar sombra ${encima ? 'encima' : ''}`}><div class="hoja"><div class="soltar-cuerpo escaner-inicio"><h2>{encima ? 'Suéltalas, las tengo' : 'Escanea con la cámara'}</h2>
    <button class="boton pri grande" disabled={ocupado} onClick={() => conCamara(alSoltar)}><Icono n={ocupado ? 'girad' : 'camara'} clase={ocupado ? 'girando' : ''} />{ocupado ? 'Preparando…' : 'Abrir la cámara'}</button>{salas && !tactil && <button class="boton" disabled={ocupado} onClick={movil}><Icono n="movil" t={21} />Usar la cámara del móvil</button>}<span class="o">o</span><BotonArchivo acepta={['imagen']} varios clase="boton" alElegir={pasa}><Icono n="imagen" t={21} />Elegir fotos que ya tengas</BotonArchivo><button class="boton plano chico" disabled={ocupado} onClick={prueba}><Icono n="chispa" t={18} />Probar con un ejemplo</button>{!tactil && <p class="ayuda">También puedes soltarlas aquí</p>}<p class="soltar-nota"><Icono n="escudo" t={18} /><span>Las fotos se quedan en tu dispositivo</span></p></div></div></div>;
}
export const escanear: Taller<OEsc> = {
  flujo: true, ini: () => ({ filtro: 'documento', papel: 'auto', ocr: false, idiomas: [idiomaPropio()] }), etiqueta: (d) => (d.length > 1 ? `Crear PDF de ${d.length} hojas` : 'Crear PDF'), Mesa, Panel, Inicio,
  async hace(docs, op, { avance, senal }) {
    const ls = [], parte = op.ocr ? 0.4 : 0.9; for (const [i, d] of docs.entries()) { avance((i / docs.length) * parte, docs.length > 1 ? `Enderezando la hoja ${i + 1} de ${docs.length}` : 'Enderezando la hoja'); await muestraDe(d).catch(() => {}); if (senal.aborted) throw new Cancelado(); const a = ajusteDe(d).value; if (a.estado === 'mal') continue; const r = await hojaFinal(d, { esq: a.esq, giro: a.giro, filtro: a.filtro ?? op.filtro, papel: op.papel, tope: esMovil() ? 2800 : 3508 }); ls.push({ bytes: r.datos, giro: 0, hoja: r.hoja }); }
    if (senal.aborted) throw new Cancelado(); let b = (await motor((f) => avance(parte + f * 0.05, 'Montando el PDF')).imagenes(ls, { papel: null, orientacion: 'auto', margen: 0, separar: false }))[0], n = 0;
    if (op.ocr) { const r = await ocrPdf(b, { idiomas: op.idiomas, enderezar: true, avance: (f, t) => avance(parte + 0.05 + (f ?? 0) * (0.95 - parte), t), senal }); b = r.bytes; n = r.leidas.reduce((s, l) => s + l.palabras.length, 0); }
    const hoy = new Date(), p2 = (x: number) => String(x).padStart(2, '0'); return { archivos: [pdfDeBytes(`escaneo-${hoy.getFullYear()}-${p2(hoy.getMonth() + 1)}-${p2(hoy.getDate())}.pdf`, b)], titulo: 'Tu escaneo está listo', nota: op.ocr ? (n ? `${plural(n, 'palabra reconocida', 'palabras reconocidas')}: ya se puede buscar y copiar.` : 'No he encontrado letras en las fotos.') : undefined };
  },
};
