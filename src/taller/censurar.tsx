// Censurar: lo que se tapa se borra del archivo, no solo se cubre.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Props, Taller } from './tipos';
import { bytes, type Doc } from '../nucleo/documento';
import { motor } from '../motor/cliente';
import type { Caja } from '../motor/pdfium';
import { DATOS, datosDe, type Hallado, type TipoDato } from '../nucleo/datos';
import { busca, entre, sobre, textoDe, type Hallazgo, type PagTexto } from '../nucleo/palabras';
import { esTactil, plural, uid } from '../nucleo/util';
import { Visor, type Mando, type Vista } from '../ui/Visor';
import { Guias, Objeto } from '../ui/Objeto';
import { Deshacer, Estuche } from '../ui/Estuche';
import { enPagina, escribiendo, trazo, useDeshacer } from '../ui/trazo';
import { Color, Grupo, Interruptor, Nota } from '../ui/piezas';
import { Icono } from '../ui/Icono';
import { base, pdfDeBytes } from './comun';
import { useMudas } from './lectura';
import '../estilos/lectura.css';
import '../estilos/util.css';

type Util = 'texto' | 'zona' | 'mano';
interface Marca { id: string; pag: number; cajas: Caja[]; de: 'texto' | 'zona' | 'busca' | TipoDato; texto?: string; k?: string }
interface OCen { marcas: Marca[]; util: Util; sel: string | null; color: string; limpiar: boolean }
const clave = (h: Hallazgo) => `${h.pag}.${h.i}.${h.f}`, deHallazgo = (h: Hallazgo, de: Marca['de']): Marca => ({ id: uid(), pag: h.pag, cajas: h.cajas, de, texto: h.texto, k: clave(h) });
const halladosDe = new WeakMap<Blob, { l: Hallado[]; f: number; oye: Set<() => void> }>(), mandos = new WeakMap<Blob, Mando>();
/** Datos personales del documento; se van sumando mientras se lee. */
function useHallados(d: Doc) { const [, m] = useState(0); let e = halladosDe.get(d.datos); if (!e) { const n = { l: [] as Hallado[], f: 0, oye: new Set<() => void>() }; e = n; halladosDe.set(d.datos, n); datosDe(d, (l, f) => { n.l = l; n.f = f; for (const o of n.oye) o(); }, () => true).catch(() => { n.f = 1; for (const o of n.oye) o(); }); } useEffect(() => { const f = () => m((x) => x + 1); e!.oye.add(f); f(); return () => { e!.oye.delete(f); }; }, [d.datos]); return e; }
export function useTexto(d: Doc, n: number) { const [t, pon] = useState<PagTexto | null>(null); useEffect(() => { let vivo = true; textoDe(d, n).then((x) => vivo && pon(x)).catch(() => {}); return () => { vivo = false; }; }, [d.datos, n]); return t; }
const px = (c: Caja, e: number) => ({ left: c.x * e + 'px', top: c.y * e + 'px', width: c.w * e + 'px', height: c.h * e + 'px' });

function Capa({ v, d, op, pon, haz, marca, vivo }: { v: Vista; d: Doc; op: OCen; pon: (p: Partial<OCen>) => void; haz: (m: Marca[]) => void; marca: () => void; vivo: (m: Marca[]) => void }) {
  const t = useTexto(d, v.n), hs = useHallados(d), [tmp, ponT] = useState<Caja[] | null>(null), mias = op.marcas.filter((m) => m.pag === v.n), ks = new Set(mias.map((m) => m.k)), sug = hs.l.filter((h) => h.pag === v.n && !['fecha', 'importe', 'web'].includes(h.de) && !ks.has(clave(h))), nueva = (cajas: Caja[], de: Marca['de'], texto?: string, k?: string) => { haz([...op.marcas, { id: uid(), pag: v.n, cajas, de, texto, k }]); pon({ sel: null }); };
  const baja = (e: PointerEvent) => {
    if (op.util === 'mano' || (e.target as Element).closest('.objeto,.tacha')) return; const [x0, y0] = enPagina(e, v), rect = (x: number, y: number): Caja => { const X = Math.max(0, Math.min(x, x0)), Y = Math.max(0, Math.min(y, y0)); return { x: X, y: Y, w: Math.min(v.ancho, Math.max(x, x0)) - X, h: Math.min(v.alto, Math.max(y, y0)) - Y }; }, porTexto = op.util === 'texto' && !!t?.ps.length; let sel = { cajas: [] as Caja[], texto: '' };
    trazo(e, v, { mueve: (x, y) => { if (porTexto) { sel = entre(t!, x0, y0, x, y); ponT(sel.cajas); } else ponT([rect(x, y)]); }, deja: () => ponT(null), suelta: (movido, x, y) => { ponT(null); if (movido) { if (porTexto) { if (sel.cajas.length) nueva(sel.cajas.map((c) => ({ x: c.x - 0.6, y: c.y - 0.6, w: c.w + 1.2, h: c.h + 1.2 })), 'texto', sel.texto); } else { const r = rect(x, y); if (r.w > 3 && r.h > 3) nueva([r], 'zona'); } return; } if (op.sel) { pon({ sel: null }); return; } const s = sug.find((h) => h.cajas.some((c) => x > c.x - 2 && x < c.x + c.w + 2 && y > c.y - 2 && y < c.y + c.h + 2)); if (s) return nueva(s.cajas, s.de, s.texto, clave(s)); if (porTexto) { const w = sobre(t!, x, y); if (w) nueva([{ x: w.x - 0.6, y: w.y - 0.6, w: w.w + 1.2, h: w.h + 1.2 }], 'texto', w.t); } } });
  };
  const quita = (m: Marca) => { haz(op.marcas.filter((x) => x !== m)); pon({ sel: null }); }, menu = (m: Marca) => <button class="redondo chico" aria-label="Quitar esta marca" title="Quitar (Supr)" onClick={() => quita(m)}><Icono n="borrar" t={19} /></button>;
  return <div class={`lamina u-${op.util}`} onPointerDown={baja} style={{ '--parche': op.color || '#ffffff' } as any}>
    {op.util !== 'zona' && sug.map((h) => h.cajas.map((c, i) => <i key={clave(h) + i} class="sospecha" style={px(c, v.esc)} />))}
    {mias.map((m) => (m.de === 'zona' ? <Objeto key={m.id} v={v} r={m.cajas[0]} sel={op.sel === m.id} elige={() => pon({ sel: m.id })} empieza={marca} cambia={(r) => vivo(op.marcas.map((x) => (x.id === m.id ? { ...x, cajas: [{ x: r.x, y: r.y, w: r.w, h: r.h }] } : x)))} nombre="Zona tapada" clase="tacha" min={4} menu={menu(m)} /> : m.cajas.map((c, i) => <div key={m.id + i} class={`tacha ${op.sel === m.id ? 'sel' : ''}`} style={px(c, v.esc)} onClick={(e) => { e.stopPropagation(); pon({ sel: op.sel === m.id ? null : m.id }); }} title={m.texto}>{op.sel === m.id && i === m.cajas.length - 1 && <div class="objeto-menu">{menu(m)}</div>}</div>)))}
    {tmp?.map((c, i) => <i key={i} class="tacha viva" style={px(c, v.esc)} />)}<Guias v={v} /></div>;
}
function Mesa({ docs, op, pon }: Props<OCen>) {
  const d = docs[0], h = useDeshacer(op.marcas, (marcas) => pon({ marcas })), mando = useRef<Mando | null>(null), tactil = useMemo(esTactil, []); useEffect(() => { if (mando.current) mandos.set(d.datos, mando.current); });
  useEffect(() => { const k = (e: KeyboardEvent) => { if (escribiendo(e)) return; if ((e.key === 'Delete' || e.key === 'Backspace') && op.sel) { e.preventDefault(); h.haz(op.marcas.filter((m) => m.id !== op.sel)); pon({ sel: null }); } else if (e.key === 'Escape') pon({ sel: null }); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); });
  return <div class="mesa-util"><Estuche<Util> valor={op.util} pon={(util) => pon({ util, sel: null })} ops={[{ v: 'texto', t: 'Tachar', i: 'marcador', k: 't' }, { v: 'zona', t: 'Zona', i: 'cuadro', k: 'z' }, { v: 'mano', t: 'Mover', i: 'mano', k: 'm' }]}><Deshacer h={h} /></Estuche>
    <div class="mesa-lado"><Visor doc={d} mando={mando} dibuja={op.util !== 'mano'} alPulsarFondo={() => op.sel && pon({ sel: null })} capa={(v) => <Capa {...{ v, d, op, pon }} haz={h.haz} marca={h.marca} vivo={h.vivo} />} />{!op.marcas.length && op.util !== 'mano' && <p class="pista-mesa">{op.util === 'zona' ? 'Dibuja un recuadro sobre lo que quieras borrar.' : tactil ? 'Pasa el dedo sobre el texto. Con dos dedos mueves la página.' : 'Arrastra sobre el texto o haz clic en una palabra.'}</p>}</div></div>;
}
function Panel({ docs, op, pon }: Props<OCen>) {
  const d = docs[0], hs = useHallados(d), [q, ponQ] = useState(''), [r, ponR] = useState<{ q: string; l: Hallazgo[] } | null>(null), m = useMudas(docs), ks = new Set(op.marcas.map((x) => x.k)), ver = (h: Hallazgo) => mandos.get(d.datos)?.ir(h.pag, h.cajas[0].y / (mandos.get(d.datos)?.medida(h.pag)?.h ?? 842));
  useEffect(() => { const x = q.trim(); if (x.length < 2) { ponR(null); return; } let vivo = true; const t = setTimeout(async () => { const l: Hallazgo[] = []; for (let p = 1; p <= d.paginas.value && vivo; p++) { l.push(...busca(await textoDe(d, p), p, x)); if (p % 40 === 0) ponR({ q: x, l: [...l] }); } if (vivo) ponR({ q: x, l }); }, 160); return () => { vivo = false; clearTimeout(t); }; }, [q, d.datos]);
  const pone = (l: Hallazgo[], de: Marca['de'], si: boolean) => { const cs = new Set(l.map(clave)); pon({ sel: null, marcas: si ? [...op.marcas, ...l.filter((h) => !ks.has(clave(h))).map((h) => deHallazgo(h, de))] : op.marcas.filter((x) => !x.k || !cs.has(x.k)) }); }, todos = !!r?.l.length && r.l.every((h) => ks.has(clave(h)));
  return <><Grupo rotulo="Datos que he encontrado" ayuda={hs.f < 1 ? `Leyendo el documento… ${Math.round(hs.f * 100)} %` : hs.l.length ? 'Toca un tipo para tapar todos los suyos.' : m.total ? undefined : 'No reconozco datos personales por su forma. Búscalos por su nombre.'}><div class="datos">{DATOS.map(({ v, t }) => { const l = hs.l.filter((h) => h.de === v), n = l.filter((h) => ks.has(clave(h))).length; return l.length ? <button type="button" key={v} class="dato" aria-pressed={n === l.length ? 'true' : n ? 'mixed' : 'false'} onClick={() => { pone(l, v, n < l.length); if (n < l.length) ver(l[0]); }}><span>{t}</span><b>{n && n < l.length ? `${n}/${l.length}` : l.length}</b></button> : null; })}</div></Grupo>
    <Grupo><label class="leido-busca ancha"><Icono n="buscar" t={19} /><input type="search" placeholder="Buscar un nombre, una calle…" aria-label="Buscar en el documento" value={q} onInput={(e) => ponQ(e.currentTarget.value)} />{r && <small class="cifra" aria-live="polite">{r.l.length ? plural(r.l.length, 'vez', 'veces') : 'nada'}</small>}</label>
      {!!r?.l.length && <div class="hallazgos"><button type="button" class="boton chico ancho-todo" onClick={() => pone(r.l, 'busca', !todos)}><Icono n={todos ? 'x' : 'marcador'} t={18} />{todos ? 'Destapar todos' : r.l.length === 1 ? 'Taparlo' : `Tapar los ${r.l.length}`}</button><ul>{r.l.slice(0, 200).map((h) => <li key={clave(h)}><button type="button" onClick={() => ver(h)}><small>{h.pag}</small><span>{h.antes && '…'}{h.antes}<mark class={ks.has(clave(h)) ? 'no' : ''}>{h.texto}</mark>{h.despues}</span></button><button type="button" class="redondo chico" aria-label={ks.has(clave(h)) ? 'Destapar' : 'Tapar'} aria-pressed={ks.has(clave(h))} onClick={() => pone([h], 'busca', !ks.has(clave(h)))}><Icono n={ks.has(clave(h)) ? 'nover' : 'ver'} t={19} /></button></li>)}</ul></div>}</Grupo>
    {m.listo && m.total > 0 && <Nota icono="ojo">{m.total === d.paginas.value ? 'Es un escaneo: la búsqueda no ve sus letras.' : `${plural(m.total, 'página es un escaneo', 'páginas son escaneos')} y la búsqueda no las ve.`} Táchalas con «Zona», o pasa antes el documento por OCR.</Nota>}
    <Grupo rotulo="Color del parche"><Color valor={op.color} pon={(color) => pon({ color })} ops={['#000000', '#5b6478', '#ffffff', '#e02d1b', '#0c2064', '#ffc53d']} nada="Sin parche: solo el hueco" /></Grupo>
    <Grupo><Interruptor on={op.limpiar} pon={(limpiar) => pon({ limpiar })} t="Limpiar los datos ocultos" d="Autor, título, marcadores, adjuntos y otras propiedades del archivo." /></Grupo></>;
}
export const censurar: Taller<OCen> = {
  fija: true, ini: () => ({ marcas: [], util: 'texto', sel: null, color: '#000000', limpiar: true }), Mesa, Panel, falta: (_, op) => !op.marcas.length && 'Marca primero lo que quieras borrar.', etiqueta: (_, op) => (op.marcas.length ? `Borrar ${plural(op.marcas.length, 'zona')}` : 'Censurar'),
  async hace([d], op, { avance }) {
    const m = new Map<number, Caja[]>(); for (const x of op.marcas) m.set(x.pag, [...(m.get(x.pag) ?? []), ...x.cajas]); const zonas = [...m].sort((a, b) => a[0] - b[0]).map(([pag, cajas]) => ({ pag, cajas })); let b = await motor((f) => avance(f * 0.7, 'Borrando')).censurar(await bytes(d.datos), zonas, op.color || null, op.limpiar);
    avance(0.75, 'Comprobando que no queda nada'); const quedan: number[] = []; const mira = async (ps: typeof zonas) => { quedan.length = 0; for (const z of ps) { const [t] = await motor().textos(b, z.pag, 1); for (let i = 0; i < t.t.length; i++) { if (/\s/.test(t.t[i])) continue; const x = (t.c[i * 4] + t.c[i * 4 + 2]) / 2, y = (t.c[i * 4 + 1] + t.c[i * 4 + 3]) / 2; if (z.cajas.some((c) => x > c.x + 0.4 && x < c.x + c.w - 0.4 && y > c.y + 0.4 && y < c.y + c.h - 0.4)) { quedan.push(z.pag); break; } } } }; await mira(zonas);
    const fijadas = [...quedan]; if (fijadas.length) { avance(0.85, 'Asegurando el borrado'); b = await motor().censurarComoImagen(b, zonas.filter((z) => fijadas.includes(z.pag)), op.color || '#ffffff'); await mira(zonas.filter((z) => fijadas.includes(z.pag))); if (quedan.length) throw new Error('queda texto'); }
    return { archivos: [pdfDeBytes(`${base(d)}-censurado.pdf`, b)], titulo: 'Borrado de verdad', nota: <>{plural(op.marcas.length, 'zona', 'zonas')} en {plural(zonas.length, 'página')}. He vuelto a leer el archivo y no queda ninguna letra debajo de los parches.{fijadas.length > 0 && ` ${fijadas.length === 1 ? `La página ${fijadas[0]} ha pasado` : `Las páginas ${fijadas.join(', ')} han pasado`} a ser imagen para asegurarlo.`}</> };
  },
};
