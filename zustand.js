// Zusammenstellung im Link: Module~Bezug~Rahmen~Rückenhöhe~Fusshöhe~(frei)~Polster~Fusston. Fehlt der letzte Teil (alte Links), gilt die Vorgabe «dunkel». Gleich für alle Seiten.
import { tr } from './sprache.js';
import * as S from './system.js';
export const STOFFE = { nebel: [tr('Nebelgrau'), 0xa9a8a3], sand: [tr('Sand'), 0xcbb99c], salbei: [tr('Salbei'), 0x7f8b72], rost: [tr('Rost'), 0xa3553a], nacht: [tr('Nachtblau'), 0x35455c], kohle: [tr('Anthrazit'), 0x45464a] };
export const RAHMEN = { birke: [tr('Birke geölt'), 0xdcbd8c], nuss: [tr('Dunkel gebeizt'), 0x6b452c], schwarz: [tr('Schwarz lackiert'), 0x26262a], stoff: [tr('Mit Stoff bezogen'), null] };
// Füsse: dunkel gebeizt ist Vorgabe (Entscheid 27.12.2026), «rahmen» = gleich wie der Rahmen
export const FUSSTON = { dunkel: [tr('Dunkel gebeizt'), 0x4a3324], rahmen: [tr('Wie der Rahmen'), null] };
export const fussFarbe = z => (z.fusston === 'rahmen' || z.rahmen === 'schwarz' ? RAHMEN[z.rahmen][1] ?? RAHMEN.birke[1] : FUSSTON.dunkel[1]);
const oder = (o, k, sonst) => (Object.hasOwn(o, k ?? '') ? k : sonst);
export const packe = z => [S.kodiere(z.mods), z.stoff, z.rahmen, z.hoehe, z.fuss, 'stoff', z.polster, z.fusston ?? 'dunkel'].join('~');
export function packeAus(t) {
  const [m, s, r, h, f, , p, ft] = t.split('~'), polster = oder(S.POLSTER, p, 'schaum'), fuss = oder(S.FUESSE, f, 'normal'), vorher = [S.SITZ >= 470 ? 'hoch' : 'normal', S.polsterArt];
  S.setzeFuss(fuss); S.setzePolster(polster); const mods = S.dekodiere(m);
  if (!mods) { S.setzePolster(vorher[1]); S.setzeFuss(vorher[0]); }
  return mods && { mods, stoff: oder(STOFFE, s, 'nebel'), rahmen: oder(RAHMEN, r, 'birke'), hoehe: oder(S.HOEHEN, h, 'klassisch'), fuss, polster, fusston: oder(FUSSTON, ft, 'dunkel') };
}
export function ausHash() { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; } }
export function ladeOderVorlage() {
  return packeAus(ausHash()) || { mods: S.ausVorlage('recamiere'), stoff: 'nebel', rahmen: 'birke', hoehe: 'klassisch', fuss: 'normal', polster: 'schaum', fusston: 'dunkel' };
}
