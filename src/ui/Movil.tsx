// Usar el móvil como cámara de la mesa: un código QR y las fotos van cayendo aquí.
import { useEffect, useRef, useState } from 'preact/hooks';
import { azar } from '../nucleo/cifra';
import { enlace } from '../nucleo/ruta';
import { entra, type Sala } from '../nucleo/sala';
import { plural } from '../nucleo/util';
import { Dialogo, preguntar } from './piezas';
import { Icono } from './Icono';
import { Qr } from './Qr';
import '../estilos/movil.css';
function DesdeMovil({ fin }: { fin: (f: File[] | null) => void }) {
  const [c] = useState(() => ({ s: azar(18), k: azar(24) })), [hay, ponHay] = useState(false), [alguna, ponAl] = useState(false), [llega, ponLl] = useState(false), [fs, pon] = useState<{ f: File; u: string }[]>([]), [mal, ponMal] = useState(''), sala = useRef<Sala | null>(null), url = new URL(enlace('/captura') + `#${c.s}.${c.k}`, location.href).href;
  useEffect(() => { const us: string[] = []; sala.current = entra(c.s, c.k, 'mesa', { hay: (x) => { ponHay(x); if (x) ponAl(true); }, empieza: () => ponLl(true), foto: (f) => { const u = URL.createObjectURL(f); us.push(u); ponLl(false); pon((a) => [...a, { f, u }]); }, fin: ponMal }); return () => { sala.current?.cierra(); us.forEach((u) => URL.revokeObjectURL(u)); }; }, []);
  return <Dialogo titulo="Escanea con tu móvil" cierra={() => fin(null)} ancha><div class="movil-d"><div class="movil-qr"><Qr t={url} /><p class={`movil-e ${hay ? 'si' : ''}`} role="status"><i />{mal || (hay ? 'Móvil conectado' : alguna ? 'Esperando a que vuelva el móvil' : 'Esperando al móvil')}</p></div>
    <div class="movil-f">{fs.length || llega ? <ul>{fs.map((x, i) => <li key={i}><img src={x.u} alt={`Foto ${i + 1}`} /></li>)}{llega && <li class="llega"><Icono n="girad" clase="girando" /></li>}</ul> : <ol class="movil-p"><li>Abre la cámara del móvil y apunta al código.</li><li>Fotografía las hojas una tras otra.</li><li>Irán apareciendo aquí.</li></ol>}</div></div><p class="ayuda movil-s"><Icono n="escudo" t={18} />Viajan cifradas: la clave está en el código y solo la conocen tus dos dispositivos.</p>
    <div class="fila" style="margin-top:20px;justify-content:flex-end"><button class="boton" onClick={() => fin(null)}>Cancelar</button><button class="boton pri" disabled={!fs.length || llega} onClick={() => fin(fs.map((x) => x.f))}>{fs.length ? `Usar ${plural(fs.length, 'foto')}` : 'Usar las fotos'}</button></div></Dialogo>;
}
export const conMovil = () => preguntar<File[]>((r) => <DesdeMovil fin={r} />);
