// Lo que ve el móvil al leer el código: cámara y envío a la mesa.
import { useEffect, useRef, useState } from 'preact/hooks';
import { entra, type Sala } from '../nucleo/sala';
import { enlace } from '../nucleo/ruta';
import { plural } from '../nucleo/util';
import { BotonArchivo } from '../ui/Soltar';
import { Camara } from '../ui/Camara';
import { Icono } from '../ui/Icono';
import '../estilos/movil.css';
import '../estilos/escaner.css';
type E = 'va' | 'ya' | 'mal';
export default function Captura() {
  const [c] = useState(() => /^#([\w-]{20,40})\.([\w-]{20,60})$/.exec(location.hash)), [hay, ponHay] = useState(false), [mal, ponMal] = useState(''), [cam, ponCam] = useState(false), [xs, pon] = useState<{ id: number; u: string; e: E; f: File }[]>([]), s = useRef<Sala | null>(null), n = useRef(0);
  useEffect(() => { document.title = 'Cámara de Plego'; if (!c) return; s.current = entra(c[1], c[2], 'movil', { hay: ponHay, fin: ponMal }); return () => s.current?.cierra(); }, []);
  const lanza = (id: number, f: File) => { pon((a) => a.map((x) => (x.id === id ? { ...x, e: 'va' } : x))); s.current!.manda(f).then(() => 'ya' as E, () => 'mal' as E).then((e) => pon((a) => a.map((x) => (x.id === id ? { ...x, e } : x)))); }, manda = (fs: File[]) => { ponCam(false); for (const f of fs) { const id = ++n.current; pon((a) => [...a, { id, u: URL.createObjectURL(f), e: 'va', f }]); lanza(id, f); } }, ya = xs.filter((x) => x.e === 'ya').length;
  if (!c) return <main id="principal" class="tapete captura"><h1>Falta el código</h1><p>Abre «Escanear a PDF» en tu ordenador y lee el código QR que aparece allí.</p><a class="boton coral" href={enlace('/docs/escanear-pdf')}>O escanea con este dispositivo</a></main>;
  return <main id="principal" class="tapete captura"><p class={`movil-e ${hay ? 'si' : ''}`} role="status"><i />{mal || (hay ? 'Conectado con tu ordenador' : 'Buscando tu ordenador')}</p><h1>{xs.length ? `${plural(ya, 'hoja enviada', 'hojas enviadas')}` : 'Fotografía tus hojas'}</h1><p>{xs.length ? 'Puedes seguir haciendo fotos. En el ordenador, pulsa «Usar» al terminar.' : 'Aparecerán al momento en la pantalla del ordenador.'}</p>
    <div class="captura-b"><button class="boton coral grande" disabled={!!mal} onClick={() => ponCam(true)}><Icono n="camara" />{xs.length ? 'Más hojas' : 'Abrir la cámara'}</button><BotonArchivo acepta={['imagen']} varios clase="boton mesa" alElegir={manda}><Icono n="imagen" t={21} />Elegir de la galería</BotonArchivo></div>
    {xs.length > 0 && <ul class="captura-l">{xs.map((x, i) => <li key={x.id} class={x.e}><img src={x.u} alt={`Hoja ${i + 1}`} />{x.e === 'mal' ? <button class="redondo" aria-label="Volver a enviar" onClick={() => lanza(x.id, x.f)}><Icono n="girad" t={20} /></button> : <span><Icono n={x.e === 'ya' ? 'bien' : 'girad'} t={18} g={2.8} clase={x.e === 'va' ? 'girando' : ''} /></span>}</li>)}</ul>}{cam && <Camara cierra={() => ponCam(false)} termina={manda} />}</main>;
}
