// HTML a imagen: la página se compone a la anchura elegida y se guarda entera, en píxeles o en vectores.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Contexto, Props, Salida, Taller } from '../tipos';
import type { Doc } from '../../nucleo/documento';
import type { Impresion } from '../../motor/imprenta/tipos';
import { recurso } from '../../nucleo/servidor';
import { Aviso, Cancelado, sinExt } from '../../nucleo/util';
import { guardaPixeles, rinde } from '../../imagen/foto';
import { motor } from '../../motor/cliente';
import { dibuja, preparaDibujo } from '../../motor/imprenta/dibujo';
import { Visor, type Fuente } from '../../ui/Visor';
import { Grupo, Interruptor, Lista, Tiras } from '../../ui/piezas';
import { Icono } from '../../ui/Icono';
import { inicioWeb, origen } from '../direccion';
interface O { ancho: number; todo: boolean; limpia: boolean; f: 'jpg' | 'png' | 'webp' | 'svg'; k: 1 | 2 }
interface Leida { I: Impresion; fotos: (ImageBitmap | null)[] }
const leidas = new WeakMap<Blob, Map<string, Promise<Leida>>>();
async function lee(d: Doc, op: O, avance?: Contexto['avance'], senal?: AbortSignal): Promise<Leida> {
  const [{ webAImpresion }, { leeHtml }] = await Promise.all([import('../../motor/imprenta/web'), import('../../motor/imprenta/mhtml')]), url = origen.get(d.datos), { html, url: u2, cambia, suelta } = await leeHtml(d.datos);
  try { const I = await webAImpresion(html, { ancho: op.ancho, papel: null, margen: 0, limpia: op.limpia, url: url ?? u2, cambia: url ? recurso : cambia, infinita: true }, avance, senal); return { I, fotos: await preparaDibujo(I) }; } finally { suelta(); }
}
const leida = (d: Doc, op: O, avance?: Contexto['avance'], senal?: AbortSignal) => { let m = leidas.get(d.datos); if (!m) leidas.set(d.datos, (m = new Map())); const k = `${op.ancho}${op.limpia}`; let p = m.get(k); if (!p) { p = lee(d, op, avance, senal); if (m.size > 3) m.delete(m.keys().next().value!); m.set(k, p); p.catch(() => m!.delete(k)); } return p; };
const alto = (I: Impresion, op: O) => { const h = I.hojas[0]; return op.todo ? h.alto : Math.min(h.alto, Math.round(op.ancho * (op.ancho < 700 ? 2.05 : 0.5625))); };
function pinta(x: CanvasRenderingContext2D, l: Leida, H: number, y0 = 0, y1 = H) { const h = l.I.hojas[0]; x.save(); x.fillStyle = '#ffffff'; x.fillRect(0, 0, h.ancho, H); x.beginPath(); x.rect(0, 0, h.ancho, H); x.clip(); dibuja(x, h, l.fotos, y0, y1); x.restore(); }
function Mesa({ docs: [d], op }: Props<O>) {
  const [l, ponL] = useState<{ l: Leida; k: string } | null>(null), [mal, ponMal] = useState(''), k = `${op.ancho}${op.limpia}`, [fu, ponF] = useState<Fuente | null>(null), dir = origen.get(d.datos), vez = useRef(0);
  useEffect(() => { let vivo = true; ponMal(''); leida(d, op).then((x) => vivo && ponL({ l: x, k })).catch((e) => vivo && !(e instanceof Cancelado) && ponMal(e instanceof Aviso ? e.message : 'Esta página no se ha podido leer.')); return () => { vivo = false; }; }, [d, k]);
  useEffect(() => { if (!l) return; vez.current++; const w = l.l.I.hojas[0].ancho, H = alto(l.l.I, op); ponF({ n: 1, medida: async () => ({ w, h: H }), pinta: async (_, c, px) => { const n = Math.min(px, Math.floor(16000 / (H / w)), 4000); c.width = n; c.height = Math.max(1, Math.round((H * n) / w)); const x = c.getContext('2d')!; x.scale(n / w, n / w); pinta(x, l.l, H); return true; } }); }, [l, op.todo]);
  return <div class="mesa-visor">{dir && <div class="web-barra"><Icono n="mundo" t={18} /><span>{dir}</span></div>}{fu && l ? <div class={`vista-previa ${l.k !== k ? 'rehaciendo' : ''}`}><Visor key={vez.current} doc={d} fuente={fu} maximo={op.ancho < 500 ? 460 : op.ancho < 900 ? 720 : 1000} paginas={[1]} /></div> : <div class="sin-vista">{mal ? <p>{mal}</p> : <><Icono n="girad" t={34} clase="girando" /><p>Componiendo la página</p></>}</div>}</div>;
}
const Panel = ({ docs: [d], op, pon }: Props<O>) => { const [m, ponM] = useState(''); useEffect(() => { let vivo = true; leida(d, op).then((l) => vivo && ponM(`${Math.round(l.I.hojas[0].ancho) * (op.f === 'svg' ? 1 : op.k)} × ${Math.round(alto(l.I, op)) * (op.f === 'svg' ? 1 : op.k)} píxeles`)).catch(() => vivo && ponM('')); return () => { vivo = false; }; }, [d, op]);
  return <><Grupo rotulo="Ancho de pantalla" ayuda="La página se compone como si la abrieras ahí."><Lista valor={op.ancho} pon={(ancho) => pon({ ancho: +ancho })} ops={[[1920, 'Pantalla grande · 1920'], [1440, 'Portátil · 1440'], [1200, 'Ordenador · 1200'], [768, 'Tableta · 768'], [390, 'Móvil · 390'], [320, 'Móvil pequeño · 320']]} /></Grupo>
    <Grupo rotulo="Qué se guarda"><Tiras rotulo="Qué se guarda" valor={op.todo ? 't' : 'p'} pon={(v) => pon({ todo: v === 't' })} ops={[['t', 'La página entera'], ['p', 'Solo el principio']]} /></Grupo><Grupo rotulo="Formato" ayuda={op.f === 'svg' ? 'Vectores: se amplía sin perder nitidez y se puede retocar en programas de dibujo.' : m}><Tiras rotulo="Formato" valor={op.f} pon={(f) => pon({ f })} ops={[['jpg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP'], ['svg', 'SVG']]} /></Grupo>{op.f !== 'svg' && <Grupo rotulo="Nitidez"><Tiras rotulo="Nitidez" valor={op.k} pon={(k) => pon({ k })} ops={[[1, 'Normal'], [2, 'Doble']]} /></Grupo>}
    <Grupo><Interruptor on={op.limpia} pon={(limpia) => pon({ limpia })} t="Quitar lo que estorba" d="Avisos de cookies, ventanas y barras que se quedan pegadas." /></Grupo></>; };
export const web: Taller<O> = {
  fija: true, maximo: 1, Inicio: inicioWeb('i-html', true), ini: ([d]) => ({ ancho: 1200, todo: true, limpia: !!origen.get(d.datos), f: 'jpg', k: 1 }), Mesa, Panel, etiqueta: (_, op) => `Guardar en ${op.f === 'webp' ? 'WebP' : op.f.toUpperCase()}`,
  async hace([d], op, { avance, senal }): Promise<Salida> {
    const l = await leida(d, op, avance, senal), h = l.I.hojas[0], H = alto(l.I, op), nom = sinExt(d.nombre), dir = origen.get(d.datos), nota = dir ? `Guardada desde ${new URL(dir).hostname}.` : undefined; if (senal.aborted) throw new Cancelado(); if (op.f === 'svg') { avance(null, 'Escribiendo los vectores'); const s = await motor().impresionASvg({ ...l.I, hojas: [{ ...h, alto: H }] }); return { archivos: [{ nombre: `${nom}.svg`, datos: new Blob([s], { type: 'image/svg+xml' }) }], titulo: 'La página ya es un SVG', nota }; }
    // Las páginas larguísimas se parten: pocos programas abren imágenes de más de 30 000 píxeles
    const W = Math.round(h.ancho * op.k), T = Math.round(H * op.k), tope = Math.min(op.f === 'webp' ? 16000 : 30000, Math.floor(1.2e8 / W)), partes = Math.ceil(T / tope), as = []; for (let i = 0; i < partes; i++) { if (senal.aborted) throw new Cancelado(); avance(0.7 + (0.3 * i) / partes, 'Pintando la imagen'); const y = i * tope, a = Math.min(tope, T - y), c = rinde(W, a, (x) => { x.translate(0, -y); x.scale(op.k, op.k); pinta(x, l, H, 0, H); }); const r = await guardaPixeles(c, op.f, op.f === 'png' ? 100 : 90, senal); as.push({ nombre: `${nom}${partes > 1 ? `-${i + 1}` : ''}.${r.ext}`, datos: r.blob }); }
    return { archivos: as, zip: `${nom}.zip`, titulo: 'La página ya es una imagen', nota: partes > 1 ? `Era tan larga que va en ${partes} partes.` : (nota ?? `${W} × ${T} píxeles`) };
  },
};
