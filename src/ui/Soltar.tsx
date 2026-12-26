// La hoja en la que se sueltan archivos. También escucha toda la ventana y el portapapeles.
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { aceptaDe, tipoDe, NOMBRE_TIPO, type Tipo } from '../herramientas/catalogo';
import { esTactil } from '../nucleo/util';
import { avisar } from './piezas';
import { Icono } from './Icono';

/** Recorre también carpetas soltadas. */
async function ficherosDe(dt: DataTransfer): Promise<File[]> {
  const en = [...dt.items].map((i) => i.webkitGetAsEntry?.()).filter(Boolean) as FileSystemEntry[]; if (!en.some((e) => e.isDirectory)) return [...dt.files];
  const out: File[] = []; const ve = async (e: FileSystemEntry): Promise<void> => { if (e.isFile) { out.push(await new Promise<File>((r, n) => (e as FileSystemFileEntry).file(r, n))); return; } const l = (e as FileSystemDirectoryEntry).createReader(); for (;;) { const x = await new Promise<FileSystemEntry[]>((r, n) => l.readEntries(r, n)); if (!x.length) break; for (const q of x) await ve(q); } };
  for (const e of en) await ve(e); return out.filter((f) => !f.name.startsWith('.'));
}
export function criba(fs: File[], acepta: Tipo[], varios: boolean): File[] {
  const si = fs.filter((f) => { const t = tipoDe(f.name, f.type); return t ? acepta.includes(t) : acepta.includes('pdf') && !/\.[a-z0-9]+$/i.test(f.name); }), no = fs.length - si.length;
  if (no) avisar(si.length ? `${no === 1 ? 'Un archivo no vale' : `${no} archivos no valen`} para esta herramienta y se ${no === 1 ? 'ha' : 'han'} dejado fuera.` : `Aquí solo valen ${acepta.join() === 'video' ? 'vídeos' : (acepta[0] === 'imagen' ? '' : 'archivos ') + acepta.map((t) => NOMBRE_TIPO[t]).join(' o ')}.`, { mal: !si.length });
  if (!varios && si.length > 1) { avisar('Esta herramienta trabaja con un archivo cada vez: se usa el primero.'); return si.slice(0, 1); } return si;
}
/** Convierte toda la ventana en zona de soltado mientras esté montado. */
export function useVentana(alSoltar: (fs: File[]) => void, activo = true) {
  const [encima, pon] = useState(false), f = useRef(alSoltar); f.current = alSoltar;
  useEffect(() => {
    if (!activo) return; let n = 0; const con = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files');
    const en = (e: DragEvent) => { if (con(e)) { e.preventDefault(); n++; pon(true); } }, so = (e: DragEvent) => { if (con(e)) e.preventDefault(); }, sa = (e: DragEvent) => { if (con(e) && --n <= 0) { n = 0; pon(false); } };
    const su = async (e: DragEvent) => { if (!con(e)) return; e.preventDefault(); n = 0; pon(false); const fs = await ficherosDe(e.dataTransfer!); if (fs.length) f.current(fs); };
    const pe = (e: ClipboardEvent) => { if ((e.target as Element)?.closest?.('input,textarea,[contenteditable]')) return; const fs = [...(e.clipboardData?.files ?? [])]; if (fs.length) { e.preventDefault(); f.current(fs.map((x, i) => (x.name === 'image.png' ? new File([x], `captura${i ? i + 1 : ''}.png`, { type: x.type }) : x))); } };
    addEventListener('dragenter', en); addEventListener('dragover', so); addEventListener('dragleave', sa); addEventListener('drop', su); addEventListener('paste', pe);
    return () => { removeEventListener('dragenter', en); removeEventListener('dragover', so); removeEventListener('dragleave', sa); removeEventListener('drop', su); removeEventListener('paste', pe); };
  }, [activo]); return encima;
}
export function BotonArchivo({ acepta, varios, alElegir, children, clase = 'boton', captura }: { acepta: Tipo[]; varios?: boolean; alElegir: (fs: File[]) => void; children: ComponentChildren; clase?: string; captura?: boolean }) {
  return <label class={clase} style="cursor:pointer" onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.querySelector('input')!.click(); } }} tabIndex={0} {...({ role: 'button' } as any)}>{children}<input type="file" tabIndex={-1} class="ver" accept={captura ? 'image/*' : aceptaDe(acepta)} multiple={varios} {...(captura ? { capture: 'environment' as const } : {})} onChange={(e) => { const fs = [...(e.currentTarget.files ?? [])]; e.currentTarget.value = ''; if (fs.length) alElegir(fs); }} /></label>;
}
export function Soltar({ acepta, varios, alSoltar, titulo, extra, ejemplo, ocupado }: { acepta: Tipo[]; varios: boolean; alSoltar: (fs: File[]) => void; titulo?: string; extra?: ComponentChildren; ejemplo?: () => void; ocupado?: boolean }) {
  const pasa = (fs: File[]) => { const x = criba(fs, acepta, varios); if (x.length) alSoltar(x); }, encima = useVentana(pasa, !ocupado), que = acepta.length > 2 ? 'archivo' : acepta.map((t) => (t === 'imagen' ? 'imagen' : NOMBRE_TIPO[t])).join(' o '), tactil = esTactil(), fotos = acepta.length === 1 && acepta[0] === 'imagen', sonido = acepta.includes('audio'), pelis = acepta.length === 1 && acepta[0] === 'video', t = titulo ?? (varios && pelis ? 'Suelta aquí tus vídeos' : varios && sonido ? `Suelta aquí tus ${acepta[0] === 'video' ? 'vídeos' : 'audios'}` : varios ? `Suelta aquí tus ${acepta.length > 2 ? 'archivos' : acepta.map((x) => (x === 'imagen' ? 'imágenes' : NOMBRE_TIPO[x])).join(' o ')}` : `Suelta aquí tu ${que}`);
  return <div class={`soltar sombra ${encima ? 'encima' : ''}`}><div class="hoja">
    <div class="soltar-cuerpo"><h2>{tactil ? (varios ? `Elige tus ${fotos ? 'imágenes' : sonido ? 'audios' : pelis ? 'vídeos' : 'archivos'}` : `Elige tu ${que}`) : encima ? 'Suéltalo, lo tengo' : t}</h2>
      <BotonArchivo acepta={acepta} varios={varios} alElegir={pasa} clase="boton pri grande">{ocupado ? <><Icono n="girad" clase="girando" />Abriendo…</> : <><Icono n="carpeta" />Elegir {fotos ? (varios ? 'imágenes' : 'imagen') : pelis ? (varios ? 'vídeos' : 'vídeo') : varios ? 'archivos' : 'archivo'}</>}</BotonArchivo>
      {!tactil && <p class="ayuda">También puedes pegarlo con Ctrl + V</p>}{extra}
      {ejemplo && <button class="boton plano chico" onClick={ejemplo}><Icono n="chispa" t={18} />Probar con un ejemplo</button>}
      <p class="soltar-nota"><Icono n="escudo" t={18} /><span>El archivo se queda en tu dispositivo</span></p></div>
  </div></div>;
}
