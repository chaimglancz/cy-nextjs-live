// The moon with its real shape: a thin banana, then half, then full, and back.
// The lit side always faces the sun.

import { cyNorm, cyMoonColor } from './cy-sky';

// Stars of the 12 mazalos (their number in cyStarList). Their lines are drawn white.
// Found from constellationship.fab (Aries ... Pisces) and stardata.csv.
export const cyMazalStars = new Set([13,14,15,16,21,25,27,34,40,43,49,50,52,62,75,76,83,96,97,101,102,104,114,117,120,122,134,135,143,144,150,152,153,157,158,164,166,167,168,169,172,184,186,189,204,210,223,225,233,236,239,242,251,255,256,258,268,277,286,293,296,297,315,317,323,331,332,333,339,343,344,353,358,371,372,375,385,392,396,399,418,430,447,449,450,454,457,461,470,471,474,488,515,517,523,531,536,538,540,542,543,550,557,568,589,591,595,596,597,611,615,636,650,674,680,687,690,697,703,705,739,791,848,860,878,897,920,933,936,938]);
export const cyIsMazalLine = ([a, b]) => cyMazalStars.has(a) && cyMazalStars.has(b);
export const cyMazalLineColor = '#ffffff';

// How far the moon is past the sun (0 = new moon, 180 = full)
export const cyMoonPast = (cySky) => cyNorm(cySky.cyMoonPlace - cySky.cySunPlace);

// A spot a little way from the moon toward the sun, on the sun's path.
// Put it through the picture's own spot maker to know which way the sun is in that picture.
export const cyTowardSunPlace = (cySky) => cySky.cyMoonPlace + (cyMoonPast(cySky) < 180 ? -2 : 2);

// x, y = middle of the moon. cyToward = the picture spot toward the sun.
export function CyMoonShape({ x, y, r, cyToward, cySky, opacity = 1 }) {
  const cyPast = (cyMoonPast(cySky) * Math.PI) / 180;
  const cyLit = (1 - Math.cos(cyPast)) / 2; // how much of the moon is lit (0 to 1)
  const cyRx = Math.abs(1 - 2 * cyLit) * r; // the line between light and dark is half an oval this wide
  const cyTurn = (Math.atan2(cyToward.y - y, cyToward.x - x) * 180) / Math.PI;
  const cyBulge = cyLit < 0.5 ? 0 : 1;
  const r2 = Math.round(r * 100) / 100;
  const cyPath = `M 0 ${-r2} A ${r2} ${r2} 0 0 1 0 ${r2} A ${Math.round(cyRx * 100) / 100} ${r2} 0 0 ${cyBulge} 0 ${-r2} Z`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${Math.round(cyTurn)})`} opacity={opacity}>
      <circle r={r2} fill="#334155" stroke="#94a3b8" strokeWidth="0.6" />
      <path d={cyPath} fill={cyMoonColor} />
    </g>
  );
}
