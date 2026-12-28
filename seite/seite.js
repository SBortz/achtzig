// Masse und Grundrisse kommen aus system.js, damit die Seite nie etwas anderes sagt als der Konfigurator.
import { tr, EN } from '../sprache.js';
import * as S from '../system.js'; import { packe } from '../zustand.js';
const $ = i => document.getElementById(i), cm = v => Math.round(v / 10);
const FARBE = { drei: '#a3ae94', recamiere: '#c98a6f', zwei: '#7f8fab', ecke: '#d6ab5c', sessel: '#cfa79b', tisch: '#d3b88c' }, INFO = { drei: tr('Gerade und klassisch'), recamiere: tr('Mit langer Liegefläche'), zwei: tr('Zwei Leute können ausgestreckt liegen'), ecke: tr('Platz für alle'), sessel: tr('Der kleinste Anfang'), tisch: tr('Mit Ablage statt Armlehne') };
const NAME = { sessel: tr('Sessel mit Hocker') }, ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches;
const mit = (polster, f) => { S.setzePolster(polster); try { return f(); } finally { S.setzePolster('schaum'); } };
const link = (k, polster, stoff = 'nebel') => mit(polster, () => 'konfigurator.html#' + packe({ mods: S.ausVorlage(k), stoff, rahmen: 'birke', hoehe: 'klassisch', fuss: 'normal', polster }));

function grundriss(k, farbe) { // Blick von oben, alle im selben Massstab
  const mods = S.ausVorlage(k), g = S.masse(mods, 'klassisch'), B = 4000, H = B * 5 / 7, x = g.x0 - (B - g.b) / 2, z = g.z0 - (H - g.t) / 2, r = (f, a, e = '') => `<rect x="${f.x0 + a}" y="${f.z0 + a}" width="${f.x1 - f.x0 - 2 * a}" height="${f.z1 - f.z0 - 2 * a}" rx="45" ${e}/>`;
  return `<svg viewBox="${x} ${z} ${B} ${H}" aria-hidden="true"><g fill="${farbe}">${mods.map(m => r(S.feld(m), 8, m.top === 't' ? 'fill="#b98a52"' : '')).join('')}</g><g fill="${farbe}" style="filter:brightness(.8)">${S.waende(mods).map(w => r(w.feld, 6)).join('')}</g></svg>`;
}
function formen(polster) {
  $('formenliste').innerHTML = ['drei', 'recamiere', 'zwei', 'ecke', 'sessel', 'tisch'].map(k => mit(polster, () => { const g = S.masse(S.ausVorlage(k), 'klassisch'), bild = grundriss(k, FARBE[k]);
    return [k, g, bild]; })).map(([k, g, bild]) => `<li><a href="${link(k, polster)}">${bild}<span class="zeile"><h3>${NAME[k] ?? S.VORLAGEN[k].name}</h3></span><span>${INFO[k]}</span><small>${cm(g.b)} × ${cm(g.t)} cm</small></a></li>`).join('');
}
formen('m22');
$('mlink').href = link('drei', 'm22');
document.querySelectorAll('.wahl button').forEach(b => b.onclick = () => { document.querySelectorAll('.wahl button').forEach(q => q.setAttribute('aria-pressed', q === b)); formen(b.dataset.p); });

// Drei Wohnungen
const ZIMMER = [['dach', tr('Dachwohnung'), tr('Ein gerades Sofa für drei. Es ist schlank genug für den Platz unter der Schräge.'), 'drei', 'salbei', tr('Dachzimmer mit hellgrünem Sofa unter der Schräge')], ['familie', tr('Familie'), tr('Eine Liegefläche zum Vorlesen, und ein Tisch für alles, was sonst auf dem Boden landet.'), 'recamiere', 'rost', tr('Familienzimmer mit rostrotem Sofa und Liegefläche')], ['loft', tr('Loft'), tr('Zwei Lümmelecken für lange Filmabende. So streitet niemand um den besten Platz.'), 'zwei', 'nacht', tr('Loft bei Nacht mit grossem blauem Sofa vor einer Backsteinwand')]];
const R = document.querySelector('.reiter'), Bü = $('buehne'); Bü.innerHTML = ZIMMER.map(([d, , , , , alt]) => `<img src="seite/bilder/${d}-1920.jpg" loading="lazy" width="1920" height="1080" alt="${alt}">`).join('') + '<div><p></p><a></a></div>';
R.innerHTML = ZIMMER.map(([d, n]) => `<button role="tab" id="t-${d}" aria-controls="buehne">${n}</button>`).join('');
const zimmer = i => { const q = ZIMMER[i]; [...R.children].forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; }); [...Bü.querySelectorAll('img')].forEach((b, k) => { b.classList.toggle('an', k === i); b.setAttribute('aria-hidden', k !== i); }); Bü.setAttribute('aria-labelledby', 't-' + q[0]); Bü.querySelector('p').textContent = q[2]; const a = Bü.querySelector('a'); a.href = link(q[3], 'schaum', q[4]); a.textContent = tr('Diese Form öffnen'); };
[...R.children].forEach((b, i) => { b.onclick = () => zimmer(i); b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: 2 }[e.key]; if (d) { const n = (i + d) % 3; zimmer(n); R.children[n].focus(); } }; }); zimmer(0);

// Clips laufen nur, solange man sie sieht; ein Tipp hält sie an
const clips = [...document.querySelectorAll('video[data-src]')], start = v => { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); };
if (ruhig) clips.forEach(v => { v.src = v.dataset.src; v.controls = true; });
else { const io = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: da }) => { if (da && !v.dataset.halt) start(v); else v.pause(); }), { threshold: .35 }); clips.forEach(v => { io.observe(v); v.style.cursor = 'pointer'; v.onclick = () => { if (v.paused) { delete v.dataset.halt; start(v); } else { v.dataset.halt = 1; v.pause(); } }; }); }

// Bauschritte: Liste und Clip laufen zusammen
const bv = $('bauvideo'), li = [...document.querySelectorAll('#schritte li')], ab = li.map(l => +l.dataset.ab);
const zeig = () => { let n = -1; ab.forEach((t, i) => { if (bv.currentTime >= t - .1) n = i; }); li.forEach((l, i) => { l.classList.toggle('an', i === n); l.firstElementChild.toggleAttribute('aria-current', i === n); }); }; bv.ontimeupdate = zeig; bv.onended = () => setTimeout(() => { if (!bv.dataset.halt) { bv.currentTime = 0; start(bv); } }, 1800);
li.forEach((l, i) => l.firstElementChild.onclick = () => { delete bv.dataset.halt; if (!bv.src) bv.src = bv.dataset.src; const los = () => { bv.currentTime = ab[i]; start(bv); }; if (bv.readyState) los(); else { bv.addEventListener('loadedmetadata', los, { once: true }); bv.load(); } });

// Film
const rahmen = document.querySelector('.film'); document.querySelectorAll('[data-film]').forEach(b => b.onclick = () => {
  if (!rahmen.querySelector('iframe')) { const f = document.createElement('iframe'); f.src = `https://www.youtube-nocookie.com/embed/t5SmPErGJXM?autoplay=1&rel=0&playsinline=1&hl=${EN ? 'en&cc_load_policy=1&cc_lang_pref=en' : 'de'}`; f.title = tr('Film über Achtzig'); f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; rahmen.replaceChildren(f); }
  if (!rahmen.contains(b)) rahmen.scrollIntoView({ block: 'center' });
});
