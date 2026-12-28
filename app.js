import * as THREE from 'three';
import { tr, dez, EN } from './sprache.js';
import * as S from './system.js';
import { BEISPIELE, WORAUF } from './matratzen.js';
import { STOFFE, RAHMEN, fussFarbe, packe, packeAus, ausHash } from './zustand.js';
import { renderer, scene, kamera, orbit, sonne, gruppe, mat, hof, merke, polster, keder, kiste, setze, rahmenBezug, abstand, versatzRand, klemme, lehnenGruppe, lehnenTeil, lehnePolster, kissenGruppe, kissenGeo } from './szene.js';

const $ = id => document.getElementById(id);

// ---------- Zustand
let z = { mods: S.ausVorlage('recamiere'), stoff: 'nebel', rahmen: 'birke', hoehe: 'klassisch', fuss: 'normal', polster: 'schaum', fusston: 'dunkel' };
let dreckig = true, griffe = [], wahl = null, modus = 'fertig', explo = 0, ohneKissen = false, vorlage = 'recamiere';
let preise = { ...S.PREISE };
try { preise = { ...preise, ...JSON.parse(localStorage.getItem('achtzig-preise-2') || '{}') }; } catch { /* ohne Speicher */ }
const packen = () => packe(z);
function auspacken(t) { const n = packeAus(t); if (n) z = n; return !!n; }
if (location.hash.length > 1 && auspacken(ausHash())) vorlage = null;
let letzter = packen(); const verlauf = [];

const RICHTUNG = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };

function baue() {
  gruppe.clear();
  const R = RAHMEN[z.rahmen], farbe = STOFFE[z.stoff][1], fertig = modus === 'fertig', holz = modus === 'holz', e = explo;
  mat.stoff.color.set(farbe); mat.naht.color.set(farbe).multiplyScalar(.72);
  mat.holz.color.set(R[1] ?? RAHMEN.birke[1]); mat.fuss.color.set(fussFarbe(z));
  const g = S.masse(z.mods, z.hoehe), mx = (g.x0 + g.x1) / 20, mz = (g.z0 + g.z1) / 20;
  const versatz = m => [((m.x + m.w / 2) / 10 - mx) * e * .55, ((m.z + m.d / 2) / 10 - mz) * e * .55];

  const matten = S.matratzen(z.mods), bedeckt = new Set(matten.flatMap(q => q.mods)), pol = S.M.polster / 10;
  if (!holz) for (const q of matten) { // eine Matratze liegt über mehreren Rahmen
    const vs = q.mods.map(versatz), vx = vs.reduce((a, v) => a + v[0], 0) / vs.length, vz = vs.reduce((a, v) => a + v[1], 0) / vs.length, w = q.w / 10, t = q.d / 10, y = S.SITZ / 10 - pol + e * 30, d = { mod: q.mods[0].id };
    const o = new THREE.Group(); o.position.set((q.x0 + q.w / 2) / 10 + vx, y, (q.z0 + q.d / 2) / 10 + vz); gruppe.add(o);
    setze(polster(w - .4, pol, t - .4, 2.6, 1.1), fertig ? mat.stoff : mat.auflage, 0, pol / 2, 0, o, d);
    if (fertig) for (const h of [1.3, pol - 1.3]) setze(keder(w - .9, t - .9, 2.6), mat.naht, 0, h, 0, o, d);
  }
  for (const m of z.mods) {
    const o = new THREE.Group(), [vx, vz] = versatz(m), d = { mod: m.id };
    o.position.set(m.x / 10 + vx, 0, m.z / 10 + vz); gruppe.add(o);
    const w = m.w / 10, t = m.d / 10, cx = w / 2, cz = t / 2;
    const h = new THREE.Mesh(merke('hof', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), hof); h.scale.set(w * 1.6, 1, t * 1.6); h.position.set(cx, .15, cz); h.raycast = () => {}; o.add(h); // weicher Schatten unter dem Möbel
    const teil = (a, dy = 0) => {
      const aussen = /Zarge|Fuss|Kasten|platte/.test(a.name), [sx, sy, sz] = a.s.map(v => v / 10);
      setze(kiste(sx, sy, sz), a.name === 'Fuss' ? mat.fuss : aussen ? mat.holz : mat.roh, a.p[0] / 10 + sx / 2, a.p[1] / 10 + sy / 2 + dy, a.p[2] / 10 + sz / 2, o, d);
    };
    for (const a of S.sitzTeile(m.w, m.d, m.walls)) teil(a, a.name === 'Latte' ? e * 10 : 0);
    if (fertig && z.rahmen === 'stoff') rahmenBezug(m).forEach((b, i) => setze(b.geo, mat.stoff, b.pos[0], b.pos[1] + (i ? e * 22 : 0), b.pos[2], o, d));
    if (m.top === 't') { for (const a of S.tischTeile(m.w, m.d, m.walls)) teil(a, e * (a.name === 'Tischplatte' ? 42 : 22)); continue; }
    if (holz || bedeckt.has(m)) continue;
    const y = S.SITZ / 10 - pol;
    if (fertig) {
      setze(polster(w - .4, pol, t - .4, 2.2, 1.3), mat.stoff, cx, y + pol / 2 + e * 30, cz, o, d);
      for (const h of [1.1, pol - 1.1]) setze(keder(w - .9, t - .9, 2.2), mat.naht, cx, y + h + e * 30, cz, o, d);
    } else {
      setze(kiste(w - .3, pol - 4, t - .3), mat.kern, cx, y + pol / 2 - 2 + e * 24, cz, o, d);
      setze(kiste(w - .3, 4, t - .3), mat.auflage, cx, y + pol - 2 + e * 36, cz, o, d);
    }
  }
  const W = S.waende(z.mods, z.hoehe), versetzt = (m, s, weg) => { const [vx, vz] = versatz(m), [rx, rz] = RICHTUNG[s], a = new THREE.Group(); a.position.set(vx + rx * weg, 0, vz + rz * weg); gruppe.add(a); return a; };
  for (const w of W) {
    const o = lehnenGruppe(w), d = { mod: w.m.id, wand: w.s }; versetzt(w.m, w.s, fertig ? 0 : e * 26).add(o);
    if (fertig) { const p = lehnePolster(w); setze(p.geo, mat.stoff, ...p.pos, o, d); }
    else for (const t of S.wandTeile(w)) { const p = lehnenTeil(t); setze(p.geo, t.mat === 'ply5' ? mat.duenn : mat.roh, ...p.pos, o, d).castShadow = t.mat !== 'ply5'; }
  }
  if (!fertig) for (const v of S.verbindungen(z.mods)) { const o = klemme(v), [ax, az] = versatz(v.a), [bx, bz] = versatz(v.b); o.position.x += (ax + bx) / 2; o.position.z += (az + bz) / 2; o.children.forEach(q => { q.userData = { mod: v.a.id }; }); gruppe.add(o); }
  if (!holz && !ohneKissen) for (const k of S.kissen(z.mods, z.hoehe)) {
    const w = W.find(q => q.m === k.m && q.s === k.s), a = versetzt(k.m, k.s, e * 14), g1 = lehnenGruppe(w), o = kissenGruppe(k, w), d = { mod: k.m.id, wand: k.s }, H = k.H / 10; a.position.y = e * 44; g1.add(o); a.add(g1);
    if (fertig) setze(kissenGeo(k), mat.stoff, 0, H / 2, -S.KISSEN / 20, o, d);
    else { setze(kiste(k.len / 10 - .5, H, 10), mat.kern, 0, H / 2, -5, o, d); setze(kiste(k.len / 10 - .5, H, 4), mat.auflage, 0, H / 2, -12 - e * 10, o, d); }
  }
  const wm = z.mods.find(m => m.id === wahl);
  if (wm) { // Auswahl als Umriss am Boden
    const [vx, vz] = versatz(wm), a = wm.w / 20 + 1.5, b = wm.d / 20 + 1.5;
    const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([[-a, -b], [a, -b], [a, b], [-a, b]].map(p => new THREE.Vector3(p[0], .6, p[1]))), new THREE.LineBasicMaterial({ color: 0x8a4b2d }));
    l.position.set((wm.x + wm.w / 2) / 10 + vx, 0, (wm.z + wm.d / 2) / 10 + vz); l.raycast = () => {}; gruppe.add(l);
  }
  const weite = Math.max(g.b, g.t) / 20 + 70 + e * 170;
  sonne.position.set(mx - 220, 420, mz + 260); sonne.target.position.set(mx, 0, mz);
  Object.assign(sonne.shadow.camera, { left: -weite, right: weite, top: weite, bottom: -weite, near: 10, far: 1400 }); sonne.shadow.camera.updateProjectionMatrix();
  dreckig = true;
}

// ---------- Kamera
// Freie Fläche zwischen den Leisten, gemessen am Bildschirm. Gilt für Kamera und Griffe.
const hochkant = matchMedia('(max-width:820px) and (min-height:501px)'), niedrig = matchMedia('(max-height:500px)');
function freieFlaeche() {
  const k = $('name').getBoundingClientRect(), d = $('dock').getBoundingClientRect(), o = Math.max(k.bottom, $('kennzahl').getBoundingClientRect().bottom) + 8;
  if (niedrig.matches) return { l: 10, r: innerWidth - d.left + 10, o, u: 8 };
  if (hochkant.matches) return { l: 12, r: 12, o, u: innerHeight - d.top + 10 };
  return { l: $('blatt').getBoundingClientRect().right + 12, r: 32, o, u: innerHeight - d.top + 12 };
}
let blickArt = 'schraeg', bewegt = false, druck = false;
orbit.addEventListener('start', () => { druck = true; }); orbit.addEventListener('end', () => { druck = false; });
orbit.addEventListener('change', () => { if (druck) bewegt = true; }); // erst echtes Schieben oder Drehen zählt, nicht das Antippen
function blick(art = blickArt) {
  blickArt = art; bewegt = false;
  const g = S.masse(z.mods, z.hoehe), v = new THREE.Vector3(...{ schraeg: [.62, .55, 1], oben: [0, 1, .001], vorne: [0, .22, 1], hinten: [-.6, .5, -1] }[art]).normalize();
  const halb = new THREE.Vector3(g.b / 20 * (1 + explo * .55) + explo * 36, g.h / 20 + explo * 24, g.t / 20 * (1 + explo * .55) + explo * 36), mitte = new THREE.Vector3((g.x0 + g.x1) / 20, halb.y, (g.z0 + g.z1) / 20), rand = freieFlaeche();
  kamera.position.copy(mitte).addScaledVector(v, abstand(mitte, halb, v, rand)); versatzRand(rand);
  orbit.target.copy(mitte); orbit.update(); dreckig = true;
}
const einpassen = () => { if (!bewegt) blick(); else { versatzRand(freieFlaeche()); dreckig = true; } };

// ---------- Änderungen
function melde(t) { $('meldung').textContent = t; $('meldung').classList.add('an'); clearTimeout(melde.t); melde.t = setTimeout(() => $('meldung').classList.remove('an'), 2600); }
function aendere(f, neueVorlage = null) {
  const wahlIndex = z.mods.findIndex(m => m.id === wahl);
  f(); const grund = S.pruefe(z.mods);
  if (grund) { auspacken(letzter); wahl = z.mods[wahlIndex]?.id ?? null; melde(grund); zeichne(); return false; }
  const jetzt = packen(); if (jetzt !== letzter) { verlauf.push(letzter); letzter = jetzt; vorlage = neueVorlage; }
  zeichne(); return true;
}
function zeichne() {
  history.replaceState(null, '', '#' + letzter);
  for (const l of document.querySelectorAll('a[data-seite]')) l.href = l.dataset.seite + '#' + letzter;
  baue(); oberflaeche(); if (!$('plan').hidden) bauplan();
}
$('zurueck').onclick = () => { if (!verlauf.length) return; letzter = verlauf.pop(); auspacken(letzter); wahl = null; vorlage = null; zeichne(); };

function nachbar(m, s, halb) {
  const quer = s === 'E' || s === 'W'; let w = 800, d = 800;
  if (halb) quer ? (w = 400) : (d = 400);
  const n = S.modul(s === 'W' ? m.x - w : s === 'E' ? m.x + m.w : m.x, s === 'N' ? m.z - d : s === 'S' ? m.z + m.d : m.z, w, d);
  // Wände laufen weiter: eine Rückwand soll beim Anbauen nicht aufhören
  for (const q of quer ? ['N', 'S'] : ['W', 'E']) if (m.walls[q]) n.walls[q] = m.walls[q];
  if (m.walls[s]) n.walls[s] = m.walls[s];
  return n;
}
let halbNeu = false;

function knopf(text, f, an = false, titel) { const b = document.createElement('button'); b.textContent = text; b.onclick = f; b.classList.toggle('an', an); if (titel) b.title = b.ariaLabel = titel; return b; }
function gruppeWahl(eintraege) { const d = document.createElement('div'); d.className = 'wahl'; d.append(...eintraege); return d; }

function oberflaeche() {
  const g = S.masse(z.mods, z.hoehe), l = S.liegeflaeche(z.mods), cm = v => v / 10;
  $('kennzahl').textContent = `${cm(g.b)} × ${cm(g.t)} × ${cm(g.h)} cm` + (l[0] >= 800 && l[1] >= 2000 ? tr`, liegen auf ${cm(l[0])} × ${cm(l[1])}` : '');
  const mt = S.matratzen(z.mods), rest = z.mods.filter(m => m.top === 'p').length - mt.flatMap(q => q.mods).length, an = z.polster !== 'schaum';
  $('dicke').hidden = !an; $('mhinweis').hidden = !an;
  if (an && !mt.length) $('mhinweis').textContent = tr('Eine Matratze braucht zwei ganze Sitze und einen halben in einer Reihe. Hier bleibt es bei Schaum.'); else $('mhinweis').textContent = (mt.length === 1 ? tr('1 Matratze 80 × 200') : tr`${mt.length} Matratzen 80 × 200`) + (rest ? tr`, dazu ${rest} Polster aus Schaum` : '');
  for (const b of $('fuss').children) b.textContent = S.sitzhoehe(b.dataset.v) / 10 + ' cm';
  for (const b of $('polsterart').children) b.classList.toggle('an', (b.dataset.v === 'schaum') !== an);
  $('legende').hidden = modus === 'fertig' || !S.verbindungen(z.mods).length;
  $('zurueck').disabled = !verlauf.length;
  $('vorlagen').replaceChildren(...Object.entries(S.VORLAGEN).map(([k, v]) => {
    const b = knopf(v.name, () => { wahl = null; aendere(() => z.mods = S.ausVorlage(k), k); vorlage = k; oberflaeche(); blick(); }, vorlage === k);
    const s = document.createElement('small'); s.textContent = v.info; b.append(s); return b;
  }));
  for (const [id, liste, key] of [['stoffe', STOFFE, 'stoff'], ['rahmen', RAHMEN, 'rahmen']])
    $(id).replaceChildren(...Object.entries(liste).map(([k, [n, c]]) => { const b = knopf('', () => aendere(() => z[key] = k, vorlage), z[key] === k, n); b.style.background = '#' + (c ?? STOFFE[z.stoff][1]).toString(16).padStart(6, '0'); if (c === null) { b.textContent = tr('Mit Stoff'); b.className += ' wort'; b.style.background = ''; } return b; }));
  for (const [id, wert] of [['hoehe', z.hoehe], ['fuss', z.fuss], ['fusston', z.fusston], ['dicke', z.polster], ['modus', modus]]) for (const b of $(id).children) b.classList.toggle('an', b.dataset.v === wert);

  const m = z.mods.find(a => a.id === wahl), A = $('auswahl'); A.hidden = !m; document.body.classList.toggle('gewaehlt', !!m); griffe = []; $('griffe').replaceChildren();
  if (!m) return;
  const titel = document.createElement('b'); titel.textContent = `${m.top === 't' ? tr('Tisch') : tr('Sitz')} ${cm(m.w)} × ${cm(m.d)}`;
  const mach = f => () => aendere(f), ganz = m.w + m.d === 1600;
  A.replaceChildren(titel,
    gruppeWahl([knopf(tr('Polster'), mach(() => m.top = 'p'), m.top === 'p'), knopf(tr('Tisch'), mach(() => m.top = 't'), m.top === 't')]),
    gruppeWahl([knopf(tr('Ganz'), mach(() => { m.w = m.d = 800; }), ganz), knopf(tr('Halb'), mach(() => { if (ganz) m.d = 400; }), !ganz)]),
    knopf(tr('Drehen'), mach(() => { const [n, e, s, w] = S.SEITEN.map(q => m.walls[q]); m.walls = { N: w, E: n, S: e, W: s }; [m.w, m.d] = [m.d, m.w]; })),
    knopf(tr('Entfernen'), () => { if (z.mods.length === 1) return melde(tr('Ein Modul muss stehen bleiben.')); aendere(() => { z.mods = z.mods.filter(a => a !== m); wahl = null; }); }),
    gruppeWahl([(() => { const t = document.createElement('span'); t.textContent = tr('Anbauen:'); t.style.cssText = 'align-self:center;padding:0 8px 0 10px'; return t; })(), knopf(tr('ganz'), () => { halbNeu = false; oberflaeche(); }, !halbNeu), knopf(tr('halb'), () => { halbNeu = true; oberflaeche(); }, halbNeu)]),
    Object.assign(knopf(tr('Fertig'), () => { wahl = null; baue(); oberflaeche(); }), { id: 'fertig', className: 'stark' }));
  const NAME = { L: tr('mit Kissen'), W: tr('ohne Kissen') }, FOLGE = { null: 'L', L: 'W', W: null };
  for (const s of S.SEITEN) {
    const probe = { ...m, walls: {} }, zu = z.mods.some(o => o !== m && S.pruefe([{ ...o, walls: {} }, { ...probe, x: m.x + RICHTUNG[s][0] * 100, z: m.z + RICHTUNG[s][1] * 100 }]));
    if (zu) continue;
    const el = document.createElement('div');
    el.append(knopf('+', () => aendere(() => { const n = nachbar(m, s, halbNeu); z.mods.push(n); wahl = n.id; m.walls[s] = null; }), false, tr('Modul hier anbauen')),
      knopf(m.walls[s] ? NAME[m.walls[s]] : tr('Lehne +'), () => aendere(() => m.walls[s] = FOLGE[m.walls[s]]), false, tr('Lehne wechseln: mit Kissen, ohne Kissen, keine')));
    $('griffe').append(el); griffe.push({ el, m, s });
  }
  dreckig = true;
}

function griffeSetzen() {
  if (!griffe.length) return;
  const v = new THREE.Vector3(), orte = [], f = freieFlaeche(), weg = explo > .02;
  { const { m } = griffe[0]; v.set((m.x + m.w / 2) / 10, 38, (m.z + m.d / 2) / 10).project(kamera); orte.push([(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, 44]); } // Mitte des Moduls bleibt frei zum Anfassen
  for (const { el, m, s } of griffe) {
    el.style.display = weg ? 'none' : ''; if (weg) continue;
    const [rx, rz] = RICHTUNG[s], hoch = m.walls[s] ? 78 : 30, b = el.offsetWidth, h = el.offsetHeight;
    v.set((m.x + m.w / 2) / 10 + rx * (m.w / 20 + 22), hoch, (m.z + m.d / 2) / 10 + rz * (m.d / 20 + 22)).project(kamera);
    const x0 = f.l + b / 2 - 6, x1 = innerWidth - f.r - b / 2 + 6, y0 = f.o + h / 2, y1 = innerHeight - f.u - h / 2, klemm = (a, u, o) => Math.min(Math.max(a, u), Math.max(u, o));
    let x = klemm((v.x + 1) / 2 * innerWidth, x0, x1), y = klemm((1 - v.y) / 2 * innerHeight, y0, y1);
    // liegt schon einer da, den nächsten freien Platz darüber, darunter oder daneben nehmen
    const frei = (a, c) => a >= x0 - 1 && a <= x1 + 1 && c >= y0 - 1 && c <= y1 + 1 && !orte.some(o => Math.abs(o[0] - a) < (o[2] + b) / 2 + 8 && Math.abs(o[1] - c) < h + 8);
    if (!frei(x, y)) suche: for (let d = 8; d < 400; d += 8) for (const [a, c] of [[0, -d], [0, d], [-d, 0], [d, 0], [-d, -d], [d, d], [d, -d], [-d, d]]) if (frei(x + a, y + c)) { x += a; y += c; break suche; }
    orte.push([x, y, b]); el.style.left = x + 'px'; el.style.top = y + 'px';
  }
}

// ---------- Anklicken und Ziehen
const strahl = new THREE.Raycaster(), ebene = new THREE.Plane(new THREE.Vector3(0, 1, 0), -30), punkt = new THREE.Vector3();
const richte = ev => strahl.setFromCamera(new THREE.Vector2(ev.clientX / innerWidth * 2 - 1, 1 - ev.clientY / innerHeight * 2), kamera);
const treffer = ev => { richte(ev); return strahl.intersectObjects(gruppe.children, true).find(t => t.object.userData.mod)?.object.userData; };
let zieh = null, start = null;
renderer.domElement.addEventListener('pointerdown', ev => {
  if (ev.button || !ev.isPrimary) { zieh = start = null; orbit.enabled = true; return; }
  start = [ev.clientX, ev.clientY]; const t = treffer(ev);
  if (t && t.mod === wahl && explo < .02 && strahl.ray.intersectPlane(ebene, punkt)) {
    const m = z.mods.find(a => a.id === wahl); zieh = { m, x: m.x, z: m.z, px: punkt.x, pz: punkt.z, walls: z.mods.map(a => ({ ...a.walls })) }; orbit.enabled = false;
  }
}, true);
addEventListener('pointermove', ev => {
  if (!zieh) return; richte(ev); if (!strahl.ray.intersectPlane(ebene, punkt)) return;
  const x = zieh.x + Math.round((punkt.x - zieh.px) / 40) * 400, zz = zieh.z + Math.round((punkt.z - zieh.pz) / 40) * 400;
  if (x !== zieh.m.x || zz !== zieh.m.z) { zieh.m.x = x; zieh.m.z = zz; baue(); }
});
addEventListener('pointerup', ev => {
  const s = start, d = zieh; start = zieh = null; orbit.enabled = true; if (!s) return;
  if (d && (d.m.x !== d.x || d.m.z !== d.z)) return void aendere(() => {});
  if (Math.hypot(ev.clientX - s[0], ev.clientY - s[1]) > 5) return;
  wahl = treffer(ev)?.mod ?? null; baue(); oberflaeche();
});
addEventListener('pointercancel', () => { if (zieh) { zieh.m.x = zieh.x; zieh.m.z = zieh.z; baue(); } start = zieh = null; orbit.enabled = true; });
addEventListener('keydown', ev => {
  if (ev.target.matches('input')) return;
  if (ev.key === 'Escape') { if (!$('plan').hidden) return planSchalten(false); wahl = null; baue(); oberflaeche(); }
  if (ev.key === 'Delete' || ev.key === 'Backspace') [...$('auswahl').querySelectorAll('button')].find(b => b.textContent === tr('Entfernen') && !$('auswahl').hidden)?.click();
  if ((ev.ctrlKey || ev.metaKey) && ev.key === 'z') { ev.preventDefault(); $('zurueck').click(); }
});

// ---------- Leisten
$('hoehe').onclick = ev => ev.target.dataset.v && aendere(() => z.hoehe = ev.target.dataset.v, vorlage);
$('fuss').onclick = ev => ev.target.dataset.v && aendere(() => { z.fuss = ev.target.dataset.v; S.setzeFuss(z.fuss); }, vorlage);
const polsterWahl = art => aendere(() => { // unveränderte Vorlagen wechseln auf den passenden Grundriss
  z.polster = art; S.setzePolster(art); if (vorlage) z.mods = S.ausVorlage(vorlage);
}, vorlage) && blick();
$('polsterart').onclick = ev => { const v = ev.target.closest('button')?.dataset.v; if (v && (v === 'schaum') !== (z.polster === 'schaum')) polsterWahl(v === 'schaum' ? 'schaum' : 'm22'); };
$('dicke').onclick = ev => ev.target.dataset.v && polsterWahl(ev.target.dataset.v);
$('modelle').onclick = () => { planSchalten(true); $('matratzen').scrollIntoView({ block: 'start' }); };
$('modus').onclick = ev => { if (!ev.target.dataset.v) return; modus = ev.target.dataset.v; if (modus === 'aufbau' && !explo) { explo = .6; $('explo').value = .6; blick(); } if (modus === 'fertig' && explo) { explo = 0; $('explo').value = 0; blick(); } baue(); oberflaeche(); };
$('explo').oninput = ev => { explo = +ev.target.value; baue(); einpassen(); };
$('mitte').onclick = () => blick('schraeg');
for (const k of $('reiter').children) k.onclick = () => { // zweites Antippen schliesst das Blatt, quer bleibt immer eines offen
  const r = document.body.dataset.reiter === k.dataset.r && !niedrig.matches ? '' : k.dataset.r; document.body.dataset.reiter = r; reiterZeigen();
};
function reiterZeigen() { for (const k of $('reiter').children) { const an = k.dataset.r === document.body.dataset.reiter; k.classList.toggle('an', an); k.setAttribute('aria-expanded', an); } $('blatt').scrollTop = 0; }
const menue = auf => { $('mehr').classList.toggle('auf', auf); $('mehrknopf').setAttribute('aria-expanded', auf); };
$('mehrknopf').onclick = () => menue(!$('mehr').classList.contains('auf'));
addEventListener('pointerdown', ev => { if (!ev.target.closest('#mehr,#mehrknopf')) menue(false); }, true);
$('kissenweg').onchange = ev => { ohneKissen = ev.target.checked; baue(); };
$('blick').onclick = ev => ev.target.dataset.v && blick(ev.target.dataset.v);
$('teilen').onclick = async () => {
  menue(false);
  try { await navigator.clipboard.writeText(location.href); melde(tr('Link kopiert. Er enthält die ganze Zusammenstellung.')); }
  catch { prompt(tr('Link zu dieser Zusammenstellung:'), location.href); } // Zwischenablage gibt es nur über HTTPS
};

// ---------- Bauplan
function bauplan() {
  const b = S.stueckliste(z.mods, z.hoehe, preise, z.rahmen === 'stoff'), g = S.masse(z.mods, z.hoehe), chf = v => Math.round(v).toLocaleString(EN ? 'en-CH' : 'de-CH');
  const P = $('planinhalt'), oben = $('plan').scrollTop;
  P.innerHTML = tr`  <p>${z.mods.length} Module, ${b.waende.length} Lehnen, ${b.klemmen} Schraubzwingen, ${b.kissen.length} Rückenkissen. Aussen ${g.b / 10} × ${g.t / 10} × ${g.h / 10} cm, rund ${Math.round(b.gewicht)} kg.</p>
  <p class="wege"><a class="knopf stark" href="aufbau.html#${letzter}">Aufbau ansehen</a> <a class="knopf" href="zuschnitt.html#${letzter}">Mappe für den Baumarkt</a></p>
  <h3>Einkaufen</h3>
  <table><tr><th>Material</th><th class="z">Menge</th><th class="z">CHF je</th><th class="z">CHF</th></tr>
  ${b.kauf.map(k => `<tr><td>${k.text}</td><td class="z">${k.n} ${k.e}</td><td class="z"><input type="number" min="0" step="0.5" data-p="${k.key}" value="${preise[k.key]}" aria-label="Preis ${k.text}"></td><td class="z">${chf(k.chf)}</td></tr>`).join('')}
  <tr><td><b>Zusammen</b></td><td></td><td></td><td class="z"><b>${chf(b.summe)}</b></td></tr></table>
  <p class="leise">Die Preise sind grobe Annahmen, keine Angebote. Eigene Preise eintragen, sie bleiben in diesem Browser gespeichert.</p>
  <h3 id="matratzen">Matratzen als Sitzpolster</h3>
  <p>Eine Matratze von 80 × 200 cm liegt genau auf zwei ganzen und einem halben Sitz. Das spart Schaum, Näharbeit und Fugen, und mit Taschenfedern sitzt es sich gefedert. ${z.polster === 'schaum' ? tr('Diese Zusammenstellung rechnet mit Schaum.') : tr`Diese Zusammenstellung braucht ${b.matten.length}.`}</p>
  <h4>Worauf es ankommt</h4>
  <table>${WORAUF.map(([a, t]) => `<tr><td><b>${a}</b></td><td>${t}</td></tr>`).join('')}</table>
  <h4>Beispiele vom Markt</h4>
  <p>Sie zeigen, welche Höhen und Bauarten es gibt. Was es bei dir zu kaufen gibt, hängt vom Land und vom Händler ab.</p>
  <table><tr><th>Modell</th><th class="z">Höhe</th><th>Bauart</th><th></th></tr>${BEISPIELE.map(q => `<tr><td><a href="${q.url}" target="_blank" rel="noopener noreferrer">${q.name}</a></td><td class="z">${q.hoehe / 10} cm</td><td>${q.daten}</td><td class="z"><button data-dicke="m${q.hoehe / 10}"${z.polster === 'm' + q.hoehe / 10 ? ' disabled' : ''}>${z.polster === 'm' + q.hoehe / 10 ? tr('geplant') : tr('so planen')}</button></td></tr>`).join('')}</table>
  <p class="leise">Angaben der Händler. Als Sofa hat diese Matratzen noch niemand getestet, und Härtegrade sind nicht genormt. Gerechnet wird mit einem Richtpreis je Stück, den du oben in der Einkaufsliste ändern kannst.</p>
  <p class="leise">Entwurf, noch nicht gebaut. Zuerst einen Sitz mit Lehne als Muster bauen und kräftig belasten, vor allem die Lehne. Fang mit einem Sitz mit Lehne als Muster an, die Mappe hat dafür eine eigene kleine Fassung.</p>`;
  $('plan').scrollTop = oben;
  P.querySelectorAll('input').forEach(i => i.addEventListener('focus', () => setTimeout(() => i.scrollIntoView({ block: 'center' }), 350))); // über die Tastatur holen
  P.querySelectorAll('[data-dicke]').forEach(k => k.onclick = () => polsterWahl(k.dataset.dicke));
  P.querySelectorAll('[data-p]').forEach(i => i.onchange = () => { preise[i.dataset.p] = Math.max(0, +i.value || 0); try { localStorage.setItem('achtzig-preise-2', JSON.stringify(preise)); } catch { /* egal */ } bauplan(); });
}
function planSchalten(auf) { $('plan').hidden = !auf; $('bauen').setAttribute('aria-expanded', auf); if (auf) bauplan(); }
$('bauen').onclick = () => planSchalten($('plan').hidden); $('planzu').onclick = () => planSchalten(false);

// ---------- Lauf: nur zeichnen, wenn sich etwas ändert
orbit.addEventListener('change', () => dreckig = true);
function groesse() {
  renderer.setSize(innerWidth, innerHeight); kamera.aspect = innerWidth / innerHeight; kamera.updateProjectionMatrix();
  if (niedrig.matches && !document.body.dataset.reiter) { document.body.dataset.reiter = 'vorlage'; reiterZeigen(); }
  if (!document.activeElement?.matches('#plan input')) blick(); // die Tastatur soll das Bild nicht verrücken
}
reiterZeigen(); zeichne(); groesse(); addEventListener('resize', groesse);
new ResizeObserver(einpassen).observe($('dock'));
addEventListener('hashchange', () => { if (auspacken(ausHash())) { letzter = packen(); wahl = null; vorlage = null; zeichne(); blick(); } });
renderer.setAnimationLoop(() => { orbit.update(); if (!dreckig) return; dreckig = false; const w = kamera.position.distanceTo(orbit.target); scene.fog.near = w + 500; scene.fog.far = w + 2200; renderer.render(scene, kamera); griffeSetzen(); });
// Für den Oberflächentest: wo liegt das gewählte Modul am Bildschirm, und wohin zeigt ein Meter nach vorne?
window.__modul = () => { const m = z.mods.find(a => a.id === wahl); if (!m) return null; const p = (x, y, q) => { const v = new THREE.Vector3(x, y, q).project(kamera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, x = (m.x + m.w / 2) / 10, q = (m.z + m.d / 2) / 10, a = p(x, 38, q), e = p(x + 80, 38, q + 40); return { x: a[0], y: a[1], ex: e[0] - a[0], ey: e[1] - a[1] }; };
