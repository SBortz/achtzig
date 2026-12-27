// Gleicht Bauschritte, Stückliste und Mappe in allen Vorlagen ab und sucht veraltete Wörter.  node uitest/inhalt.mjs
import { createRequire } from 'node:module'; import * as S from '../system.js';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright');
const U = process.env.BASIS ?? 'http://localhost:8080/', ALT = /[Tt]acker|Klammer|Wange|Klemme|Seitenteil|Bohrlehre|Einhäng|Aluwinkel|Alu-Winkel|Gästebett|niedrige Lehne|undefined|NaN/;
const b = await chromium.launch({ args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=gl-egl'] }), p = await b.newPage({ viewport: { width: 1200, height: 800 } }); let funde = 0, faelle = 0;
const fund = (w, t) => { funde++; console.log(`${w}: ${t}`); }; let wo = ''; p.on('pageerror', e => fund(wo, 'SKRIPTFEHLER ' + e.message)); await p.route(/livereload/, r => r.abort());
const wort = (w, t) => { const m = t.match(ALT); if (m) fund(w, `veraltet «${t.slice(Math.max(0, m.index - 30), m.index + 40).replace(/\s+/g, ' ')}»`); };
for (const k of Object.keys(S.VORLAGEN)) for (const pol of ['schaum', 'm22', 'm25']) for (const ra of ['birke', 'stoff']) for (const ho of ['klassisch', 'hoch']) {
  if (ho === 'hoch' && ra === 'stoff') continue; wo = `${k} ${pol} ${ra} ${ho}`; faelle++; S.setzePolster(pol); const mods = S.ausVorlage(k), H = '#' + encodeURIComponent([S.kodiere(mods), 'salbei', ra, ho, 'normal', 'stoff', pol, 'dunkel'].join('~')), L = S.stueckliste(mods, ho, S.PREISE, ra === 'stoff');
  await p.goto('about:blank'); await p.goto(U + 'aufbau.html' + H); await p.waitForFunction(() => window.pruef, null, { timeout: 20000 });
  const K = await p.evaluate(() => pruef.kapitel.map(q => ({ id: q.id, name: q.name, schritte: q.schritte.map(s => ({ titel: s.titel, text: [s.titel, s.text, s.merke, s.werkzeug].join(' '), liste: s.liste.map(l => ({ kenn: l.kenn ?? '', mass: l.mass, n: l.n })) })) })));
  for (const q of K) for (const [i, s] of q.schritte.entries()) { wort(`${wo}, ${q.name} ${i + 1}`, s.text); for (const l of s.liste) wort(`${wo}, ${q.name} ${i + 1}`, l.mass); }
  // Teile: je Sitzart so oft, wie sie vorkommt, dazu die Tische. Zargen und Stützen werden erst vorbereitet, dann montiert, darum zählt der grösste Schrittwert je Kennung und Lage
  const arten = new Map(); for (const m of mods) { const a = S.bauart(m), e = arten.get(a.key) ?? { a, n: 0 }; e.n++; arten.set(a.key, e); }
  const soll = new Map(L.gruppen.map(g => [g.kenn, g.n])), ist = new Map(), sitze = K.filter(q => q.id === 'sitz'); if (sitze.length !== arten.size) fund(wo, `${sitze.length} Sitzkapitel statt ${arten.size}`);
  for (const { a, n } of arten.values()) { const m = S.modul(0, 0, a.w, a.d, a.q); for (const t of [...S.sitzTeile(m.w, m.d, m.walls), ...S.waende([m], ho).flatMap(S.wandTeile)]) ist.set(t.kenn, (ist.get(t.kenn) ?? 0) + n); }
  for (const m of mods) if (m.top === 't') for (const t of S.tischTeile(m.w, m.d, m.walls)) ist.set(t.kenn, (ist.get(t.kenn) ?? 0) + 1);
  for (const x of new Set([...soll.keys(), ...ist.keys()])) if (soll.get(x) !== ist.get(x)) fund(wo, `${x}: Einkauf ${soll.get(x) ?? 0}, Anleitung ${ist.get(x) ?? 0}`);
  for (const q of sitze) { const gezeigt = new Set(q.schritte.flatMap(s => s.liste.map(l => l.kenn)).filter(Boolean)); const { a } = [...arten.values()].find(e => e.a.name === q.name) ?? {}; if (!a) { fund(wo, `Kapitel ${q.name} ohne Sitzart`); continue; } const m = S.modul(0, 0, a.w, a.d, a.q); for (const t of [...S.sitzTeile(m.w, m.d, m.walls), ...S.waende([m], ho).flatMap(S.wandTeile)]) if (!gezeigt.has(t.kenn)) fund(wo, `${q.name}: ${t.kenn} ${t.name} kommt in keinem Schritt vor`); }
  await p.goto('about:blank'); await p.goto(U + 'zuschnitt.html' + H); await p.waitForTimeout(350);
  const B = await p.evaluate(() => [...document.querySelectorAll('.blatt')].map(e => ({ h: e.querySelector('h1').textContent, t: e.innerText, hoch: Math.round(e.getBoundingClientRect().height / 3.7795), voll: Math.round((e.querySelector('footer').getBoundingClientRect().top - Math.max(...[...e.children].filter(c => c.tagName !== 'FOOTER').map(c => c.getBoundingClientRect().bottom))) / 3.78) })));
  for (const [i, s] of B.entries()) { wort(`${wo}, Blatt ${i + 1} ${s.h}`, s.t); if (s.voll < 0 || s.hoch > 297) fund(wo, `Blatt ${i + 1} ${s.h} läuft über`); }
  const teile = B.filter(s => s.h === 'Holzzuschnitt').map(s => s.t).join(' '); for (const g of L.gruppen) if (!teile.includes(g.kenn)) fund(wo, `${g.kenn} fehlt im Holzzuschnitt`);
  if (B.filter(s => s.h === 'Lageplan').length !== arten.size) fund(wo, 'Lagepläne unvollständig');
  await p.goto('about:blank'); await p.goto(U + 'konfigurator.html' + H); await p.waitForTimeout(700); await p.getByRole('button', { name: 'Bauplan' }).click(); await p.waitForTimeout(200); wort(`${wo}, Bauplan`, await p.evaluate(() => document.body.innerText));
}
S.setzePolster('schaum'); wo = 'Landingpage'; await p.goto(U + 'index.html'); await p.waitForTimeout(800); wort(wo, await p.evaluate(() => document.body.innerText));
const links = await p.evaluate(() => [...document.querySelectorAll('a[href],img[src],video[data-src],video[poster]')].flatMap(e => [e.href, e.src, e.dataset?.src && new URL(e.dataset.src, location).href, e.poster]).filter(u => u && u.startsWith(location.origin)).map(u => u.split('#')[0]));
for (const u of new Set(links)) { const r = await p.request.head(u); if (!r.ok()) fund(wo, `${r.status()} ${u}`); }
await b.close(); console.log(`${faelle} Zusammenstellungen, ${funde} Funde`); process.exit(funde ? 1 : 0);
