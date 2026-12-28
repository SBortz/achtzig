// Sammelt alle deutschen Texte und meldet, was in en.js fehlt oder überflüssig ist.  node uitest/texte.mjs [--liste]    braucht acorn (npm i acorn) oder ACORN=<Pfad>
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs'; import { KENN } from '../system.js'; import EN from '../en.js';
const acorn = createRequire(import.meta.url)(process.env.ACORN ?? 'acorn'), W = new URL('../', import.meta.url), lies = f => readFileSync(new URL(f, W), 'utf8');
const EINHEIT = /^(?:cm|mm|m|kg|CHF|RG|kPa|SW|x|[A-Z]{1,2}\d*)$/, alle = new Map();
const dazu = (roh, wo) => { let n = 0; const k = roh.replace(/\u0001(\d+)\u0002/g, () => `{${n++}}`).replace(/\s+/g, ' ').trim(), w = k.replace(/\{\d+\}|&\w+;/g, ' ').match(/[A-Za-zÄÖÜäöüß]+/g) ?? []; if (w.length && !w.every(q => q.length < 2 || EINHEIT.test(q)) && !alle.has(k)) alle.set(k, wo); };
const zerlege = (roh, wo) => { for (const q of roh.split(/(<[^>]*>)/)) if (q.startsWith('<')) for (const m of q.matchAll(/(?:aria-label|alt|title)="([^"]*)"/g)) dazu(m[1], wo); else dazu(q, wo); };
for (const f of ['system.js', 'zustand.js', 'matratzen.js', 'szenenbuch.js', 'app.js', 'aufbau.js', 'zuschnitt.js', 'seite/seite.js']) (function geh(n) {
  if (!n || typeof n.type !== 'string') return;
  if (n.type === 'TaggedTemplateExpression' && n.tag.name === 'tr') zerlege(n.quasi.quasis.map((q, i) => q.value.cooked + (i < n.quasi.expressions.length ? `\u0001${i}\u0002` : '')).join(''), f);
  if (n.type === 'CallExpression' && n.callee.name === 'tr' && n.arguments[0].type === 'Literal') zerlege(n.arguments[0].value, f);
  for (const k of Object.keys(n)) if (k !== 'type') for (const v of [n[k]].flat()) if (v && typeof v === 'object') geh(v);
})(acorn.parse(lies(f), { ecmaVersion: 'latest', sourceType: 'module' }));
for (const k of Object.keys(KENN)) dazu(k.replace('Stegklotz', 'Klotz'), 'system.js Teilename');
for (const f of ['index.html', 'konfigurator.html', 'aufbau.html', 'zuschnitt.html']) { // wie der Baumgang in sprache.js: Entitäten gibt es in den Seiten nicht, Kommentare und Skripte zählen nicht
  const h = lies(f); for (const m of h.matchAll(/<title>([^<]*)/g)) dazu(m[1], f); for (const m of h.matchAll(/name="description" content="([^"]*)"/g)) dazu(m[1], f); zerlege(h.slice(h.indexOf('<body')).replace(/<(script|style)[\s\S]*?<\/\1>/g, ''), f); }
const fehlt = [...alle].filter(([k]) => EN[k] === undefined), zuviel = Object.keys(EN).filter(k => !alle.has(k)), luecke = Object.entries(EN).filter(([k, v]) => [...k.matchAll(/\{\d+\}/g)].map(q => q[0]).sort().join() !== [...v.matchAll(/\{\d+\}/g)].map(q => q[0]).sort().join());
if (process.argv.includes('--liste')) for (const [k, wo] of fehlt) console.log(`${wo}\t${k}`);
else { for (const [k, wo] of fehlt) console.log(`fehlt (${wo}): ${k.slice(0, 120)}`); for (const k of zuviel) console.log('überflüssig: ' + k.slice(0, 120)); for (const [k] of luecke) console.log('Platzhalter passen nicht: ' + k.slice(0, 120)); }
console.error(`${alle.size} Texte, ${fehlt.length} fehlen, ${zuviel.length} überflüssig, ${luecke.length} mit falschen Platzhaltern`); process.exit(fehlt.length || luecke.length ? 1 : 0);
