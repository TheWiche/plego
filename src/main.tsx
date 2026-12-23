import { render } from 'preact';
import './estilos/fuentes.css';
import './estilos/base.css';
import './estilos/armazon.css';
import { App } from './App';

const raiz = document.getElementById('app')!;
raiz.textContent = '';
render(<App />, raiz);
