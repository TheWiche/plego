// Traducir un PDF en el propio dispositivo y devolverlo con su misma maquetación.
import { useEffect, useState } from 'preact/hooks';
import type { Props, Taller } from './tipos';
import { bytes, type Doc } from '../nucleo/documento';
import { motor } from '../motor/cliente';
import { textoDe } from '../nucleo/palabras';
import { NOMBRE_IDIOMA, idiomaDe } from '../nucleo/idiomas';
import { falta, modelos, traduce } from '../nucleo/traductor';
import { muestraDe, recoloca } from '../nucleo/recolocar';
import { guardado } from '../nucleo/bandeja';
import { Aviso, plural } from '../nucleo/util';
import { Cartas, Grupo, Lista } from '../ui/piezas';
import { Icono } from '../ui/Icono';
import { base, pdfDeBytes } from './comun';
import { GrupoOcr, GrupoPaginas, analiza, iniLeer, type OLeer } from './lectura';
import { LENG, LOCAL, enFrase } from '../nucleo/idioma';
interface OTr extends OLeer { de: string; a: string; modo: 'solo' | 'enfrentado' | 'alternas'; visto: string | null }
const OCR: Record<string, string> = { spa: 'es', eng: 'en', cat: 'ca', glg: 'gl', eus: 'eu', por: 'pt', fra: 'fr', ita: 'it', deu: 'de', nld: 'nl', pol: 'pl', ron: 'ro', swe: 'sv', dan: 'da', nor: 'nb', fin: 'fi', ces: 'cs', slk: 'sk' }, RTL = new Set(['ar', 'he', 'fa', 'ur', 'ug']), propio = () => { const l = navigator.language; return /^zh/i.test(l) ? (/tw|hk|hant/i.test(l) ? 'zh-Hant' : 'zh-Hans') : NOMBRE_IDIOMA[l.slice(0, 2)] ? l.slice(0, 2) : LENG; }, /** Destino cuando el documento ya está en el elegido. */ otro = (v: string) => (v === LENG ? (LENG === 'en' ? 'es' : 'en') : LENG);
async function reconoce(d: Doc) { let t = ''; for (let p = 1; p <= Math.min(5, d.paginas.value) && t.length < 6000; p++) t += (await textoDe(d, p)).t + '\n'; const r = idiomaDe(t); return r.seguro > 0.1 ? r.id : null; }
const orden = (l: string[]) => { const f = ['es', 'en', 'pt', 'fr', 'it', 'de', 'ca', 'gl', 'eu']; return l.sort((a, b) => (f.indexOf(a) + 1 || 99) - (f.indexOf(b) + 1 || 99) || (NOMBRE_IDIOMA[a] ?? a).localeCompare(NOMBRE_IDIOMA[b] ?? b, LOCAL)); };
function Panel({ docs, op, pon }: Props<OTr>) {
  const d = docs[0], [ls, ponL] = useState<{ de: string[]; a: string[] } | null | 'mal'>(null), [mb, ponMb] = useState<number | null>(null), de = op.de || op.visto || '';
  useEffect(() => { modelos().then((l) => { const k = Object.keys(l), con = k.filter((x) => x.endsWith('>en')).map((x) => x.split('>')[0]).filter((x) => NOMBRE_IDIOMA[x]), sale = k.filter((x) => x.startsWith('en>')).map((x) => x.split('>')[1]).filter((x) => NOMBRE_IDIOMA[x]); ponL({ de: orden(['en', ...con]), a: orden(['en', ...sale]) }); }).catch(() => ponL('mal')); }, []);
  useEffect(() => { let vivo = true; if (op.visto === null) reconoce(d).then((v) => { if (!vivo) return; pon({ visto: v ?? '', ...(v && v === op.a ? { a: otro(v) } : {}) }); }).catch(() => vivo && pon({ visto: '' })); return () => { vivo = false; }; }, [d.datos]);
  useEffect(() => { let vivo = true; ponMb(null); if (de && op.a && de !== op.a) falta(de, op.a).then((n) => vivo && ponMb(n)).catch(() => {}); return () => { vivo = false; }; }, [de, op.a]); if (ls === 'mal') return <Grupo><p class="ayuda">Para la primera traducción hace falta conexión: Plego tiene que descargar el idioma. Conéctate y vuelve a abrir esta herramienta.</p></Grupo>;
  return <><Grupo><div style="display:grid;gap:14px"><Lista t="Está en" valor={op.de} pon={(v) => pon({ de: v })} ops={[['', op.visto ? `${NOMBRE_IDIOMA[op.visto]} (detectado)` : op.visto === null ? 'Reconociendo…' : 'Detectar al traducir'], ...(ls?.de ?? []).map((x) => [x, NOMBRE_IDIOMA[x] ?? x] as [string, string])]} /><Lista t="Traducir a" valor={op.a} pon={(v) => { guardado.pon('traducir', v); pon({ a: v }); }} ops={(ls?.a ?? [op.a]).map((x) => [x, NOMBRE_IDIOMA[x] ?? x] as [string, string])} /></div><p class="ayuda con-icono" style="margin-top:14px"><Icono n={mb === 0 ? 'bien' : 'bajar'} t={18} />{mb === 0 ? 'Este idioma ya está en tu dispositivo: funciona sin conexión.' : mb ? `La primera vez descarga ${Math.round(mb / 1e6)} MB. Después funciona sin conexión.` : 'La traducción se hace en tu dispositivo.'}</p></Grupo>
    <Grupo><Cartas rotulo="Qué quieres obtener" valor={op.modo} pon={(modo) => pon({ modo })} ops={[{ v: 'solo', t: 'Solo la traducción', d: 'El mismo documento en el otro idioma' }, { v: 'enfrentado', t: 'Bilingüe, lado a lado', d: 'Original a la izquierda y traducción a la derecha' }, { v: 'alternas', t: 'Bilingüe, página a página', d: 'Cada página seguida de su traducción' }]} /></Grupo><GrupoOcr docs={docs} op={op} pon={pon} /><GrupoPaginas docs={docs} op={op} pon={pon} /></>;
}
export const traducir: Taller<OTr> = {
  ini: () => { const g = guardado.lee('traducir', propio()); return { ...iniLeer(), de: '', a: g, modo: 'solo', visto: null }; }, Panel,
  falta: (_, op) => (op.a === (op.de || op.visto) && 'El documento ya está en ese idioma. Elige otro.') || (op.paginas && !op.paginas.length && 'Elige alguna página.'),
  async hace([d], op, { avance, senal }) {
    const { M, mudas } = await analiza(d, op, (f, t) => avance(f === null ? null : f * 0.25, t), senal), b = await bytes(d.datos), visto = op.de || (() => { const r = idiomaDe(muestraDe(M)); return r.seguro > 0.1 ? r.id : mudas.length ? OCR[op.idiomas[0]] ?? LENG : op.visto || LENG; })(), a = visto === op.a && op.visto === null ? otro(visto) : op.a; /* pulsó antes de reconocer el idioma: se elige destino igual que en el panel */ if (visto === a) throw new Aviso(`El documento ya está en ${enFrase(NOMBRE_IDIOMA[a])}. Elige otro idioma.`);
    if (mudas.length && !op.ocr && mudas.length === M.paginas.length) throw new Aviso('Las páginas son fotos. Activa «Reconocer el texto» para poder traducirlas.');
    const r = await recoloca(b, M, { idioma: a, rtl: RTL.has(a), fotos: new Set(op.ocr ? mudas : []), senal, avance: (f, t) => avance(f, t), cambia: (x) => traduce(x, visto, a, { html: true, senal, avance: (f, t) => avance(f === null ? null : 0.25 + 0.55 * f, t) }) }); if (!r.parrafos) throw new Aviso('No hay texto que traducir en estas páginas.');
    let s: Uint8Array = r.bytes, orig: Uint8Array = b; if (op.paginas) { const h = op.paginas.map((p) => ({ doc: 0, pag: p, giro: 0 })); s = await motor().componer([s], h); orig = await motor().componer([b], h); } if (op.modo === 'enfrentado') s = await motor().enfrenta(orig, s); else if (op.modo === 'alternas') { const n = op.paginas?.length ?? d.paginas.value; s = await motor().componer([orig, s], Array.from({ length: n * 2 }, (_, i) => ({ doc: i % 2, pag: (i >> 1) + 1, giro: 0 }))); }
    return { archivos: [pdfDeBytes(`${base(d)}-${a}.pdf`, s)], titulo: `Traducido al ${enFrase(NOMBRE_IDIOMA[a])}`, nota: r.apretados ? `${plural(r.apretados, 'texto no cabía', 'textos no cabían')} en su sitio y se ${r.apretados === 1 ? 'ha' : 'han'} escrito más ${r.apretados === 1 ? 'pequeño' : 'pequeños'}.` : 'Es una traducción automática: repásala antes de usarla en algo importante.', compara: op.modo === 'solo' ? [new Blob([orig as BlobPart], { type: 'application/pdf' }), new Blob([s as BlobPart], { type: 'application/pdf' })] : undefined };
  },
};
