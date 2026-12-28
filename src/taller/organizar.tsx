// Unir, dividir, ordenar, extraer, eliminar y rotar.
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Taller } from './tipos';
import { bytes, pdfDe, type Doc } from '../nucleo/documento';
import { motor } from '../motor/cliente';
import { normaliza } from '../nucleo/fotos';
import { Aviso, esTactil, escribirPaginas, leerPaginas, limpiaNombre, plural, uid } from '../nucleo/util';
import type { Marcador } from '../motor/marcadores';
import { Pila } from '../ui/Pila';
import { Rejilla, hojitas, type Hojita } from '../ui/Rejilla';
import { Contador, Cartas, Grupo, Interruptor, Nota, Tiras, avisar } from '../ui/piezas';
import { Icono } from '../ui/Icono';
import { CampoPaginas, base, comoPdf, pdfDeBytes, useHistoria } from './comun';

// ───────── Unir
interface OUnir { indice: boolean; caras: boolean; alternas: boolean }
export const unir: Taller<OUnir> = {
  ini: () => ({ indice: true, caras: false, alternas: false }), minimo: 2,
  falta: (d) => d.length < 2 && !d.some((x) => x.paginas.value > 1) && 'Añade al menos otro archivo para poder unirlos.', etiqueta: (d) => (d.length > 1 ? `Unir ${d.length} archivos` : 'Unir'),
  Mesa: ({ h, docs, cambia, anade }) => <><div class="utiles"><span class="cuenta">{esTactil() ? 'Mantén pulsado para mover' : 'Arrastra para ordenar'}</span><button class="boton mesa chico" onClick={() => cambia([...docs].sort((a, b) => a.nombre.localeCompare(b.nombre, LOCAL, { numeric: true })))}><Icono n="orden" t={18} />A-Z</button><button class="boton mesa chico" onClick={() => cambia([...docs].reverse())}>Al revés</button></div><Pila {...{ h, docs, cambia, anade }} ordena gira /></>,
  Panel: ({ docs, op, pon }) => <><Grupo rotulo="Al unirlos"><Interruptor on={op.indice} pon={(v) => pon({ indice: v })} t="Crear un índice" d="Cada archivo queda como marcador para saltar a él." /></Grupo><Grupo><Interruptor on={op.caras} no={op.alternas} pon={(v) => pon({ caras: v })} t="Empezar cada uno en hoja nueva" d="Añade una página en blanco si hace falta. Útil al imprimir a doble cara." /></Grupo><Grupo><Interruptor on={op.alternas} no={docs.length !== 2} pon={(v) => pon({ alternas: v })} t="Intercalar dos escaneos" d={docs.length === 2 ? 'Mezcla las caras delanteras del primero con las traseras del segundo, que suele venir al revés.' : 'Disponible cuando hay exactamente dos archivos.'} /></Grupo></>,
  async hace(docs, op, { avance }) {
    if (docs.length < 2 && docs[0].paginas.value < 1) throw new Aviso('Añade al menos otro archivo.'); const antes = docs.reduce((a, d) => a + d.peso, 0); let out: Uint8Array;
    if (op.alternas && docs.length === 2) { const [a, b] = await Promise.all(docs.map(comoPdf)), [n, m] = docs.map((d) => d.paginas.value), hs = []; for (let i = 0; i < Math.max(n, m); i++) { if (i < n) hs.push({ doc: 0, pag: i + 1, giro: docs[0].giro.value }); if (i < m) hs.push({ doc: 1, pag: m - i, giro: docs[1].giro.value }); } out = await motor(avance).componer([a, b], hs); }
    else { const ps = []; for (const d of docs) { if (d.tipo === 'imagen') for (const b of await normaliza(d.datos, d.nombre)) ps.push({ bytes: b, nombre: d.nombre, imagen: true, giro: d.giro.value }); else ps.push({ bytes: await bytes(d.datos), nombre: d.nombre, giro: d.giro.value }); } out = await motor(avance).unir(ps, { indice: op.indice, caras: op.caras }); }
    return { archivos: [pdfDeBytes(`${base(docs[0])}-unido.pdf`, out)], titulo: docs.length > 1 ? `${docs.length} archivos, un solo PDF` : 'Tu PDF está listo', nota: out.length < antes * 0.9 ? undefined : undefined };
  },
};

// ───────── Dividir
interface ODiv { modo: 'cortes' | 'cada' | 'peso' | 'capitulos'; cortes: number[]; rangos: number[][] | null; cada: number; mb: number; caps: { t: string; p: number }[] | null }
const partesDe = (op: ODiv, n: number): number[][] => {
  if (op.modo === 'cortes' && op.rangos) return op.rangos; const c = op.modo === 'cada' ? Array.from({ length: Math.ceil(n / op.cada) - 1 }, (_, i) => (i + 1) * op.cada) : op.modo === 'capitulos' ? [...new Set((op.caps ?? []).map((x) => x.p - 1).filter((x) => x > 0))].sort((a, b) => a - b) : op.modo === 'peso' ? [] : op.cortes;
  const out: number[][] = []; let a = 1; for (const k of [...c, n]) { if (k < a) continue; out.push(Array.from({ length: k - a + 1 }, (_, i) => a + i)); a = k + 1; } return out;
};
const leeRangos = (t: string, n: number): number[][] | null => { const g = t.split(',').map((x) => x.trim()).filter(Boolean), r = g.map((x) => leerPaginas(x, n)); return r.length && r.every((x) => x?.length) ? (r as number[][]) : null; };
const TINTES = ['#fd6d42', '#4fb4f5', '#ffc53d', '#2fc6a0', '#ff8fb1', '#a594ff', '#b9e04b'];
function CampoRangos({ partes, n, pon }: { partes: number[][]; n: number; pon: (r: number[][] | null) => void }) { const tx = partes.map(escribirPaginas).join(', '), [t, p] = useState(tx), [mal, m] = useState(false), [foco, f] = useState(false); useEffect(() => { if (!foco) { p(tx); m(false); } }, [tx, foco]); return <><input class="campo num" aria-label="Rangos de páginas" aria-invalid={mal ? 'true' : undefined} value={t} onFocus={() => f(true)} onBlur={() => f(false)} onInput={(e) => { const v = e.currentTarget.value; p(v); const r = leeRangos(v, n); m(!r); if (r) pon(r); }} />{mal && <p class="error-campo">Escribe rangos entre 1 y {n}, separados por comas: 1-3, 4-8</p>}</>; }
export const dividir: Taller<ODiv> = {
  ini: (d) => ({ modo: 'cortes', cortes: d[0].paginas.value > 1 ? [Math.floor(d[0].paginas.value / 2)] : [], rangos: null, cada: 1, mb: Math.max(1, Math.round(d[0].peso / 1e6 / 2)) || 1, caps: null }),
  falta: ([d], op) => (d.paginas.value < 2 ? 'Este PDF tiene una sola página: no hay nada que dividir.' : op.modo === 'capitulos' && !op.caps?.length ? 'Este PDF no tiene marcadores. Elige otra forma de dividirlo.' : op.modo !== 'peso' && partesDe(op, d.paginas.value).length < 1 && 'Pon al menos un corte.'),
  etiqueta: ([d], op) => (op.modo === 'peso' ? 'Dividir por peso' : `Dividir en ${partesDe(op, d.paginas.value).length}`),
  Mesa: ({ docs, op, pon }) => {
    const d = docs[0], n = d.paginas.value, hs = useMemo(() => hojitas(docs), [d]), ps = partesDe(op, n), de = new Map<number, number>(); ps.forEach((p, i) => p.forEach((x) => de.has(x) || de.set(x, i))); const cortes = new Set(ps.map((p) => p.at(-1)!)), libre = op.modo === 'cortes';
    const corta = (k: number) => { const c = new Set(op.rangos ? ps.map((p) => p.at(-1)!).filter((x) => x < n) : op.modo === 'cortes' ? op.cortes : ps.map((p) => p.at(-1)!).filter((x) => x < n)); if (c.has(k)) c.delete(k); else c.add(k); pon({ modo: 'cortes', rangos: null, cortes: [...c].sort((a, b) => a - b) }); };
    return <><div class="utiles"><span class="cuenta">{op.modo === 'peso' ? `Partes de ${op.mb} MB como máximo` : libre ? 'Toca entre dos páginas para cortar' : plural(ps.length, 'parte')}</span></div><div class="dividir"><Rejilla hs={hs} tam={140} toca={(h) => h.pag < n && corta(h.pag)} decir={(h) => `Página ${h.pag}, parte ${(de.get(h.pag) ?? 0) + 1}. Intro para cortar después`} clase={(h) => (de.has(h.pag) && op.modo !== 'peso' ? 'parte' : op.modo === 'peso' ? '' : 'fuera')} rotulo={(h) => { const g = de.get(h.pag); return op.modo !== 'peso' && g !== undefined ? <><i class="tinte" style={{ background: TINTES[g % 7] }} />{ps[g][0] === h.pag && <b class="parte-t" style={{ background: TINTES[g % 7] }}>Parte {g + 1}</b>}{h.pag}</> : h.pag; }} entre={(h) => h.pag < n && op.modo !== 'peso' ? <button class={`corte ${cortes.has(h.pag) ? 'si' : ''}`} aria-label={`${cortes.has(h.pag) ? 'Quitar corte' : 'Cortar'} después de la página ${h.pag}`} aria-pressed={cortes.has(h.pag)} onClick={() => corta(h.pag)}><Icono n="tijeras" t={18} /></button> : null} /></div></>;
  },
  Panel: ({ docs, op, pon }) => {
    const d = docs[0], n = d.paginas.value; useEffect(() => { if (op.caps) return; let vivo = true; bytes(d.datos).then((b) => motor().capitulos(b)).then((m: Marcador[]) => { if (vivo) pon({ caps: m.filter((x) => x.pagina !== null).map((x) => ({ t: x.titulo, p: x.pagina! + 1 })) }); }).catch(() => vivo && pon({ caps: [] })); return () => { vivo = false; }; }, [d]);
    return <><Grupo rotulo="Dónde cortar"><Cartas rotulo="Dónde cortar" valor={op.modo} pon={(m) => pon({ modo: m })} ops={[{ v: 'cortes', t: 'Donde yo diga', d: 'Toca entre páginas o escribe los rangos.' }, { v: 'cada', t: 'Cada cierto número', d: 'Partes iguales, o una por página.' }, { v: 'peso', t: 'Por peso máximo', d: 'Para adjuntos con límite de tamaño.' }, { v: 'capitulos', t: 'Por capítulos', d: op.caps === null ? 'Buscando marcadores…' : op.caps.length ? `${plural(op.caps.length, 'marcador', 'marcadores')} en este PDF.` : 'Este PDF no tiene marcadores.', no: !op.caps?.length }]} /></Grupo>
      {op.modo === 'cortes' && <Grupo rotulo="Rangos" ayuda="Cada rango será un archivo. Puedes dejar páginas fuera o repetirlas."><CampoRangos partes={partesDe(op, n)} n={n} pon={(r) => pon({ rangos: r })} /></Grupo>}
      {op.modo === 'cada' && <Grupo><Contador t="Páginas por archivo" v={op.cada} min={1} max={Math.max(1, n - 1)} pon={(v) => pon({ cada: Math.round(v) })} /></Grupo>}
      {op.modo === 'peso' && <Grupo ayuda="Se respetan las páginas enteras. Si una sola ya pesa más, irá en su propio archivo."><Contador t="Peso máximo por archivo" v={op.mb} min={0.1} max={2000} paso={op.mb >= 2 ? 1 : 0.1} pon={(v) => pon({ mb: Math.round(v * 10) / 10 })} sufijo="MB" /></Grupo>}
      {op.modo === 'capitulos' && !!op.caps?.length && <Grupo rotulo="Capítulos"><ul class="lista-simple">{op.caps.map((c, i) => <li key={i}><span class="crece">{c.t}</span><small>pág. {c.p}</small></li>)}</ul></Grupo>}</>;
  },
  async hace([d], op, { avance }) {
    const b = await bytes(d.datos), n = d.paginas.value; let xs: Uint8Array[], ps: number[][], nota: string | undefined;
    if (op.modo === 'peso') { const r = await motor(avance).partirPorPeso(b, op.mb * 1e6); xs = r.partes; ps = r.paginas; if (r.excedidas) nota = `${plural(r.excedidas, 'página pesa', 'páginas pesan')} más de ${op.mb} MB por sí ${r.excedidas > 1 ? 'solas' : 'sola'}.`; } else { ps = partesDe(op, n); xs = await motor(avance).partir(b, ps); }
    const cifras = String(xs.length).length, nom = (i: number) => { if (op.modo === 'capitulos') { const c = op.caps!.filter((x) => x.p === ps[i][0])[0]; if (c) return `${String(i + 1).padStart(cifras, '0')} ${limpiaNombre(c.t).slice(0, 80)}.pdf`; } return `${base(d)}-${String(i + 1).padStart(cifras, '0')}.pdf`; };
    return { archivos: xs.map((x, i) => pdfDeBytes(nom(i), x)), titulo: `Dividido en ${plural(xs.length, 'parte')}`, nota, zip: `${base(d)}-partes.zip` };
  },
};

// ───────── Ordenar
interface OOrd { hs: Hojita[]; sel: Set<string>; vistos: string[] }
export const ordenar: Taller<OOrd> = {
  ini: (d) => ({ hs: hojitas(d), sel: new Set(), vistos: d.map((x) => x.id) }), falta: (_, op) => !op.hs.length && 'No queda ninguna página.', etiqueta: (_, op) => `Guardar ${plural(op.hs.length, 'página')}`,
  Mesa: ({ docs, op, pon, h, anade }) => {
    useEffect(() => { const nuevos = docs.filter((d) => !op.vistos.includes(d.id)); if (nuevos.length) pon({ hs: [...op.hs, ...hojitas(nuevos)], vistos: docs.map((d) => d.id) }); }, [docs]);
    const { haz, botones } = useHistoria(op.hs, (hs) => pon({ hs })), sel = op.sel, s = op.hs.filter((x) => sel.has(x.id)), varios = docs.length > 1, idx = new Map(docs.map((d, i) => [d.id, i]));
    const gira = (g: number, a = s.length ? sel : new Set(op.hs.map((x) => x.id))) => haz(op.hs.map((x) => (a.has(x.id) ? { ...x, giro: x.giro + g } : x))), borra = (a: Set<string>) => { haz(op.hs.filter((x) => !a.has(x.id))); pon({ sel: new Set() }); };
    const dupli = () => haz(op.hs.flatMap((x) => (sel.has(x.id) ? [x, { ...x, id: uid() }] : [x]))), blanca = async () => { const k = s.length ? op.hs.indexOf(s.at(-1)!) + 1 : op.hs.length, v = op.hs[Math.max(0, k - 1)]; let m = { ancho: 595.28, alto: 841.89 }; if (v?.doc?.tipo === 'pdf') { const p = (await (await pdfDe(v.doc)).getPage(v.pag)).getViewport({ scale: 1 }); m = { ancho: p.width, alto: p.height }; } haz([...op.hs.slice(0, k), { id: uid(), pag: 0, giro: 0, ...m }, ...op.hs.slice(k)]); };
    useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.key === 'Delete' || e.key === 'Backspace') && op.sel.size && !(e.target as Element).closest?.('input')) { e.preventDefault(); borra(op.sel); } if ((e.ctrlKey || e.metaKey) && e.key === 'a' && !(e.target as Element).closest?.('input')) { e.preventDefault(); pon({ sel: new Set(op.hs.map((x) => x.id)) }); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); });
    return <><div class="utiles">{botones}<span class="sep" /><span class="cuenta">{s.length ? plural(s.length, 'elegida') : plural(op.hs.length, 'página')}</span><button class="redondo" aria-label={s.length ? 'Girar las elegidas a la izquierda' : 'Girar todas a la izquierda'} title="Girar a la izquierda" onClick={() => gira(-90)}><Icono n="girai" /></button><button class="redondo" aria-label={s.length ? 'Girar las elegidas a la derecha' : 'Girar todas a la derecha'} title="Girar a la derecha" onClick={() => gira(90)}><Icono n="girad" /></button><button class="redondo" aria-label="Duplicar las elegidas" title="Duplicar" disabled={!s.length} onClick={dupli}><Icono n="copiar" /></button><button class="redondo" aria-label="Quitar las elegidas" title="Quitar (Supr)" disabled={!s.length} onClick={() => borra(sel)}><Icono n="borrar" /></button><span class="sep" /><button class="boton mesa chico" onClick={blanca}><Icono n="blanca" t={18} />Página en blanco</button><button class="boton mesa chico" onClick={() => haz([...op.hs].reverse())}>Invertir</button><button class="boton mesa chico" onClick={() => pon({ sel: s.length === op.hs.length ? new Set() : new Set(op.hs.map((x) => x.id)) })}>{s.length === op.hs.length ? 'Ninguna' : 'Todas'}</button></div>
      {varios && <div class="leyenda">{docs.map((d, i) => <span key={d.id}><i class="tinte" style={{ background: TINTES[i % 7] }} />{d.nombre}</span>)}</div>}
      <Rejilla hs={op.hs} elegidas={sel} elige={(x) => pon({ sel: x })} mueve={(x) => haz(x)} rotulo={(x, i) => <>{varios && x.doc && <i class="tinte" style={{ background: TINTES[(idx.get(x.doc.id) ?? 0) % 7] }} />}{i + 1}</>} acciones={(x) => <><button class="redondo chico" aria-label="Girar esta página" onClick={() => gira(90, new Set([x.id]))}><Icono n="girad" t={18} /></button><button class="redondo chico" aria-label="Quitar esta página" onClick={() => borra(new Set([x.id]))}><Icono n="x" t={18} /></button></>} /><Anadir h={h} anade={anade} /></>;
  },
  async hace(docs, op, { avance }) {
    const usados = docs.filter((d) => op.hs.some((x) => x.doc?.id === d.id)), bs = []; for (const d of usados) bs.push(await comoPdf(d)); const i = new Map(usados.map((d, k) => [d.id, k]));
    const out = await motor(avance).componer(bs, op.hs.map((x) => (x.doc ? { doc: i.get(x.doc.id)!, pag: x.pag, giro: x.giro } : { doc: -1, pag: 0, giro: x.giro, blanco: { ancho: x.ancho!, alto: x.alto! } }))); return { archivos: [pdfDeBytes(`${base(docs[0])}-ordenado.pdf`, out)], titulo: 'Páginas en su sitio' };
  },
};
import { BotonArchivo, criba } from '../ui/Soltar';
import type { Props } from './tipos';
import { LOCAL } from '../nucleo/idioma';
const Anadir = ({ h, anade }: Pick<Props, 'h' | 'anade'>) => <BotonArchivo acepta={h.acepta} varios alElegir={(f) => { const x = criba(f, h.acepta, true); if (x.length) anade(x); }} clase="anadir-paginas"><Icono n="mas" /><span>Traer páginas de otro archivo</span></BotonArchivo>;

// ───────── Extraer y eliminar
interface OSel { sel: Set<string>; sueltas: boolean }
const Elegir = ({ docs, op, pon, quitar }: { docs: Doc[]; op: OSel; pon: (p: Partial<OSel>) => void; quitar?: boolean }) => {
  const d = docs[0], hs = useMemo(() => hojitas(docs), [d]), ps = hs.filter((x) => op.sel.has(x.id)).map((x) => x.pag), n = d.paginas.value, por = (f: (p: number) => boolean) => pon({ sel: new Set(hs.filter((x) => f(x.pag)).map((x) => x.id)) }), [busca, ponB] = useState(false);
  const blancas = async () => { ponB(true); try { const c = await motor().contenido(await bytes(d.datos), hs.map((x) => x.pag)); const v = c.map((q, i) => (q === null || q.w * q.h < 0.0004 ? i + 1 : 0)).filter(Boolean); if (!v.length) avisar('No hay ninguna página en blanco.'); else { por((p) => v.includes(p) || ps.includes(p)); avisar(`${plural(v.length, 'página en blanco marcada', 'páginas en blanco marcadas')}: ${escribirPaginas(v)}.`); } } finally { ponB(false); } };
  return <><div class="utiles"><span class="cuenta">{ps.length ? `${plural(ps.length, quitar ? 'fuera' : 'elegida', quitar ? 'fuera' : 'elegidas')}` : quitar ? 'Toca las que sobran' : 'Toca las que quieres'}</span><CampoPaginas total={n} valor={ps} pon={(v) => por((p) => v.includes(p))} />{quitar ? <button class="boton mesa chico" disabled={busca} onClick={blancas}><Icono n={busca ? 'girad' : 'blanca'} t={18} clase={busca ? 'girando' : ''} />Buscar en blanco</button> : <button class="boton mesa chico" onClick={() => por(() => ps.length < n)}>{ps.length < n ? 'Todas' : 'Ninguna'}</button>}<button class="boton mesa chico" onClick={() => por((p) => p % 2 === 1)}>Impares</button><button class="boton mesa chico" onClick={() => por((p) => p % 2 === 0)}>Pares</button></div><Rejilla hs={hs} elegidas={op.sel} elige={(s) => pon({ sel: s })} modo={quitar ? 'quitar' : 'elegir'} rotulo={(x) => x.pag} /></>;
};
const elegidas = (d: Doc, op: OSel) => Array.from({ length: d.paginas.value }, (_, i) => i + 1).filter((p) => op.sel.has(`${d.id}-${p}`));
export const extraer: Taller<OSel> = {
  ini: () => ({ sel: new Set(), sueltas: false }), Mesa: (p) => <Elegir {...p} />, falta: (_, op) => !op.sel.size && 'Toca al menos una página.', etiqueta: (_, op) => (op.sel.size ? `Extraer ${plural(op.sel.size, 'página')}` : 'Extraer'),
  Panel: ({ op, pon }) => <Grupo rotulo="Cómo te las llevas"><Cartas rotulo="Cómo te las llevas" valor={op.sueltas ? 's' : 'j'} pon={(v) => pon({ sueltas: v === 's' })} ops={[{ v: 'j', t: 'Juntas en un PDF', d: 'En el mismo orden que el original.' }, { v: 's', t: 'Cada una en su archivo', d: 'Un PDF por página, dentro de un ZIP.' }]} /></Grupo>,
  async hace([d], op, { avance }) { const ps = elegidas(d, op), b = await bytes(d.datos), r = await motor(avance).partir(b, op.sueltas ? ps.map((p) => [p]) : [ps]); return { archivos: r.map((x, i) => pdfDeBytes(op.sueltas ? `${base(d)}-p${ps[i]}.pdf` : `${base(d)}-extracto.pdf`, x)), titulo: `${plural(ps.length, 'página extraída', 'páginas extraídas')}`, zip: `${base(d)}-paginas.zip` }; },
};
export const eliminar: Taller<OSel> = {
  ini: () => ({ sel: new Set(), sueltas: false }), Mesa: (p) => <Elegir {...p} quitar />, falta: ([d], op) => (!op.sel.size ? 'Toca las páginas que quieras quitar.' : op.sel.size >= d.paginas.value && 'Tiene que quedar al menos una página.'), etiqueta: (_, op) => (op.sel.size ? `Quitar ${plural(op.sel.size, 'página')}` : 'Eliminar'),
  async hace([d], op, { avance }) { const f = new Set(elegidas(d, op)), ps = Array.from({ length: d.paginas.value }, (_, i) => i + 1).filter((p) => !f.has(p)), r = await motor(avance).partir(await bytes(d.datos), [ps]); return { archivos: [pdfDeBytes(`${base(d)}-sin-paginas.pdf`, r[0])], titulo: `${ps.length === 1 ? 'Queda' : 'Quedan'} ${plural(ps.length, 'página')}`, nota: `Se han quitado: ${escribirPaginas([...f])}.` }; },
};

// ───────── Rotar
interface ORot { g: Record<string, number>; solo: 'todas' | 'v' | 'h' }
const med = new WeakMap<Blob, Promise<{ ancho: number; alto: number; giro: number }[]>>(); const medidas = (d: Doc) => { let p = med.get(d.datos); if (!p) med.set(d.datos, (p = bytes(d.datos).then((b) => motor().medidas(b)))); return p; };
/** Giro que deja el texto derecho, mirando hacia dónde corre en cada página. */
export async function endereza(d: Doc): Promise<(number | null)[]> { const pdf = await pdfDe(d), out: (number | null)[] = []; for (let i = 1; i <= pdf.numPages; i++) { const p = await pdf.getPage(i), v = p.getViewport({ scale: 1 }), c = await p.getTextContent(), s = [0, 0, 0, 0]; for (const t of c.items as any[]) { const q = t.str?.trim().length ?? 0; if (!q) continue; const [a, b] = [t.transform[0] * v.transform[0] + t.transform[1] * v.transform[2], t.transform[0] * v.transform[1] + t.transform[1] * v.transform[3]]; s[((Math.round((Math.atan2(b, a) * 180) / Math.PI / 90) % 4) + 4) % 4] += q; } const m = Math.max(...s); out.push(m < 8 ? null : (360 - s.indexOf(m) * 90) % 360); p.cleanup(); } return out; }
export const rotar: Taller<ORot> = {
  ini: () => ({ g: {}, solo: 'todas' }), falta: (_, op) => !Object.values(op.g).some((x) => x % 360) && 'Gira alguna página: tócala o usa los botones de girar todo.',
  Mesa: ({ docs, op, pon, h, anade, cambia }) => { const gira = (id: string) => pon({ g: { ...op.g, [id]: (op.g[id] ?? 0) + 90 } }); return <><div class="utiles"><span class="cuenta">Toca una página para girarla</span></div>{docs.map((d) => <section key={d.id} class="grupo-doc">{docs.length > 1 && <h2><span>{d.nombre}</span><button class="redondo chico" aria-label={`Quitar ${d.nombre}`} onClick={() => cambia(docs.filter((x) => x !== d))}><Icono n="x" t={19} /></button></h2>}<Rejilla hs={hojitas([d]).map((x) => ({ ...x, giro: op.g[x.id] ?? 0 }))} toca={(x) => gira(x.id)} rotulo={(x) => x.pag} clase={(x) => (x.giro % 360 ? 'si' : '')} decir={(x) => `Girar la página ${x.pag}`} /></section>)}<Anadir2 h={h} anade={anade} /></>; },
  Panel: ({ docs, op, pon }) => {
    const [ocupado, o] = useState(false); const todas = async (g: number) => { const n = { ...op.g }; for (const d of docs) { const ms = op.solo === 'todas' ? null : await medidas(d); for (let i = 1; i <= d.paginas.value; i++) { const m = ms?.[i - 1]; /* según venía en el archivo: si contara el giro, el segundo toque ya no la encontraría */ if (m && (op.solo === 'h') !== m.ancho > m.alto) continue; n[`${d.id}-${i}`] = (n[`${d.id}-${i}`] ?? 0) + g; } } pon({ g: n }); };
    const solo = async () => { o(true); try { const n = { ...op.g }; let k = 0, sin = 0; for (const d of docs) (await endereza(d)).forEach((g, i) => { if (g === null) sin++; else { const a = n[`${d.id}-${i + 1}`] ?? 0; if (((a % 360) + 360) % 360 !== g) k++; n[`${d.id}-${i + 1}`] = a + ((((g - a) % 360) + 540) % 360) - 180; } }); pon({ g: n }); avisar(k ? `${plural(k, 'página enderezada', 'páginas enderezadas')}.${sin ? ` ${plural(sin, 'página no tiene', 'páginas no tienen')} texto y se ${sin > 1 ? 'quedan' : 'queda'} igual.` : ''}` : sin && !k ? 'No hay texto que indique hacia dónde mira la página.' : 'Todas las páginas ya estaban derechas.'); } finally { o(false); } };
    return <><Grupo rotulo="Girar de golpe"><Tiras rotulo="Qué páginas" valor={op.solo} pon={(v) => pon({ solo: v })} ops={[['todas', 'Todas'], ['v', 'Verticales'], ['h', 'Apaisadas']]} /><div class="tres"><button class="boton" onClick={() => todas(-90)}><Icono n="girai" />Izquierda</button><button class="boton" onClick={() => todas(180)}>180°</button><button class="boton" onClick={() => todas(90)}><Icono n="girad" />Derecha</button></div></Grupo><Grupo rotulo="Sin pensarlo" ayuda="Mira hacia dónde corre el texto de cada página y la coloca derecha."><button class="boton ancho-todo" disabled={ocupado} onClick={solo}><Icono n={ocupado ? 'girad' : 'chispa'} clase={ocupado ? 'girando' : ''} />Enderezar solo</button></Grupo>{Object.values(op.g).some((x) => x % 360) && <Grupo><button class="boton plano" onClick={() => pon({ g: {} })}><Icono n="deshacer" t={19} />Volver al original</button></Grupo>}</>;
  },
  async hace(docs, op, { avance }) { const as = []; let k = 0; for (const [i, d] of docs.entries()) { avance(i / docs.length, d.nombre); const g = Array.from({ length: d.paginas.value }, (_, j) => op.g[`${d.id}-${j + 1}`] ?? 0); k += g.filter((x) => x % 360).length; as.push(pdfDeBytes(`${base(d)}-girado.pdf`, await motor().rotar(await bytes(d.datos), g))); } return { archivos: as, titulo: `${plural(k, 'página girada', 'páginas giradas')}`, zip: 'pdf-girados.zip' }; },
};
const Anadir2 = ({ h, anade }: Pick<Props, 'h' | 'anade'>) => <BotonArchivo acepta={h.acepta} varios alElegir={(f) => { const x = criba(f, h.acepta, true); if (x.length) anade(x); }} clase="anadir-paginas"><Icono n="mas" /><span>Añadir otro PDF</span></BotonArchivo>;
void Nota;
