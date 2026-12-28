// Convertir HTML: desde un archivo guardado o pegando el código. Todo pasa en el dispositivo.
import { useState } from 'preact/hooks';
import { porId } from '../herramientas/catalogo';
import { conEjemplo } from '../nucleo/ejemplo';
import { esTactil } from '../nucleo/util';
import { Soltar } from '../ui/Soltar';
import { Icono } from '../ui/Icono';
import '../estilos/apdf.css';
export const inicioWeb = (id: string) => function InicioWeb({ alSoltar, ocupado }: { alSoltar: (f: File[]) => void; ocupado: boolean }) {
  const [codigo, ponC] = useState<string | null>(null);
  if (codigo !== null) return <div class="soltar sombra"><div class="hoja"><div class="soltar-cuerpo web-inicio"><form class="web-codigo" onSubmit={(e) => { e.preventDefault(); if (codigo.trim()) alSoltar([new File([/<html|<body/i.test(codigo) ? codigo : `<!doctype html><html lang="es"><style>body{margin:24px;font-family:sans-serif}</style><body>${codigo}</body></html>`], 'codigo.html', { type: 'text/html' })]); }}><h2><label for="cod">Pega el código</label></h2><textarea id="cod" class="campo" rows={8} aria-label="Código HTML" placeholder="<h1>Hola</h1>" spellcheck={false} value={codigo} ref={(e) => { if (e && !e.dataset.ya) { e.dataset.ya = '1'; e.focus(); } }} onInput={(e) => ponC(e.currentTarget.value)} /><div class="fila junta" style="justify-content:center"><button type="button" class="boton" onClick={() => ponC(null)}>Cancelar</button><button class="boton pri" disabled={ocupado || !codigo.trim()}>Usar este código<Icono n="sigue" /></button></div></form></div></div></div>;
  return <Soltar acepta={['html']} varios={false} alSoltar={alSoltar} ocupado={ocupado} ejemplo={() => conEjemplo(porId.get(id)!, alSoltar)} extra={<><button type="button" class="boton" onClick={() => ponC('')}><Icono n="copiar" t={20} />Pegar código</button><p class="ayuda web-guarda">{/iPhone|iPad/.test(navigator.userAgent) ? 'Para una página de internet, Safari ya la guarda en PDF: Compartir, Opciones y PDF.' : esTactil() ? 'Para una página de internet, descárgala desde el menú de Chrome y elige aquí ese archivo.' : 'Para una página de internet, ábrela, guárdala con Ctrl + S como «un solo archivo» y suéltala aquí.'}</p></>} />;
};
