// Mira un documento y propone lo que le vendría bien, con el motivo.
import { abrir, bytes, pdfDe, type Doc } from './documento';
import { motor } from '../motor/cliente';
import { peso, plural } from './util';

export interface Consejo { id: string; por: string }
export interface Ficha { doc: Doc; datos: string[]; consejos: Consejo[] }

export async function mira(f: File): Promise<Ficha> {
  const doc = await abrir(f, f.name, { conBloqueo: true }), c: Consejo[] = [], datos = [peso(doc.peso)];
  if (doc.tipo === 'imagen') return { doc, datos, consejos: [{ id: 'jpg-a-pdf', por: 'Pásala a PDF con el tamaño de página que quieras' }, { id: 'escanear', por: 'Endereza y limpia si es la foto de un papel' }, { id: 'ocr', por: 'Copia el texto que aparece en ella' }] };
  if (doc.tipo === 'word') return { doc, datos, consejos: [{ id: 'word-a-pdf', por: 'Para enviarlo sin que se mueva nada' }, { id: 'resumir', por: 'Saca lo importante en un minuto' }] };
  if (doc.tipo === 'excel') return { doc, datos, consejos: [{ id: 'excel-a-pdf', por: 'Para imprimirlo o enviarlo con las columnas en su sitio' }] };
  if (doc.tipo === 'powerpoint') return { doc, datos, consejos: [{ id: 'powerpoint-a-pdf', por: 'Una página por diapositiva' }] };
  if (doc.tipo === 'html') return { doc, datos, consejos: [{ id: 'html-a-pdf', por: 'Guárdalo como PDF con sus enlaces' }] };
  if (doc.bloqueado) return { doc, datos: [...datos, 'con contraseña'], consejos: [{ id: 'desbloquear', por: 'Pide contraseña para abrirse' }] };
  const n = doc.paginas.value; datos.unshift(plural(n, 'página')); if (doc.cifrado) { datos.push('con límites'); c.push({ id: 'desbloquear', por: 'Tiene límites para imprimir o copiar' }); }
  const pdf = await pdfDe(doc), b = await bytes(doc.datos); const [letras, campos, medidas] = await Promise.all([motor().cuentaTexto(b, 40).catch(() => [] as number[]), pdf.getFieldObjects().catch(() => null), motor().medidas(b).catch(() => [])]);
  const nc = campos ? Object.values(campos).flat().filter((x: any) => x.type && x.type !== 'button').length : 0; if (nc) { datos.push(plural(nc, 'campo')); c.push({ id: 'formularios', por: `Tiene ${plural(nc, 'campo')} para rellenar` }); }
  const sin = letras.filter((x) => x < 12).length; if (letras.length && sin > letras.length * 0.6) { datos.push('parece un escaneo'); c.push({ id: 'ocr', por: 'Es un escaneo: conviértelo en texto que se pueda buscar' }); }
  const porPag = doc.peso / Math.max(1, n); if (doc.peso > 4e6 || (doc.peso > 1.2e6 && porPag > 3e5)) c.push({ id: 'comprimir', por: `Pesa ${peso(doc.peso)}: puede quedarse en bastante menos` });
  const ap = medidas.filter((m) => m.ancho > m.alto * 1.05).length; if (ap && ap < medidas.length && medidas.length > 1) c.push({ id: 'rotar', por: `Mezcla ${plural(ap, 'página apaisada', 'páginas apaisadas')} con otras verticales` });
  if (n >= 30) c.push({ id: 'dividir', por: `Son ${n} páginas: llévate solo la parte que usas` }, { id: 'resumir', por: 'Es largo: empieza por un resumen' });
  const mas: Consejo[] = [{ id: 'editar', por: 'Escribe, corrige o resalta encima' }, { id: 'firmar', por: 'Pon tu firma o pídesela a alguien' }, { id: 'pdf-a-word', por: 'Edítalo como un documento normal' }, { id: 'proteger', por: 'Ponle contraseña antes de enviarlo' }, { id: 'ordenar', por: 'Mueve, gira o quita páginas' }];
  for (const m of mas) if (c.length < 5 && !c.some((x) => x.id === m.id)) c.push(m); return { doc, datos, consejos: c.slice(0, 6) };
}
