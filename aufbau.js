import * as THREE from 'three';
import { tr } from './sprache.js';
import * as S from './system.js';
import { STOFFE, fussFarbe, ladeOderVorlage, packe } from './zustand.js';
import { renderer, scene, kamera, orbit, sonne, gruppe, mat, abstand, versatzRand } from './szene.js';
import { buch } from './szenenbuch.js';

const $ = id => document.getElementById(id), z = ladeOderVorlage();
mat.stoff.color.set(STOFFE[z.stoff][1]); mat.roh.color.set(0xdcbd8c);
mat.fuss.color.set(fussFarbe(z)); const hash = '#' + packe(z); $('heim').href += hash; $('mappe').href += hash;
const kapitel = buch(z), kante = new THREE.LineBasicMaterial({ color: 0x5b4630, transparent: true, opacity: .55 }), kanten = new Map();
const kantenGeo = g => { if (!kanten.has(g)) kanten.set(g, new THREE.EdgesGeometry(g, 30)); return kanten.get(g); };

// ---------- Kapitel aufbauen. Jeder Schritt dauert je nach Umfang 3,5 bis 6 Sekunden.
let kap, eintraege = [], innen, laenge = 0, t = 0, laeuft = false, explo = false, weite = 1, schritt = -1, frei = false, dreckig = true;
const weich = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
function lade(i, zeit = 0) {
  kap = kapitel[i]; gruppe.clear(); innen = new THREE.Group(); gruppe.add(innen); eintraege = []; laenge = 0;
  kap.schritte.forEach((s, n) => {
    s.start = laenge; s.dauer = Math.min(6, 3.4 + new Set(s.teile.map(e => e.kenn ?? e.klein ?? e.zusatz)).size * .5); laenge += s.dauer;
    const haupt = s.teile.filter(e => !e.spaet), spaet = s.teile.filter(e => e.spaet);
    s.teile.forEach(e => {
      const reihe = e.spaet ? spaet : haupt, k = reihe.indexOf(e) / Math.max(1, reihe.length), o = e.objekt ?? new THREE.Mesh(e.geo, e.mat);
      const [a, b] = e.spaet ? (haupt.length ? [.55, .82] : [.12, .7]) : [.04 + (e.spaeter ?? 0) * .6, .04 + (e.spaeter ?? 0) * .6 + (e.spaeter === undefined ? .25 : .12)];
      const beginn = s.start + s.dauer * (a + (b - a) * k); o.castShadow = o.receiveShadow = e.mat !== mat.duenn; if (e.quat) o.quaternion.copy(e.quat);
      if (e.kenn || (e.zusatz && !e.ausblick)) (e.netz ?? o).add(new THREE.LineSegments(kantenGeo(e.geo), kante));
      innen.add(o); eintraege.push({ ...e, o, n, beginn, dauer: e.langsam ? 2 : Math.min(1.1, s.dauer * .2), p: new THREE.Vector3(...e.pos), v: new THREE.Vector3(...e.von) });
    });
  });
  for (const b of $('kapitel').children) b.classList.toggle('an', b.textContent === kap.gruppe);
  const vs = kapitel.filter(k => k.gruppe === kap.gruppe); $('varianten').hidden = vs.length < 2;
  $('kapitelwahl').value = kap.gruppe; $('variantenwahl').hidden = vs.length < 2; $('variantenwahl').replaceChildren(...vs.map(k => new Option(k.variante, kapitel.indexOf(k), false, k === kap)));
  $('varianten').replaceChildren(...vs.map(k => { const b = document.createElement('button'); b.textContent = k.variante; b.classList.toggle('an', k === kap); b.onclick = () => waehle(kapitel.indexOf(k)); return b; }));
  $('striche').replaceChildren(...kap.schritte.slice(1).map(s => { const e = document.createElement('span'); e.style.left = s.start / laenge * 100 + '%'; return e; }));
  schritt = -1; frei = false; stelle(zeit); kameraZiel(true);
}

// ---------- Zustand zur Zeit t
function wert(feld) { // Drehung und Höhe laufen zu Beginn eines Schritts weich in den neuen Wert
  const s = kap.schritte[schritt], vorher = kap.schritte[Math.max(0, schritt - 1)][feld] ?? 0, jetzt = s[feld] ?? 0;
  return THREE.MathUtils.lerp(vorher, jetzt, weich((t - s.start) / (s.dauer * (feld === 'dreh' ? .3 : .2))));
}
function stelle(neu) {
  t = Math.min(Math.max(neu, 0), laenge); const n = explo ? kap.schritte.length - 1 : Math.max(0, kap.schritte.findLastIndex(s => t >= s.start - 1e-6));
  if (n !== schritt) { schritt = n; text(); if (!explo) kameraZiel(); }
  const mitVorhang = kap.schritte.findIndex(s => s.weg);
  for (const e of eintraege) {
    const o = e.o;
    if (explo) {
      o.visible = !e.blende && !e.ausblick && !kap.schritte[e.n].solo; o.position.copy(e.p).addScaledVector(richtung(e), weite); continue;
    }
    const x = (t - e.beginn) / e.dauer; o.visible = x > 0 || !!e.fest && t >= kap.schritte[e.n].start;
    if (mitVorhang > 0 && e.n < mitVorhang && schritt >= mitVorhang) o.visible = false; // Sitzkissen macht dem Rückenkissen Platz
    if (e.n !== schritt && (kap.schritte[e.n].solo || kap.schritte[schritt]?.solo)) o.visible = false; // Nahaufnahme steht für sich
    if (e.letzter && schritt > e.n) o.visible = false; // der zweite Keil geht ins nächste Kissen
    o.position.copy(e.p).addScaledVector(e.v, e.fest ? 0 : 1 - weich(x));
    if (e.abseits) { // steht einzeln, bis der Rahmen geschlossen wird
      const q = kap.schritte[e.abseits.bis], w = 1 - weich((t - q.start) / (q.dauer * .4)); o.position.add(new THREE.Vector3(...e.abseits.v).multiplyScalar(w));
      if (e.abseits.boden) o.position.y -= (wert('hebe') + S.M.fuss / 10) * w;
    }
    if (e.nachher) o.position.add(new THREE.Vector3(...e.nachher).multiplyScalar(weich(x - 1)));
  }
  const d = explo ? 0 : kap.liegt ? wert('dreh') : 0; innen.rotation.x = d * Math.PI / 2; innen.position.set(0, explo ? ({ tisch: 6 }[kap.id] ?? 0) : wert('hebe') + d * 10.2, 0);
  $('zeit').value = t / laenge * 1000; $('zeit').setAttribute('aria-valuetext', `Schritt ${schritt + 1}`); dreckig = true;
}
// Explosionsrichtung: eigene Flugrichtung, Schrauben noch weiter aussen
const richtung = e => (e.ex ??= (() => {
  if (e.explo) return new THREE.Vector3(...e.explo);
  if (kap.id === 'polster') return new THREE.Vector3(0, e.sitz ? (e.sitz > 1 ? 18 : 0) : 34, e.sitz ? 0 : e.zusatz?.startsWith('Rückenkern') ? -22 : 12);
  if (kap.id === 'sofa') return e.v.clone().multiplyScalar(e.klein ? 1.2 : 1);
  if (kap.id === 'matratze') return new THREE.Vector3(0, 0, 0);
  const aus = (v, w) => new THREE.Vector3(v.x < (kap.breiteMitte ?? 40) ? -w : w, 0, 0), T2 = (kap.tiefe ?? 80) / 2, hin = (v, w) => new THREE.Vector3(0, 0, v.z < T2 ? -w : w);
  if (kap.id === 'tisch') return { Tischboden: new THREE.Vector3(0, -4, 0), 'Kasten lang': hin(e.p, 18), 'Kasten kurz': aus(e.p, 18), Zentrierleiste: new THREE.Vector3(0, 20, 0), Tischplatte: new THREE.Vector3(0, 36, 0) }[e.name];
  switch (e.name) {
    case 'Zarge lang': return hin(e.p, 34); case 'Zarge kurz': return aus(e.p, 34); case 'Auflageleiste': case 'Eckstück': case 'Querbrett': return e.cut[0] > 100 && e.geo.parameters.width > e.geo.parameters.depth || e.name === 'Eckstück' && e.geo.parameters.depth < 3 ? hin(e.p, 16) : aus(e.p, 16);
    case 'Fuss': return new THREE.Vector3(e.p.x < (kap.breiteMitte ?? 40) ? -14 : 14, -4, e.p.z < T2 ? -14 : 14); case 'Mittelsteg': return new THREE.Vector3(0, 14, 0); case 'Stegklotz': return new THREE.Vector3(0, 14, e.p.z < T2 ? -13 : 13); case 'Latte': return new THREE.Vector3(0, 40, 0);
  }
  return e.v.clone().normalize().multiplyScalar(48);
})());

const klein = matchMedia('(max-width:820px),(max-height:500px)'), hochkant = matchMedia('(max-width:820px) and (min-height:501px)'), niedrig = matchMedia('(max-height:500px)'); let listeAuf = false;
function freieFlaeche() {
  const o = $('titel').getBoundingClientRect().bottom + 12, d = $('dock').getBoundingClientRect();
  if (niedrig.matches) return { l: 10, r: innerWidth - d.left + 10, o: 60, u: 10 };
  if (hochkant.matches) return { l: 12, r: 12, o: o + 8, u: innerHeight - d.top + 10 };
  return { l: 380, r: 40, o, u: innerHeight - d.top + 14 };
}
function text() {
  const s = kap.schritte[schritt], el = $('text'), sicher = v => String(v).replace(/[<&]/g, c => (c === '<' ? '&lt;' : '&amp;'));
  const zeile = l => `<tr><td>${sicher(l.kenn ?? '')}</td><td>${sicher(l.mass)}</td><td>${l.n} ×</td></tr>`;
  if (explo) {
    const alle = new Map(); for (const q of kap.schritte) if (!q.solo) for (const l of q.liste) { const k = (l.kenn ?? '') + l.mass, a = alle.get(k); alle.set(k, { ...l, n: l.n + (a?.n ?? 0) }); }
    el.innerHTML = tr`<h2>${kap.id === 'sofa' ? tr('Dein Sofa') : kap.name}, alle Teile</h2><table>${[...alle.values()].sort((a, b) => (a.kenn || 'Z').localeCompare(b.kenn || 'Z')).map(zeile).join('')}</table>`; return;
  }
  el.innerHTML = tr`<div class="nr">${kap.id === 'sofa' ? tr('Dein Sofa') : kap.name}, Schritt ${schritt + 1} von ${kap.schritte.length}</div><h2>${s.titel}</h2><p>${s.text}</p>${s.merke ? `<p class="merke">${s.merke}</p>` : ''}<p class="nr">Werkzeug: ${s.werkzeug}</p>${s.liste.length ? tr`<details${klein.matches && !listeAuf ? '' : ' open'}><summary>Teile für diesen Schritt</summary><table>${s.liste.map(zeile).join('')}</table></details>` : ''}`;
  $('karte').scrollTop = 0; const d = el.querySelector('details'); if (d) d.ontoggle = () => { listeAuf = d.open; };
}

// ---------- Kamera folgt den Schritten, bis jemand selbst dreht
const ziel = { pos: new THREE.Vector3(), t: new THREE.Vector3() };
function kameraZiel(sofort = false) {
  if (frei && !sofort) return;
  const s = kap.schritte[Math.max(0, schritt)], v = new THREE.Vector3(...(explo ? [.62, .5, 1] : s.blick ?? [.62, .62, 1])).normalize();
  const m = new THREE.Vector3(...(!explo && s.nah?.mitte || kap.mitte)), h = new THREE.Vector3(...(!explo && s.nah?.halb || kap.halb));
  if (explo) { h.multiplyScalar(kap.id === 'sofa' ? 1.1 : 1).add(new THREE.Vector3(...({ matratze: [0, 6, 0], sitz: [0, 12, 10], tisch: [6, 14, 6], polster: [-8, 16, -4], sofa: [0, 16, 0] }[kap.id]))); m.y += { matratze: 4, sitz: 12, tisch: 12, polster: 14, sofa: 14 }[kap.id]; }
  else if (kap.liegt && !(s.dreh ?? 0)) { m.set(kap.l / 2, kap.h / 2 + 8, 5); h.set(kap.l / 2 + 12, kap.h / 2 + 18, 24); }
  orbit.maxPolarAngle = !explo && s.blick?.[1] < 0 ? 2.2 : Math.PI / 2 - .02; // Nahaufnahme von unten
  const rand = freieFlaeche();
  versatzRand(rand); ziel.t.copy(m); ziel.pos.copy(m).addScaledVector(v, abstand(m, h, v, rand));
  if (sofort) { kamera.position.copy(ziel.pos); orbit.target.copy(ziel.t); }
  const w = Math.max(h.x, h.z) + 60; sonne.position.set(m.x - 220, 420, m.z + (v.z < 0 ? -260 : 260)); sonne.target.position.set(m.x, 0, m.z);
  Object.assign(sonne.shadow.camera, { left: -w, right: w, top: w, bottom: -w, near: 10, far: 1400 }); sonne.shadow.camera.updateProjectionMatrix(); dreckig = true;
}
orbit.addEventListener('start', () => { frei = true; }); orbit.addEventListener('change', () => { dreckig = true; });

// ---------- Kennzeichen und Hilfslinien
function marken() {
  const M = [], L = [], p = e => { const q = e.clone().applyMatrix4(innen.matrixWorld).project(kamera); return [(q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight]; };
  const dran = new Map(), jetzt = kap.schritte[schritt];
  for (const e of eintraege) {
    if (!e.kenn || e.still || !e.o.visible) continue;
    if (!explo && e.n !== schritt && !jetzt.nochmal?.includes(e.kenn)) continue;
    const a = dran.get(e.kenn), q = p(e.mitte ? e.o.position.clone().add(e.mitte) : e.o.position); if (!a) dran.set(e.kenn, { q, n: 1 }); else { a.n++; if (q[1] > a.q[1] + 4) a.q = q; }
  }
  const orte = []; // Schilder, die sich decken würden, suchen den nächsten freien Platz
  for (const [k, a] of dran) {
    const t = `${k}${a.n > 1 && explo ? ' × ' + a.n : ''}`, b = 20 + t.length * 8, frei = (x, y) => !orte.some(o => Math.abs(o[0] - x) < (o[2] + b) / 2 && Math.abs(o[1] - y) < 27); let [x, y] = a.q;
    if (!frei(x, y)) suche: for (let d = 7; d < 170; d += 7) for (const [c, e] of [[0, d], [0, -d], [d, 0], [-d, 0], [d, d], [-d, -d]]) if (frei(x + c, y + e)) { x += c; y += e; break suche; }
    orte.push([x, y, b]); M.push(`<b style="left:${x}px;top:${y}px">${t}</b>`);
  }
  if (explo && kap.id !== 'sofa') for (const e of eintraege) if (e.o.visible && !e.klein && richtung(e).lengthSq() > 9 && weite > .1) { const m0 = e.mitte ?? new THREE.Vector3(), a = p(e.p.clone().add(m0)), b = p(e.o.position.clone().add(m0)); L.push(`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`); }
  $('marken').innerHTML = M.join(''); $('linien').innerHTML = L.join('');
}

// ---------- Bedienung
const spielen = an => { laeuft = an; $('spiel').textContent = an ? tr('Anhalten') : tr('Abspielen'); };
function explosion(an) { explo = an; frei = false; spielen(false); $('explo').setAttribute('aria-pressed', an); $('druck').hidden = !an; schritt = -1; stelle(t); kameraZiel(true); weite = an ? 0 : 1; $('zeit').disabled = an; }
const waehle = i => { lade(i); if (explo) explosion(true); else spielen(true); };
for (const g of new Set(kapitel.map(k => k.gruppe))) { const b = document.createElement('button'); b.textContent = g; b.onclick = () => waehle(kapitel.findIndex(k => k.gruppe === g)); $('kapitel').append(b); }
for (const g of new Set(kapitel.map(k => k.gruppe))) $('kapitelwahl').add(new Option(g, g));
$('kapitelwahl').onchange = ev => waehle(kapitel.findIndex(k => k.gruppe === ev.target.value)); $('variantenwahl').onchange = ev => waehle(+ev.target.value);
const springe = d => { if (explo) explosion(false); spielen(false); frei = false; const i = kapitel.indexOf(kap), n = schritt + d; if (n < 0) { if (i) { lade(i - 1); stelle(laenge); } else stelle(0); } else if (n >= kap.schritte.length) { if (i < kapitel.length - 1) { lade(i + 1); stelle(kap.schritte[0].dauer - .01); } } else { stelle(kap.schritte[n].start + kap.schritte[n].dauer - .01); } };
$('vor').onclick = () => springe(-1); $('nach').onclick = () => springe(1);
$('spiel').onclick = () => { if (explo) explosion(false); if (t >= laenge - .02) { const i = kapitel.indexOf(kap); lade(i < kapitel.length - 1 ? i + 1 : 0); } frei = false; kameraZiel(); spielen(!laeuft); };
$('zeit').oninput = ev => { spielen(false); stelle(ev.target.value / 1000 * laenge); };
$('explo').onclick = () => explosion(!explo); $('druck').onclick = () => print();
addEventListener('keydown', ev => { if (ev.target.matches('input') || ev.ctrlKey) return; if (ev.key === ' ' && !ev.target.matches('button')) { ev.preventDefault(); $('spiel').click(); } if (ev.key === 'ArrowRight') springe(1); if (ev.key === 'ArrowLeft') springe(-1); });
function groesse() { renderer.setSize(innerWidth, innerHeight); kamera.aspect = innerWidth / innerHeight; kamera.updateProjectionMatrix(); kameraZiel(true); }
addEventListener('hashchange', () => location.reload());

const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
lade(0); groesse(); addEventListener('resize', groesse); new ResizeObserver(() => { if (!frei) kameraZiel(!laeuft); }).observe($('dock')); if (ruhig) stelle(kap.schritte[0].dauer - .01); else spielen(true);
let alt = performance.now();
renderer.setAnimationLoop(jetzt => {
  const dt = Math.min(.1, (jetzt - alt) / 1000); alt = jetzt;
  if (laeuft) { stelle(t + dt); if (t >= laenge) spielen(false); }
  if (explo && weite < 1) { weite = Math.min(1, weite + dt * 1.2); stelle(t); }
  if (!frei && kamera.position.distanceToSquared(ziel.pos) > .05) { const k = 1 - Math.exp(-dt * 4); kamera.position.lerp(ziel.pos, k); orbit.target.lerp(ziel.t, k); dreckig = true; }
  orbit.update(); if (!dreckig) return; dreckig = false;
  const w = kamera.position.distanceTo(orbit.target); scene.fog.near = w + 500; scene.fog.far = w + 2200; renderer.render(scene, kamera); marken();
});
window.pruef = { zu: (k, s, r = .99) => { if (explo) explosion(false); lade(k); spielen(false); stelle(kap.schritte[s].start + kap.schritte[s].dauer * r); kameraZiel(true); }, explosion: k => { lade(k); explosion(true); weite = 1; stelle(t); }, kapitel };
