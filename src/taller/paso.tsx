// Herramientas de un solo paso: comprimir, reparar, proteger, desbloquear y PDF/A.
import { useEffect, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { reparte, type Taller } from './tipos';
import { bytes, type Doc } from '../nucleo/documento';
import { cancelarMotor, motor } from '../motor/cliente';
import type { Informe } from '../motor/comprimir';
import type { NivelA } from '../motor/pdfa';
import { Aviso, Cancelado, esMovil, escribirPaginas, peso, plural } from '../nucleo/util';
import { Cartas, Clave, Contador, Grupo, Interruptor, Nota, Pliegue, avisar } from '../ui/piezas';
import { Icono } from '../ui/Icono';
import { Pila } from '../ui/Pila';
import { base, pdfDeBytes } from './comun';
import { frase, fuerza } from './frase';

export const Notas = ({ xs }: { xs: { nombre: string; notas: ComponentChildren[] }[] }) => <div class="notas">{xs.map((x) => <section key={x.nombre}>{xs.length > 1 && <h3>{x.nombre}</h3>}<ul>{x.notas.map((n, i) => <li key={i}><Icono n="bien" t={18} g={2.6} /><span>{n}</span></li>)}</ul></section>)}</div>;

// ───────── Comprimir
type Nivel = 'suave' | 'media' | 'fuerte';
const AJUSTES: Record<Nivel, { ppp: number; calidad: number; limpiar?: boolean }> = { suave: { ppp: 220, calidad: 0.86 }, media: { ppp: 150, calidad: 0.74, limpiar: true }, fuerte: { ppp: 96, calidad: 0.5, limpiar: true } };
interface OCom { modo: Nivel | 'peso'; mb: number; gris: boolean }
const hechos = new WeakMap<Blob, Map<string, Informe>>();
const guarda = (d: Doc, k: string) => hechos.get(d.datos)?.get(k);
async function aprieta(d: Doc, n: Nivel, gris: boolean, avance?: (f: number, t?: string) => void) { const k = n + gris, y = guarda(d, k); if (y) return y; const r = await motor(avance).comprimir(await bytes(d.datos), { ...AJUSTES[n], gris }); (hechos.get(d.datos) ?? hechos.set(d.datos, new Map()).get(d.datos)!).set(k, r); return r; }
let estimando = false;
export const comprimir: Taller<OCom> = {
  flujo: true, ini: (ds) => ({ modo: 'media', mb: Math.max(0.1, Math.min(2, Math.round((Math.max(...ds.map((d) => d.peso), 1e6) / 2e6) * 10) / 10)), gris: false }),
  etiqueta: (d) => (d.length > 1 ? `Comprimir ${d.length} archivos` : 'Comprimir'),
  Panel: ({ docs, op, pon }) => {
    const [est, ponE] = useState<Partial<Record<Nivel, number>>>({}), total = docs.reduce((a, d) => a + d.peso, 0), auto = docs.length > 0 && total < 14e6 && !esMovil();
    // Calcula por adelantado lo que pesaría con cada nivel
    useEffect(() => { ponE({}); if (!auto) return; let vivo = true; const t = setTimeout(async () => { estimando = true; try { for (const n of ['media', 'fuerte', 'suave'] as Nivel[]) { let s = 0; for (const d of docs) { if (!vivo) return; s += Math.min(d.peso, (await aprieta(d, n, op.gris)).bytes.length); } if (vivo) ponE((e) => ({ ...e, [n]: s })); } } catch { /* cancelado */ } finally { estimando = false; } }, 500); return () => { vivo = false; clearTimeout(t); }; }, [docs, op.gris]);
    const saca = (n: Nivel) => { const v = est[n]; return auto ? <span class="estima cifra">{v ? <><b>{peso(v)}</b><small>{v < total * 0.995 ? `−${Math.min(99, Math.round((1 - v / total) * 100))} %` : 'igual'}</small></> : <Icono n="girad" t={18} clase="girando" />}</span> : null; };
    return <><Grupo rotulo="Cuánto apretar"><Cartas rotulo="Cuánto apretar" valor={op.modo} pon={(modo) => pon({ modo })} ops={[{ v: 'suave', t: 'Suave', d: 'Para imprimir bien', extra: saca('suave') }, { v: 'media', t: 'Equilibrada', d: 'Para pantalla y correo', extra: saca('media') }, { v: 'fuerte', t: 'Fuerte', d: 'Lo más ligero posible', extra: saca('fuerte') }, { v: 'peso', t: 'Hasta un peso', d: 'Tú pones el límite' }]} /></Grupo>
      {op.modo === 'peso' && <Grupo ayuda="Plego prueba varias calidades y se queda con la mejor que cabe."><Contador t={docs.length > 1 ? 'Peso máximo de cada archivo' : 'Peso máximo'} v={op.mb} min={0.05} max={500} paso={op.mb >= 3 ? 1 : op.mb > 0.5 ? 0.5 : 0.1} sufijo="MB" pon={(v) => pon({ mb: Math.round(v * 100) / 100 })} /></Grupo>}
      <Grupo><Interruptor on={op.gris} pon={(gris) => pon({ gris })} t="Pasar a grises" d="Ahorra mucho en escaneos y ahorra tinta." /></Grupo></>;
  },
  async hace(docs, op, { avance, senal }) {
    if (estimando && !docs.every((d) => op.modo !== 'peso' && guarda(d, op.modo + op.gris))) { cancelarMotor(); estimando = false; }
    const as = [], notas: { nombre: string; notas: ComponentChildren[] }[] = []; let antes = 0, despues = 0, igual = 0;
    for (const [i, d] of docs.entries()) {
      if (senal.aborted) break; const av = reparte(avance, i, docs.length); av(0.02, 'Mirando las imágenes'); let b: Uint8Array, cabe = true;
      if (op.modo === 'peso') { const r = await motor(av).hastaPeso(await bytes(d.datos), op.mb * 1e6, op.gris); b = r.bytes; cabe = r.cabe; } else b = (await aprieta(d, op.modo, op.gris, av)).bytes;
      const peor = b.length >= d.peso * 0.995 && !op.gris; if (peor) { b = await bytes(d.datos); igual++; } antes += d.peso; despues += b.length; as.push(pdfDeBytes(`${base(d)}-comprimido.pdf`, b));
      if (!cabe && b.length > op.mb * 1e6) notas.push({ nombre: d.nombre, notas: [`Se queda en ${peso(b.length)}: ${peso(op.mb * 1e6)} no es posible sin que deje de leerse bien.`] });
    }
    const uno = docs.length === 1; return { archivos: as, antes: igual === docs.length ? undefined : antes, despues, zip: 'pdf-comprimidos.zip', titulo: igual === docs.length ? (uno ? 'Ya no se puede apretar más' : 'Ya estaban bien apretados') : despues < antes * 0.55 ? 'Mucho más ligero' : despues < antes * 0.85 ? 'Más ligero' : 'Un poco más ligero', nota: igual === docs.length ? 'El original ya estaba optimizado, así que te lo devolvemos intacto.' : notas.length ? <>{notas.map((n) => <p key={n.nombre}>{!uno && <b>{n.nombre}: </b>}{n.notas}</p>)}</> : undefined, compara: uno && igual === 0 ? [docs[0].datos, as[0].datos] : undefined };
  },
};

// ───────── Reparar
export const reparar: Taller<Record<string, never>> = {
  flujo: true, sinRevisar: true, ini: () => ({}), etiqueta: (d) => (d.length > 1 ? `Reparar ${d.length} archivos` : 'Reparar'),
  async hace(docs, _, { avance }) {
    const as = [], inf = [], mal: string[] = []; let ultimo: unknown;
    for (const [i, d] of docs.entries()) try { const r = await motor(reparte(avance, i, docs.length)).reparar(await bytes(d.datos)); as.push(pdfDeBytes(`${base(d)}-reparado.pdf`, r.bytes)); inf.push({ nombre: d.nombre, notas: [`${plural(r.paginas, 'página recuperada', 'páginas recuperadas')}`, ...r.notas] }); } catch (e) { ultimo = e; mal.push(d.nombre); }
    if (!as.length) throw ultimo; return { archivos: as, titulo: as.length > 1 ? 'Archivos rescatados' : 'Rescatado', informe: <Notas xs={inf} />, nota: mal.length ? `No se ha podido recuperar nada de ${mal.join(', ')}.` : undefined, zip: 'pdf-reparados.zip' };
  },
};

// ───────── Proteger
interface OPro { clave: string; propietario: string; imprimir: boolean; copiar: boolean; modificar: boolean; anotar: boolean }
export const copiaTexto = async (t: string, hecho = 'Copiado.') => { try { await navigator.clipboard.writeText(t); avisar(hecho); } catch { avisar('Tu navegador no ha dejado copiar.', { mal: true }); } };
export const proteger: Taller<OPro> = {
  flujo: true, panelAbierto: true, ini: () => ({ clave: '', propietario: '', imprimir: true, copiar: true, modificar: true, anotar: true }),
  falta: (_, op) => !op.clave && op.imprimir && op.copiar && op.modificar && op.anotar && 'Escribe una contraseña o pon algún límite.', etiqueta: (d) => (d.length > 1 ? `Proteger ${d.length} archivos` : 'Proteger'),
  Panel: ({ op, pon, lanza }) => { const f = fuerza(op.clave), [ve, ponVe] = useState(0); return <form onSubmit={(e) => { e.preventDefault(); lanza(); }}><Grupo><Clave t="Contraseña para abrirlo" valor={op.clave} pon={(clave) => pon({ clave })} muestra={ve} /><div class={`fuerza n${f.n}`} aria-live="polite"><i /><i /><i /><i /><span>{f.t || 'Cuanto más larga, mejor'}</span></div><div class="fila junta" style="margin-top:12px;flex-wrap:nowrap"><button type="button" class="boton crece" onClick={() => { pon({ clave: frase() }); ponVe(ve + 1); }}><Icono n="chispa" t={20} />{ve ? 'Otra frase' : 'Proponer una frase'}</button>{op.clave && <button type="button" class="boton" onClick={() => copiaTexto(op.clave, 'Contraseña copiada.')}><Icono n="copiar" t={20} />Copiar</button>}</div></Grupo>
    <Pliegue t="Limitar lo que se puede hacer" abierto={!(op.imprimir && op.copiar && op.modificar && op.anotar)}><div style="display:grid;gap:12px"><Interruptor on={op.imprimir} pon={(imprimir) => pon({ imprimir })} t="Se puede imprimir" /><Interruptor on={op.copiar} pon={(copiar) => pon({ copiar })} t="Se puede copiar texto e imágenes" /><Interruptor on={op.modificar} pon={(modificar) => pon(modificar ? { modificar, anotar: true } : { modificar })} t="Se puede modificar" /><Interruptor on={op.anotar} no={op.modificar} pon={(anotar) => pon({ anotar })} t="Se puede comentar y rellenar" /><Clave t="Contraseña de administración (opcional)" valor={op.propietario} pon={(propietario) => pon({ propietario })} ayuda="Quien la tenga podrá saltarse los límites." mal={op.propietario && op.propietario === op.clave ? 'Tiene que ser distinta de la de apertura.' : undefined} /></div></Pliegue><button hidden /></form>; },
  async hace(docs, op, { avance }) {
    if (op.propietario && op.propietario === op.clave) throw new Aviso('Las dos contraseñas tienen que ser distintas.'); const as = [];
    for (const [i, d] of docs.entries()) { reparte(avance, i, docs.length)(0.3, 'Cifrando'); as.push(pdfDeBytes(`${base(d)}-protegido.pdf`, await motor().proteger(await bytes(d.datos), op))); }
    return { archivos: as, titulo: op.clave ? 'Cerrado con llave' : 'Con límites puestos', zip: 'pdf-protegidos.zip', nota: op.clave ? <div class="fila junta">Guarda bien la contraseña: Plego no la conserva. <button class="boton chico" onClick={() => copiaTexto(op.clave, 'Contraseña copiada.')}><Icono n="copiar" t={18} />Copiarla</button></div> : 'Cualquiera puede abrirlo, pero con las limitaciones que has marcado.' };
  },
};

// ───────── Desbloquear
interface ODes { claves: Record<string, string>; mal: Record<string, boolean> }
export const desbloquear: Taller<ODes> = {
  conBloqueo: true, ini: () => ({ claves: {}, mal: {} }),
  falta: (docs, op) => { const f = docs.find((d) => d.bloqueado && !op.claves[d.id]); return f ? `Escribe la contraseña de «${f.nombre}».` : !docs.some((d) => d.cifrado) && (docs.length > 1 ? 'Estos PDF no tienen contraseña ni límites.' : 'Este PDF no tiene contraseña ni límites: ya está abierto.'); },
  Mesa: (p) => <Pila {...p} pie={(d) => (d.bloqueado ? <span class="pide"><input type="password" class="campo" autoComplete="off" placeholder="Contraseña" aria-label={`Contraseña de ${d.nombre}`} aria-invalid={p.op.mal[d.id] ? 'true' : undefined} aria-describedby={p.op.mal[d.id] ? `mal-${d.id}` : undefined} value={p.op.claves[d.id] ?? ''} onInput={(e) => p.pon({ claves: { ...p.op.claves, [d.id]: e.currentTarget.value }, mal: { ...p.op.mal, [d.id]: false } })} onKeyDown={(e) => { if (e.key === 'Enter') p.lanza(); }} ref={(e) => { if (e && p.docs[0] === d && !e.dataset.ya) { e.dataset.ya = '1'; if (!esMovil()) e.focus(); } }} />{p.op.mal[d.id] && <span class="error-campo" id={`mal-${d.id}`} role="alert">Esa contraseña no es la correcta. Prueba otra vez.</span>}</span> : d.cifrado ? 'Tiene límites puestos: se quitan sin contraseña' : 'Sin contraseña ni límites')} />,
  async hace(docs, op, { avance }) {
    const as = [], libres: string[] = []; let limites = 0;
    for (const [i, d] of docs.entries()) { reparte(avance, i, docs.length)(0.3, 'Abriendo'); if (!d.cifrado) { libres.push(d.nombre); continue; } let b: Uint8Array; if (d.bloqueado) { try { b = await motor().descifrar(await bytes(d.datos), op.claves[d.id]); } catch { op.mal[d.id] = true; throw new Cancelado(); /* se dice junto a su casilla */ } } else { b = await bytes(d.datos); if (!d.clave) limites++; } as.push(pdfDeBytes(`${base(d)}-abierto.pdf`, b)); }
    return { archivos: as, titulo: as.length > 1 ? 'Abiertos del todo' : 'Abierto del todo', zip: 'pdf-abiertos.zip', nota: libres.length ? `No tenían contraseña: ${libres.join(', ')}.` : limites === as.length ? 'Ya se puede imprimir, copiar y modificar.' : 'Ya no pide contraseña al abrirlo.' };
  },
};

// ───────── PDF/A
export const pdfa: Taller<{ nivel: NivelA }> = {
  flujo: true, ini: () => ({ nivel: '2B' }), etiqueta: (d) => (d.length > 1 ? `Convertir ${d.length} archivos` : 'Convertir a PDF/A'),
  Panel: ({ op, pon }) => <><Grupo rotulo="Nivel"><Cartas rotulo="Nivel de PDF/A" valor={op.nivel} pon={(nivel) => pon({ nivel })} ops={[{ v: '2B', t: 'PDF/A-2b', d: 'El más aceptado hoy. Elige este si no te indican otro.' }, { v: '1B', t: 'PDF/A-1b', d: 'El más antiguo y estricto. Sin transparencias.' }, { v: '2U', t: 'PDF/A-2u', d: 'Como el 2b, y todo el texto se puede buscar y copiar.' }, { v: '3B', t: 'PDF/A-3b', d: 'Permite llevar otros archivos dentro, como facturas en XML.' }]} /></Grupo></>,
  async hace(docs, op, { avance }) {
    const as = [], inf = []; for (const [i, d] of docs.entries()) { const r = await motor(reparte(avance, i, docs.length)).pdfa(await bytes(d.datos), op.nivel); as.push(pdfDeBytes(`${base(d)}-pdfa.pdf`, r.bytes)); inf.push({ nombre: d.nombre, notas: [...r.notas, ...(r.rasterizadas.length ? [`${r.rasterizadas.length === 1 ? 'La página' : 'Las páginas'} ${escribirPaginas(r.rasterizadas)} se ${r.rasterizadas.length === 1 ? 'ha' : 'han'} fijado como imagen con su texto debajo, porque algo dentro no cumplía la norma.`] : [])] }); }
    return { archivos: as, titulo: `Listo para archivar (PDF/A-${op.nivel[0]}${op.nivel[1].toLowerCase()})`, informe: <Notas xs={inf} />, zip: 'pdfa.zip' };
  },
};
void Nota;
