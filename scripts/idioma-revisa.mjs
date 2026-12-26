// Comprueba una traducción: pasa el código entero a ese idioma y lo vuelve a revisar con TypeScript. Uso: node scripts/idioma-revisa.mjs en
import { cpSync, mkdtempSync, readFileSync, writeFileSync, globSync, symlinkSync, rmSync } from 'node:fs'; import { spawnSync } from 'node:child_process'; import { tmpdir } from 'node:os'; import path from 'node:path';
import { RAIZ, diccionario, textos, traduce } from './idioma.mjs';
const len = process.argv[2] ?? 'en', dic = diccionario(len), d = mkdtempSync(path.join(tmpdir(), 'plego-')); let mal = 0;
for (const [k, v] of dic) { const h = (s) => [...new Set(s.match(/\{\d+\}/g) ?? [])].sort().join(); if (h(k) !== h(v) && !(h(v).length < h(k).length && /tapada|^\{0\} tapada/.test(k))) { console.log('huecos:', k, '→', v); mal++; } }
cpSync(path.join(RAIZ, 'src'), path.join(d, 'src'), { recursive: true }); cpSync(path.join(RAIZ, 'tsconfig.json'), path.join(d, 'tsconfig.json')); symlinkSync(path.join(RAIZ, 'node_modules'), path.join(d, 'node_modules'));
for (const f of globSync('src/**/*.{ts,tsx}', { cwd: d })) if (!/\.d\.ts$|src\/ayuda\//.test(f)) { const p = path.join(d, f); writeFileSync(p, traduce(p, readFileSync(p, 'utf8'), dic)); }
const r = spawnSync(path.join(RAIZ, 'node_modules/.bin/tsc'), ['--noEmit', '-p', d], { encoding: 'utf8' }); console.log(r.stdout); if (process.argv[3] === '--deja') console.log(d); else rmSync(d, { recursive: true });
if (process.argv.includes('--sueltas')) for (const f of globSync('src/**/*.{ts,tsx}', { cwd: RAIZ })) { if (/\.d\.ts$/.test(f)) continue; const o = new Set(); for (const x of textos(f, readFileSync(path.join(RAIZ, f), 'utf8'))) if (x.habla && /^\p{Ll}+$/u.test(x.k)) { const v = dic.get(path.basename(f) + '|' + x.k) ?? dic.get(x.k); if (v && v !== x.k) o.add(`${x.padre?.type === 'Property' ? x.padre.key.name + ':' : ''}${x.k}→${v}`); } if (o.size) console.log('# ' + f, [...o].join(' ')); }
process.exit(r.status || mal ? 1 : 0);
