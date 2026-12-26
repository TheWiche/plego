// Ver el vídeo resultante antes de bajarlo, con el reproductor del navegador.
import { useState } from 'preact/hooks';
import type { Archivo } from '../nucleo/entrega';
import { useUrl } from './Fotos';
export function Ve({ a }: { a: Archivo }) { const u = useUrl(a.datos), [mal, pon] = useState(false); return mal ? null : <video class="res-video" src={u} controls playsInline preload="metadata" aria-label="Resultado" onError={() => pon(true)} />; }
