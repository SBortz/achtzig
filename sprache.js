// Sprache der Seiten. Deutsch steht im Code, Englisch im Wörterbuch en.js. Gewählt wird nach Browsersprache: Deutsch für «de…», sonst Englisch;
// ?lang=de oder ?lang=en in der Adresse und der Umschalter gehen vor und werden gemerkt.  tr`Text mit ${wert}` übersetzt Satz für Satz, HTML bleibt stehen.
const imBrowser = typeof document !== 'undefined', MERKE = 'achtzig-sprache', gibt = q => (q === 'de' || q === 'en' ? q : null);
const lies = () => { try { return localStorage.getItem(MERKE); } catch { return null; } }, schreib = v => { try { localStorage.setItem(MERKE, v); } catch { /* privates Fenster */ } };
function waehle() {
  if (!imBrowser) return gibt(globalThis.process?.env?.SPRACHE) ?? 'de';
  const adresse = gibt(new URLSearchParams(location.search).get('lang')); if (adresse) { schreib(adresse); return adresse; }
  return gibt(lies()) ?? (/^de/i.test(navigator.languages?.[0] ?? navigator.language ?? 'de') ? 'de' : 'en');
}
export const SPRACHE = waehle(), EN = SPRACHE === 'en' ? (await import('./en.js')).default : null, FEHLT = new Set();
// Dezimalzahl in der Schreibweise der Sprache: 4,5 oder 4.5
export const dez = v => (EN ? String(v) : String(v).replace('.', ','));
const EINHEIT = /^(?:cm|mm|m|kg|CHF|RG|kPa|SW|x|[A-Z]{1,2}\d*)$/;
function satz(s) { // ein Stück ohne HTML; Platzhalter als \u0001n\u0002
  const nr = [], kern = s.replace(/\u0001(\d+)\u0002/g, (_, n) => `{${nr.push(n) - 1}}`).replace(/\s+/g, ' ').trim(), woerter = kern.replace(/\{\d+\}|&\w+;/g, ' ').match(/[A-Za-zÄÖÜäöüß]+/g) ?? [];
  if (!woerter.length || woerter.every(w => w.length < 2 || EINHEIT.test(w))) return s.replace(/(\d),(\d)/g, '$1.$2');
  const u = EN[kern]; if (u === undefined) { FEHLT.add(kern); return s; }
  return s.match(/^\s*/)[0] + u.replace(/\{(\d+)\}/g, (_, n) => `\u0001${nr[n]}\u0002`) + s.match(/\s*$/)[0];
}
export function tr(teile, ...werte) {
  if (typeof teile === 'string') teile = [teile];
  if (!EN) return teile.reduce((a, q, i) => a + q + (i < werte.length ? werte[i] : ''), '');
  const roh = teile.reduce((a, q, i) => a + q + (i < werte.length ? `\u0001${i}\u0002` : ''), '');
  return roh.split(/(<[^>]*>)/).map(q => (q.startsWith('<') ? q.replace(/(aria-label|alt|title)="([^"]*)"/g, (_, a, v) => `${a}="${satz(v)}"`) : satz(q))).join('').replace(/\u0001(\d+)\u0002/g, (_, n) => werte[n]);
}
// Feste Texte einer Seite
function seite(wurzel) {
  const gang = document.createTreeWalker(wurzel, NodeFilter.SHOW_TEXT, { acceptNode: n => (/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) }), alle = []; while (gang.nextNode()) alle.push(gang.currentNode);
  for (const n of alle) { const u = satz(n.data); if (u !== n.data) n.data = u; }
  for (const e of wurzel.querySelectorAll('[aria-label],[alt],[title]')) for (const a of ['aria-label', 'alt', 'title']) if (e.hasAttribute(a)) e.setAttribute(a, satz(e.getAttribute(a)));
}
if (imBrowser) {
  document.documentElement.lang = EN ? 'en' : 'de-CH';
  if (EN) { seite(document.body); document.title = satz(document.title); const m = document.querySelector('meta[name=description]'); if (m) m.content = satz(m.content); }
  for (const k of document.querySelectorAll('[data-sprache]')) { // Umschalter: zeigt die andere Sprache an
    k.textContent = EN ? 'DE' : 'EN'; k.lang = EN ? 'de' : 'en'; k.ariaLabel = k.title = EN ? 'Auf Deutsch anzeigen' : 'Show in English'; k.hidden = false;
    k.addEventListener('click', () => { schreib(EN ? 'de' : 'en'); const u = new URL(location.href); u.searchParams.delete('lang'); u.href === location.href ? location.reload() : (history.replaceState(null, '', u), location.reload()); });
  }
  document.documentElement.classList.remove('wartet'); window.__fehlt = FEHLT;
}
