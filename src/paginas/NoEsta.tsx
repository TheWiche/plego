import { Buscador } from '../ui/Cabecera';
import { enlace } from '../nucleo/ruta';
import { Escena } from '../escenas/Escena';
export default function NoEsta() { return <main id="principal" class="tapete" style="flex:1;display:grid;place-content:center;padding:60px 20px;text-align:center;justify-items:center;gap:18px"><Escena id="reparar" alto={150} viva /><h1 style="font-size:clamp(2rem,5vw,3.2rem);font-weight:800">Esta hoja no está aquí</h1><p style="color:var(--sobre-mesa-2);max-width:32em">La dirección ha cambiado o tiene una errata. Dinos qué querías hacer y te llevamos.</p><div style="width:min(520px,88vw);text-align:left"><Buscador marcador="¿Qué necesitas hacer?" /></div><a class="boton mesa" href={enlace('/')}>Volver al inicio</a></main>; }
