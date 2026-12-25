// Lectura, creación y relleno de campos de formulario.
import { PDFCheckBox, PDFDocument, PDFDropdown, PDFName, PDFOptionList, PDFRadioGroup, PDFSignature, PDFTextField, StandardFonts, degrees, rgb, type PDFField, type PDFFont } from '@cantoo/pdf-lib';
import { N, aplica, cargar, fuente, guardar, inversa, legible, visual } from './base';
import type { Caja } from './pdfium';

export type TipoCampo = 'texto' | 'casilla' | 'opcion' | 'lista' | 'multiple' | 'firma' | 'otro';
export interface Campo { nombre: string; tipo: TipoCampo; valor: string | boolean | string[]; opciones: string[]; soloLectura: boolean; obligatorio: boolean; varias: boolean; max?: number; /** cuerpo de la letra; 0 si se ajusta sola */ tam: number; /** nombre pensado para leerse */ rotulo: string; sitios: (Caja & { pag: number; opcion?: string })[] }
export interface CampoNuevo { nombre: string; tipo: Exclude<TipoCampo, 'otro' | 'firma'>; opciones: string[]; obligatorio: boolean; varias: boolean; tam: number; /** dibuja borde y fondo; sin él, el campo se apoya en lo que ya hay */ marco?: boolean; valor?: string | boolean; sitios: (Caja & { pag: number; opcion?: string })[] }

export async function leerCampos(b: Uint8Array): Promise<Campo[]> {
  const d = await cargar(b); if (!d.catalog.lookup(N('AcroForm'))) return []; const ps = d.getPages(), out: Campo[] = [];
  const donde = new Map<string, number>(); ps.forEach((p, i) => { const a = p.node.Annots(); if (a) for (let k = 0; k < a.size(); k++) donde.set(String(a.get(k)), i); });
  let campos: PDFField[] = []; try { campos = d.getForm().getFields(); } catch { return []; }
  for (const f of campos) {
    const ws = f.acroField.getWidgets(), refs = (() => { const k = (f.acroField as any).Kids?.(); return k ? k.asArray() : [f.ref]; })();
    const c: Campo = { nombre: f.getName(), tipo: 'otro', valor: '', opciones: [], soloLectura: f.isReadOnly(), obligatorio: f.isRequired(), varias: false, tam: 0, rotulo: '', sitios: [] };
    try { const tu = f.acroField.dict.lookup(N('TU')) as any; c.rotulo = tu?.decodeText?.() ?? ''; } catch { /* sin nombre alternativo */ } if (!c.rotulo) c.rotulo = c.nombre.split('.').at(-1)!.replace(/\[\d+\]/g, '').replace(/([a-zà-ÿ])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').trim() || c.nombre;
    try { const da = f.acroField.getDefaultAppearance() ?? ws[0]?.getDefaultAppearance() ?? ''; c.tam = +(/([\d.]+)\s+Tf/.exec(da)?.[1] ?? 0); } catch { /* tamaño automático */ }
    try {
      if (f instanceof PDFTextField) { c.tipo = 'texto'; c.valor = f.getText() ?? ''; c.varias = f.isMultiline(); c.max = f.getMaxLength(); }
      else if (f instanceof PDFCheckBox) { c.tipo = 'casilla'; c.valor = f.isChecked(); }
      else if (f instanceof PDFRadioGroup) { c.tipo = 'opcion'; c.opciones = f.getOptions(); c.valor = f.getSelected() ?? ''; }
      else if (f instanceof PDFDropdown) { c.tipo = 'lista'; c.opciones = f.getOptions(); c.valor = f.getSelected()[0] ?? ''; }
      else if (f instanceof PDFOptionList) { c.tipo = 'multiple'; c.opciones = f.getOptions(); c.valor = f.getSelected(); }
      else if (f instanceof PDFSignature) c.tipo = 'firma';
    } catch { /* campo mal formado */ }
    ws.forEach((w, i) => {
      const r = w.getRectangle(), pg = donde.get(String(refs[i])) ?? ps.findIndex((p) => p.ref === w.P()); if (pg < 0 || !ps[pg]) return;
      const v = visual(ps[pg]), m = inversa(v.aUsuario), a = aplica(m, r.x, r.y), z = aplica(m, r.x + r.width, r.y + r.height), x = Math.min(a[0], z[0]), y = Math.max(a[1], z[1]);
      c.sitios.push({ pag: pg + 1, x, y: v.alto - y, w: Math.abs(z[0] - a[0]), h: Math.abs(z[1] - a[1]), opcion: c.tipo === 'opcion' ? c.opciones[i] : undefined });
    });
    if (c.sitios.length) out.push(c);
  }
  return out;
}
const CP1252 = /^[\x20-\x7e\n\r\t\u00a0-\u00ff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]*$/;

export async function guardarFormulario(b: Uint8Array, valores: Record<string, string | boolean | string[]>, nuevos: CampoNuevo[], op: { fijar: boolean; quitar?: string[] }): Promise<Uint8Array> {
  const d = await cargar(b), form = d.getForm(), ps = d.getPages(), base = await d.embedFont(StandardFonts.Helvetica); let amplia: PDFFont | null = null;
  try { form.deleteXFA(); } catch { /* sin XFA */ }
  for (const q of op.quitar ?? []) try { form.removeField(form.getField(q)); } catch { /* ya no está */ }
  const usa = async (t: string) => (CP1252.test(t) ? base : (amplia ??= await fuente(d, 'sans')));
  const usados = new Set(form.getFields().map((f) => f.getName())), libre = (n: string) => { let x = n.replace(/\./g, ' ').trim() || 'campo', k = 2; const o = x; while (usados.has(x)) x = `${o} ${k++}`; usados.add(x); return x; };
  for (const c of nuevos) {
    const n = libre(c.nombre), estilo = { textColor: rgb(0.05, 0.08, 0.2), ...(c.marco ? { borderWidth: 0.75, borderColor: rgb(0.55, 0.6, 0.75), backgroundColor: rgb(0.96, 0.97, 1) } : { borderWidth: 0, borderColor: undefined, backgroundColor: undefined }) };
    const caja = (s: Caja & { pag: number }) => { const p = ps[s.pag - 1], v = visual(p), a = aplica(v.aUsuario, s.x, v.alto - s.y - s.h), z = aplica(v.aUsuario, s.x + s.w, v.alto - s.y); const x = Math.min(a[0], z[0]), y = Math.min(a[1], z[1]), W = Math.abs(z[0] - a[0]), H = Math.abs(z[1] - a[1]); const giro = v.giro; return { p, o: giro % 180 ? { x: giro === 90 ? x + W : x, y: giro === 270 ? y + H : y, width: s.w, height: s.h, rotate: degrees(giro) } : { x: giro === 180 ? x + W : x, y: giro === 180 ? y + H : y, width: W, height: H, rotate: degrees(giro) } }; };
    if (c.tipo === 'texto') { const f = form.createTextField(n); if (c.varias) f.enableMultiline(); if (c.obligatorio) f.enableRequired(); const q = caja(c.sitios[0]); f.addToPage(q.p, { ...q.o, ...estilo, font: base }); f.setFontSize(c.tam); if (typeof c.valor === 'string' && c.valor) valores[n] = c.valor; }
    else if (c.tipo === 'casilla') { const f = form.createCheckBox(n); if (c.obligatorio) f.enableRequired(); const q = caja(c.sitios[0]); f.addToPage(q.p, { ...q.o, ...estilo }); if (c.valor === true) f.check(); }
    else if (c.tipo === 'opcion') { const f = form.createRadioGroup(n); if (c.obligatorio) f.enableRequired(); c.sitios.forEach((s, i) => { const q = caja(s); f.addOptionToPage(s.opcion || c.opciones[i] || `Opción ${i + 1}`, q.p, { ...q.o, ...estilo }); }); if (typeof c.valor === 'string' && c.valor) try { f.select(c.valor); } catch { /* opción retirada */ } }
    else { const f = c.tipo === 'lista' ? form.createDropdown(n) : form.createOptionList(n); f.setOptions(c.opciones.length ? c.opciones : ['Opción 1']); if (c.obligatorio) f.enableRequired(); const q = caja(c.sitios[0]); f.addToPage(q.p, { ...q.o, ...estilo, font: base }); f.setFontSize(c.tam); if (typeof c.valor === 'string' && c.valor) valores[n] = c.valor; }
  }
  for (const [n, val] of Object.entries(valores)) {
    let f: PDFField; try { f = form.getField(n); } catch { continue; } const ro = f.isReadOnly(); if (ro) f.disableReadOnly();
    try {
      if (f instanceof PDFTextField) { let t = String(val ?? ''); const m = f.getMaxLength(); if (m !== undefined) t = t.slice(0, m); const fu = await usa(t); t = legible(fu, t); f.setText(t); f.updateAppearances(fu); }
      else if (f instanceof PDFCheckBox) { if (val) f.check(); else f.uncheck(); }
      else if (f instanceof PDFRadioGroup) { if (val) f.select(String(val)); else f.clear(); }
      else if (f instanceof PDFDropdown) { if (val) { const o = f.getOptions(); if (!o.includes(String(val))) f.enableEditing(); f.select(String(val)); } else f.clear(); f.updateAppearances(await usa(String(val ?? ''))); }
      else if (f instanceof PDFOptionList) { const l = ([] as string[]).concat(val as string[]).filter(Boolean); if (l.length) f.select(l); else f.clear(); f.updateAppearances(base); }
    } catch { /* un campo defectuoso no impide guardar el resto */ }
    if (ro) f.enableReadOnly();
  }
  if (op.fijar) { try { form.flatten({ updateFieldAppearances: false }); } catch { for (const f of form.getFields()) f.enableReadOnly(); } }
  return guardar(d, false);
}
export { PDFDocument, PDFName };
