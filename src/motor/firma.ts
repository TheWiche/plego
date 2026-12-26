// Firma digital PAdES (B-B) en el dispositivo: el certificado nunca sale del navegador.
import forge from 'node-forge';
import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNumber, PDFRef, PDFString, rgb } from '@cantoo/pdf-lib';
import { N, aplica, fuente, legible, visual } from './base';
import { Aviso } from '../nucleo/util';
import type { Caja } from './pdfium';
import { LOCAL } from '../nucleo/idioma';

const { asn1, pki, util, pkcs12, md } = forge;
type A1 = forge.asn1.Asn1;
const T = asn1.Type, C = asn1.Class;
const sec = (v: A1[]) => asn1.create(C.UNIVERSAL, T.SEQUENCE, true, v), set = (v: A1[]) => asn1.create(C.UNIVERSAL, T.SET, true, v), oid = (o: string) => asn1.create(C.UNIVERSAL, T.OID, false, asn1.oidToDer(o).getBytes()), oct = (b: string) => asn1.create(C.UNIVERSAL, T.OCTETSTRING, false, b), nulo = () => asn1.create(C.UNIVERSAL, T.NULL, false, ''), ent = (n: number) => asn1.create(C.UNIVERSAL, T.INTEGER, false, asn1.integerToDer(n).getBytes());
const aBin = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return s; };
const aBytes = (s: string) => { const o = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return o; };

export interface Identidad { certs: string[]; clave: CryptoKey; alg: 'RSA' | 'EC'; hash: string; nombre: string; emisor: string; hasta: string; caducado: boolean }

/** Abre un .p12/.pfx y prepara su clave privada para firmar. */
export async function abrirCertificado(p12: Uint8Array, clave: string): Promise<Identidad> {
  let p: forge.pkcs12.Pkcs12Pfx; try { p = pkcs12.pkcs12FromAsn1(asn1.fromDer(aBin(p12)), false, clave); } catch (e: any) { throw new Aviso(/password|MAC/i.test(String(e?.message)) ? 'La contraseña del certificado no es correcta.' : 'Este archivo no parece un certificado .p12 o .pfx válido.'); }
  const bolsas = p.safeContents.flatMap((s) => s.safeBags), llaves = bolsas.filter((x) => x.type === pki.oids.pkcs8ShroudedKeyBag || x.type === pki.oids.keyBag), cs = bolsas.filter((x) => x.type === pki.oids.certBag);
  if (!llaves.length || !cs.length) throw new Aviso('El certificado no incluye clave privada.');
  const ll = llaves[0]; let pk8: A1, alg: 'RSA' | 'EC' = 'RSA', curva = '';
  if (ll.key) pk8 = pki.wrapRsaPrivateKey(pki.privateKeyToAsn1(ll.key)); else if (ll.asn1) { pk8 = ll.asn1; alg = 'EC'; const a = (pk8.value as A1[])[1].value as A1[]; curva = asn1.derToOid(util.createBuffer(a[1].value as string)); } else throw new Aviso('No se puede leer la clave privada del certificado.');
  const id = (b: forge.pkcs12.Bag) => (b.attributes?.localKeyId as string[] | undefined)?.[0];
  const derDe = (b: forge.pkcs12.Bag) => asn1.toDer(b.cert ? pki.certificateToAsn1(b.cert) : b.asn1!).getBytes();
  const mio = cs.find((c) => id(c) && id(c) === id(ll)) ?? cs[0], certs = [derDe(mio), ...cs.filter((c) => c !== mio).map(derDe)];
  const nc = ({ '1.2.840.10045.3.1.7': 'P-256', '1.3.132.0.34': 'P-384', '1.3.132.0.35': 'P-521' } as Record<string, string>)[curva]; if (alg === 'EC' && !nc) throw new Aviso('Este tipo de clave todavía no se puede usar para firmar.');
  const der = aBytes(asn1.toDer(pk8).getBytes()), k = await crypto.subtle.importKey('pkcs8', der, alg === 'RSA' ? { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' } : { name: 'ECDSA', namedCurve: nc }, false, ['sign']);
  return { certs, clave: k, alg, hash: 'SHA-256', ...datosCert(certs[0]) };
}
function datosCert(der: string) {
  // tbsCertificate: [0]versión, serie, algoritmo, emisor, validez, sujeto…
  const tbs = (asn1.fromDer(der).value as A1[])[0].value as A1[], o = tbs[0].tagClass === C.CONTEXT_SPECIFIC ? 1 : 0;
  const cn = (n: A1) => { let r = '', org = ''; for (const s of n.value as A1[]) for (const a of s.value as A1[]) { const [k, v] = a.value as A1[], x = asn1.derToOid(util.createBuffer(k.value as string)); let t = v.value as string; if (v.type === T.UTF8) try { t = util.decodeUtf8(t); } catch { /* tal cual */ } if (x === '2.5.4.3') r = t; if (x === '2.5.4.10') org = t; } return r || org; };
  const f = ((tbs[o + 3].value as A1[])[1]), h = f.type === T.UTCTIME ? asn1.utcTimeToDate(f.value as string) : asn1.generalizedTimeToDate(f.value as string);
  return { nombre: cn(tbs[o + 4]), emisor: cn(tbs[o + 2]), hasta: h.toISOString(), caducado: h.getTime() < Date.now(), };
}
/** Identidad propia para sellar el documento cuando no hay certificado. */
export async function crearIdentidad(nombre: string): Promise<Identidad> {
  const par = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const spki = aBin(new Uint8Array(await crypto.subtle.exportKey('spki', par.publicKey))), pub = asn1.fromDer(spki), ahora = Date.now();
  const rdn = sec([set([sec([oid('2.5.4.3'), asn1.create(C.UNIVERSAL, T.UTF8, false, util.encodeUtf8(nombre))])]), set([sec([oid('2.5.4.10'), asn1.create(C.UNIVERSAL, T.UTF8, false, 'Sello de integridad Plego')])])]);
  const alg = () => sec([oid('1.2.840.113549.1.1.11'), nulo()]), utc = (t: number) => asn1.create(C.UNIVERSAL, T.UTCTIME, false, asn1.dateToUtcTime(new Date(t)));
  const serie = aBin(crypto.getRandomValues(new Uint8Array(15))); const tbs = sec([asn1.create(C.CONTEXT_SPECIFIC, 0, true, [ent(2)]), asn1.create(C.UNIVERSAL, T.INTEGER, false, '\x01' + serie), alg(), rdn, sec([utc(ahora - 6e4), utc(ahora + 5 * 365 * 864e5)]), rdn, pub]);
  const firma = aBin(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', par.privateKey, aBytes(asn1.toDer(tbs).getBytes())))), cert = asn1.toDer(sec([tbs, alg(), asn1.create(C.UNIVERSAL, T.BITSTRING, false, '\x00' + firma)])).getBytes();
  return { certs: [cert], clave: par.privateKey, alg: 'RSA', hash: 'SHA-256', nombre, emisor: 'Plego', hasta: new Date(ahora + 5 * 365 * 864e5).toISOString(), caducado: false };
}
async function cms(datos: Uint8Array, id: Identidad): Promise<string> {
  const h = aBin(new Uint8Array(await crypto.subtle.digest('SHA-256', datos as BufferSource))), certA = asn1.fromDer(id.certs[0]), tbs = (certA.value as A1[])[0].value as A1[], o = tbs[0].tagClass === C.CONTEXT_SPECIFIC ? 1 : 0;
  const hc = md.sha256.create().update(id.certs[0]).digest().getBytes(), attr = (t: string, v: A1) => sec([oid(t), set([v])]);
  // DER exige que los atributos de un SET vayan ordenados por su codificación
  const at = [attr('1.2.840.113549.1.9.3', oid('1.2.840.113549.1.7.1')), attr('1.2.840.113549.1.9.4', oct(h)), attr('1.2.840.113549.1.9.16.2.47', sec([sec([sec([oct(hc)])])]))].map((x) => ({ x, d: asn1.toDer(x).getBytes() })).sort((a, b) => a.d.length - b.d.length || (a.d < b.d ? -1 : 1)).map((x) => x.x);
  const porFirmar = aBytes(asn1.toDer(set(at)).getBytes()); let f: string, algF: A1;
  if (id.alg === 'RSA') { f = aBin(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', id.clave, porFirmar))); algF = sec([oid('1.2.840.113549.1.1.1'), nulo()]); }
  else { const r = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, id.clave, porFirmar)), m = r.length / 2, e = (b: Uint8Array) => { let i = 0; while (i < b.length - 1 && !b[i]) i++; const s = aBin(b.subarray(i)); return asn1.create(C.UNIVERSAL, T.INTEGER, false, (s.charCodeAt(0) & 128 ? '\0' : '') + s); }; f = asn1.toDer(sec([e(r.subarray(0, m)), e(r.subarray(m))])).getBytes(); algF = sec([oid('1.2.840.10045.4.3.2')]); }
  const sha = () => sec([oid('2.16.840.1.101.3.4.2.1'), nulo()]);
  const firmante = sec([ent(1), sec([tbs[o + 2], tbs[o]]), sha(), asn1.create(C.CONTEXT_SPECIFIC, 0, true, at), algF, oct(f)]);
  return asn1.toDer(sec([oid('1.2.840.113549.1.7.2'), asn1.create(C.CONTEXT_SPECIFIC, 0, true, [sec([ent(1), set([sha()]), sec([oid('1.2.840.113549.1.7.1')]), asn1.create(C.CONTEXT_SPECIFIC, 0, true, id.certs.map((c) => asn1.fromDer(c))), set([firmante])])])])).getBytes();
}
const fechaPdf = (d: Date) => { const p = (n: number) => String(n).padStart(2, '0'), z = -d.getTimezoneOffset(), a = Math.abs(z); return `D:${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}${z < 0 ? '-' : '+'}${p(Math.floor(a / 60))}'${p(a % 60)}'`; };

export interface OpFirma { motivo?: string; lugar?: string; cuadro?: Caja & { pag: number } }
/** Añade la firma como actualización incremental: las firmas previas siguen siendo válidas. */
export async function firmarDigital(b: Uint8Array, id: Identidad, op: OpFirma): Promise<Uint8Array> {
  const d = await PDFDocument.load(b, { updateMetadata: false, ignoreEncryption: true, forIncrementalUpdate: true } as any), c = d.context, ps = d.getPages(), foto = d.takeSnapshot(), ahora = new Date();
  const p = ps[(op.cuadro?.pag ?? 1) - 1], HUECO = 16384;
  let rect = [0, 0, 0, 0], ap: PDFRef | null = null;
  if (op.cuadro) {
    const v = visual(p), k = op.cuadro, a = aplica(v.aUsuario, k.x, v.alto - k.y - k.h), z = aplica(v.aUsuario, k.x + k.w, v.alto - k.y); rect = [Math.min(a[0], z[0]), Math.min(a[1], z[1]), Math.max(a[0], z[0]), Math.max(a[1], z[1])];
    ap = await apariencia(d, id, op, k.w, k.h, v.giro, ahora);
  }
  const sig = c.obj({ Type: 'Sig', Filter: 'Adobe.PPKLite', SubFilter: 'ETSI.CAdES.detached' }) as PDFDict;
  const M = 9999999999; sig.set(N('ByteRange'), c.obj([0, M, M, M])); sig.set(N('Contents'), PDFHexString.of('0'.repeat(HUECO * 2))); sig.set(N('M'), PDFString.of(fechaPdf(ahora))); sig.set(N('Name'), PDFHexString.fromText(id.nombre));
  if (op.motivo) sig.set(N('Reason'), PDFHexString.fromText(op.motivo)); if (op.lugar) sig.set(N('Location'), PDFHexString.fromText(op.lugar));
  const sigRef = c.register(sig), w = c.obj({ Type: 'Annot', Subtype: 'Widget', FT: 'Sig', F: 132 }) as PDFDict; w.set(N('Rect'), c.obj(rect)); w.set(N('V'), sigRef); w.set(N('T'), PDFString.of('Firma ' + Date.now().toString(36))); w.set(N('P'), p.ref); if (ap) w.set(N('AP'), c.obj({ N: ap })); const wRef = c.register(w);
  const an = p.node.get(N('Annots')), lista = c.lookup(an); if (lista instanceof PDFArray) { lista.push(wRef); if (an instanceof PDFRef) foto.markRefForSave(an); } else p.node.set(N('Annots'), c.obj([wRef])); foto.markRefForSave(p.ref);
  const af = d.catalog.get(N('AcroForm')); let form = c.lookup(af) as PDFDict | undefined; if (!(form instanceof PDFDict)) { form = c.obj({ Fields: [] }) as PDFDict; d.catalog.set(N('AcroForm'), form); }
  const fr = form.get(N('Fields')), fl = c.lookup(fr); if (fl instanceof PDFArray) { fl.push(wRef); if (fr instanceof PDFRef) foto.markRefForSave(fr); } else form.set(N('Fields'), c.obj([wRef]));
  form.set(N('SigFlags'), PDFNumber.of(3)); if (af instanceof PDFRef) foto.markRefForSave(af); foto.markRefForSave(c.trailerInfo.Root as PDFRef);
  await d.flush(); // los objetos nuevos se guardan solos; los existentes ya están marcados
  const inc = await d.saveIncremental(foto, { useObjectStreams: false } as any), t = new Uint8Array(b.length + inc.length); t.set(b); t.set(inc, b.length);
  const cola = aBin(inc), i0 = cola.indexOf('0'.repeat(HUECO * 2)); if (i0 < 0) throw new Error('No se pudo reservar el espacio de la firma'); const ini = b.length + i0 - 1, fin = ini + HUECO * 2 + 2;
  const br = `[ 0 ${ini} ${fin} ${t.length - fin} ]`, m = /\[\s*0\s+9999999999\s+9999999999\s+9999999999\s*\]/.exec(cola)!; t.set(aBytes(br.padEnd(m[0].length, ' ')), b.length + m.index);
  const firmado = new Uint8Array(t.length - (fin - ini)); firmado.set(t.subarray(0, ini)); firmado.set(t.subarray(fin), ini);
  const s = await cms(firmado, id); if (s.length > HUECO) throw new Error('La firma no cabe en el espacio reservado');
  const hx = util.bytesToHex(s).padEnd(HUECO * 2, '0'); t.set(aBytes(hx), ini + 1); return t;
}
async function apariencia(d: PDFDocument, id: Identidad, op: OpFirma, w: number, h: number, giro: number, ahora: Date): Promise<PDFRef> {
  const aux = await PDFDocument.create(), p = aux.addPage([w, h]), f = await fuente(aux, 'sans'), n = await fuente(aux, 'sans', true), az = rgb(0.047, 0.125, 0.392);
  p.drawRectangle({ x: 0.5, y: 0.5, width: w - 1, height: h - 1, borderColor: az, borderWidth: 0.8, color: rgb(1, 1, 1) }); p.drawSvgPath('M0 0H11L0 11Z', { x: 0.5, y: h - 0.5, color: rgb(0.992, 0.427, 0.259) });
  const ls: [string, boolean][] = [[id.nombre, true], ['Firmado digitalmente', false], [ahora.toLocaleString(LOCAL, { dateStyle: 'medium', timeStyle: 'short' }), false]]; if (op.motivo) ls.push(['Motivo: ' + op.motivo, false]); if (op.lugar) ls.push(['Lugar: ' + op.lugar, false]);
  const lh = Math.min(13, (h - 12) / ls.length), t0 = lh * 0.78; ls.forEach(([t, b], i) => { const fu = b ? n : f, x = legible(fu, t); let s = t0 * (b ? 1.08 : 1); while (s > 3 && fu.widthOfTextAtSize(x, s) > w - 24) s -= 0.25; p.drawText(x, { x: 14, y: h - 7 - lh * (i + 0.72), size: s, font: fu, color: az }); });
  const [e] = await d.embedPdf(await aux.save({ useObjectStreams: false }), [0]); await e.embed(); const x = d.context.lookup(e.ref) as any; if (giro) { const g = (giro * Math.PI) / 180, c = Math.round(Math.cos(g)), s = Math.round(Math.sin(g)); x.dict.set(N('Matrix'), d.context.obj([c, s, -s, c, giro === 90 ? h : giro === 180 ? w : 0, giro === 180 ? h : giro === 270 ? w : 0])); } return e.ref;
}
export { PDFName };
