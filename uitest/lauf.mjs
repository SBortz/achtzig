// Oberflächentest auf Handy, Tablet und Computer.  node uitest/lauf.mjs [Bilderordner] [Gerät,Gerät]
import { createRequire } from 'node:module'; import { readFileSync, mkdirSync } from 'node:fs'; import * as S from '../system.js';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright');
const U = process.env.BASIS ?? 'http://localhost:8080/', O = process.argv[2] ?? '/tmp/achtzig-ui', nur = process.argv[3]?.split(','); mkdirSync(O, { recursive: true });
const G = { 'pixel-hoch': [412, 923, 1], 'pixel-leisten': [412, 760, 1], 'pixel-gross': [412, 760, 1, 1.3], 'pixel-quer': [923, 412, 1], 'pixel-quer-leisten': [860, 340, 1], klein: [360, 640, 1], iphone: [390, 844, 1], 'tablet-768': [768, 1024, 1], 'tablet-820': [820, 1180, 1], 'tablet-quer': [1024, 768, 1], 'pc-1280': [1280, 720, 0], 'pc-1920': [1920, 1080, 0] };
const P = readFileSync(new URL('./pruefung.js', import.meta.url), 'utf8'), link = (k, p) => { S.setzePolster(p); const h = '#' + S.kodiere(S.ausVorlage(k)) + '~nebel~birke~klassisch~normal~stoff~' + p; S.setzePolster('schaum'); return h; };
const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=gl-egl'] }); let summe = 0;
for (const [n, [w, h, mobil, schrift]] of Object.entries(G)) {
  if (nur && !nur.includes(n)) continue;
  const c = await b.newContext({ viewport: { width: w, height: h }, locale: process.env.SPRACHE === 'en' ? 'en-GB' : 'de-CH', isMobile: !!mobil, hasTouch: !!mobil, deviceScaleFactor: mobil ? 2 : 1 }), p = await c.newPage(), funde = [], platz = {};
  await c.route(/livereload/, r => r.abort()); // ein Entwicklungsserver mit Neuladen würde den Test stören
  await c.addInitScript(P); p.on('pageerror', e => funde.push('SKRIPTFEHLER ' + e.message)); p.on('console', m => m.type() === 'error' && !/ERR_FAILED/.test(m.text()) && funde.push('KONSOLE ' + m.text()));
  const warte = (t = 350) => p.waitForTimeout(t), handy = w <= 820 || h <= 500;
  const oeffne = async s => { await p.goto('about:blank'); await p.goto(U + s); await warte(700); if (schrift) { await p.evaluate(f => { for (const s of document.styleSheets) { const g = r => { for (const q of r) { if (q.cssRules) g(q.cssRules); if (q.style?.fontSize) q.style.fontSize = parseFloat(q.style.fontSize) * f + 'px'; } }; g(s.cssRules); } document.body.style.fontSize = 14 * f + 'px'; }, schrift); await warte(); } };
  const pruefe = async (z, bild = true) => {
    const r = await p.evaluate(() => window.__pruefe()); if (bild) await p.screenshot({ path: `${O}/${n}_${z}.png` });
    for (const [k, l] of [['überlappt', r.ueberlappt], ['Kasten', r.kasten], ['Kopf', r.kopf], ['verdeckt', r.verdeckt], ['ausserhalb', r.raus]]) for (const f of l) funde.push(`${z}: ${k} ${f}`);
    if (r.seitlich) funde.push(`${z}: scrollt seitlich ${r.seitlich}`); if (handy) for (const f of r.klein) if (f.h < 40 && !/checkbox|INPUT/i.test(f.n)) funde.push(`${z}: klein ${f.n} ${f.w}×${f.h}`); platz[z] = r.frei;
  };
  const reiter = async k => { if (handy) await p.evaluate(k => { if (document.body.dataset.reiter !== k) document.querySelector(`#reiter [data-r=${k}]`).click(); }, k); await warte(); };
  const waehle = async () => { const pt = await p.evaluate(() => { const c = document.querySelector('#szene canvas'), d = document.getElementById('dock').getBoundingClientRect(), k = document.getElementById('kopf').getBoundingClientRect(); return [innerHeight <= 500 ? d.left / 2 : innerWidth > 820 ? 236 + (innerWidth - 236) / 2 : innerWidth / 2, (k.bottom + (innerHeight <= 500 ? innerHeight : d.top)) / 2]; }); for (const [dx, dy] of [[0, 0], [0, 20], [30, 0], [-40, 10], [0, 45], [60, 30]]) { await (mobil ? p.touchscreen.tap(pt[0] + dx, pt[1] + dy) : p.mouse.click(pt[0] + dx, pt[1] + dy)); await warte(200); if (await p.evaluate(() => !document.getElementById('auswahl').hidden)) return; } funde.push('Antippen wählt nichts'); };
  await oeffne('konfigurator.html'); await pruefe('start');
  if (handy) for (const k of ['stoff', 'polster', 'masse', 'ansicht']) { await reiter(k); await pruefe('reiter-' + k, k === 'ansicht'); }
  await oeffne('konfigurator.html' + link('zwei', 'm22')); await reiter('polster'); await pruefe('matratze'); await waehle(); await pruefe('gewaehlt');
  if (handy) { await p.click('#fertig'); await p.click('#mehrknopf'); await pruefe('menue', false).catch(() => {}); funde.splice(0, funde.length, ...funde.filter(f => !/^menue: (verdeckt|überlappt|Kopf|Kasten)/.test(f))); await p.screenshot({ path: `${O}/${n}_menue.png` }); await p.click('#mehrknopf'); }
  await p.click('#bauen'); await warte(); await pruefe('plan'); await p.evaluate(() => document.getElementById('matratzen').scrollIntoView()); await warte(); await pruefe('plan-matratzen'); await p.click('#planzu');
  await oeffne('konfigurator.html' + link('ecke', 'schaum')); await reiter('ansicht'); await p.click('#modus [data-v=aufbau]'); await warte(500); await pruefe('schichten');
  if (mobil) { await p.setViewportSize({ width: h, height: w }); await warte(500); await pruefe('gedreht'); await p.setViewportSize({ width: w, height: h }); }
  await oeffne('aufbau.html' + link('ecke', 'schaum')); await p.evaluate(() => pruef.zu(Math.max(0, pruef.kapitel.findLastIndex(k => k.schritte.length > 8)), 6)); await warte(); await pruefe('bau-schritt'); await p.evaluate(() => pruef.explosion(Math.max(0, pruef.kapitel.findLastIndex(k => k.schritte.length > 8)))); await warte(500); await pruefe('bau-explosion');
  if (mobil) { // echte Fingerbewegungen
    const cdp = await c.newCDPSession(p), finger = async (a, z, n = 8) => { const t = q => q.map(([x, y], id) => ({ x, y, id })); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: t(a) }); for (let i = 1; i <= n; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: t(a.map((q, k) => [q[0] + (z[k][0] - q[0]) * i / n, q[1] + (z[k][1] - q[1]) * i / n])) }); await warte(25); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await warte(400); };
    await oeffne('konfigurator.html' + link('sessel', 'schaum')); const hash = () => p.evaluate(() => location.hash);
    const f = await p.evaluate(() => { const d = document.getElementById('dock').getBoundingClientRect(), k = document.getElementById('kopf').getBoundingClientRect(), q = innerHeight <= 500; return { x: q ? d.left / 2 : innerWidth > 820 ? 236 + (innerWidth - 236) / 2 : innerWidth / 2, y: (k.bottom + (q || innerWidth > 820 ? innerHeight - 60 : d.top)) / 2 }; });
    await finger([[f.x - 30, f.y]], [[f.x + 40, f.y + 20]]); if (await p.evaluate(() => !document.getElementById('auswahl').hidden)) funde.push('Wischen wählt ungewollt aus'); await p.click('#mitte'); await warte();
    await waehle(); const vor = await hash(), m = await p.evaluate(() => window.__modul?.()); if (m) { await finger([[m.x, m.y]], [[m.x + m.ex * 1.1, m.y + m.ey * 1.1]], 14); if (await hash() === vor) funde.push('Modul lässt sich nicht mit dem Finger ziehen'); }
  }
  await oeffne('zuschnitt.html' + link('ecke', 'schaum')); await pruefe('mappe');
  const e = [...new Set(funde)]; summe += e.length; console.log(`${n} ${w}×${h}${schrift ? ' Schrift ×' + schrift : ''}: ${e.length ? e.length + ' Funde' : 'sauber'} | frei: ${Object.entries(platz).filter(([k]) => /start|gewaehlt|bau-schritt/.test(k)).map(([k, v]) => `${k} ${v} %`).join(', ')}`); for (const f of e.slice(0, 14)) console.log('   ' + f);
  await c.close();
}
await b.close(); console.log(summe ? `${summe} Funde` : 'alles sauber'); process.exit(summe ? 1 : 0);
