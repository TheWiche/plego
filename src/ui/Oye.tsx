// Escuchar el resultado antes de bajarlo.
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Archivo } from '../nucleo/entrega';
import { abrir, type Doc } from '../nucleo/documento';
import { infoYa } from '../sonido/sonido';
import { BotonSuena, Tiempo, Tira, irA, useCabeza, useOnda, useSuena } from './Tira';
import '../estilos/audio.css';
const abiertos = new WeakMap<Blob, Promise<Doc>>(), dame = (a: Archivo) => abiertos.get(a.datos) ?? abiertos.set(a.datos, abrir(a.datos, a.nombre.replace(/\.m4r$/, '.m4a'))).get(a.datos)!;
export function Oye({ a, chica }: { a: Archivo; chica?: boolean }) { const [d, pon] = useState<Doc | null>(null), [mal, ponM] = useState(false); useEffect(() => { let v = true; dame(a).then((x) => v && pon(x), () => v && ponM(true)); return () => { v = false; }; }, [a.datos]); return mal ? null : !d ? <div class={chica ? '' : 'res-oye-hueco'} style={chica ? 'width:44px' : ''} /> : chica ? <Boton d={d} /> : <Entera d={d} />; }
const planDe = (d: Doc) => ({ partes: [{ d: d.id, a: 0, b: infoYa(d)!.dur }] });
function Boton({ d }: { d: Doc }) { const s = useSuena(useMemo(() => planDe(d), [d]), [d]); return <BotonSuena s={s} clase="redondo chico" t={20} />; }
function Entera({ d }: { d: Doc }) { const s = useSuena(useMemo(() => planDe(d), [d]), [d]), c = useCabeza(s, d), dur = infoYa(d)!.dur; return <div class="res-oye"><BotonSuena s={s} clase="suena-boton chico" t={22} /><Tira onda={useOnda(d)} dur={dur} cabeza={c} alIr={(x) => irA(s, d, x)} alto={56} nombre="Resultado" /><Tiempo s={s} total={dur} /></div>; }
