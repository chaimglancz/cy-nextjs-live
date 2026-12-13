// Stars: the night sky.
// Top: one round map of the whole night. Straight up (overhead) is in the middle.
// The white circle is the ground line (the horizon). Outside it is under the ground (grey).
// The map goes far under the ground, down to the bottom of the 12 mazalos, so all planets show.
// It is very stretched near the edge.
// On the side: the time. Move the slider (or the arrows) and the sky turns like a wheel.
// Under it, half size: all around, from north to north (south in the middle), the same as on the old sky page.

import Head from 'next/head';
import Link from 'next/link';
import { useCyTime, CyTimePanel } from '../../lib/cy-time';
import { CyMoonShape, cyTowardSunPlace, cyIsMazalLine, cyMazalLineColor } from '../../lib/cy-moon';
import { cyStarList, cyStarLines, cyMainLines } from '../../data/cy-stars';
import {
  cySunColor, cyMoonColor, cyEquatorColor, cyTilt,
  cyRad, cyDeg, cyNorm, cyAllAround, cySkyAt, cyPlanetsAt, cyWhere, cyStarWhere,
  cyWhereFromNsTurn, cyMazalos, cyStarNames,
} from '../../lib/cy-sky';

const cyRound = (v) => Math.round(v * 100) / 100;
const cyLineStars = new Set(cyMainLines.flat()); // stars the constellation lines need
const cyMazalColor = '#fbbf24';

// Famous star shapes, drawn as dotted lines on both pictures. Numbers = place in cyStarList:
// 0 Sirius, 4 Vega, 5 Capella, 6 Rigel, 7 Procyon, 11 Altair, 13 Aldebaran, 16 Pollux, 19 Deneb, 23 Castor
// The Winter Hexagon takes in both heads of the twins (Pollux and Castor), so it has 7 corners.
const cyShapes = [
  { cyName: 'Winter Hexagon', cyColor: '#f9a8d4', cyStarsInOrder: [0, 7, 16, 23, 5, 13, 6, 0] },
  { cyName: 'Summer Triangle', cyColor: '#fcd34d', cyStarsInOrder: [4, 19, 11, 4] },
];

// The lowest stars shown (how far south). Deep enough for the bottom of עקרב and קשת,
// but never all the way to the spot right under your feet.
const cyLowestFor = (cyLat) => Math.max(-40, -cyLat + 3);

// ---- Top: the round map ----
function CyRoundMap({ cySky }) {
  const cySize = 640;
  const cyC = cySize / 2;
  const cyR = 300; // the edge of the map
  const cyLowest = cyLowestFor(cySky.cyLat);
  // How far from overhead the edge is (in degrees). 90 = the ground line.
  const cyEdge = 180 - cySky.cyLat - cyLowest;
  const cyGroundR = (cyR * 90) / cyEdge;

  // East / north / up -> spot on the map. Looking up: north at the top, east on the left.
  const cySpot = (cyB) => {
    const cyFromTop = cyDeg(Math.acos(Math.max(-1, Math.min(1, cyB.up))));
    const cyAz = Math.atan2(cyB.east, cyB.north);
    const r = (cyFromTop / cyEdge) * cyR;
    return { x: cyRound(cyC - r * Math.sin(cyAz)), y: cyRound(cyC - r * Math.cos(cyAz)), cyUp: cyB.up >= 0 };
  };
  const cyStar = (cyAround, cyNs) => cySpot(cyStarWhere(cyAround, cyNs, cySky));
  const cyFade = (s) => (s.cyUp ? 1 : 0.45);

  // Stars: the bright ones, and the ones the lines need. Not too far south.
  const cyStars = cyStarList.map(([cyAround, cyNs, cyBright], i) => ({
    ...cyStar(cyAround, cyNs),
    r: cyRound(Math.max(0.7, 2.6 - 0.45 * cyBright)),
    cyShow: (cyBright <= 3.2 || cyLineStars.has(i)) && cyNs >= cyLowest,
  }));
  const cyLines = cyMainLines.filter(([a, b]) => cyStars[a].cyShow && cyStars[b].cyShow);

  // A line all around the sky this far north (+) or south (-)
  const cyNsLine = (cyNs) => cyAllAround(2).map((h) => {
    const p = cySpot(cyWhereFromNsTurn(cyRad(cyNs), cyRad(h), cySky.cyLat));
    return `${p.x},${p.y}`;
  }).join(' ');

  // The sun's path in 12 pieces (the 12 mazalos), with the name in the middle of each
  const cyMazalPieces = cyMazalos.map((cyName, k) => ({
    cyName,
    cyPoints: Array.from({ length: 29 }, (_, i) => {
      const p = cySpot(cyWhere(30 * k + 1 + i, 0, cySky));
      return `${p.x},${p.y}`;
    }).join(' '),
    cyMid: cySpot(cyWhere(30 * k + 15, 0, cySky)),
  }));

  const cySun = cySpot(cyWhere(cySky.cySunPlace, 0, cySky));
  const cyMoon = cySpot(cyWhere(cySky.cyMoonPlace, cySky.cyMoonOff, cySky));
  const cyPlanetDots = cyPlanetsAt(cySky).map((p) => ({ ...p, ...cySpot(cyWhere(p.cyPlace, p.cyOff, cySky)) }));
  const cyNames = cyStarNames.filter(([, , cyNs]) => cyNs >= cyLowest)
    .map(([cyName, cyAround, cyNs]) => ({ cyName, ...cyStar(cyAround, cyNs) }));

  const cySides = [['N', 0, -1], ['S', 0, 1], ['E', -1, 0], ['W', 1, 0]];

  return (
    // The bottom of the circle (far under the ground on the south side) is empty, so it is cut off
    <svg viewBox={`0 ${cyC - cyR - 4} ${cySize} ${cyR + cyGroundR + 34}`} className="w-full" style={{ maxHeight: 'calc(64vh - 56px)' }}>
      {/* Under the ground: grey. Over the ground: dark blue sky. */}
      <circle cx={cyC} cy={cyC} r={cyR} fill="#334155" fillOpacity="0.55" />
      <circle cx={cyC} cy={cyC} r={cyGroundR} fill="#0b1530" />

      {/* The bottom of the mazalos: the edge of what is shown */}
      {/* Dotted lines 23.5 north and south of the sky's equator: the sun stays between them */}
      {[cyTilt, -cyTilt].map((cyNs) => (
        <polyline key={cyNs} points={cyNsLine(cyNs)} fill="none" stroke={cyEquatorColor} strokeOpacity="0.6" strokeDasharray="3 5" />
      ))}
      {/* The sky's equator */}
      <polyline points={cyNsLine(0)} fill="none" stroke={cyEquatorColor} strokeOpacity="0.6" strokeWidth="1.2" />

      {/* Constellation lines, then the stars */}
      {/* The 12 mazalos: white lines. The other constellations: blue. */}
      {cyLines.map(([a, b], i) => {
        const cyZ = cyIsMazalLine([a, b]);
        const cyBoth = cyStars[a].cyUp && cyStars[b].cyUp;
        return (
          <line key={`l${i}`} x1={cyStars[a].x} y1={cyStars[a].y} x2={cyStars[b].x} y2={cyStars[b].y}
            stroke={cyZ ? cyMazalLineColor : '#7dd3fc'} strokeOpacity={cyZ ? (cyBoth ? 0.8 : 0.35) : (cyBoth ? 0.45 : 0.2)}
            strokeWidth={cyZ ? 1.1 : 0.8} />
        );
      })}
      {cyShapes.map((cyS) => cyS.cyStarsInOrder.slice(1).map((b, i) => {
        const a = cyS.cyStarsInOrder[i];
        return (
          <line key={`${cyS.cyName}${i}`} x1={cyStars[a].x} y1={cyStars[a].y} x2={cyStars[b].x} y2={cyStars[b].y}
            stroke={cyS.cyColor} strokeOpacity={cyStars[a].cyUp && cyStars[b].cyUp ? 0.8 : 0.35} strokeWidth="1" strokeDasharray="3 3" />
        );
      }))}
      {cyStars.filter((s) => s.cyShow).map((s, i) => (
        <circle key={`s${i}`} cx={s.x} cy={s.y} r={s.r} fill="#f8fafc" opacity={cyFade(s)} />
      ))}
      {cyNames.map((s) => (
        <text key={s.cyName} x={s.x + 4} y={s.y - 3} fill="#cbd5e1" fillOpacity={s.cyUp ? 0.8 : 0.4} fontSize="9">{s.cyName}</text>
      ))}

      {/* The sun's path, cut in 12: the mazalos */}
      {cyMazalPieces.map((m) => (
        <g key={m.cyName}>
          <polyline points={m.cyPoints} fill="none" stroke={cyMazalColor} strokeWidth="2" strokeOpacity={m.cyMid.cyUp ? 0.9 : 0.45} />
        </g>
      ))}

      {/* Planets, moon, sun */}
      {cyPlanetDots.map((p) => (
        <g key={p.cyName} opacity={cyFade(p)}>
          <circle cx={p.x} cy={p.y} r="5" fill={p.cyColor} stroke="#0f172a" strokeWidth="1" />
          <text x={p.x + 7} y={p.y + 4} fill={p.cyColor} fontSize="11" fontWeight="bold">{p.cyName}</text>
        </g>
      ))}
      <g opacity={cyFade(cyMoon)}>
        <CyMoonShape x={cyMoon.x} y={cyMoon.y} r={9} cySky={cySky}
          cyToward={cySpot(cyWhere(cyTowardSunPlace(cySky), cySky.cyMoonOff, cySky))} />
        <text x={cyMoon.x + 11} y={cyMoon.y + 4} fill={cyMoonColor} fontSize="11" fontWeight="bold">Moon</text>
      </g>
      <circle cx={cySun.x} cy={cySun.y} r="11" fill={cySunColor} stroke="#f59e0b" strokeWidth="2" opacity={cyFade(cySun)} />

      {/* The ground line, and N E S W on it */}
      <circle cx={cyC} cy={cyC} r={cyGroundR} fill="none" stroke="#f1f5f9" strokeWidth="2" strokeOpacity="0.85" />
      {cySides.map(([cyName, dx, dy]) => (
        <text key={cyName} x={cyC + dx * (cyGroundR + 14)} y={cyC + dy * (cyGroundR + 14)} fill="#f1f5f9"
          fontSize="16" fontWeight="bold" textAnchor="middle" dominantBaseline="middle">{cyName}</text>
      ))}
      {/* Overhead: the middle */}
      <line x1={cyC - 6} y1={cyC} x2={cyC + 6} y2={cyC} stroke="#f87171" strokeWidth="2" />
      <line x1={cyC} y1={cyC - 6} x2={cyC} y2={cyC + 6} stroke="#f87171" strokeWidth="2" />
      <text x={cyC} y={cyC + 18} fill="#fecaca" fontSize="11" textAnchor="middle">Overhead</text>
    </svg>
  );
}

// ---- Bottom: all around the city, from north to north ----
// An exact copy of the day view on the cy-sun-moon-sky page.
// South in the middle, east on the left. Up and down = how high. Gray = under the ground.
const cyDayLow = -75; // lowest height shown
const cyDayHigh = 90; // straight up
const cyBrightEnough = 2.5; // stars this bright or brighter always show
const cyAllLineStars = new Set(cyStarLines.flat());

function CyDayView({ cySky }) {
  const cyW = 480;
  const cyH = 290;
  const cyTop = 16;
  const cyRound = (v) => Math.round(v * 100) / 100;
  const cyY = (cyAlt) => cyTop + ((cyDayHigh - cyAlt) / (cyDayHigh - cyDayLow)) * (cyH - cyTop - 2);
  const cyX = (cyAz) => (cyAz / 360) * cyW;
  // East / north / up -> spot in the picture (north = 0 on the left, east = 90, south = 180 in the middle)
  const cySpotOf = (cyB) => {
    const cyAz = cyNorm(cyDeg(Math.atan2(cyB.east, cyB.north)));
    const cyAlt = cyDeg(Math.asin(Math.max(-1, Math.min(1, cyB.up))));
    return { x: cyRound(cyX(cyAz)), y: cyRound(cyY(Math.max(cyAlt, cyDayLow))), cyTooLow: cyAlt < cyDayLow };
  };
  // A star (place around the sky, how far north or south) -> spot in the picture
  const cyStarSpot = (cyAround, cyNs) => cySpotOf(cyWhereFromNsTurn(cyRad(cyNs), cyRad(cySky.cyTurn - cyAround), cySky.cyLat));
  // A line through many spots. Cut where it jumps across the north edge.
  const cyLine = (cyBs) => {
    const cyPieces = [[]];
    let cyLast = null;
    for (const cyB of cyBs) {
      const p = cySpotOf(cyB);
      if (cyLast && Math.abs(p.x - cyLast.x) > cyW / 2) cyPieces.push([]);
      cyPieces[cyPieces.length - 1].push(`${p.x},${p.y}`);
      cyLast = p;
    }
    return cyPieces.filter((c) => c.length > 1).map((c) => c.join(' '));
  };

  const cyEquator = cyLine(cyAllAround(2).map((h) => cyWhereFromNsTurn(0, cyRad(h), cySky.cyLat)));
  // The sun's path in 12 pieces (the 12 constellations), with a small space between them
  const cySunPath = Array.from({ length: 12 }, (_, k) => k).flatMap((k) => cyLine(
    Array.from({ length: 29 }, (_, i) => cyWhere(30 * k + 1 + i, 0, cySky)),
  ));
  const cySun = cySpotOf(cyWhere(cySky.cySunPlace, 0, cySky));
  const cyMoon = cySpotOf(cyWhere(cySky.cyMoonPlace, cySky.cyMoonOff, cySky));
  // The stars from the star file. Bigger dot = brighter.
  // Shown: only bright stars, and the stars the constellation lines need.
  const cyAllStars = cyStarList.map(([cyAround, cyNs, cyBright], i) => ({
    ...cyStarSpot(cyAround, cyNs),
    r: cyRound(Math.max(0.6, 2.1 - 0.38 * cyBright)),
    cyShow: cyBright <= cyBrightEnough || cyAllLineStars.has(i),
  }));
  // Constellation lines: skip a line that jumps across the north edge, or goes too low
  // Only the main lines (picked by hand). The stars stay the same as before.
  // A line that crosses the N edge is drawn twice: off the edge on one side, and back in on the other side.
  // The picture cuts off the part outside the edge.
  const cyWrapLines = (cyPairs) => cyPairs.map(([a, b]) => [cyAllStars[a], cyAllStars[b]])
    .filter(([a, b]) => !a.cyTooLow && !b.cyTooLow)
    .flatMap(([a, b]) => {
      if (Math.abs(a.x - b.x) < cyW / 2) return [[a, b]];
      const cyShift = a.x < b.x ? -cyW : cyW; // move b next to a, across the edge
      return [[a, { ...b, x: b.x + cyShift }], [{ ...a, x: a.x - cyShift }, b]];
    });
  // The 12 mazalos (white) are kept apart from the other lines (blue)
  const cyConLines = [
    ...cyWrapLines(cyMainLines.filter((l) => !cyIsMazalLine(l))).map((l) => [...l, false]),
    ...cyWrapLines(cyMainLines.filter(cyIsMazalLine)).map((l) => [...l, true]),
  ];
  // The famous shapes: each star joined to the next one
  const cyShapeLines = cyShapes.map((cyS) => ({
    ...cyS,
    cyLines: cyWrapLines(cyS.cyStarsInOrder.slice(1).map((b, i) => [cyS.cyStarsInOrder[i], b])),
  }));
  const cyStarSpots = cyStarNames.map(([cyName, cyAround, cyNs]) => ({ cyName, ...cyStarSpot(cyAround, cyNs) }));
  const cyPlanetSpots = cyPlanetsAt(cySky).map((p) => ({ ...p, ...cySpotOf(cyWhere(p.cyPlace, p.cyOff, cySky)) }));
  // Planet names: under the dot. If that covers another name or another planet's dot,
  // try above, then the right side, then the left side. The dot always stays where the planet really is.
  // The moon gets a name too, the same way
  const cyMoonName = { cyName: 'Moon', x: cyMoon.x, y: cyMoon.y };
  const cyNamed = [...cyPlanetSpots, cyMoonName];
  const cyBoxes = cyNamed.map((p) => ({ x1: p.x - 3, x2: p.x + 3, y1: p.y - 3, y2: p.y + 3 })); // the dots
  const cyBumps = (b) => cyBoxes.some((o) => b.x1 < o.x2 && b.x2 > o.x1 && b.y1 < o.y2 && b.y2 > o.y1);
  for (const p of cyNamed) {
    const cyW2 = p.cyName.length * 4.2; // about how wide the name is
    const cyTries = [
      { x: p.x, y: p.y + 10, cyAnchor: 'middle', x1: p.x - cyW2 / 2, x2: p.x + cyW2 / 2 },
      { x: p.x, y: p.y - 5, cyAnchor: 'middle', x1: p.x - cyW2 / 2, x2: p.x + cyW2 / 2 },
      { x: p.x + 5, y: p.y + 2.5, cyAnchor: 'start', x1: p.x + 5, x2: p.x + 5 + cyW2 },
      { x: p.x - 5, y: p.y + 2.5, cyAnchor: 'end', x1: p.x - 5 - cyW2, x2: p.x - 5 },
    ].map((t) => ({ ...t, y1: t.y - 7, y2: t.y + 1 }));
    p.cyLabel = cyTries.find((t) => !cyBumps(t)) ?? cyTries[0];
    cyBoxes.push(p.cyLabel);
  }
  const cyGround = cyY(0);
  const cySides = [['N', 0, 'start'], ['E', 90, 'middle'], ['S', 180, 'middle'], ['W', 270, 'middle'], ['N', 360, 'end']];

  return (
    <div>
      <svg viewBox={`0 0 ${cyW} ${cyH}`} className="w-full">
        <text x="2" y="10" fill="#94a3b8" fontSize="10">{cySky.cyCityName}, all around (south in the middle)</text>
        {/* Constellation lines, then the stars */}
        {cyConLines.map(([a, b, cyZ], i) => (
          <line key={`cn${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={cyZ ? cyMazalLineColor : '#7dd3fc'}
            strokeOpacity={cyZ ? 0.7 : 0.35} strokeWidth={cyZ ? 0.8 : 0.6} />
        ))}
        {/* Famous shapes: Winter Hexagon (pink), Summer Triangle (yellow), dotted */}
        {cyShapeLines.map((cyS) => cyS.cyLines.map(([a, b], i) => (
          <line key={`${cyS.cyName}${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={cyS.cyColor}
            strokeOpacity="0.75" strokeWidth="0.8" strokeDasharray="2 2" />
        )))}
        {cyAllStars.filter((s) => s.cyShow && !s.cyTooLow).map((s, i) => (
          <circle key={`st${i}`} cx={s.x} cy={s.y} r={s.r} fill="#f8fafc" />
        ))}
        {/* Names of some bright stars */}
        {cyStarSpots.filter((s) => !s.cyTooLow).map((s) => (
          <text key={s.cyName} x={s.x + (s.x > cyW - 40 ? -3 : 3)} y={s.y - 2} fill="#cbd5e1" fillOpacity="0.7" fontSize="6.5"
            textAnchor={s.x > cyW - 40 ? 'end' : 'start'}>{s.cyName}</text>
        ))}
        {/* Lines: drawn before the ground, so the ground fades the part under it */}
        {cyEquator.map((cyPts, i) => (
          <polyline key={`de${i}`} points={cyPts} fill="none" stroke={cyEquatorColor} strokeWidth="1.5" />
        ))}
        {cySunPath.map((cyPts, i) => (
          <polyline key={`ds${i}`} points={cyPts} fill="none" stroke={cySunColor} strokeWidth="1.5" />
        ))}
        {/* Planets, with their names */}
        {cyPlanetSpots.filter((p) => !p.cyTooLow).map((p) => (
          <g key={p.cyName}>
            <circle cx={p.x} cy={p.y} r="2.8" fill={p.cyColor} stroke="#0f172a" strokeWidth="0.6" />
            <text x={p.cyLabel.x} y={p.cyLabel.y} fill={p.cyColor} fontSize="7.5" fontWeight="bold" textAnchor={p.cyLabel.cyAnchor}>{p.cyName}</text>
          </g>
        ))}
        {/* Moon: small, so you can see if it is on the sun's path, above it, or below it */}
        <CyMoonShape x={cyMoon.x} y={cyMoon.y} r={4} cySky={cySky}
          cyToward={cySpotOf(cyWhere(cyTowardSunPlace(cySky), cySky.cyMoonOff, cySky))} />
        {!cyMoon.cyTooLow && (
          <text x={cyMoonName.cyLabel.x} y={cyMoonName.cyLabel.y} fill={cyMoonColor} fontSize="7.5" fontWeight="bold"
            textAnchor={cyMoonName.cyLabel.cyAnchor}>Moon</text>
        )}
        <circle cx={cySun.x} cy={cySun.y} r="7" fill={cySunColor} stroke="#f59e0b" strokeWidth="1.5" />

        {/* The ground */}
        <rect x="0" y={cyGround} width={cyW} height={cyH - cyGround} fill="#64748b" fillOpacity="0.45" />
        <line x1="0" y1={cyGround} x2={cyW} y2={cyGround} stroke="#cbd5e1" strokeOpacity="0.7" />
        {cySides.map(([cyName, cyAz, cyAnchor], i) => (
          <text key={`dn${i}`} x={cyX(cyAz)} y={cyGround + 12} fill="#e2e8f0" fontSize="11" fontWeight="bold" textAnchor={cyAnchor}>{cyName}</text>
        ))}
      </svg>
    </div>
  );
}

export default function CyStarsSky() {
  const cyT = useCyTime();
  if (!cyT.cyReady) {
    return <div className="min-h-screen bg-slate-900" />;
  }
  const cySky = cySkyAt(cyT.cyTime, cyT.cyCity);

  return (
    <div className="min-h-screen bg-slate-900 text-white px-3 py-3">
      <Head>
        <title>Night sky</title>
      </Head>
      <div className="max-w-6xl mx-auto flex flex-col gap-3">
        <div className="flex items-center gap-4 text-sm text-slate-400">
          <Link href="/learn" className="hover:text-white">← Home</Link>
          <Link href="/stars" className="hover:text-white">Stars</Link>
          <span className="ml-auto">{cySky.cyCityName}</span>
        </div>

        {/* The round map, the night sky under it (half size), and the time buttons on the side.
            Made to fit in one screen. */}
        <div className="flex flex-col lg:flex-row gap-3 items-center lg:items-start">
          <div className="w-full lg:flex-1 flex flex-col items-center gap-2">
            <CyRoundMap cySky={cySky} />
            <div className="bg-slate-800 border border-slate-600 rounded-xl p-1" style={{ width: 'min(100%, calc(34vh * 1.66))' }}>
              <CyDayView cySky={cySky} />
            </div>
          </div>
          <div className="w-full lg:w-80 lg:shrink-0">
            <CyTimePanel cyT={cyT} />
          </div>
        </div>
      </div>
    </div>
  );
}
