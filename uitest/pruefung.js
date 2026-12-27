// im Browser ausgeführt
window.__pruefe = () => {
  const W = innerWidth, H = innerHeight, r1 = v => Math.round(v * 10) / 10;
  const name = e => { const eig = e.id ? '#' + e.id : ''; const t = (e.getAttribute('aria-label') || e.textContent || e.title || '').trim().replace(/\s+/g, ' ').slice(0, 28); const p = e.closest('[id]'); return (eig || (p ? '#' + p.id + '>' : '') + e.tagName.toLowerCase()) + (t ? `«${t}»` : ''); };
  const klipp = e => { // sichtbares Rechteck nach allen scrollenden Eltern
    let q = e.getBoundingClientRect(), a = { l: q.left, t: q.top, r: q.right, b: q.bottom };
    if (!e.matches('button,a,input,label')) { const g = document.createRange(); g.selectNodeContents(e); const w = [...g.getClientRects()].filter(x => x.width > 0); if (w.length && !e.dataset.box) a = { l: Math.min(...w.map(x => x.left)), t: Math.min(...w.map(x => x.top)), r: Math.max(...w.map(x => x.right)), b: Math.max(...w.map(x => x.bottom)) }; }
    if (getComputedStyle(e).overflowX === 'hidden') { const c = e.getBoundingClientRect(); a = { l: Math.max(a.l, c.left), t: Math.max(a.t, c.top), r: Math.min(a.r, c.right), b: Math.min(a.b, c.bottom) }; } // Auslassungspunkte
    const roh = { ...a }; let fix = getComputedStyle(e).position === 'fixed';
    for (let p = e.parentElement; p && !fix; p = p.parentElement) { const s = getComputedStyle(p); if (s.overflowX !== 'visible' || s.overflowY !== 'visible') if (p !== document.body && p !== document.documentElement) { const c = p.getBoundingClientRect(); a = { l: Math.max(a.l, c.left), t: Math.max(a.t, c.top), r: Math.min(a.r, c.right), b: Math.min(a.b, c.bottom) }; } fix = s.position === 'fixed'; }
    return { ...a, roh };
  };
  const sicht = e => { if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false; for (let p = e; p; p = p.parentElement) if (+getComputedStyle(p).opacity < .1) return false; return true; };
  const alle = q => [...document.querySelectorAll(q)].filter(sicht).map(e => ({ e, n: name(e), ...klipp(e) })).filter(o => o.r - o.l > 1 && o.b - o.t > 1);
  const planAuf = document.getElementById('plan') && !document.getElementById('plan').hidden, imPlan = o => o.e.closest('#plan');
  const blaetter = alle('button,a,input,label.regler,label.haken,header h1,header p,#auswahl b,#blatt h2,#mhinweis,#text h2,#text p,#text td,#marken b,#meldung,nav label').filter(o => !planAuf || imPlan(o));
  const kasten = planAuf ? [] : alle('#blatt,#auswahl,#ansicht,#reiter,#karte,#spieler,#meldung,#griffe>div').map(o => { const q = o.e.getBoundingClientRect(); return { ...o, n: name(o.e).replace(/«.*/, '') + (o.e.parentElement.id === 'griffe' ? '-griff' + [...o.e.parentElement.children].indexOf(o.e) : ''), l: q.left, t: q.top, r: q.right, b: q.bottom }; });
  const paare = (A, B) => { const aus = []; A.forEach((a, i) => (B || A).forEach((b, j) => { if (!B && j <= i) return; if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e)) return; const x = Math.min(a.r, b.r) - Math.max(a.l, b.l), y = Math.min(a.b, b.b) - Math.max(a.t, b.t); if (x > 1 && y > 1) aus.push(`${a.n} × ${b.n}: ${r1(x)}×${r1(y)} px`); })); return aus; };
  const tipp = blaetter.filter(o => o.e.matches('button,a,input') && o.b > 0 && o.t < H);
  const klein = tipp.map(o => ({ n: o.n, w: r1(o.roh.r - o.roh.l), h: r1(o.roh.b - o.roh.t) })).filter(o => (o.w < 40 || o.h < 40) && !/kissenweg|label>input/.test(o.n));
  const eng = []; tipp.forEach((a, i) => tipp.forEach((b, j) => { if (j <= i) return; const dx = Math.max(a.l, b.l) - Math.min(a.r, b.r), dy = Math.max(a.t, b.t) - Math.min(a.b, b.b); const d = Math.max(dx, dy); if (d >= 1.5 && d < 6) eng.push(`${a.n}|${b.n} ${r1(d)}`); }));
  const raus = blaetter.filter(o => !o.e.closest('#blatt,#plan,#karte,#ansicht,#auswahl,#mappe,.blatt') && (o.roh.l < -1 || o.roh.r > W + 1 || o.roh.t < -1 || o.roh.b > H + 1)).map(o => `${o.n} l${r1(o.roh.l)} t${r1(o.roh.t)} r${r1(o.roh.r)} b${r1(o.roh.b)}`);
  // verdeckte Knöpfe: Mitte trifft etwas anderes
  const kopfU = document.getElementById('plankopf')?.getBoundingClientRect().bottom ?? 0;
  const verdeckt = tipp.filter(o => { if (planAuf && o.t < kopfU && !o.e.closest('#plankopf')) return false; /* unter die feste Kopfzeile gescrollt */ const x = (o.l + o.r) / 2, y = (o.t + o.b) / 2; if (x < 0 || y < 0 || x >= W || y >= H) return false; const t = document.elementFromPoint(x, y); return t && t !== o.e && !o.e.contains(t) && !t.contains(o.e); }).map(o => o.n + ' unter ' + name(document.elementFromPoint((o.l + o.r) / 2, (o.t + o.b) / 2)));
  const d = document.documentElement;
  // freie Höhe: Bildzeilen, in denen in der Mitte die Leinwand oben liegt (Griffe ausgenommen)
  let frei = 0, sofa = 0, zu = 0, box = null; const G = document.getElementById('griffe'), L = document.querySelector('#szene canvas');
  if (L && !planAuf) { if (G) G.style.display = 'none'; const istL = (x, y) => { const t = document.elementFromPoint(x, y); return t === L; };
    for (let y = 0; y < H; y += 4) { let n = 0; for (let x = 4; x < W; x += W / 20) n += istL(x, y); if (n >= 14) frei++; } frei = Math.round(frei * 400 / H);
    const T = window.__t; if (T) { const s = new T.THREE.Raycaster(), sch = Math.max(10, W / 60); box = [1e9, 1e9, -1e9, -1e9]; T.kamera.updateMatrixWorld(); T.gruppe.updateMatrixWorld(true);
      for (let y = 4; y < H; y += sch) for (let x = 4; x < W; x += sch) { s.setFromCamera(new T.THREE.Vector2(x / W * 2 - 1, 1 - y / H * 2), T.kamera); if (s.intersectObjects(T.gruppe.children, true).some(q => T.echt(q.object))) { sofa++; box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)]; if (!istL(x, y)) zu++; } } box = box.map(Math.round); }
    if (G) G.style.display = ''; }
  const rand = q => { const e = document.querySelector(q); if (!e || !sicht(e)) return null; const c = e.getBoundingClientRect(); return `${r1(c.left)},${r1(c.top)} ${r1(c.width)}×${r1(c.height)}` + (e.scrollWidth > e.clientWidth + 1 ? ` sW${e.scrollWidth}/${e.clientWidth}` : '') + (e.scrollHeight > e.clientHeight + 1 ? ` sH${e.scrollHeight}/${e.clientHeight}` : ''); };
  return { fenster: `${W}×${H}`, ueberlappt: paare(blaetter), kasten: paare(kasten), kopf: planAuf ? [] : paare(alle('header h1,header p,#oben>*,#meldung'), kasten.filter(k => k.e.id !== 'meldung')), verdeckt, raus, klein, eng,
    seitlich: Math.max(d.scrollWidth, document.body.scrollWidth) > W ? `${Math.max(d.scrollWidth, document.body.scrollWidth)}>${W}` : '', hoch: scrollY, frei, sofaVerdeckt: sofa ? Math.round(zu / sofa * 100) : null, sofaBox: box, leisten: Object.fromEntries(['header', '#oben', '#dock', '#blatt', '#reiter', '#auswahl', '#ansicht', '#meldung', '#plan', '#karte', '#text', '#spieler', 'nav'].map(q => [q, rand(q)]).filter(q => q[1])) };
};
