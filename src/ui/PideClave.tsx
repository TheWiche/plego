// Diálogo que aparece cuando un PDF pide contraseña al abrirlo.
import { useState } from 'preact/hooks';
import { pedirClave } from '../nucleo/documento';
import { Clave, Dialogo, preguntar } from './piezas';
function Pide({ nombre, repetida, r }: { nombre: string; repetida: boolean; r: (v: string | null) => void }) {
  const [c, pon] = useState('');
  return <Dialogo titulo="Este archivo tiene contraseña" cierra={() => r(null)}><form onSubmit={(e) => { e.preventDefault(); if (c) r(c); }}><p style="margin-bottom:18px;overflow-wrap:anywhere">Escríbela para poder abrir <b>{nombre}</b>. Solo se usa aquí, en tu dispositivo.</p><Clave t="Contraseña" valor={c} pon={pon} auto="off" foco mal={repetida && !c ? 'Esa contraseña no es la correcta. Prueba otra vez.' : undefined} /><div class="fila" style="margin-top:22px;justify-content:flex-end"><button type="button" class="boton" onClick={() => r(null)}>Cancelar</button><button class="boton pri" disabled={!c}>Abrir</button></div></form></Dialogo>;
}
pedirClave.fn = (nombre, repetida) => preguntar<string>((r) => <Pide nombre={nombre} repetida={repetida} r={r} />);
