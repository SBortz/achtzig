// ACHTZIG – das ganze Möbelsystem als Rechenlogik. Alle Masse in mm.
// 3D-Ansicht, Stückliste und Zuschnitt lesen dieselben Teile; hier ändern heisst überall ändern.
import { tr, dez } from './sprache.js';
export const M = {
  fuss: 150, zarge: 120, kern: 120, auflage: 40, // Bodenfreiheit, Rahmenhöhe, Schaumlagen
  ply: 18, duenn: 5, kantholz: 44, wand: 150, polster: 160, // wand: so weit reicht der Rahmen an einer Lehnenseite über den Sitz hinaus
};
export let SITZ = 430; // Sitzhöhe unbelastet
export const FUESSE = { normal: 430, hoch: 470 }; // gewünschte Sitzhöhe; die Fusslänge folgt aus der Polsterhöhe
// Lehnenteile mit Lage im Raum: s und p wie bei den Sitzteilen, «form» bleibt schräg. aus = Richtung nach aussen
export function wandRaum(w) {
  const f = w.feld, m = w.m, x = w.s === 'N' || w.s === 'S', aus = w.s === 'N' || w.s === 'W' ? -1 : 1, null_ = { N: m.z, S: m.z + m.d, W: m.x, E: m.x + m.w }[w.s], a = x ? f.x0 : f.z0;
  return { x, aus, null_, a, punkt: ([u, h, v]) => (x ? [a + u, h, null_ + aus * v] : [null_ + aus * v, h, a + u]), richtung: ([u, h, v]) => (x ? [u, h, aus * v] : [aus * v, h, u]) };
}
let sitzArt = 'normal';
const neu = () => { M.fuss = Math.max(80, FUESSE[sitzArt] - M.zarge - M.polster); M.kern = M.polster - M.auflage; SITZ = M.fuss + M.zarge + M.polster; };
export function setzeFuss(art) { sitzArt = FUESSE[art] ? art : 'normal'; neu(); }
// Sitzpolster: 'schaum' (16 cm) oder Matratze 80 × 200 mit 18, 22 oder 25 cm Höhe
export const POLSTER = { schaum: 160, m18: 180, m22: 220, m25: 250 };
export let polsterArt = 'schaum';
export function setzePolster(art) { polsterArt = POLSTER[art] ? art : 'schaum'; M.polster = POLSTER[polsterArt]; neu(); }
export const sitzhoehe = art => Math.max(80, FUESSE[art] - M.zarge - M.polster) + M.zarge + M.polster;
// Klemmen zwischen den Sitzen: Mitte jeder 40-cm-Strecke, unten am Rahmen. So treffen sie sich auch bei versetzten und halben Sitzen.
export const KLEMMEN = l => (l >= 800 ? [200, 600] : [200]);
// Rückenkissen: gerade, 14 cm dick (10 fest, 4 weich). Die Neigung steckt in der Lehne.
export const KISSEN = 140, KISSEN_TIEF = 130; // so weit steht das Kissen unten in die Sitzfläche
export const HOEHEN = { klassisch: { wand: 600, kissen: 400 }, hoch: { wand: 700, kissen: 500 } };
export const SEITEN = ['N', 'E', 'S', 'W'];
// Lehnen: L = mit Kissen, W = ohne Kissen. Alle gleich hoch; das frühere A (niedrig) in alten Links wird zu W

// Kennbuchstabe je Teil; dazu die Länge in cm (B76 = kurze Zarge, 764 mm). Gilt in Animation, Zuschnitt und Stückliste.
export const KENN = { 'Zarge lang': 'A', 'Zarge kurz': 'B', Fuss: 'C', Auflageleiste: 'D', Mittelsteg: 'E', Stegklotz: 'F', Latte: 'G', Querbrett: 'H', Eckstück: 'J', Stütze: 'K', Klotz: 'F', Endbrett: 'O', Rückleiste: 'D', Rückwand: 'L', Vorderbrett: 'M', Querholz: 'N', 'Kasten lang': 'P', 'Kasten kurz': 'Q', Tischplatte: 'R', Tischboden: 'S', Zentrierleiste: 'T' };
export const kenn = (name, cut) => KENN[name] + Math.floor(cut[0] / 10) + (/wand$/.test(name) || name === 'Vorderbrett' || name === 'Querholz' || name === 'Tischplatte' || name === 'Tischboden' ? '-' + Math.floor(cut[1] / 10) : '');
const T = (name, mat, s, p, cut) => ({ name, mat, s, p, cut, kenn: kenn(name, cut) });

// Lehne (Entscheid 27.12.2026): Je drei gerade 70er-Bretter stehen schräg im Rahmen, nur oben angeschrägt. Davor ein 18-mm-Brett, oben ein Querholz, hinten eine dünne Platte.
// Der Baumarkt schneidet alles rechtwinklig zu. Daheim bleiben die kurze Schräge je Stütze und in einer Ecke ein Schnitt am Vorderbrett.
// v = Tiefe nach aussen (0 = Sitzkante), h = Höhe über Unterkante Rahmen. Unten vorne steht die Stütze am Querbrett an (v = -18), oben am Querholz (v = OBEN).
export const LEISTE = 70, OBEN = M.wand - M.ply - LEISTE, neigung = H => (OBEN + M.ply) / (H - 10 - 9.6), NEIGUNG = neigung(600);
export const stuetzeVorne = (h, H = 600) => OBEN - neigung(H) * (H - 10 - h); // Vorderkante der Stütze als Tiefe v
export const wangenKante = (h, H = 600) => M.ply * Math.hypot(1, neigung(H)) - stuetzeVorne(h, H); // sichtbare Fläche des Vorderbretts, als z (nach vorne plus)
// Ein Sitz samt Rahmen. An jeder Lehnenseite reicht der Rahmen M.wand weiter; Zarge aussen, Querbrett innen, dazwischen stecken die Wangen.
// Lokal gerechnet mit der langen Seite entlang x; «lang» sind die durchlaufenden Bretter vorne und hinten.
const drehe = e => ({ ...e, s: e.s && [e.s[2], e.s[1], e.s[0]], p: [e.p[2], e.p[1], e.p[0]], ...(e.d && { d: [e.d[2], e.d[1], e.d[0]] }), ...(e.innen && { innen: [e.innen[1], e.innen[0]] }), ...(e.seite && { seite: { N: 'W', W: 'N', S: 'E', E: 'S' }[e.seite] }) });
// Laufen die langen Bretter entlang z? Beim quadratischen Sitz entscheidet die Lage der Lehnen, damit ein gedrehter Sitz immer aus denselben Brettern besteht
export function querLiegt(w, d, q) {
  if (w !== d) return w < d;
  const x = !!q.N + !!q.S, z = !!q.W + !!q.E;
  return x === 1 && z === 1 ? !!(q.N && q.E || q.S && q.W) : x % 2 === 0 && z > 0;
}
const KEINE = {}; // ohne Lehnen
const lage = (w, d, walls = KEINE) => { // Seiten in lokalen Achsen
  const quer = querLiegt(w, d, walls), q = quer ? { N: walls.W, S: walls.E, W: walls.N, E: walls.S } : walls, L = Math.max(w, d), D = Math.min(w, d), t = M.wand, h = k => (q[k] ? t : 0);
  return { quer, q, L, D, x0: -h('W'), x1: L + h('E'), z0: -h('N'), z1: D + h('S') };
};
export function sitzTeile(w, d, walls = KEINE) {
  const { quer, q, L, D, x0, x1, z0, z1 } = lage(w, d, walls), p = M.ply, k = M.kantholz, y = M.fuss, t = [], ow = x1 - x0, od = z1 - z0;
  for (const z of [z0, z1 - p]) t.push(T('Zarge lang', 'ply18', [ow, 120, p], [x0, y, z], [ow, 120]));
  for (const x of [x0, x1 - p]) t.push(T('Zarge kurz', 'ply18', [p, 120, od - 2 * p], [x, y, z0 + p], [od - 2 * p, 120]));
  // Lange Seiten: Querbrett (mit Lehne, zwischen den kurzen Zargen) oder Auflageleiste
  for (const [seite, z] of [['N', p], ['S', D - 2 * p]]) {
    if (q[seite]) t.push(T('Querbrett', 'ply18', [ow - 2 * p, 100, p], [x0 + p, y, z], [ow - 2 * p - 2, 100]));
    else { const a = q.W ? 2 * p : p, b = L - (q.E ? 2 * p : p); t.push(T('Auflageleiste', 'ply18', [b - a, 70, p], [a, y + 30, z], [b - a, 70])); }
  }
  // Kurze Seiten dazwischen
  for (const [seite, x] of [['W', p], ['E', L - 2 * p]]) {
    const a = q[seite] && !q.N ? p : 2 * p, b = D - (q[seite] && !q.S ? p : 2 * p);
    t.push(q[seite] ? T('Querbrett', 'ply18', [p, 100, b - a], [x, y, a], [b - a - 2, 100]) : T('Auflageleiste', 'ply18', [p, 70, b - a], [x, y + 30, a], [b - a, 70]));
  }
  // Füsse innen in den vier Ecken; wo in einer Richtung keine Leiste oder Wange liegt, füllt ein Eckstück auf 36 mm auf
  for (const [sx, x] of [['W', x0 + 2 * p], ['E', x1 - 2 * p - k]]) for (const [sz, z] of [['N', z0 + 2 * p], ['S', z1 - 2 * p - k]]) {
    t.push(T('Fuss', 'kantholz', [k, y + 100, k], [x, 0, z], [y + 100]));
    const J = (sx2, sz2, x2, z2) => t.push(T('Eckstück', 'ply18', [sx2, 70, sz2], [x2, y + 30, z2], [70, 62])), xi = sx === 'W' ? x0 + p : x1 - 2 * p, zi = sz === 'N' ? z0 + p : z1 - 2 * p;
    if (q[sz]) { J(62, p, sx === 'W' ? x : x + k - 62, zi); J(p, 62, xi, sz === 'N' ? z0 + p : z1 - p - 62); }
    else if (q[sx]) { J(p, 62, xi, sz === 'N' ? z : z + k - 62); J(62, p, sx === 'W' ? x0 + p : x1 - p - 62, zi); }
  }
  if (D > 400) { t.push(T('Mittelsteg', 'ply18', [L - 4 * p, 100, p], [2 * p, y, (D - p) / 2], [L - 4 * p - 2, 100])); // 2 mm Luft, er wird seitlich an die Klötze geschraubt
    for (const x of [2 * p, L - 2 * p - k]) t.push(T('Stegklotz', 'kantholz', [k, 100, k], [x, y, (D + p) / 2], [100])); }
  const n = 7, luft = (L - 2 * p - 8 - n * 70) / (n - 1);
  for (let i = 0; i < n; i++) t.push(T('Latte', 'ply18', [70, p, D - 44], [p + 4 + i * (70 + luft), y + 100, 22], [D - 44, 70]));
  return quer ? t.map(drehe) : t;
}

export const TISCH_LUFT = 20; // vor einer Lehne ist der Kasten 2 cm kürzer, sonst stösst er an ihren Bezug
export function tischTeile(w0, d0, walls = KEINE) {
  const l = k => (walls[k] ? TISCH_LUFT : 0), w = w0 - l('W') - l('E'), d = d0 - l('N') - l('S'); if (w !== w0 || d !== d0) return tischTeile(w, d).map(e => ({ ...e, p: [e.p[0] + l('W'), e.p[1], e.p[2] + l('N')] }));
  const p = M.ply, y = M.fuss + M.zarge, L = Math.max(w, d), D = Math.min(w, d);
  const t = [];
  t.push(T('Tischboden', 'ply5', [L, 5, D], [0, y, 0], [L, D]));
  for (const z of [0, D - p]) t.push(T('Kasten lang', 'ply18', [L, 137, p], [0, y + 5, z], [L, 137]));
  for (const x of [0, L - p]) t.push(T('Kasten kurz', 'ply18', [p, 137, D - 2 * p], [x, y + 5, p], [D - 2 * p, 137]));
  for (const x of [22, L - 92]) t.push(T('Zentrierleiste', 'ply18', [70, p, D - 44], [x, y + 142 - p, 22], [D - 44, 70]));
  t.push(T('Tischplatte', 'ply18', [L, p, D], [0, y + 142, 0], [L, D]));
  return w < d ? t.map(e => ({ ...e, s: [e.s[2], e.s[1], e.s[0]], p: [e.p[2], e.p[1], e.p[0]] })) : t;
}

// ---------- Lehne: ein keilförmiger Kasten, der zwischen Zarge und Querbrett steckt.
// Lokal: u entlang der Lehne ab ihrem Feldanfang, h ab Boden, v nach aussen (0 = Sitzkante, M.wand = Aussenkante).
// innen = [von, bis] der Tasche entlang u. Teile mit «form» sind schräg; s und p geben dann nur den Umriss an.
// Stützen: u = Lage, seite = wo der Klotz sitzt (1 = danach, -1 = davor). frei = Ende ohne Nachbarlehne, dort kommt ein senkrechtes Endbrett dazu.
export const stuetzen = ({ innen: [a, b], nachbar = {} }) => { const n = Math.ceil((b - a - M.ply) / 450); return Array.from({ length: n + 1 }, (_, i) => ({ u: a + (b - a - M.ply) * i / n, seite: i ? -1 : 1, aussen: !i || i === n, frei: !i ? !nachbar.vor : i === n && !nachbar.nach })); };
// ecke = { vor, nach }: Höhe der Nachbarlehne über Eck, an der diese hier anstösst. Dann laufen Rückwand, Querholz und Vorderbrett bis zu ihr durch, das Vorderbrett mit schrägem Schnitt.
export function wandTeile(w) {
  const { innen, H, ecke = {} } = w, p = M.ply, y = M.fuss, t = [], [a, b] = innen, h = H - 10 - p, aussen = M.wand - p, n = neigung(H), c = Math.hypot(1, n), v0 = k => stuetzeVorne(k, H), vf = k => -wangenKante(k, H), L = b + (ecke.nach ? 2 * p : p), rund = Math.round; // L = Sitzkante am Ende
  stuetzen(w).forEach(({ u, seite, frei }, st) => {
    t.push({ ...T('Stütze', 'ply18', [p, h, rund(v0(h) + LEISTE * c + p)], [u, y, -p], [Math.ceil(h * c), LEISTE]), st, form: { art: 'stuetze', H, h } });
    t.push({ ...T('Klotz', 'kantholz', [M.kantholz, 100, M.kantholz], [seite > 0 ? u + p : u - M.kantholz, y, -p], [100]), st });
    if (frei) t.push({ ...T('Endbrett', 'ply18', [p, h - 100, LEISTE], [u + p * seite, y + 100, OBEN], [h - 100, LEISTE]), st });
  });
  const spanne = x => [ecke.vor ? -x : a, ecke.nach ? L + x : b], [q0, q1] = spanne(Math.floor(vf(h))), [r0, r1] = spanne(aussen), oben = h + p, [w0, w1] = spanne(rund(vf(oben)));
  t.push(T('Querholz', 'ply18', [q1 - q0, p, LEISTE], [q0, y + h, OBEN], [q1 - q0, LEISTE]));
  t.push(T('Rückleiste', 'ply18', [b - a - 164, LEISTE, p], [a + 82, y + 70, aussen - p], [b - a - 164, LEISTE]));
  t.push(T('Rückwand', 'ply5', [r1 - r0, oben - RUECK_AB, 5], [r0, y + RUECK_AB, aussen], [r1 - r0, oben - RUECK_AB]));
  t.push({ ...T('Vorderbrett', 'ply18', [w1 - w0, oben - VORNE_AB, p * c + n * (oben - VORNE_AB)], [w0, y + VORNE_AB, vf(VORNE_AB)], [w1 - w0, rund((oben - VORNE_AB) * c)]), form: { art: 'schraeg', H, kerbe: rund(n * (oben - VORNE_AB)), vor: !!ecke.vor, nach: !!ecke.nach } });
  return t;
}
// Enden, an denen die Lehne über Eck auf eine gleich hohe trifft. Dort laufen beide Hussen auf Gehrung zusammen, eine Seite X braucht es nicht
export const gehrungen = w => ['vor', 'nach'].filter(k => w.nachbar[k] === w.H).length;
export const hussenBreite = w => w.len + 40 + (w.ecke.vor === w.H ? M.wand : 0) + (w.ecke.nach === w.H ? M.wand : 0);
// Seite X der Husse, fertig: hinten gerade, unten auf dem Rahmen, oben schmaler
export const hussenTiefe = H => Math.round(M.wand - M.ply + 25 + wangenKante(H - 10, H)), hussenMitte = H => Math.round(M.wand - M.ply + 25 + wangenKante(VORNE_AB, H)), HUSSE_UNTEN = 150; // Mitte = an der Unterkante des Vorderbretts, dort ist die Lehne am tiefsten
export const RUECK_AB = 120; // die Rückwand steht auf der Zarge; innen steht eine Leiste 20 mm darüber vor, daran wird sie unten geschraubt
export const VORNE_AB = 240; // die Vorderbrett beginnt erst hinter dem Sitzpolster
// Schrauben der Lehne: äussere Stützen an Zarge oder Querbrett daneben, Klotz an Stütze und Querbrett, Endbrett an Stütze, Vorderbrett in Stützen und Querholz, Querholz von oben
// Lochbild auf dem Brett: [ab Vorderkante, ab unterem Ende]. lochLage rechnet es in Tiefe und Höhe im Rahmen um.
export const STUETZE_LOCH = [12, 36, 60, 84].flatMap(l => [[11, l], [59, l]]).concat([24, 48, 72].map(l => [35, l]));
export const lochLage = ([quer, laengs], H) => { const n = neigung(H), c = 1 / Math.hypot(1, n); return [-M.ply + (quer + laengs * n) * c, 9.6 + (laengs - quer * n) * c]; };
export const KLOTZ_LOCH = { aussen: [24, 62], mitte: [20, 58], tief: 27 }; // Höhen über der Unterkante, Abstand vom Querbrett
export function wandSchrauben(w) {
  const { innen, H } = w, y = M.fuss, o = [], h = H - 28, p = M.ply, n = neigung(H), c = 1 / Math.hypot(1, n), v0 = k => stuetzeVorne(k, H), W = stuetzen(w);
  W.forEach(({ u, seite, aussen, frei }, st) => {
    const S = (typ, zu, q, d) => o.push({ typ, zu, st, p: q, d }), innenseite = seite > 0 ? u + p : u, rueck = seite > 0 ? u : u + p, mk = seite > 0 ? u + p + 22 : u - 22;
    if (aussen) for (const q of STUETZE_LOCH) { const [v, k] = lochLage(q, H); S('4.5x30', 'stuetze', [innenseite, y + k, v], [-seite, 0, 0]); }
    for (const k of [34, 74]) S('4.5x50', 'querbrett', [mk, y + k, -2 * p], [0, 0, 1]);
    if (aussen) for (const [v, k] of KLOTZ_LOCH.aussen.map(k => [KLOTZ_LOCH.tief - p, k])) S('5x70', 'klotz', [seite > 0 ? u + p + M.kantholz : u - M.kantholz, y + k, v], [-seite, 0, 0]);
    else for (const [v, k] of KLOTZ_LOCH.mitte.map(k => [KLOTZ_LOCH.tief - p, k])) S('4.5x50', 'klotz', [rueck, y + k, v], [seite, 0, 0]);
    if (frei) for (const k of [250, h * .75]) S('3.5x16', 'rueckwand', [u + p / 2 + seite * p, y + k, M.wand - p + M.duenn], [0, 0, -1]);
    if (frei) for (const f of [.55, .74, .92]) { const k = h * f, v = (OBEN + Math.min(OBEN + LEISTE, v0(k) + LEISTE)) / 2; S('4.5x30', 'endbrett', [u + p / 2 + seite * 1.5 * p, y + k, v], [-seite, 0, 0]); }
    for (const f of [.1, .62]) { const k = VORNE_AB + (h - VORNE_AB) * f; S('4.5x50', 'vorderbrett', [u + 9, y + k, -wangenKante(k, H)], [0, -n * c, c]); }
    for (const v of [OBEN + 17, OBEN + 49]) S('4.5x50', 'querholz', [u + 9, y + h + p, v], [0, -1, 0]);
  });
  const [a, b] = innen; for (const f of b - a > 500 ? [.2, .5, .8] : [.35, .65]) o.push({ typ: '4.5x30', zu: 'rueckleiste', p: [a + (b - a) * f, y + 92, M.wand - 2 * p], d: [0, 0, 1] });
  for (const f of [.1, .36, .64, .9]) o.push({ typ: '3.5x16', zu: 'rueckwand', p: [a + (b - a) * f, y + h + 9, M.wand - p + M.duenn], d: [0, 0, -1] });
  for (const f of [.08, .5, .92]) o.push({ typ: '3.5x16', zu: 'rueckwand', p: [a + 82 + (b - a - 164) * f, y + RUECK_AB + 10, M.wand - p + M.duenn], d: [0, 0, -1] });
  for (const f of [.13, .37, .63, .87]) o.push({ typ: '4.5x50', zu: 'vorderbrett', p: [a + (b - a) * f, y + h + 9, -wangenKante(h + 9, H)], d: [0, 0, 1] });
  return o;
}

// ---------- Geometrie des Grundrisses. Modul: {id,x,z,w,d,top:'p'|'t',walls:{N,E,S,W}}
export const lang = (m, s) => (s === 'N' || s === 'S' ? m.w : m.d);
const schneidet = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;
export const feld = m => ({ x0: m.x, x1: m.x + m.w, z0: m.z, z1: m.z + m.d });

export function wandFeld(m, s, ext = {}) {
  const f = feld(m), t = M.wand, v = ext.vor ? t : 0, n = ext.nach ? t : 0;
  if (s === 'N') return { x0: f.x0 - v, x1: f.x1 + n, z0: f.z0 - t, z1: f.z0 };
  if (s === 'S') return { x0: f.x0 - v, x1: f.x1 + n, z0: f.z1, z1: f.z1 + t };
  if (s === 'W') return { x0: f.x0 - t, x1: f.x0, z0: f.z0 - v, z1: f.z1 + n };
  return { x0: f.x1, x1: f.x1 + t, z0: f.z0 - v, z1: f.z1 + n };
}

// Aussenecken gehören der Lehne an der langen Seite des Rahmens, denn dort läuft das Querbrett durch.
function ecken(m) {
  const quer = querLiegt(m.w, m.d, m.walls), ext = { N: {}, E: {}, S: {}, W: {} };
  for (const s of quer ? ['W', 'E'] : ['N', 'S']) if (m.walls[s]) { ext[s].vor = !!m.walls[quer ? 'N' : 'W']; ext[s].nach = !!m.walls[quer ? 'S' : 'E']; }
  return ext;
}

const hoeheVon = (m, s, hoehe) => HOEHEN[hoehe].wand + (M.polster > 160 ? 20 : 0);
// Wer trägt die Ecke? Die Lehne an der langen Seite («traegt»), die andere stösst an («ecke», mit der Höhe der tragenden)
function eckInfo(m, s, hoehe) {
  const x = s === 'N' || s === 'S', laengs = x !== querLiegt(m.w, m.d, m.walls), [vor, nach] = x ? ['W', 'E'] : ['N', 'S'], da = k => (m.walls[k] ? hoeheVon(m, k, hoehe) : 0), nachbar = { vor: da(vor), nach: da(nach) }, H = hoeheVon(m, s, hoehe), ab = n => (n >= H ? n : 0); // an einer niedrigeren Lehne endet die hohe gerade
  return laengs ? { ecke: {}, traegt: nachbar, nachbar } : { ecke: { vor: ab(nachbar.vor), nach: ab(nachbar.nach) }, traegt: {}, nachbar };
}
// Bereich der Tasche entlang der Lehne, ab dem Feldanfang gemessen
function tasche(m, s, ext) {
  const quer = querLiegt(m.w, m.d, m.walls), laengs = (s === 'N' || s === 'S') !== quer, p = M.ply, [vor, nach] = s === 'N' || s === 'S' ? ['W', 'E'] : ['N', 'S'], l = lang(m, s);
  if (laengs) return [p, l + (ext.vor ? M.wand : 0) + (ext.nach ? M.wand : 0) - p];
  return [m.walls[vor] ? 2 * p : p, l - (m.walls[nach] ? 2 * p : p)];
}
export function waende(mods, hoehe = 'klassisch') {
  const out = [];
  for (const m of mods) {
    const ext = ecken(m);
    for (const s of SEITEN) if (m.walls[s]) {
      const l = lang(m, s) + (ext[s].vor ? M.wand : 0) + (ext[s].nach ? M.wand : 0);
      out.push({ m, s, art: m.walls[s], len: l, H: hoeheVon(m, s, hoehe), innen: tasche(m, s, ext[s]), ...eckInfo(m, s, hoehe), // kürzere Füsse gleicht die Lehne zum Teil aus
        feld: wandFeld(m, s, ext[s]) });
    }
  }
  return out;
}

export function kissen(mods, hoehe = 'klassisch') {
  const out = [], K = KISSEN_TIEF;
  for (const m of mods) {
    if (m.top !== 'p') continue;
    const hat = s => m.walls[s] === 'L', n = hat('N'), s = hat('S') && !(n && m.d < 800);
    const w = hat('W'), e = hat('E') && !(w && m.w < 800), f = feld(m);
    const z0 = f.z0 + (n ? K : 0), z1 = f.z1 - (s ? K : 0);
    if (n) out.push({ m, s: 'N', len: m.w, feld: { ...f, z1: f.z0 + K } });
    if (s) out.push({ m, s: 'S', len: m.w, feld: { ...f, z0: f.z1 - K } });
    if (z1 - z0 >= 400) {
      if (w) out.push({ m, s: 'W', len: z1 - z0, feld: { x0: f.x0, x1: f.x0 + K, z0, z1 } });
      if (e) out.push({ m, s: 'E', len: z1 - z0, feld: { x0: f.x1 - K, x1: f.x1, z0, z1 } });
    }
  }
  return out.map(k => ({ ...k, H: HOEHEN[hoehe].kissen }));
}

const nachbarn = (a, b) => verbindungen([a, b]).length > 0;

// Räumt verdeckte Wände weg. Liefert null, wenn alles passt, sonst den Grund.
export function pruefe(mods) {
  for (let i = 0; i < mods.length; i++) for (let j = i + 1; j < mods.length; j++)
    if (schneidet(feld(mods[i]), feld(mods[j]))) return tr('Da steht schon ein Modul.');
  for (const m of mods) for (const s of SEITEN)
    if (m.walls[s] && mods.some(o => o !== m && schneidet(wandFeld(m, s), feld(o)))) m.walls[s] = null;
  for (const m of mods) if (SEITEN.every(s => m.walls[s])) return tr('Vier Seitenteile um einen Sitz: da kommt niemand mehr hinein.');
  for (const m of mods) if (m.w + m.d < 1600 && SEITEN.some(s => m.walls[s]) && !mods.some(o => o !== m && nachbarn(m, o)))
    return tr('Ein halber Sitz mit Seitenteil kippt allein. Er braucht einen Nachbarn.');
  const w = waende(mods);
  for (let i = 0; i < w.length; i++) {
    for (let j = i + 1; j < w.length; j++) if (schneidet(w[i].feld, w[j].feld)) return tr('Hier würden zwei Seitenteile ineinanderstehen.');
    if (mods.some(o => schneidet(w[i].feld, feld(o)))) return tr('Für die Ecke dieses Seitenteils fehlt der Platz.');
  }
  return null;
}

export function masse(mods, hoehe) {
  const f = [...mods.map(feld), ...waende(mods, hoehe).map(w => w.feld)];
  if (!f.length) return { x0: 0, x1: 0, z0: 0, z1: 0, b: 0, t: 0, h: 0 };
  const r = { x0: Math.min(...f.map(a => a.x0)), x1: Math.max(...f.map(a => a.x1)), z0: Math.min(...f.map(a => a.z0)), z1: Math.max(...f.map(a => a.z1)) };
  const h = Math.max(SITZ, ...waende(mods, hoehe).map(w => M.fuss + w.H), ...kissen(mods, hoehe).map(k => SITZ + k.H));
  return { ...r, b: r.x1 - r.x0, t: r.z1 - r.z0, h };
}

// Matratzen 80 × 200: nur dort, wo sie genau auf ganzen Rahmen liegen. Sucht die Verteilung mit den meisten Matratzen.
export function matratzen(mods) {
  if (polsterArt === 'schaum') return [];
  const p = mods.filter(m => m.top === 'p'), platz = [];
  for (const m of p) for (const [w, d] of [[800, 2000], [2000, 800]]) {
    const r = { x0: m.x, x1: m.x + w, z0: m.z, z1: m.z + d }, drin = p.filter(o => schneidet(feld(o), r));
    if (drin.every(o => o.x >= r.x0 && o.x + o.w <= r.x1 && o.z >= r.z0 && o.z + o.d <= r.z1) && drin.reduce((a, o) => a + o.w * o.d, 0) === w * d) platz.push({ ...r, w, d, mods: drin });
  }
  let best = [], schritte = 0;
  const suche = (i, da) => {
    if (da.length > best.length) best = da;
    if (i >= platz.length || da.length + platz.length - i <= best.length || ++schritte > 20000) return;
    if (!da.some(b => schneidet(b, platz[i]))) suche(i + 1, [...da, platz[i]]);
    suche(i + 1, da);
  };
  suche(0, []); return best;
}

// Grösste zusammenhängende Polsterfläche ohne Rückenkissen
export function liegeflaeche(mods) {
  const zellen = new Set(), xs = new Set(), zs = new Set();
  for (const m of mods) if (m.top === 'p') for (let x = m.x; x < m.x + m.w; x += 400) for (let z = m.z; z < m.z + m.d; z += 400) { zellen.add(x + '|' + z); xs.add(x); zs.add(z); }
  let best = [0, 0];
  for (const x of xs) for (const z of zs) {
    let maxB = Infinity;
    for (let h = 1; zellen.has(x + '|' + (z + (h - 1) * 400)); h++) {
      let b = 0; while (b < maxB && zellen.has((x + b * 400) + '|' + (z + (h - 1) * 400))) b++;
      maxB = b; if (b * h > best[0] * best[1] / 160000) best = [b * 400, h * 400];
    }
  }
  return best.sort((a, b) => a - b);
}

// Klemmen zwischen Nachbarn, von unten über beide Rahmenbretter. x, z auf der Fuge, y = Unterkante Rahmen.
export function verbindungen(mods) {
  const aus = [], treffe = (a, la, b, lb) => KLEMMEN(la).map(v => a + v).filter(v => KLEMMEN(lb).some(q => b + q === v)), y = M.fuss;
  for (const a of mods) for (const b of mods) {
    if (a.x + a.w === b.x) aus.push(...treffe(a.z, a.d, b.z, b.d).map(z => ({ x: b.x, z, y, normal: 'x', a, b })));
    if (a.z + a.d === b.z) aus.push(...treffe(a.x, a.w, b.x, b.w).map(x => ({ x, z: b.z, y, normal: 'z', a, b })));
  }
  return aus;
}
export const reihenfolge = mods => [...mods].sort((p, q) => p.x + p.z - q.x - q.z || p.x - q.x);

// ---------- Holzschrauben mit Lage: p = Kopf, d = Richtung. Quelle für Animation und Stückzahl. Alles von innen, aussen ist nichts zu sehen.
export const FUSS_LANG = [40, 85], FUSS_KURZ = [52, 70], STEG_RAHMEN = [55, 75], STEG_SEITE = [42, 88]; // Höhen über der Unterkante der Zarge
export function sitzSchrauben(w, d, walls = KEINE) {
  const { quer, q, L, D, x0, x1, z0, z1 } = lage(w, d, walls), y = M.fuss, o = [], S = (typ, zu, p, r) => o.push({ typ, zu, p, d: r });
  // Ohne Tiefenanschlag: Fuss oder Klotz 44 + Leiste 18 + Zarge 18 = 80 mm, die Schraube ist 70 mm lang.
  const i = 2 * M.ply + M.kantholz, m = i - M.kantholz / 2;
  for (const x of [x0 + m, x1 - m]) for (const h of FUSS_LANG) { S('5x70', 'fussLang', [x, y + h, z0 + i], [0, 0, -1]); S('5x70', 'fussLang', [x, y + h, z1 - i], [0, 0, 1]); }
  for (const z of [z0 + m, z1 - m]) for (const h of FUSS_KURZ) { S('5x70', 'fussKurz', [x0 + i, y + h, z], [-1, 0, 0]); S('5x70', 'fussKurz', [x1 - i, y + h, z], [1, 0, 0]); }
  const leiste = l => (l >= 800 ? [130, 260, 540, 670] : [130, 270]);
  if (!q.N) for (const x of leiste(L)) S('4.5x30', 'leiste', [x, y + 65, 36], [0, 0, -1]);
  if (!q.S) for (const x of leiste(L)) S('4.5x30', 'leiste', [x, y + 65, D - 36], [0, 0, 1]);
  if (!q.W) for (const z of leiste(D)) S('4.5x30', 'leiste', [36, y + 65, z], [-1, 0, 0]);
  if (!q.E) for (const z of leiste(D)) S('4.5x30', 'leiste', [L - 36, y + 65, z], [1, 0, 0]);
  // Eckstücke: eines neben dem Fuss verschraubt, das andere verschwindet hinter ihm
  for (const [sx, x, r] of [['W', x0, 1], ['E', x1, -1]]) for (const [sz, z, q2] of [['N', z0, 1], ['S', z1, -1]]) if (q[sz] || q[sx]) {
    const aX = (u, h) => S('4.5x30', 'leiste', [x + r * 36, y + h, z + q2 * u], [-r, 0, 0]), aZ = (u, h) => S('4.5x30', 'leiste', [x + r * u, y + h, z + q2 * 36], [0, 0, -q2]);
    for (const h of [45, 85]) q[sz] ? aZ(89, h) : aX(89, h);
    for (const [u, h] of [[44, 37], [72, 92]]) q[sz] ? aX(u, h) : aZ(u, h);
  }
  if (D > 400) for (const [r, xi, a, lehne] of [[1, i, 0, q.W], [-1, L - i, L, q.E]]) { // je Ende ein Klotz; der Steg wird seitlich daran geschraubt
    for (const h of STEG_RAHMEN) lehne ? S('4.5x50', 'klotzLehne', [a + r * M.ply, y + h, D / 2 + 31], [r, 0, 0]) : S('5x70', 'klotz', [xi, y + h, D / 2 + 31], [-r, 0, 0]); // am Querbrett von hinten, solange es noch nicht eingebaut ist
    for (const h of STEG_SEITE) S('4.5x50', 'steg', [xi - r * 22, y + h, D / 2 - 9], [0, 0, 1]);
  }
  return quer ? o.map(drehe) : o;
}

// ---------- Verschnitt: Reihen über die Tafel (Längsschnitt, dann ablängen – so sägt auch der Baumarkt)
export function packe(teile, L, B, fuge = 0, nurGleiche = false) {
  const tafeln = [];
  for (const t of [...teile].sort((a, b) => b.b - a.b || b.l - a.l)) {
    if (t.l > L || t.b > B) throw new Error(`Teil ${t.name} ${t.l}×${t.b} passt nicht auf ${L}×${B}`);
    let ziel = null;
    for (const tf of tafeln) { ziel = tf.reihen.find(r => (nurGleiche ? r.b === t.b : r.b >= t.b) && r.x + t.l <= L); if (ziel) break; }
    if (!ziel) {
      let tf = tafeln.find(f => f.y + t.b <= B);
      if (!tf) tafeln.push(tf = { y: 0, reihen: [], teile: [] });
      ziel = { b: t.b, x: 0, y: tf.y, tf }; tf.reihen.push(ziel); tf.y += t.b + fuge;
    }
    ziel.tf.teile.push({ ...t, x: ziel.x, y: ziel.y }); ziel.x += t.l + fuge;
  }
  return tafeln;
}

// Wie packe, füllt aber auch Restflächen neben kurzen Teilen (durchgehende Schnitte, für Stoff und dünne Platten)
export function packeRest(teile, L, B, fuge = 0) {
  const tafeln = [];
  for (const t of [...teile].sort((a, b) => b.b - a.b || b.l - a.l)) {
    if (t.l > L || t.b > B) throw new Error(`Teil ${t.name} ${t.l}×${t.b} passt nicht auf ${L}×${B}`);
    let tf, i = -1;
    for (tf of tafeln) {
      tf.frei.sort((a, b) => a.y + t.b - (b.y + t.b) || a.l - b.l);
      i = tf.frei.findIndex(f => f.l >= t.l && f.b >= t.b); if (i >= 0) break;
    }
    if (i < 0) { tafeln.push(tf = { y: 0, teile: [], frei: [{ x: 0, y: 0, l: L, b: B }] }); i = 0; }
    const [f] = tf.frei.splice(i, 1);
    tf.teile.push({ ...t, x: f.x, y: f.y }); tf.y = Math.max(tf.y, f.y + t.b);
    tf.frei.push({ x: f.x + t.l + fuge, y: f.y, l: f.l - t.l - fuge, b: t.b }, { x: f.x, y: f.y + t.b + fuge, l: f.l, b: f.b - t.b - fuge });
    tf.frei = tf.frei.filter(r => r.l > 0 && r.b > 0);
  }
  return tafeln;
}

// Dünne Platten: Maserung egal, darum jede Sorte probeweise hochkant. Gewinnt, was am wenigsten Tafeln braucht
export function packeGedreht(teile, L, B, fuge) {
  const arten = [...new Set(teile.map(t => t.kenn))].slice(0, 7); let best = null;
  for (let w = 0; w < 1 << arten.length; w++) { const p = packeRest(teile.map(t => (w >> arten.indexOf(t.kenn) & 1 && t.l <= B && t.b <= L ? { ...t, l: t.b, b: t.l } : t)), L, B, fuge), wert = p.length * 1e5 + (p.at(-1)?.y ?? 0); if (!best || wert < best.wert) best = { wert, p }; }
  return best.p;
}
export const BAHN = 1340; // nutzbare Breite von 140er-Stoff: ohne Webkanten, nach dem Waschen
export const umschlag = ph => Math.max(0, Math.min(40, Math.floor((BAHN - 840 - 2 * ph) / 2))); // so weit greift die Matratzenhülle unten herum
// Hussen und Kissenhüllen dürfen quer auf der 140er-Bahn liegen, wenn das kürzer wird (je Sorte einheitlich)
export function packeStoff(teile) {
  let best = null;
  const frei = ['Matratze Unten', 'Husse', 'Kissen Hülle', 'Sitz Hülle', 'Sitz Unten', 'Kissen Unten'].filter(n => teile.some(t => t.name === n));
  for (let w = 0; w < 1 << frei.length; w++) {
    const quer = frei.filter((_, i) => w >> i & 1);
    const t = teile.map(a => (quer.includes(a.name) && a.b <= BAHN ? { ...a, l: a.b, b: a.l } : a)), p = packeRest(t, BAHN, 1e7)[0];
    if (p && (!best || p.y < best.y)) best = p;
  }
  return best ?? { y: 0, teile: [] };
}

// Nutzbare Fläche nach dem Besäumen: je 10 mm Rand rundum
export const RAND = 10;
export const STOFFKENN = { 'Matratze Hülle': 'MA', 'Matratze Ende': 'ME', 'Matratze Unten': 'MU', 'Sitz Unten': 'UU', 'Kissen Unten': 'YU', 'Sitz Hülle': 'U', 'Sitz Seite': 'V', Husse: 'W', 'Husse Seite': 'X', 'Kissen Hülle': 'Y', 'Kissen Seite': 'Z', 'Kissen Lasche': 'ZL', Rahmen: 'RB' };
// Stand 27.12.2026. Schaum, Kantholz und M8 nach gefundenen Preisen (siehe pruefung.md), Birke, Möbelstoff und Kleinteile angenommen.
export const PREISE = { m18: 100, m22: 125, m25: 150, ply18: 160, ply5: 65, kantholz: 16.6, kern: 230, auflage: 70, ruecken: 173, wandschaum: 22, stoff: 35, unterstoff: 8, vlies: 6, m8: .6, holzschraube: .12, reiss: 3, klett: 2.5, zwinge: 5, gurt: 1.5, klein: 100 };

export function stueckliste(mods, hoehe = 'klassisch', preise = PREISE, rahmenStoff = false, lattenKaufen = false) {
  const teile = [], schaum = { kern: [], auflage: [], ruecken: [] }, stoff = [], unter = [], schrauben = {}, W = waende(mods, hoehe), K = kissen(mods, hoehe);
  const st = (name, b, l) => stoff.push({ name, b: l, l: b }); // Reihen laufen quer über die 140er-Bahn
  const un = (name, b, l) => unter.push({ name, b: l, l: b });
  const zaehle = l => l.forEach(e => (schrauben[e.typ] = (schrauben[e.typ] ?? 0) + 1));
  let vlies = 0, reiss = 0, klett = 0, gurt = 0;
  const matten = matratzen(mods), bedeckt = new Set(matten.flatMap(q => q.mods));
  for (const _ of matten) { // Bezug über den eigenen Bezug der Matratze; greift unten herum, so weit die 140er-Bahn reicht
    const h = M.polster, u = umschlag(h);
    st('Matratze Hülle', 840 + 2 * h + 2 * u, 2040); st('Matratze Ende', h + 40, 840); st('Matratze Ende', h + 40, 840); un('Matratze Unten', 840 - 2 * u, 2040);
    reiss += 2050; klett += 3800;
  }
  for (const m of mods) {
    const L = Math.max(m.w, m.d), D = Math.min(m.w, m.d), ph = M.polster;
    teile.push(...sitzTeile(m.w, m.d, m.walls)); zaehle(sitzSchrauben(m.w, m.d, m.walls)); gurt += 2 * (L + 100); schrauben['3.5x16'] = (schrauben['3.5x16'] ?? 0) + 14; // Latten auf die Gurte
    // Rahmenbezug: ein Band aus vier Streifen, hält aussen mit Klett oben und unten, je 20 mm Saum; beim Tisch ein zweites um den Kasten
    if (rahmenStoff) { const ba = bauart(m), r = masse([modul(0, 0, ba.w, ba.d, ba.q)], hoehe); for (const l of [r.b + 80, r.b, r.t, r.t]) st('Rahmen', 160, l + 40); klett += 4 * (r.b + r.t); if (m.top === 't') { const [tl, td] = tischTeile(m.w, m.d, m.walls).find(t => t.name === 'Tischplatte').cut; for (const l of [tl + 80, tl, td, td]) st('Rahmen', 180, l + 40); klett += 4 * (tl + td); } }
    if (m.top === 't') { teile.push(...tischTeile(m.w, m.d, m.walls)); gurt += 300; schrauben['4.5x30'] += 24; schrauben['4x20'] = (schrauben['4x20'] ?? 0) + 4; continue; }
    if (bedeckt.has(m)) continue;
    schaum.kern.push({ name: tr('Sitz'), l: D, b: L }); schaum.auflage.push({ name: tr('Sitz'), l: D, b: L });
    // Hülle fertig 10 mm kleiner als der Schaum, damit sie spannt. Möbelstoff oben und rundum, er greift 40 mm unter das Polster.
    st('Sitz Hülle', L + 30, D + 100 + 2 * ph); st('Sitz Seite', ph + 35, D + 30); st('Sitz Seite', ph + 35, D + 30); un('Sitz Unten', L + 30, D - 50);
    vlies += 2 * (D + ph) * L + 2 * ph * D; reiss += L + 50; klett += 2 * (L - 60);
  }
  for (const w of W) {
    teile.push(...wandTeile(w)); zaehle(wandSchrauben(w)); schrauben['3.5x16'] += 8; // Enden der Klettbänder
    // Husse in einer Bahn: vorne ab Unterkante Vorderbrett, oben herum, hinten bis auf den Rahmen; je Ende 40 mm Umschlag
    st('Husse', hussenBreite(w), Math.round((w.H - VORNE_AB) * 1.02 + hussenTiefe(w.H) + w.H - 120 + 80)); for (let i = gehrungen(w); i < 2; i++) st('Husse Seite', hussenMitte(w.H) + 40, w.H - 60);
    klett += 2 * w.len;
  }
  for (const k of K) {
    schaum.ruecken.push({ name: 'Rücken', l: k.H, b: k.len }); schaum.auflage.push({ name: 'Rücken', l: k.H, b: k.len });
    // Möbelstoff vorne, oben und auf dem sichtbaren Teil hinten; Unterseite, untere 25 cm hinten und Lasche aus Unterstoff
    st('Kissen Hülle', k.len + 30, 2 * k.H + KISSEN - 250 + 25); st('Kissen Seite', KISSEN + 35, k.H + 35); st('Kissen Seite', KISSEN + 35, k.H + 35);
    un('Kissen Unten', k.len + 30, KISSEN + 285); un('Kissen Lasche', k.len + 30, 190);
    vlies += 2 * (k.H + KISSEN) * k.len; reiss += k.len + 50;
  }

  const zu = mat => teile.filter(t => t.mat === mat && !(lattenKaufen && t.name === 'Latte')).map(t => ({ name: t.name, kenn: t.kenn, l: t.cut[0], b: t.cut[1] ?? 44 }));
  const plan = {
    ply18: packe(zu('ply18'), 2500 - 2 * RAND, 1250 - 2 * RAND, 4, true), ply5: packeGedreht(zu('ply5'), 2500 - 2 * RAND, 1250 - 2 * RAND, 4), kantholz: packe(zu('kantholz'), 2390, 44, 4),
    kern: packe(schaum.kern, 2000, 800), auflage: packe(schaum.auflage, 2000, 800),
    ruecken: packe(schaum.ruecken, 2000, 800),
    stoff: packeStoff(stoff), unter: packeStoff(unter),
  };
  const gruppen = {};
  for (const t of teile) { (gruppen[t.kenn] ??= { mat: t.mat, name: t.name, kenn: t.kenn, cut: t.cut, n: 0 }).n++; }
  const sMod = verbindungen(mods).length, m = v => Math.ceil(v / 100) / 10;
  const stoffM = m(plan.stoff.y * 1.05); // 5 % fürs Einlaufen beim Vorwaschen
  const wandflaeche = W.reduce((a, w) => a + ((w.H - VORNE_AB) * 1.02 + 90 + w.H - 120) * w.len + 4 * 150 * (w.H - 120), 0) * 1.1; // Stirnseiten doppelt
  // Die letzte Birkenplatte wird nur so breit gekauft wie nötig (auf 10 cm gerundet)
  const letzte = plan.ply18.at(-1), breit = letzte ? Math.min(1250, Math.ceil((letzte.y + 20) / 100) * 100) : 0, tafeln = plan.ply18.length - 1 + breit / 1250;
  const flaeche = pl => pl.flatMap(t => t.teile).reduce((n, t) => n + t.l * t.b, 0) / 1.6e6; // Schaum wird auf Mass verkauft
  const kauf = [
    ['ply18', tr`Birkensperrholz 18 mm, 250 × 125 cm${breit && breit < 1250 ? tr`, letzte Tafel nur 250 × ${breit / 10} cm` : ''}`, plan.ply18.length, tr('Tafeln'), tafeln],
    ['ply5', tr`Pappelsperrholz 5 mm, 250 × 125 cm`, plan.ply5.length, tr('Tafeln')],
    ['kantholz', tr('Rahmenholz 44 × 44 mm gehobelt, 240 cm'), plan.kantholz.length, tr('Stück')],
    [polsterArt, tr`Matratze 80 × 200 cm, ${M.polster / 10} cm hoch, fest, Richtpreis`, matten.length, tr('Stück')],
    ['kern', tr`Kaltschaum RG 40, 5 kPa, ${M.kern / 10} cm, 200 × 80 cm (Sitzkern)`, plan.kern.length, tr('Platten'), flaeche(plan.kern) * M.kern / 120],
    ['auflage', tr('Kaltschaum RG 35, 2 bis 2,5 kPa, 4 cm, 200 × 80 cm (Auflage, Rückenkissen vorne)'), plan.auflage.length, tr('Platten'), flaeche(plan.auflage)],
    ['ruecken', tr('Schaum RG 30, 1,5 bis 2 kPa, 10 cm, 200 × 80 cm (Rücken)'), plan.ruecken.length, tr('Platten'), flaeche(plan.ruecken)],
    ['wandschaum', tr('Schaum 1 cm, 200 × 100 cm (Polster der Lehnen)'), Math.ceil(wandflaeche / 2e6), tr('Platten')],
    ['stoff', tr('Möbelstoff 140 cm breit, waschbar, ab 30 000 Martindale'), stoffM, 'm'],
    ['unterstoff', tr('Einfacher Baumwollstoff 140 cm breit (Unterseiten, Laschen)'), m(plan.unter.y * 1.05), 'm'],
    ['vlies', tr('Polstervlies, 150 cm breit'), m(vlies * 1.15 / 1500), 'm'],
    ['reiss', tr('Endlosreissverschluss mit Schiebern'), m(reiss * 1.05), 'm'],
    ['klett', tr('Klettband 25 mm: Hakenseite selbstklebend, Flauschseite zum Annähen, von beiden je'), m(klett * 1.08), 'm'],
    ['gurt', tr('Gurtband 30 bis 40 mm (Rollroste)'), m(gurt), 'm'],
    ['zwinge', tr('Schraubzwinge, 100 mm Spannweite, 50 mm Ausladung (hält zwei Sitze zusammen)'), sMod, tr('Stück')],
    ...Object.entries(schrauben).map(([t, n]) => ['holzschraube', tr`Holzschraube ${dez(t).replace('x', ' × ')}${/^(4x20|3.5x16)$/.test(t) ? '' : tr(', Teilgewinde')} (mit 10 % Reserve)`, Math.ceil(n * 1.1 / 10) * 10, tr('Stück')]),
    ['klein', tr('Holzleim, Sprühkleber, dünne Folie zum Einziehen der Polster, Garn, Schleifpapier, Holzöl, Holzbeize für die Füsse, Filzgleiter'), mods.length ? 1 : 0, 'pauschal'],
  ].filter(k => k[2] > 0).map(([key, text, n, e, anteil]) => ({ key, text, n, e, chf: (anteil ?? n) * preise[key] }));
  const vol = t => (t.cut[1] ? t.cut[0] * t.cut[1] * (t.mat === 'ply18' ? 18 : 5) : t.s[0] * t.s[1] * t.s[2]) / 1e9;
  const gewicht = teile.reduce((g, t) => g + vol(t) * (t.mat === 'ply18' ? 680 : 480), 0) +
    mods.filter(m => m.top === 'p').reduce((g, m) => g + m.w * m.d * M.polster / 1e9 * 45, 0) + K.reduce((g, k) => g + k.len * k.H * KISSEN / 1e9 * 30, 0) + stoffM * 0.6;
  return { gruppen: Object.values(gruppen).sort((a, b) => a.kenn[0].localeCompare(b.kenn[0]) || b.cut[0] - a.cut[0]), schrauben, plan, kauf, stoffM, summe: kauf.reduce((s, k) => s + k.chf, 0), gewicht, waende: W, kissen: K, matten, klemmen: sMod, letzteBreite: breit };
}

// ---------- Vorlagen
let nr = 0;
export const modul = (x, z, w = 800, d = 800, walls = '----', top = 'p') => ({ id: ++nr, x, z, w, d, top, walls: Object.fromEntries(SEITEN.map((s, i) => [s, walls[i] === '-' ? null : walls[i] === 'A' ? 'W' : walls[i]])) });
const m = (x, z, w, d, wl, t) => [x * 10, z * 10, w * 10, d * 10, wl, t];
export const VORLAGEN = {
  recamiere: { name: tr('Récamiere'), info: tr('Mit langer Liegefläche'), mm: [m(0, 0, 80, 80, 'L--L'), m(0, 80, 80, 80, '----'), m(0, 160, 80, 40, '----'), m(80, 0, 80, 80, 'L---'), m(160, 0, 80, 80, 'L---'), m(240, 0, 40, 80, 'LL--')], m: [m(0, 0, 80, 80, 'L--L'), m(0, 80, 80, 80, '----'), m(0, 160, 80, 40, '----'), m(80, 0, 80, 80, 'L---'), m(160, 0, 80, 80, 'LL--')] },
  zwei: { name: tr('Zwei Lümmelecken'), info: tr('Links und rechts gleichwertig'), mm: [m(0, 0, 80, 80, 'L--L'), m(0, 80, 80, 80, '----'), m(0, 160, 80, 40, '----'), m(80, 0, 80, 80, 'L---'), m(160, 0, 80, 80, 'L---'), m(240, 0, 40, 80, 'L---'), m(280, 0, 80, 80, 'LL--'), m(280, 80, 80, 80, '----'), m(280, 160, 80, 40, '----')], m: [m(0, 0, 80, 80, 'L--L'), m(0, 80, 80, 80, '----'), m(0, 160, 80, 40, '----'), m(80, 0, 80, 80, 'L---'), m(160, 0, 80, 80, 'LL--'), m(160, 80, 80, 80, '----'), m(160, 160, 80, 40, '----')] },
  drei: { name: tr('Dreisitzer'), info: tr('Gerade, klassisch'), mm: [m(0, 0, 80, 80, 'L--L'), m(80, 0, 80, 80, 'L---'), m(160, 0, 40, 80, 'LL--')], m: [m(0, 0, 80, 80, 'L--L'), m(80, 0, 80, 80, 'L---'), m(160, 0, 80, 80, 'LL--')] },
  ecke: { name: tr('Ecksofa'), info: tr('Platz für alle'), mm: [m(0, 0, 80, 80, 'L--L'), m(0, 80, 80, 80, '---L'), m(0, 160, 80, 40, '--LL'), m(80, 0, 80, 80, 'L---'), m(160, 0, 80, 80, 'L---'), m(240, 0, 40, 80, 'LL--')], m: [m(0, 0, 80, 80, 'L--L'), m(80, 0, 80, 80, 'L---'), m(160, 0, 80, 80, 'LL--'), m(0, 80, 80, 80, '---L'), m(0, 160, 80, 80, '--LL')] },
  sessel: { name: tr('Sessel + Hocker'), info: tr('Der kleinste Anfang'), m: [m(0, 0, 80, 80, 'LW-W'), m(0, 120, 80, 40, '----')] },
  tisch: { name: tr('Sofa mit Tisch'), info: tr('Ablage statt Armlehne'), mm: [m(0, 0, 80, 80, 'L--L'), m(80, 0, 80, 80, 'L---'), m(160, 0, 40, 80, 'L---'), m(200, 0, 40, 80, 'W---', 't')], m: [m(0, 0, 80, 80, 'L--L'), m(80, 0, 80, 80, 'L---'), m(160, 0, 40, 80, 'W---', 't')] },
};
// «mm»: dieselbe Idee in 2-Meter-Stücken, damit überall ganze Matratzen liegen
export const ausVorlage = k => (polsterArt === 'schaum' ? VORLAGEN[k].m : VORLAGEN[k].mm ?? VORLAGEN[k].m).map(a => modul(...a));
export const kodiere = mods => mods.map(m => [m.x / 400, m.z / 400, m.w / 400, m.d / 400, m.top, SEITEN.map(s => m.walls[s] || '-').join('')].join(',')).join(';');
export function dekodiere(t) {
  if (!t) return null;
  const mods = [];
  for (const teil of t.split(';').slice(0, 60)) {
    const [x, z, w, d, top, wl] = teil.split(','), z4 = [x, z, w, d].map(Number);
    if (!z4.every(Number.isInteger) || Math.abs(z4[0]) > 50 || Math.abs(z4[1]) > 50 || ![1, 2].includes(z4[2]) || ![1, 2].includes(z4[3]) || z4[2] + z4[3] < 3 || !/^[pt]$/.test(top) || !/^[LWA-]{4}$/.test(wl)) return null;
    mods.push(modul(...z4.map(v => v * 400), wl, top));
  }
  return pruefe(mods) ? null : mods;
}

// ---------- Ein Sitz, mit oder ohne Lehnen. Gleiche Bauarten werden zusammengefasst und in eine Lage gedreht (Lehne hinten, Ecke hinten links).
export function bauart(m) {
  let w = m.w, d = m.d, q = SEITEN.map(k => (m.walls[k] ? 'L' : '-')).join(''), best = null; const wert = t => (t[0] !== '-' ? 8 : 0) + (t[3] !== '-' ? 4 : 0) + (t[1] !== '-' ? 2 : 0) + (t[2] !== '-' ? 1 : 0) + (t[0] === 'L' ? .5 : 0);
  for (let i = 0; i < 4; i++) { if (w >= d && (!best || wert(q) > wert(best.q))) best = { w, d, q }; q = q[3] + q.slice(0, 3); [w, d] = [d, w]; }
  const n = [...best.q].filter(c => c !== '-').length, ecke = n === 2 && best.q[0] !== '-' && (best.q[3] !== '-' || best.q[1] !== '-'), halb = best.d < 800, a = halb ? tr('Halber Sitz') : tr('Sitz');
  return { ...best, key: [best.w, best.d, best.q].join(), name: n === 0 ? a : n === 1 ? tr`${a} mit Lehne` : ecke ? (halb ? tr`Halbe Ecke ${best.q[3] !== '-' ? tr('links') : tr('rechts')}` : tr('Ecke')) : n === 2 ? tr`${a} mit zwei Lehnen` : halb ? tr('Halber Sessel') : tr('Sessel') };
}
export const holzKg = teile => teile.reduce((g, t) => g + (t.cut[1] ? t.cut[0] * t.cut[1] * (t.mat === 'ply18' ? 18 : 5) : t.s[0] * t.s[1] * t.s[2]) / 1e9 * (t.mat === 'ply18' ? 680 : 480), 0);
