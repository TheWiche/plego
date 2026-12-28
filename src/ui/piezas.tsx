// Controles compartidos por todas las herramientas.
import type { ComponentChildren, JSX } from 'preact';
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { Icono } from './Icono';
import { acota } from '../nucleo/util';
import { ruta } from '../nucleo/ruta';

type Hijos = { children?: ComponentChildren };

export function Grupo({ rotulo, ayuda, children, aparte }: Hijos & { rotulo?: string; ayuda?: ComponentChildren; aparte?: ComponentChildren }) {
  return <div class="grupo">{rotulo && <div class="fila lados"><span class="rotulo">{rotulo}</span>{aparte}</div>}{children}{ayuda && <p class="ayuda" style="margin-top:8px">{ayuda}</p>}</div>;
}
export function Tiras<T extends string | number>({ rotulo, valor, ops, pon }: { rotulo: string; valor: T; ops: readonly (readonly [T, ComponentChildren, boolean?])[]; pon: (v: T) => void }) {
  const n = useId();
  return <div class="tiras" role="radiogroup" aria-label={rotulo}>{ops.map(([v, t, no]) => <label key={String(v)}><input type="radio" name={n} checked={valor === v} disabled={no} onChange={() => pon(v)} /><span>{t}</span></label>)}</div>;
}
export function Cartas<T extends string>({ rotulo, valor, ops, pon }: { rotulo: string; valor: T; ops: readonly { v: T; t: string; d?: ComponentChildren; no?: boolean; extra?: ComponentChildren }[]; pon: (v: T) => void }) {
  const n = useId();
  return <div class="cartas" role="radiogroup" aria-label={rotulo}>{ops.map((o) => <label class="carta" key={o.v}><input type="radio" name={n} checked={valor === o.v} disabled={o.no} onChange={() => pon(o.v)} /><i class="bola" /><span class="crece"><b>{o.t}</b>{o.d && <small>{o.d}</small>}</span>{o.extra}</label>)}</div>;
}
export function Interruptor({ on, pon, t, d, no }: { on: boolean; pon: (v: boolean) => void; t: ComponentChildren; d?: ComponentChildren; no?: boolean }) {
  return <label class="interruptor"><input type="checkbox" role="switch" checked={on} disabled={no} onChange={(e) => pon(e.currentTarget.checked)} /><i /><span><b>{t}</b>{d && <small>{d}</small>}</span></label>;
}
export function Desliza({ t, v, min, max, paso = 1, pon, dice }: { t: string; v: number; min: number; max: number; paso?: number; pon: (v: number) => void; dice?: (v: number) => string }) {
  const id = useId();
  return <div class="desliza"><div class="fila"><label for={id} class="rotulo" style="margin:0">{t}</label><output for={id}>{dice ? dice(v) : v}</output></div><input id={id} type="range" min={min} max={max} step={paso} value={v} style={{ '--v': `${((v - min) / (max - min)) * 100}%` }} aria-valuetext={dice?.(v)} onInput={(e) => pon(+e.currentTarget.value)} /></div>;
}
export function Contador({ t, v, min = 0, max = 9999, paso = 1, pon, sufijo }: { t: string; v: number; min?: number; max?: number; paso?: number; pon: (v: number) => void; sufijo?: string }) {
  const id = useId(), [tx, ponTx] = useState(String(v)); useEffect(() => ponTx(String(v)), [v]); const fija = (n: number) => pon(acota(Number.isFinite(n) ? n : v, min, max));
  return <div class="contador"><label for={id} class="rotulo">{t}</label><div class="fila junta" style="flex-wrap:nowrap"><button type="button" class="redondo" aria-label={`Menos ${t}`} disabled={v <= min} onClick={() => fija(v - paso)}><Icono n="menos" /></button><input id={id} class="campo num" inputMode="decimal" value={tx} style="text-align:center;padding-inline:4px" onInput={(e) => { ponTx(e.currentTarget.value); const n = parseFloat(e.currentTarget.value.replace(',', '.')); if (Number.isFinite(n) && n >= min && n <= max) pon(n); }} onBlur={() => { fija(parseFloat(tx.replace(',', '.'))); ponTx(String(v)); }} />{sufijo && <span class="ayuda">{sufijo}</span>}<button type="button" class="redondo" aria-label={`Más ${t}`} disabled={v >= max} onClick={() => fija(v + paso)}><Icono n="mas" /></button></div></div>;
}
export function Lista<T extends string | number>({ t, valor, ops, pon }: { t?: string; valor: T; ops: readonly (readonly [T, string])[]; pon: (v: T) => void }) {
  const id = useId();
  return <div>{t && <label class="rotulo" for={id}>{t}</label>}<select id={id} class="campo" value={String(valor)} onChange={(e) => { const o = ops.find(([v]) => String(v) === e.currentTarget.value); if (o) pon(o[0]); }}>{ops.map(([v, x]) => <option key={String(v)} value={String(v)} selected={v === valor}>{x}</option>)}</select></div>;
}
export function Texto({ t, valor, pon, ayuda, mal, ...r }: { t?: string; valor: string; pon: (v: string) => void; ayuda?: ComponentChildren; mal?: string } & Omit<JSX.IntrinsicElements['input'], 'value' | 'onInput'>) {
  const id = useId();
  return <div>{t && <label class="rotulo" for={id}>{t}</label>}<input {...(r as any)} id={id} class={`campo ${(r as any).class ?? ''}`} value={valor} aria-invalid={mal ? 'true' : undefined} aria-describedby={mal || ayuda ? id + 'a' : undefined} onInput={(e: any) => pon(e.currentTarget.value)} />{mal ? <p class="error-campo" id={id + 'a'}>{mal}</p> : ayuda && <p class="ayuda" id={id + 'a'} style="margin-top:6px">{ayuda}</p>}</div>;
}
export function Clave({ t, valor, pon, ayuda, mal, auto = 'new-password', foco, muestra }: { t: string; valor: string; pon: (v: string) => void; ayuda?: ComponentChildren; mal?: string; auto?: string; foco?: boolean; /** al cambiar, enseña la contraseña */ muestra?: number }) {
  const id = useId(), [ve, ponVe] = useState(false), r = useRef<HTMLInputElement>(null); useEffect(() => { if (foco) r.current?.focus(); }, []); useEffect(() => { if (muestra) ponVe(true); }, [muestra]);
  return <div><label class="rotulo" for={id}>{t}</label><div style="position:relative"><input ref={r} id={id} class="campo" style="padding-right:54px" type={(ve ? 'text' : 'password') as 'password'} autoComplete={auto} autoCapitalize="off" spellcheck={false} value={valor} aria-invalid={mal ? 'true' : undefined} onInput={(e) => pon(e.currentTarget.value)} /><button type="button" class="redondo" style="position:absolute;right:3px;top:2px" aria-label={ve ? 'Ocultar' : 'Mostrar'} aria-pressed={undefined} onClick={() => ponVe(!ve)}><Icono n={ve ? 'nover' : 'ver'} /></button></div>{mal ? <p class="error-campo">{mal}</p> : ayuda && <p class="ayuda" style="margin-top:6px">{ayuda}</p>}</div>;
}
export const COLORES = ['#111111', '#0c2064', '#1a82c9', '#2f9e44', '#ffc53d', '#fd6d42', '#e02d1b', '#ffffff'];
/** «Azul oscuro» en lugar de #0c2064: para quien no ve la muestra. */
export function nombreColor(c: string) {
  const n = parseInt(c.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255, M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; if (!/^#[\da-f]{6}$/i.test(c)) return c;
  if (l > 0.97) return 'Blanco'; if (l < 0.09) return 'Negro'; if (d < 0.07) return l > 0.75 ? 'Gris claro' : l < 0.35 ? 'Gris oscuro' : 'Gris'; const h = ((M === r ? (g - b) / d + 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60) % 360, t = ([[14, 'Rojo'], [40, 'Naranja'], [68, 'Amarillo'], [165, 'Verde'], [195, 'Turquesa'], [250, 'Azul'], [290, 'Morado'], [345, 'Rosa'], [361, 'Rojo']] as const).find(([x]) => h < x)![1];
  return l > 0.8 ? `${t} claro` : l < 0.3 ? `${t} oscuro` : t;
}
export function Color({ t, valor, pon, ops = COLORES, nada }: { t?: string; valor: string; pon: (v: string) => void; ops?: string[]; nada?: string }) {
  return <div role="radiogroup" aria-label={t ?? 'Color'}>{t && <span class="rotulo">{t}</span>}<div class="colores">{nada && <button type="button" role="radio" class="muestra" style="background:linear-gradient(135deg,#fff 46%,#e02d1b 47%,#e02d1b 53%,#fff 54%)" aria-label={nada} title={nada} aria-checked={!valor} onClick={() => pon('')} />}{ops.map((c) => <button type="button" role="radio" key={c} class="muestra" style={{ background: c }} aria-label={nombreColor(c)} title={nombreColor(c)} aria-checked={valor.toLowerCase() === c} onClick={() => pon(c)} />)}<label class="muestra" style={{ background: 'conic-gradient(#e02d1b,#ffc53d,#2f9e44,#1a82c9,#7a4ddb,#e02d1b)', position: 'relative', cursor: 'pointer', outline: valor && !ops.includes(valor.toLowerCase()) ? '3px solid var(--tinta)' : undefined, outlineOffset: '2px' }} title="Otro color"><input type="color" value={valor || '#000000'} aria-label="Otro color" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer" onInput={(e) => pon(e.currentTarget.value)} /></label></div></div>;
}
/** Fila de iconos entre los que se elige uno. */
export function Iconos<T extends string>({ rotulo, ops, valor, pon }: { rotulo: string; ops: [T, string, string][]; valor: T; pon: (v: T) => void }) { return <div class="iconos" role="radiogroup" aria-label={rotulo}>{ops.map(([v, t, i]) => <button type="button" key={v} role="radio" aria-checked={valor === v} aria-label={t} title={t} onClick={() => pon(v)}><Icono n={i} t={22} /></button>)}</div>; }
export function Nota({ children, clase = '', icono = 'info' }: Hijos & { clase?: string; icono?: string }) { return <div class={`nota ${clase}`} role={clase === 'mal' ? 'alert' : undefined}><Icono n={icono} t={20} /><div class="crece">{children}</div></div>; }

/** Capítulo plegable dentro de un panel */
export function Pliegue({ t, children, abierto }: Hijos & { t: ComponentChildren; abierto?: boolean }) { return <details class="pliegue" open={abierto}><summary><span class="crece">{t}</span><Icono n="abajo" t={20} /></summary><div>{children}</div></details>; }

// ───────── Avisos flotantes
interface Flotante { id: number; t: ComponentChildren; mal?: boolean; accion?: [string, () => void] }
const flotantes = signal<Flotante[]>([]); let nf = 0;
export function avisar(t: ComponentChildren, { mal, accion, dura = mal ? 9000 : 4500 }: { mal?: boolean; accion?: [string, () => void]; dura?: number } = {}) { const id = ++nf; flotantes.value = [...flotantes.value.slice(-2), { id, t, mal, accion }]; setTimeout(() => quita(id), dura); return () => quita(id); }
/** Los avisos normales no pasan de una pantalla a otra; los errores se quedan hasta que se vuelve a intentar o se cambia de herramienta. */
export const recogeAvisos = () => { if (flotantes.value.length) flotantes.value = flotantes.value.filter((f) => f.mal); };
export const limpiaAvisos = () => { if (flotantes.value.length) flotantes.value = []; };
ruta.subscribe(limpiaAvisos);
const quita = (id: number) => { flotantes.value = flotantes.value.filter((f) => f.id !== id); };
export function Avisos() { return <div class="avisos" aria-live="polite">{flotantes.value.map((f) => <div key={f.id} class={`aviso ${f.mal ? 'mal' : ''}`} role={f.mal ? 'alert' : 'status'}><Icono n={f.mal ? 'ojo' : 'huella'} t={20} /><span class="crece">{f.t}</span>{f.accion && <button class="boton mesa chico" onClick={() => { f.accion![1](); quita(f.id); }}>{f.accion[0]}</button>}<button class="redondo" aria-label="Cerrar aviso" onClick={() => quita(f.id)}><Icono n="x" t={18} /></button></div>)}</div>; }

// ───────── Diálogos
export function Dialogo({ titulo, cierra, children, ancha }: Hijos & { titulo: string; cierra: () => void; ancha?: boolean }) {
  const r = useRef<HTMLDialogElement>(null), id = useId(); useEffect(() => { const d = r.current!; if (!d.open) d.showModal(); return () => { if (d.open) d.close(); }; }, []);
  return <dialog ref={r} class={`dialogo ${ancha ? 'ancha' : ''}`} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); cierra(); }} onPointerDown={(e) => { if (e.target === r.current) cierra(); }}><div class="hoja"><button class="redondo cerrar" aria-label="Cerrar" onClick={cierra}><Icono n="x" /></button><h2 id={id}>{titulo}</h2>{children}</div></dialog>;
}
const abiertos = signal<{ id: number; ver: (fin: () => void) => ComponentChildren }[]>([]);
/** Abre un diálogo desde código y espera a que se cierre con un valor. */
export function preguntar<T>(ver: (responde: (v: T | null) => void) => ComponentChildren): Promise<T | null> { return new Promise((ok) => { const id = ++nf; const fin = (v: T | null) => { abiertos.value = abiertos.value.filter((a) => a.id !== id); ok(v); }; abiertos.value = [...abiertos.value, { id, ver: () => ver(fin) }]; }); }
export function Dialogos() { return <>{abiertos.value.map((a) => <div key={a.id}>{a.ver(() => {})}</div>)}</>; }
export const confirmar = (titulo: string, texto: ComponentChildren, si = 'Sí', no = 'Cancelar') => preguntar<boolean>((r) => <Dialogo titulo={titulo} cierra={() => r(null)}><p>{texto}</p><div class="fila" style="margin-top:22px;justify-content:flex-end"><button class="boton" onClick={() => r(null)}>{no}</button><button class="boton pri" onClick={() => r(true)}>{si}</button></div></Dialogo>);
