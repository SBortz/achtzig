// Matratzen 80 × 200 cm als Sitzpolster: worauf es ankommt, dazu Beispiele vom Markt.
// Die Beispiele zeigen nur, welche Bauarten es gibt. Angaben der Händler, abgerufen am 27.12.2026, nichts davon ist probegesessen.
import { tr } from './sprache.js';
export const WORAUF = [
  [tr('Grösse'), tr('genau 80 × 200 cm, Höhe 18 bis 25 cm. Der Konfigurator passt die Füsse an.')],
  [tr('Härte'), tr('H4, wenn jemand über 90 kg darauf sitzt, sonst mindestens H3. Sitzen belastet stärker als Liegen.')],
  [tr('Schaum über den Federn'), tr('mindestens 3 cm, sonst spürt man die Federn beim Sitzen. Je höher das Raumgewicht, desto länger hält er, gut ist 40.')],
  [tr('Kante'), tr('möglichst fest, denn vorne sitzt man am häufigsten.')],
  [tr('Wenden'), tr('beide Seiten nutzbar, dann sitzt sie sich gleichmässiger ein.')],
  [tr('Probesitzen'), tr('eine Filmlänge, auch vorne an der Kante, bevor der Bezug genäht wird.')],
];
export const BEISPIELE = [
  { name: tr('Livarno Home Support'), hoehe: 180, daten: tr('Taschenfedern, 2 cm Schaum darüber, wendbar'), url: 'https://www.lidl.de/p/livarno-home-taschenfederkernmatratze-support-7-zonen/p100382754' },
  { name: tr('Sleezzz Superior T18'), hoehe: 180, daten: tr('Taschenfedern, H3, 1,5 cm Schaum darüber'), url: 'https://matratzen.discount/de-ch/p/s/7-zonen-taschenfederkernmatratze-sleezzz-superior-80-x-200-cm-hoehe-18-cm-haertegrad-h3' },
  { name: tr('BECO Maxima Plus'), hoehe: 220, daten: tr('Taschenfedern, bis H4, 4 cm Schaum auf beiden Seiten, wendbar'), url: 'https://www.lidl.de/p/beco-7-zonen-taschenfederkern-matratze-maxima-plus/p100386989' },
  { name: tr('HN8 Dynamic TFK'), hoehe: 250, daten: tr('Taschenfedern, bis H4, 3 cm Kaltschaum mit Raumgewicht 40'), url: 'https://www.lidl.de/p/hn8-schlafsysteme-7-zonen-taschenfederkern-matratze-dynamic-tfk-mit-hybridschaum/p100182984' },
];
