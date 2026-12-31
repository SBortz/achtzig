// Bogen:  node rechnen.mjs bogen <Ordner> [Szenen]          6 Bilder je Szene
// Bild:   node rechnen.mjs bild <Ordner> <Breite> <Höhe> <Teilbilder> 12:3.4 5:2 …
// FILM=film.en davor rechnet die englische Fassung (eigener Bilderordner!)
// Film:   node rechnen.mjs film <Ordner> <Breite> <Höhe> <Teilbilder> [Szenen]   überspringt fertige Bilder, schreibt toene.json und stand
import { createRequire } from 'node:module'; import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright'), [, , art, O, ...rest] = process.argv, FPS = 25, BLENDE = 20; mkdirSync(O, { recursive: true });
const [B, H, N] = art !== 'bogen' ? rest.splice(0, 3).map(Number) : [640, 360, 10], stellen = art === 'bild' ? rest.map(q => q.split(':').map(Number)) : [], liste = art === 'bild' ? [...new Set(stellen.map(q => q[0]))] : rest.length ? rest.map(Number) : Array.from({ length: 14 }, (_, i) => i + 1); let toene = {}; if (existsSync(`${O}/toene.json`)) toene = JSON.parse(readFileSync(`${O}/toene.json`));
const b = await chromium.launch(process.env.PLAYWRIGHT ? { channel: 'chromium', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan', '--disable-gpu-vsync'] } : { args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=gl-egl', '--js-flags=--max-old-space-size=3000'] }); let fertig = 0; const t0 = Date.now(); let fehler = 0;
const seite = async () => { const p = await b.newPage({ locale: 'de-CH' }); p.setDefaultTimeout(0); p.on('pageerror', e => { fehler++; console.log('FEHLER', e.message, e.stack?.split('\n')[1]); }); p.on('console', m => m.type() === 'error' && !/ERR_FAILED/.test(m.text()) && console.log(m.text().slice(0, 300))); await p.route(/livereload/, r => r.abort()); await p.goto((process.env.BASIS ?? 'http://localhost:8080') + '/video/film/film.html' + (process.env.TEIL ? '?teil=' + process.env.TEIL : process.env.FILM === 'film.en' ? '?film=en' : '')); await p.waitForFunction(() => window.bereit, null, { timeout: 60000 }); return p; };
for (const nr of liste) {
  const p = await seite(); try {
    const q = await p.evaluate(a => window.szene(...a), [nr, B, H]); toene[nr] = q; writeFileSync(`${O}/toene.json`, JSON.stringify(toene)); const nn = String(nr).padStart(2, '0'); mkdirSync(`${O}/${nn}`, { recursive: true });
    const bilder = art === 'bild' ? stellen.filter(q => q[0] === nr).map(q => Math.round(q[1] * FPS)) : art === 'bogen' ? Array.from({ length: 6 }, (_, i) => Math.round((.04 + i * .185) * q.dauer * FPS)) : Array.from({ length: Math.round(q.dauer * FPS) + (nr < 14 ? BLENDE : 0) }, (_, i) => i);
    for (const i of bilder) { const f = `${O}/${nn}/${String(i).padStart(5, '0')}.jpg`; if (art === 'film' && existsSync(f)) continue; const d = await p.evaluate(a => window.bildBei(...a), [i / FPS, N]); writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); if (++fertig % 25 === 0) writeFileSync(`${O}/stand`, String(fertig)); }
    console.log(`Szene ${nr}: ${bilder.length} Bilder, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  } catch (e) { fehler++; console.log(`Szene ${nr}:`, e.message.slice(0, 400)); } await p.close();
}
await b.close(); console.log(fehler ? `${fehler} Fehler` : 'fertig'); process.exit(fehler ? 1 : 0);
