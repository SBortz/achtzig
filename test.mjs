import assert from 'node:assert/strict';
import * as S from './system.js';
const flaeche = p => p.flatMap(t => t.teile), EPS = .02;
// ---------- Vorlagen: Verschnitt, Link, Masse
for (const h of ['klassisch', 'hoch']) for (const k in S.VORLAGEN) {
  const mods = S.ausVorlage(k); assert.equal(S.pruefe(mods), null, k); assert.equal(S.kodiere(S.dekodiere(S.kodiere(mods))), S.kodiere(mods));
  const b = S.stueckliste(mods, h), g = S.masse(mods, h);
  for (const [mat, L, B] of [['ply18', 2480, 1230], ['ply5', 2480, 1230], ['kern', 2000, 800], ['auflage', 2000, 800], ['ruecken', 2000, 800], ['kantholz', 2390, 44], ['stoff', S.BAHN, 1e7], ['unter', S.BAHN, 1e7]])
    for (const tf of [b.plan[mat]].flat()) tf.teile.forEach((a, i) => { // auf der Tafel, ohne Überlappung
      assert(a.x + a.l <= L && a.y + a.b <= B); tf.teile.slice(i + 1).forEach(c => assert(a.x + a.l <= c.x || c.x + c.l <= a.x || a.y + a.b <= c.y || c.y + c.b <= a.y)); });
  const n = b.gruppen.filter(x => x.mat === 'ply18').reduce((s, x) => s + x.n, 0), P = flaeche(b.plan.ply18);
  assert.equal(P.length, n); assert.deepEqual([...new Set(P.map(t => t.b))].filter(v => ![62, 70, 100, 120, 137, 400, 800].includes(v) && !(v > 340 && v < 480)), [], 'fremde Streifenbreite'); // Baumarkt: nur Rechtecke in wenigen Breiten
  for (const c of b.kissen) assert([400, 540, 670, 800].includes(c.len), `Kissen ${c.len}`);
  if (h === 'klassisch') console.log(k.padEnd(10), `${g.b / 10}×${g.t / 10}×${g.h / 10} cm`, 'Liege', S.liegeflaeche(mods).join('×'), 'ply18', b.plan.ply18.length, 'ply5', b.plan.ply5.length, 'Stoff', b.stoffM, 'm', Math.round(b.gewicht), 'kg', 'CHF', Math.round(b.summe));
}
assert.equal(S.stueckliste([S.modul(0, 0), S.modul(0, 800), S.modul(0, 1600, 800, 400)]).plan.kern.length, 1); // 80 + 80 + 40 = eine Platte
assert.match(S.pruefe([S.modul(0, 0, 800, 800, 'LLLL')]), /Vier/); assert.match(S.pruefe([S.modul(0, 0), S.modul(400, 0)]), /schon/); assert.match(S.pruefe([S.modul(0, 0, 800, 400, 'L---')]), /kippt/);
const verdeckt = [S.modul(0, 0, 800, 800, '-W--'), S.modul(800, 0)]; assert.equal(S.pruefe(verdeckt), null); assert.equal(verdeckt[0].walls.E, null);

// ---------- Jeder Sitz mit jeder Kombination von Lehnen, im Raum
const v0 = (h, H) => -S.wangenKante(h, H);
const teileRaum = (m, hoehe) => { // Kasten im Raum; schräge Teile zusätzlich mit ihrer Form
  const l = S.sitzTeile(m.w, m.d, m.walls).map(t => ({ ...t, a: t.p, b: t.p.map((q, k) => q + t.s[k]) })); if (m.top === 't') l.push(...S.tischTeile(m.w, m.d, m.walls).map(t => ({ ...t, a: t.p, b: t.p.map((q, k) => q + t.s[k]) })));
  for (const w of S.waende([m], hoehe)) { const R = S.wandRaum(w); for (const t of S.wandTeile(w)) { const e = [R.punkt(t.p), R.punkt(t.p.map((q, k) => q + t.s[k]))]; l.push({ ...t, R, u: [t.p[0], t.p[0] + t.s[0]], a: [0, 1, 2].map(k => Math.min(e[0][k], e[1][k])), b: [0, 1, 2].map(k => Math.max(e[0][k], e[1][k])) }); } }
  return l;
};
const vh = (R, t) => { const v = R.x ? [t.a[2], t.b[2]] : [t.a[0], t.b[0]], q = v.map(k => (k - R.null_) * R.aus); return [Math.min(...q), Math.max(...q), t.a[1] - S.M.fuss, t.b[1] - S.M.fuss]; };
const trifft = (a, b) => { // echte Durchdringung zweier Teile
  if ([0, 1, 2].some(k => a.b[k] <= b.a[k] + EPS || b.b[k] <= a.a[k] + EPS)) return false;
  for (const [f, o] of [[a, b], [b, a]]) if (f.form) { const [v1, v2, h1, h2] = vh(f.R, o), u = Math.max(h1, f.a[1] - S.M.fuss), ob = Math.min(h2, f.b[1] - S.M.fuss); // Bereich gemeinsamer Höhe
    const H = f.form.H, st = f.form.art === 'stuetze'; if (v2 <= (st ? S.stuetzeVorne : v0)(u, H) + EPS || v1 >= S.stuetzeVorne(ob, H) + (st ? S.LEISTE * Math.hypot(1, S.neigung(H)) : 0) - EPS) return false; }
  if (a.form && b.form && a.R === b.R && a.form.art !== b.form.art) return false; // Vorderbrett liegt auf den Stützen
  if (a.name === 'Vorderbrett' && b.name === 'Vorderbrett') return false; // über Eck ist die eine entlang der anderen schräg geschnitten
  return true;
};
const imHolz = (t, q) => [0, 1, 2].every(k => q[k] >= t.a[k] - EPS && q[k] <= t.b[k] + EPS) && (!t.form || (() => { const [v] = vh(t.R, { a: q, b: q }), h = q[1] - S.M.fuss; const q0 = S.stuetzeVorne(h, t.form.H); return t.form.art === 'stuetze' ? v >= q0 - EPS && v <= q0 + S.LEISTE * 1.01 + EPS : v >= v0(h, t.form.H) - EPS && v <= q0 + EPS; })());
let kombis = 0, naechste = 99, rand = 99; const kenn = new Map();
const alleWaende = ['----', 'L---', '-L--', '--L-', '---L', 'LL--', '-LL-', '--LL', 'L--L', 'L-L-', '-L-L', 'LLL-', '-LLL', 'L-LL', 'LL-L', 'W---', 'LW-W'];
for (const pol of ['schaum', 'm22', 'm25']) { S.setzePolster(pol); for (const hoehe of ['klassisch', 'hoch']) for (const [w, d] of [[800, 800], [800, 400], [400, 800]]) for (const top of ['p', 't']) for (const wl of alleWaende) {
  const m = S.modul(0, 0, w, d, wl, top), T = teileRaum(m, hoehe), was = `${pol} ${hoehe} ${w}×${d} ${wl} ${top}`; kombis++;
  if (top === 'p') T.forEach((a, i) => T.slice(i + 1).forEach(b => assert(!trifft(a, b), `${was}: ${a.name} steckt in ${b.name}`)));
  for (const x of S.waende([m], hoehe)) { const R = S.wandRaum(x), zu = S.wandTeile(x), vk = S.wandTeile(x).filter(t => t.name === 'Klotz'); // jede Stütze hat einen Klotz, und der liegt satt am Querbrett
    for (const k of vk) { const a = R.punkt([k.p[0] + 22, k.p[1] + 50, -S.M.ply - 9]); assert(T.some(t => t.name === 'Querbrett' && [0, 1, 2].every(q => a[q] > t.a[q] && a[q] < t.b[q])), `${was}: Klotz ohne Querbrett`); } assert.equal(vk.length, zu.filter(t => t.name === 'Stütze').length); }
  const G = S.masse([m], hoehe); for (const t of T) assert(t.a[0] >= G.x0 - EPS && t.b[0] <= G.x1 + EPS && t.a[2] >= G.z0 - EPS && t.b[2] <= G.z1 + EPS, `${was}: ${t.name} steht über`);
  for (const t of T) { const c = t.cut.join('×'), n = pol === 'schaum' ? '' : pol; assert.equal(kenn.get(n + t.kenn) ?? c, c, `Kennung ${t.kenn}`); kenn.set(n + t.kenn, c); }
  // Schrauben: Kopf auf Holz, Spitze im Holz oder verdeckt in der Tasche, nirgends aussen sichtbar, keine trifft eine andere
  const sch = [...S.sitzSchrauben(w, d, m.walls), ...S.waende([m], hoehe).flatMap(x => { const R = S.wandRaum(x); return S.wandSchrauben(x).map(s => ({ ...s, p: R.punkt(s.p), d: R.richtung(s.d) })); })].map(s => { const l = +s.typ.split('x')[1]; return { ...s, l, bei: q => s.p.map((v, k) => v + s.d[k] * q) }; });
  for (const s of sch) { assert(T.some(t => imHolz(t, s.bei(1))), `${was}: Kopf in der Luft ${s.zu} ${s.p}`); assert(T.some(t => imHolz(t, s.bei(s.l))), `${was}: Spitze in der Luft ${s.zu} ${s.p}`);
    if (s.zu !== 'querholz') { const e = s.bei(s.l); rand = Math.min(rand, e[0] - G.x0, G.x1 - e[0], e[2] - G.z0, G.z1 - e[2]); } }
  sch.forEach((a, i) => sch.slice(i + 1).forEach(b => { if (Math.hypot(...a.p.map((v, k) => v - b.p[k])) > 160) return; for (let x = 0; x <= a.l; x += 3) for (let y = 0; y <= b.l; y += 3) { const e = Math.hypot(...a.bei(x).map((v, k) => v - b.bei(y)[k])); if (e < naechste) { naechste = e; if (e < 7) assert.fail(`${was}: Schrauben treffen sich ${a.zu} ${b.zu} ${e.toFixed(1)}`); } } }));
  // Schraubzwinge: über Zarge und Leiste, innen 80 mm tief, bis 70 mm hoch, 5 cm breit frei
  for (const [s, L] of [['N', w], ['S', w], ['W', d], ['E', d]]) if (!m.walls[s]) for (const u of S.KLEMMEN(L)) { const q = s === 'N' ? [[u - 25, 36.1], [u + 25, 116]] : s === 'S' ? [[u - 25, d - 116], [u + 25, d - 36.1]] : s === 'W' ? [[36.1, u - 25], [116, u + 25]] : [[w - 116, u - 25], [w - 36.1, u + 25]], box = { a: [q[0][0], S.M.fuss, q[0][1]], b: [q[1][0], S.M.fuss + 70, q[1][1]] }; for (const t of T) assert(!trifft({ ...box }, t), `${was}: Klemme ${s} stösst an ${t.name}`); }
} }
S.setzePolster('schaum'); assert(rand >= 5.9, `Spitze nur ${rand} mm unter der Aussenfläche`);
console.log(`${kombis} Sitze geprüft, Schrauben mindestens ${naechste.toFixed(1)} mm auseinander, Spitzen mindestens ${rand} mm unter der Aussenfläche`);
// ---------- Ein gedrehter Sitz besteht aus denselben Brettern
for (const wl of alleWaende) { const liste = q => { const m = S.modul(0, 0, 800, 800, q); return [...S.sitzTeile(800, 800, m.walls), ...S.waende([m]).flatMap(S.wandTeile)].map(t => t.kenn).sort().join(); }; let q = wl; for (let i = 0; i < 3; i++) { q = q[3] + q.slice(0, 3); assert.equal(liste(q), liste(wl), `gedreht ${wl} ${q}`); } }
// ---------- Nachbarn und Matratzen
for (const [w, d] of [[800, 800], [800, 400], [400, 800]]) for (let v = -400; v < 800; v += 400) { const o = S.modul(800, v, w, d); if (v + d <= 0) continue; assert(S.verbindungen([S.modul(0, 0), o]).length >= 1, `Versatz ${v}, ${w}×${d}`); }
for (const [art, soll] of [['m18', 430], ['m22', 430], ['m25', 450]]) { S.setzePolster(art); assert.equal(S.SITZ, soll);
  for (const [k, n] of [['recamiere', 2], ['zwei', 3], ['drei', 1], ['ecke', 2], ['sessel', 0], ['tisch', 1]]) { const mods = S.ausVorlage(k); assert.equal(S.pruefe(mods), null, k); assert.equal(S.matratzen(mods).length, n, `${art} ${k}`); assert(S.stueckliste(mods).plan.stoff.teile.every(t => t.l <= S.BAHN)); } }
S.setzePolster('schaum'); console.log('alles gut');
