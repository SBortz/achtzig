// Zeichnet den Grundriss der Sitzarten für die Landingpage aus system.js.  node seite/grundriss.mjs
import * as S from '../system.js'; import { writeFileSync } from 'node:fs';
const k = .1, F = { sitz: '#a3ae94', holz: '#c99a5e', lehne: '#6f7d62' }, r = (x0, z0, x1, z1, f, e = '') => `<rect x="${x0 * k}" y="${z0 * k}" width="${(x1 - x0) * k}" height="${(z1 - z0) * k}" rx="3" fill="${f}" ${e}/>`, t = (x, y, s, g = 17, b = 0, a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${g}" font-weight="${b ? 700 : 400}">${s}</text>`;
const stueck = m => { const g = S.masse([m]); return r(g.x0, g.z0, g.x1, g.z1, F.holz) + S.waende([m]).map(w => r(w.feld.x0 + 8, w.feld.z0 + 8, w.feld.x1 - 8, w.feld.z1 - 8, F.lehne)).join('') + r(m.x + 10, m.z + 10, m.x + m.w - 10, m.z + m.d - 10, F.sitz); };
const mass = m => { const g = S.masse([m]); return `${g.b / 10} × ${g.t / 10} cm`; };
const M = [['ohne Lehne', S.modul(0, 0)], ['mit Lehne', S.modul(0, 0, 800, 800, 'L---')], ['Ecke', S.modul(0, 0, 800, 800, 'L--L')], ['halber Sitz', S.modul(0, 0, 800, 400)]];
let o = t(24, 40, 'Von oben gesehen', 26, 1, 'start') + t(24, 66, 'Grün ist die Sitzfläche. Sie ist immer 80 × 80, beim halben Sitz 80 × 40.', 17, 0, 'start');
M.forEach(([n, m], i) => { o += `<g transform="translate(${60 + i * 150} 120)">${stueck(m)}${t(40, m.d === 400 ? 26 : 45, m.d === 400 ? '80 × 40' : '80 × 80', 15, 1)}${t(40, 108, n, 18, 1)}${t(40, 128, 'aussen ' + mass(m), 14)}</g>`; });
const plan = (mods, x, y, n) => { const g = S.masse(mods); o += `<g transform="translate(${x - g.x0 * k} ${y - g.z0 * k})">${mods.map(stueck).join('')}</g>` + t(x + g.b * k / 2, y - 12, n, 18, 1); };
const rec = S.ausVorlage('recamiere'), sp = rec.map(m => S.modul(1600 - m.x, m.z, m.w, m.d, [m.walls.N ? 'L' : '-', m.walls.W ? 'L' : '-', '-', m.walls.E ? 'L' : '-'].join('')));
plan(rec, 40, 330, 'Liegefläche links'); plan(sp, 345, 330, 'dieselben Sitze, rechts'); 
writeFileSync(new URL('./grundriss.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 660 580" font-family="Alegreya Sans,Segoe UI,sans-serif" fill="#33261c"><rect width="660" height="580" fill="#f3e3cc"/>${o}</svg>`);
const art = ms => ms.map(m => (m.w + m.d) / 10 + ['N', 'E', 'S', 'W'].filter(s => m.walls[s]).length).sort().join(); console.log('gleiche Sitze:', art(rec) === art(sp), 'Prüfung', S.pruefe(sp));
