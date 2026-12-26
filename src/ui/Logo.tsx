// Logotipos de Plego en vector, reconstruidos a partir de las imágenes de marca: la P plegada, y la marca completa con la etiqueta de cada producto.
import type { Producto } from '../herramientas/catalogo';
import { LENG } from '../nucleo/idioma';
const SOLAPA = 'M450.5 74V262C450.5 301 418 329 378 331L195 343.5A11 11 0 0 1 186.5 325L433 82Q441 74 450.5 74Z';
const P = 'M451 74H620A219 208.5 0 0 1 626 491H457A17 17 0 0 0 440 508V543Q440 565 424 577L291 672A14.5 14.5 0 0 1 267.5 660V438C267.5 390 304 354 354 350L424 342H611A61 61 0 0 0 611 220H451Z';
// Marca completa
const L_SOLAPA = 'M549.2 33V128.3C549.2 148.1 532.1 162.3 511.1 163.3L415 169.6A5.8 5.6 0 0 1 410.6 160.3L540 37.1Q544.2 33 549.2 33Z', L_P = 'M549.4 33H638.2A115 105.7 0 0 1 641.3 244.4H552.6A8.9 8.6 0 0 0 543.7 253V270.8Q543.7 281.9 535.3 288L465.4 336.2A7.6 7.4 0 0 1 453.1 330.1V217.5C453.1 193.2 472.3 175 498.5 172.9L535.3 168.9H633.4A32 30.9 0 0 0 633.4 107H549.4Z';
const LETRAS = 'M817 91H884A61 59.5 0 0 1 884 210H844V236A23 23 0 0 1 798 236V113A20 22 0 0 1 817 91ZM844 129V172H878A21.5 21.5 0 0 0 878 129ZM975 84A21 21 0 0 1 996 105V238A21 21 0 0 1 954 238V105A21 21 0 0 1 975 84ZM1124.2 204.5H1044.4A2.5 2.4 0 0 0 1042 207.8C1047.4 222.2 1060.2 231.7 1074.5 231.7C1083.8 231.7 1091.7 228.4 1098.1 222.6Q1103.5 217.9 1108.9 217.6Q1112.4 217.6 1117.3 220.7L1121.7 223.6Q1126.2 226.9 1125.7 232.2Q1125.2 237 1121.2 240.8C1108.4 251.8 1091.7 257.5 1073 257.5C1035.1 257.5 1007.5 229.3 1007.5 193.5C1007.5 157.2 1035.6 129.5 1075 129.5C1111.9 129.5 1136.5 155.3 1136.5 189.2C1136.5 198.8 1132.1 204.5 1124.2 204.5ZM1044.9 180.6H1101Q1104 180.6 1103.5 177.7C1100.1 165.8 1088.7 157.2 1074 157.2C1059.2 157.2 1047.4 165.8 1042.5 177.3Q1041.5 180.6 1044.9 180.6ZM1261.7 130.5C1273.2 130.5 1278 135.4 1278 143.7V242.4C1278 288.5 1250.2 314.5 1208.9 314.5C1188.3 314.5 1170 307.1 1156.6 293.4Q1152.3 288.5 1153.2 281.6Q1154.2 276.2 1157.5 273.8L1163.8 269.4Q1169.1 265.4 1174.8 266.4Q1179.1 267.4 1183 271.8C1190.2 279.7 1199.8 283.6 1211.3 283.6C1231 283.6 1244.9 269.4 1244.9 249.7V246.3Q1244.9 242.9 1242 244.8C1232.4 252.2 1220.9 256.1 1207.9 256.1C1172.9 256.1 1146.5 228.6 1146.5 192.8C1146.5 157 1172.9 129.5 1207.5 129.5C1220.9 129.5 1232.9 133.4 1242.5 141.8Q1244.9 143.7 1245.8 140.3C1247.8 133.4 1252.6 130.5 1261.7 130.5ZM1212.3 158A34.3 35.1 0 1 0 1212.3 228.1A34.3 35.1 0 1 0 1212.3 158ZM1353.5 129.5A66 64 0 1 1 1353.5 257.5A66 64 0 1 1 1353.5 129.5ZM1353.3 157.6A34.7 35.9 0 1 0 1353.3 229.4A34.7 35.9 0 1 0 1353.3 157.6Z';
/** Etiqueta: trazos de grosor uniforme sobre la píldora coral. */
export const ETIQUETA: Record<Producto, { ancho: number; g: number; d: string; t: string }> = {
  docs: { ancho: 373, g: 16, t: 'Docs', d: 'M1512 151H1532C1550 151 1561 164 1561 184.5C1561 205 1550 218 1532 218H1512Z M1608.5 171A21.5 24 0 1 1 1608.5 219A21.5 24 0 1 1 1608.5 171Z M1695 178C1691 173 1686 171 1680 171C1667 171 1657 181 1657 195C1657 209 1667 219 1680 219C1686 219 1691 217 1695 212 M1743 176C1739 171.5 1734.5 170 1730 170C1724 170 1719.5 173.5 1719.5 179C1719.5 192 1746 189 1746 205C1746 213.5 1739.5 219 1731.5 219C1725 219 1720 216.5 1716.5 212.5' },
  img: { ancho: 363, g: 17, t: 'Img', d: 'M1526 498V569 M1559 520V569 M1559 541C1559 529 1566 520 1579 520C1592 520 1599 528 1599 540V569 M1599 541C1599 529 1607 520 1619 520C1632 520 1640 528 1640 542V569 M1692 520A23 24.5 0 1 1 1692 569A23 24.5 0 1 1 1692 520Z M1715.5 520V572C1715.5 588 1706 597.5 1690 597.5C1682 597.5 1675 595 1670 591' },
  audio: { ancho: 410, g: 16, t: 'Audio', d: 'M1509 219L1535 151L1561 219 M1518 198H1552 M1582 171V199C1582 211 1589 219 1600 219C1613 219 1620 210 1620 198 M1620 171V219 M1662.5 171A21.5 24 0 1 1 1662.5 219A21.5 24 0 1 1 1662.5 171Z M1684 147V219 M1709 172V219 M1709 148V148.01 M1754.5 171A21.5 24 0 1 1 1754.5 219A21.5 24 0 1 1 1754.5 171Z' },
  video: { ancho: 418, g: 16, t: 'Vídeo', d: 'M1510 151L1536 219L1562 151 M1584 172V219 M1583 152L1593 143 M1628 171A21.5 24 0 1 1 1628 219A21.5 24 0 1 1 1628 171Z M1649.5 147V219 M1674.5 194H1716.5C1716.5 180 1707.5 171 1695.5 171C1682.5 171 1674 181 1674 195C1674 209 1683.5 219 1696.5 219C1704.5 219 1710.5 216 1714.5 211 M1762 171A21.5 24 0 1 1 1762 219A21.5 24 0 1 1 1762 171Z' },
  crear: { ancho: 401, g: 16, t: 'Crear', d: 'M1561 164C1555 155 1546 151 1538 151C1521 151 1510 166 1510 185C1510 204 1521 219 1538 219C1546 219 1555 215 1561 206 M1585 171V219 M1585 196C1585 181 1593 171 1607 171 M1622 194H1664C1664 180 1655 171 1643 171C1630 171 1621.5 181 1621.5 195C1621.5 209 1631 219 1644 219C1652 219 1658 216 1662 211 M1701.5 171A21.5 24 0 1 1 1701.5 219A21.5 24 0 1 1 1701.5 171Z M1723 171V219 M1748 171V219 M1748 196C1748 181 1756 171 1770 171' },
};
// En inglés cambian dos: sin tilde y «Create»
if (LENG === 'en') { Object.assign(ETIQUETA.video, { t: 'Video', d: ETIQUETA.video.d.replace('M1583 152L1593 143', 'M1584 148V148.01') }); Object.assign(ETIQUETA.crear, { t: 'Create', ancho: 465, d: ETIQUETA.crear.d.replace(/ M1748 171.*$/, '') + ' M1756 152V201C1756 212 1762 219 1773 219 M1743 173H1774 M1792 194H1834C1834 180 1825 171 1813 171C1800 171 1791.5 181 1791.5 195C1791.5 209 1801 219 1814 219C1822 219 1828 216 1832 211' }); }
const PILDORA: Record<Producto, number> = { docs: 0, img: -352, audio: 0, video: 0, crear: 0 };

/** Marca completa (P plegada, letras y, si se indica, la etiqueta del producto). El azul hereda `color`. */
export function Logo({ alto = 34, p }: { alto?: number; p?: Producto }) {
  const e = p && ETIQUETA[p];
  return (
    <svg class="logo" height={alto} viewBox={`405 30 ${e ? 1435 + e.ancho - 400 : 1029} 311`} role="img" aria-label={e ? `Plego ${e.t}` : 'Plego'}>
      <path fill="var(--coral)" d={L_SOLAPA} />
      <path fill="currentColor" d={L_P} />
      <path fill="currentColor" stroke="currentColor" stroke-width="3" fill-rule="evenodd" d={LETRAS} />
      {e && <><rect x="1437" y="101" width={e.ancho} height="170" rx="56" fill="var(--coral-marca)" />
      <path transform={`translate(0 ${PILDORA[p]})`} fill="none" stroke="#fff" stroke-width={e.g} stroke-linecap="round" stroke-linejoin="round" d={e.d} /></>}
    </svg>
  );
}
/** Solo la etiqueta. `hueca`: el otro producto, que se puede elegir. */
export function Etiqueta({ p, alto = 24, hueca }: { p: Producto; alto?: number; hueca?: boolean }) {
  const e = ETIQUETA[p];
  return <svg class="etiqueta" height={alto} viewBox={`1434 98 ${e.ancho + 6} 176`} aria-hidden="true"><rect x="1441" y="105" width={e.ancho - 8} height="162" rx="53" fill={hueca ? 'none' : 'var(--coral-marca)'} stroke={hueca ? 'currentColor' : 'var(--coral-marca)'} stroke-width="8" stroke-opacity={hueca ? 0.32 : 1} /><path transform={`translate(0 ${PILDORA[p]})`} fill="none" stroke={hueca ? 'currentColor' : '#fff'} stroke-width={e.g} stroke-linecap="round" stroke-linejoin="round" d={e.d} /></svg>;
}

/** Solo la P, para espacios pequeños. */
export function Marca({ alto = 32 }: { alto?: number }) {
  return (
    <svg class="logo" height={alto} viewBox="176 66 670 616" role="img" aria-label="Plego">
      <path fill="var(--coral)" d={SOLAPA} />
      <path fill="currentColor" d={P} />
    </svg>
  );
}
