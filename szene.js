// Gemeinsame 3D-Bühne für Konfigurator und Bauanimation
import * as THREE from 'three';
import * as S from './system.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const $ = id => document.getElementById(id);
// ---------- Szene (Einheit: cm)
export const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: document.body.hasAttribute('data-druck') });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .98;
$('szene').append(renderer.domElement);
export const scene = new THREE.Scene(); scene.background = new THREE.Color(0xe9e5dd); scene.fog = new THREE.Fog(0xe9e5dd, 900, 2200);
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .42;
export const kamera = new THREE.PerspectiveCamera(32, 1, 5, 5000);
export const orbit = new OrbitControls(kamera, renderer.domElement);
orbit.enableDamping = true; orbit.maxPolarAngle = Math.PI / 2 - .02; orbit.minDistance = 120; orbit.maxDistance = 2600;
orbit.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
export const sonne = new THREE.DirectionalLight(0xffeed8, 2.3);
sonne.castShadow = true; sonne.shadow.mapSize.set(4096, 4096); sonne.shadow.radius = 5; sonne.shadow.bias = -.0004; sonne.shadow.normalBias = .5;
scene.add(sonne, sonne.target);
export const boden = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshStandardMaterial({ color: 0xcfc6b7, roughness: .95 }));
boden.rotation.x = -Math.PI / 2; boden.receiveShadow = true; scene.add(boden);
export const hof = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: .5, map: (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.shadowColor = '#2a2016'; g.shadowBlur = 26; g.shadowOffsetX = 200; g.fillStyle = '#000'; g.fillRect(-172, 28, 72, 72); return new THREE.CanvasTexture(c);
})() });
export const gruppe = new THREE.Group(); scene.add(gruppe);

export function leinwand(px, malen, wdh) {
  const c = document.createElement('canvas'); c.width = c.height = px; malen(c.getContext('2d'), px);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / wdh, 1 / wdh); t.anisotropy = 8; return t;
}
let keim = 7; const zufall = () => (keim = (keim * 16807) % 2147483647) / 2147483647;
export const gewebe = leinwand(256, (g, n) => {
  const s = 8; // Leinwandbindung mit unregelmässigen Fäden
  for (let y = 0; y < n; y += s) for (let x = 0; x < n; x += s) {
    const v = ((x + y) / s) % 2 ? 150 : 205, r = v + (zufall() - .5) * 70; g.fillStyle = `rgb(${r},${r},${r})`; g.fillRect(x, y, s, s);
    g.fillStyle = '#0003'; ((x + y) / s) % 2 ? g.fillRect(x, y, s, 1) : g.fillRect(x, y, 1, s);
  }
}, 12);
export const maser = leinwand(512, (g, n) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 190; i++) { const y = zufall() * n, a = zufall() * .09; g.strokeStyle = `rgba(90,55,20,${a})`; g.lineWidth = .6 + zufall() * 2.5; g.beginPath(); g.moveTo(0, y); g.lineTo(n, y); g.stroke(); }
}, 60);
maser.colorSpace = THREE.SRGBColorSpace;
export const mat = {
  stoff: new THREE.MeshStandardMaterial({ roughness: 1, bumpMap: gewebe, bumpScale: 1.4, map: null }),
  naht: new THREE.MeshStandardMaterial({ roughness: 1 }),
  holz: new THREE.MeshStandardMaterial({ roughness: .62, map: maser }),
  roh: new THREE.MeshStandardMaterial({ color: 0xdcbd8c, roughness: .8, map: maser }),
  fuss: new THREE.MeshStandardMaterial({ color: 0x4a3324, roughness: .65, map: maser }),
  duenn: new THREE.MeshStandardMaterial({ color: 0xe6d3b0, roughness: .8, transparent: true, opacity: .38, depthWrite: false }),
  kern: new THREE.MeshStandardMaterial({ color: 0xe9d58c, roughness: 1 }), auflage: new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 1 }),
};

// Textur in echten Zentimetern: je Fläche entlang der Hauptachse projiziert
function kisteUV(g) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i));
    if (b >= a && b >= c) uv.setXY(i, p.getX(i), p.getZ(i)); else if (a >= c) uv.setXY(i, p.getZ(i), p.getY(i)); else uv.setXY(i, p.getX(i), p.getY(i));
  }
  return g;
}
const speicher = new Map();
export const merke = (k, f) => { if (!speicher.has(k)) speicher.set(k, f()); return speicher.get(k); };

// Polsterkörper: abgerundete Kiste, leicht gewölbt; keil = Verjüngung nach oben (Vorderseite +z)
export function polster(w, h, d, r, bauch = 0, keil = 0) {
  return merke(['p', w, h, d, r, bauch, keil].join(), () => {
    const rand = 4, mitte = 10, n = rand * 2 + mitte, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, N = g.attributes.normal;
    const lage = (t, l) => { const i = Math.round((t + .5) * n), a = l / 2; if (i <= rand) return -a + r * i / rand; if (i >= n - rand) return a - r * (n - i) / rand; return -a + r + (l - 2 * r) * (i - rand) / mitte; };
    const v = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.set(lage(p.getX(i), w), lage(p.getY(i), h), lage(p.getZ(i), d));
      c.set(THREE.MathUtils.clamp(v.x, r - w / 2, w / 2 - r), THREE.MathUtils.clamp(v.y, r - h / 2, h / 2 - r), THREE.MathUtils.clamp(v.z, r - d / 2, d / 2 - r));
      v.sub(c).normalize(); const q = v.clone().multiplyScalar(r).add(c), glocke = (a, l) => 1 - (2 * a / l) ** 4;
      const wx = glocke(q.x, w), wy = glocke(q.y, h), wz = glocke(q.z, d);
      if (bauch) { q.y += Math.max(v.y, 0) * bauch * wx * wz; q.x += v.x * bauch * .35 * wy * wz; q.z += v.z * bauch * (keil ? 1 : .35) * wx * wy; }
      if (keil) { const oben = q.y / h + .5; q.z = -d / 2 + (q.z + d / 2) * (1 - keil * oben); }
      p.setXYZ(i, q.x, q.y, q.z); N.setXYZ(i, v.x, v.y, v.z);
    }
    if (bauch || keil) { // Normalen an die Wölbung anpassen, Kanten zwischen den Flächen weich lassen
      const alt = N.array.slice(); g.computeVertexNormals();
      for (let i = 0; i < N.count; i++) { const rein = Math.max(Math.abs(alt[3 * i]), Math.abs(alt[3 * i + 1]), Math.abs(alt[3 * i + 2])); if (rein < .999) { v.fromArray(alt, 3 * i); N.setXYZ(i, v.x, v.y, v.z); } }
    }
    return kisteUV(g);
  });
}
// Keder: feine Naht rund um ein liegendes Kissen
export function keder(w, d, r) {
  return merke(['k', w, d, r].join(), () => {
    const a = w / 2 - .25, b = d / 2 - .25, pts = [];
    for (const [cx, cz, s] of [[a - r, b - r, 0], [-a + r, b - r, 1], [-a + r, -b + r, 2], [a - r, -b + r, 3]]) for (let i = 0; i <= 5; i++) { const t = (s + i / 5) * Math.PI / 2; pts.push(new THREE.Vector3(cx + Math.cos(t) * r, 0, cz + Math.sin(t) * r)); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', .1), 120, .38, 6, true);
  });
}
export const kiste = (a, b, c) => merke(['b', a, b, c].join(), () => {
  const g = new THREE.BoxGeometry(a, b, c); kisteUV(g);
  if (a < Math.max(b, c)) { const uv = g.attributes.uv; if (b > c && b > a) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i)); }
  return g;
});
export function setze(geo, m, x, y, zz, eltern, d = {}) {
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, zz); o.castShadow = o.receiveShadow = true; o.userData = d; eltern.add(o); return o;
}
// Stoff um einen Rahmen oder Tischkasten: hohler Ring, aussen w × d, Höhe h, Mitte im Ursprung, Unterkante bei 0
export const bezugRing = (w, d, h) => merke(['ring', w, d, h].join(), () => {
  const r = .7, a = w / 2 - .3, c = d / 2 - .3, f = new THREE.Shape(), l = new THREE.Path(), i = 1.2;
  f.moveTo(-a + r, -c); f.lineTo(a - r, -c); f.quadraticCurveTo(a, -c, a, -c + r); f.lineTo(a, c - r); f.quadraticCurveTo(a, c, a - r, c); f.lineTo(-a + r, c); f.quadraticCurveTo(-a, c, -a, c - r); f.lineTo(-a, -c + r); f.quadraticCurveTo(-a, -c, -a + r, -c);
  l.moveTo(-a + i, -c + i); l.lineTo(-a + i, c - i); l.lineTo(a - i, c - i); l.lineTo(a - i, -c + i); l.closePath(); f.holes.push(l);
  const g = new THREE.ExtrudeGeometry(f, { depth: h - .6, bevelEnabled: true, bevelSize: .3, bevelThickness: .3, bevelSegments: 3, curveSegments: 5 }); g.rotateX(-Math.PI / 2); g.translate(0, .3, 0); return kisteUV(g);
});
// Lage der Ringe eines Moduls in cm, ab der Ecke der Sitzfläche: Rahmen und beim Tisch der Kasten
export function rahmenBezug(m) {
  const a = s => (m.walls[s] ? S.M.wand / 10 : 0), w = m.w / 10, d = m.d / 10, x0 = -a('W'), x1 = w + a('E'), z0 = -a('N'), z1 = d + a('S'), y = S.M.fuss / 10;
  const o = [{ geo: bezugRing(x1 - x0 + .3, z1 - z0 + .3, 12.2), pos: [(x0 + x1) / 2, y - .1, (z0 + z1) / 2], name: 'Rahmenbezug' }];
  if (m.top === 't') { const l = s => (m.walls[s] ? S.TISCH_LUFT / 10 : 0), kw = w - l('W') - l('E'), kd = d - l('N') - l('S'); o.push({ geo: bezugRing(kw + .3, kd + .3, 14.2), pos: [l('W') + kw / 2, y + 12, l('N') + kd / 2], name: 'Kastenbezug' }); }
  return o;
}
// Querschnitt [(v, h), …] entlang x gezogen, von x = 0 bis l; r rundet die Kanten
export const profil = (l, pts, r = 0) => merke(['prof', l, r, ...pts.flat()].join(), () => {
  const f = new THREE.Shape(); pts.forEach(([v, h], i) => (i ? f.lineTo(-v, h) : f.moveTo(-v, h)));
  const g = new THREE.ExtrudeGeometry(f, { depth: l - 2 * r, bevelEnabled: r > 0, bevelSize: r, bevelThickness: r, bevelOffset: -r, bevelSegments: 4 }); g.rotateY(Math.PI / 2); g.translate(r, 0, 0);
  return kisteUV(g);
});
// So nah heran, dass die Kiste (Mitte, halbe Masse) in der freien Fläche zwischen den Leisten bleibt
export function abstand(mitte, halb, v, rand) {
  const fb = 1 - (rand.l + rand.r) / innerWidth, fh = 1 - (rand.o + rand.u) / innerHeight, ecken = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) ecken.push(new THREE.Vector3(x * halb.x, y * halb.y, z * halb.z).add(mitte));
  const k = kamera.clone(); k.clearViewOffset(); let nah = 60, fern = 2600;
  for (let i = 0; i < 22; i++) {
    const d = (nah + fern) / 2; k.position.copy(mitte).addScaledVector(v, d); k.lookAt(mitte); k.updateMatrixWorld();
    if (ecken.every(e => { const q = e.clone().project(k); return Math.abs(q.x) < fb && Math.abs(q.y) < fh && q.z < 1; })) fern = d; else nah = d;
  }
  return fern;
}
export const versatzRand = r => kamera.setViewOffset(innerWidth, innerHeight, -(r.l - r.r) / 2, (r.u - r.o) / 2, innerWidth, innerHeight);
// ---------- Lehne. Die Gruppe rechnet wie system.wandTeile: x = entlang, y = Höhe ab Boden, z = nach aussen. Masse in cm.
export function lehnenGruppe(w) {
  const R = S.wandRaum(w), g = new THREE.Group(); g.position.set(...(R.x ? [R.a, 0, R.null_] : [R.null_, 0, R.a]).map(v => v / 10)); g.rotation.y = R.x ? 0 : -Math.PI / 2; g.scale.z = (R.x ? 1 : -1) * R.aus; return g;
}
const vorne = (h, H = 60) => -S.wangenKante(h * 10, H * 10) / 10; // Vorderkante der Strebe in cm, h über Unterkante Rahmen, H = Höhe der Lehne
export function lehnenTeil(t) { // { geo, pos } eines Holzteils, schräge mit ihrer Form
  const [sx, sy, sz] = t.s.map(v => v / 10), [px, py, pz] = t.p.map(v => v / 10), y = S.M.fuss / 10;
  if (t.form?.art === 'stuetze') { const H = t.form.H / 10, w = S.LEISTE / 10 * Math.hypot(1, S.neigung(t.form.H)), vs = h => S.stuetzeVorne(h * 10, t.form.H) / 10; return { geo: profil(sx, [[vs(.96), .96], [vs(sy), sy], [vs(sy) + w, sy], [vs(0) + w, 0]]), pos: [px, y, 0] }; }
  if (t.form?.art === 'schraeg') {
    const HH = t.form.H, H = HH / 10, a = S.VORNE_AB / 10, b = a + sy, vs = h => S.stuetzeVorne(h * 10, HH) / 10, roh = profil(sx, [[vorne(a, H), a], [vorne(b, H), b], [vs(b), b], [vs(a), a]]), { vor, nach } = t.form;
    if (!vor && !nach) return { geo: roh, pos: [px, y, 0] };
    return { geo: merke(['schraeg', sx, sy, HH, vor, nach].join(), () => { const g = roh.clone(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = S.neigung(HH) * (b - p.getY(i)); if (vor && p.getX(i) < .01) p.setX(i, k); if (nach && p.getX(i) > sx - .01) p.setX(i, sx - k); } g.computeVertexNormals(); return kisteUV(g); }), pos: [px, y, 0] };
  }
  return { geo: kiste(sx, sy, sz), pos: [px + sx / 2, py + sy / 2, pz + sz / 2] };
}
// Bezug einer Lehne: gerundeter Querschnitt entlang der Lehne. Trifft sie über Eck auf eine gleich hohe, endet sie auf Gehrung,
// beide Schrägen laufen in einer Linie zusammen. An einer ungleich hohen stösst sie an, sonst ist das Ende gerundet.
export function lehnePolster(w) {
  const H = w.H / 10, a = S.M.wand / 10 - .1, l = w.len / 10, r = .8, n = w.nachbar;
  const enden = ['vor', 'nach'].map(k => ({ art: !n[k] ? 'frei' : n[k] === w.H ? 'gehrung' : w.traegt[k] ? 'frei' : 'stoss', H: n[k] / 10, kante: w.traegt[k] ? S.M.wand / 10 : 0 }));
  const geo = merke(['bezug', l, H, JSON.stringify(enden)].join(), () => {
    // Querschnitt gegen den Uhrzeigersinn (v, h) mit Normalen, Ecken mit Radius r
    const P = [[0, 12.2], [a, 12.2], [a, H], [vorne(H - 1, H) - 1, H], [-.9, 24]], ring = [], N = P.length, nrm = (p, q) => { const x = q[0] - p[0], y = q[1] - p[1], b = Math.hypot(x, y); return [y / b, -x / b]; };
    P.forEach((p, i) => { const n1 = nrm(P[(i + N - 1) % N], p), n2 = nrm(p, P[(i + 1) % N]), c = 1 + n1[0] * n2[0] + n1[1] * n2[1], m = [p[0] - r * (n1[0] + n2[0]) / c, p[1] - r * (n1[1] + n2[1]) / c], w1 = Math.atan2(n1[1], n1[0]); let dw = Math.atan2(n2[1], n2[0]) - w1; if (dw < -Math.PI) dw += 2 * Math.PI;
      for (let k = 0; k <= 5; k++) { const q = w1 + dw * k / 5; ring.push({ m, n: [Math.cos(q), Math.sin(q)] }); } });
    const pos = [], nor = [], idx = [], Z = ring.length, reihe = (u, ein, sx) => { const ab = pos.length / 3; for (const { m, n } of ring) { const v = m[0] + n[0] * (r - ein), h = m[1] + n[1] * (r - ein), c = Math.sqrt(1 - sx * sx); pos.push(u(v, h), h, v); nor.push(sx, n[1] * c, n[0] * c); } return ab; };
    const ende = (e, k) => { const sg = k ? 1 : -1, um = k ? l - e.kante : e.kante; // Ringe vom Ende zur Mitte
      if (e.art === 'gehrung') return [reihe(v => um + sg * v, 0, 0)];
      if (e.art === 'stoss') return [reihe((v, h) => um + sg * vorne(Math.min(h, e.H), e.H), 0, sg), reihe((v, h) => um + sg * vorne(Math.min(h, e.H), e.H), 0, 0)];
      const o = k ? l - .1 : .1, R = []; for (let i = 0; i <= 5; i++) { const q = Math.PI / 2 * (1 - i / 5); R.push(reihe(() => o - sg * r * (1 - Math.sin(q)), r * (1 - Math.cos(q)), sg * Math.sin(q))); } return R; };
    const A = ende(enden[0], 0), B = ende(enden[1], 1), folge = [...A, ...B.slice().reverse()];
    for (let i = 0; i + 1 < folge.length; i++) for (let k = 0; k < Z; k++) { const q = (k + 1) % Z, [c, d] = [folge[i], folge[i + 1]]; idx.push(c + k, d + k, c + q, d + k, d + q, c + q); }
    for (const [R, e, k] of [[A, enden[0], 0], [B, enden[1], 1]]) if (e.art !== 'gehrung') for (let i = 1; i + 1 < Z; i++) idx.push(...(k ? [R[0], R[0] + i + 1, R[0] + i] : [R[0], R[0] + i, R[0] + i + 1]));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx);
    return kisteUV(g);
  });
  return { geo, pos: [0, S.M.fuss / 10, 0] };
}
// Rückenkissen: Gruppe, in der y am Kissen hoch und z nach hinten zeigt; liegt an der Schräge an
export function kissenGruppe(k, w) {
  const R = S.wandRaum(w), f = k.feld, h = (S.M.zarge + S.M.polster) / 10 + .5, g = new THREE.Group(); g.position.set(((R.x ? f.x0 + f.x1 : f.z0 + f.z1) / 2 - R.a) / 10, S.M.fuss / 10 + h, vorne(h) - 1.1); g.rotation.x = Math.atan(S.NEIGUNG); return g;
}
// Kissen als frei bewegliches Ding: Ort der Unterkante (cm, wie die Module), Drehung um y (vorne = +z) und Neigung nach hinten
export function kissenLage(k, w) {
  const R = S.wandRaum(w), f = k.feld, h = (S.M.zarge + S.M.polster) / 10 + .5, u = (R.x ? f.x0 + f.x1 : f.z0 + f.z1) / 2 - R.a, p = R.punkt([u, 0, (vorne(h) - 1.1) * 10 - S.KISSEN / 2]);
  return { x: p[0] / 10, z: p[2] / 10, y: S.SITZ / 10 + .4, ry: { N: 0, S: Math.PI, E: -Math.PI / 2, W: Math.PI / 2 }[k.s], kipp: -Math.atan(S.NEIGUNG) };
}
export const kissenGeo = k => polster(k.len / 10 - .5, k.H / 10, S.KISSEN / 10, 4, 2.4);

// ---------- Schraubzwinge zwischen zwei Sitzen, von unten über Zargen und Leisten. y = 0 ist die Unterkante der Rahmen, die Fuge liegt bei x = 0.
const alu = new THREE.MeshStandardMaterial({ color: 0xaab0b6, roughness: .38, metalness: .25 }), eisen = new THREE.MeshStandardMaterial({ color: 0x5f646a, roughness: .45, metalness: .25 }), griff = new THREE.MeshStandardMaterial({ color: 0xa8703f, roughness: .6 });
export const rotV = new THREE.MeshStandardMaterial({ color: 0xc4562f, roughness: .5, emissive: 0xc4562f, emissiveIntensity: .25 }), durchV = new THREE.MeshBasicMaterial({ color: 0xc4562f, transparent: true, opacity: .55, depthTest: false });
// zeigen: farbig und durch Holz hindurch sichtbar; zu: angezogen
export function klemmeBauen({ zeigen = false, zu = true, farbig = zeigen } = {}) {
  const g = new THREE.Group(), teil = (geo, m, x, y, liegend = false) => { const o = new THREE.Mesh(geo, farbig && m === alu ? rotV : m); if (zeigen && m === alu) { const d = new THREE.Mesh(geo, durchV); d.renderOrder = 9; d.raycast = () => {}; o.add(d); } if (liegend) o.rotation.z = Math.PI / 2; o.position.set(x, y, 0); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const rund = (r, l, n = 20) => merke(['rund', r, l, n].join(), () => new THREE.CylinderGeometry(r, r, l, n)), d = zu ? 0 : 1.6;
  teil(kiste(15.5, 1.5, .55), eisen, 3, -1.4); teil(kiste(.9, 7.6, 1.5), alu, -4.7, 2.2); teil(rund(1, .5), eisen, -4, 5, true); // Schiene, fester Arm
  teil(kiste(1.4, 7.9, 1.6), alu, 8.2, 2.2); teil(rund(.45, 7), eisen, 7.3 + d, 5, true); teil(rund(1, .5), eisen, 3.9 + d, 5, true); teil(rund(1.25, 6.5, 10), griff, 13.6 + d, 5, true); // beweglicher Arm, Spindel, Teller, Griff
  return g;
}
export function klemme(v, wie = { zeigen: true }) { const g = klemmeBauen(wie); g.position.set(v.x / 10, v.y / 10, v.z / 10); if (v.normal === 'z') g.rotation.y = -Math.PI / 2; return g; }
