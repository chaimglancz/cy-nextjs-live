// Planets up close: one round picture for the sun, the moon and each planet.
// Each circle is 50 wide in the sky (25 each way), like looking south:
// the sun's path (the mazalos line) is always flat across the middle, north is up, east is on the left.
// Each one has a dotted line straight up or down to the sun's path.
// The nearer one is drawn in front, the farther one behind.

import Head from 'next/head';
import Link from 'next/link';
import { useCyTime, CyTimePanel } from '../../lib/cy-time';
import { cyStarList, cyMainLines } from '../../data/cy-stars';
import { CyMoonShape, cyIsMazalLine, cyMazalLineColor } from '../../lib/cy-moon';
import { cySunColor, cyMoonColor, cyTilt, cyDeg, cyRad, cyNorm, cySkyAt, cyPlanetsAt } from '../../lib/cy-sky';

const cyRound = (v) => Math.round(v * 100) / 100;
const cyHalf = 25; // degrees from the middle to the edge

// A star (place around the sky, how far north) -> place on the sun's path, and how far above it
function cyOnPath(cyRa, cyDec) {
  const a = cyRad(cyRa);
  const d = cyRad(cyDec);
  const e = cyRad(cyTilt);
  return {
    cyPlace: cyNorm(cyDeg(Math.atan2(Math.sin(a) * Math.cos(e) + Math.tan(d) * Math.sin(e), Math.cos(a)))),
    cyOff: cyDeg(Math.asin(Math.sin(d) * Math.cos(e) - Math.cos(d) * Math.sin(e) * Math.sin(a))),
  };
}
const cyStarsOnPath = cyStarList.map(([cyRa, cyDec, cyBright]) => ({ ...cyOnPath(cyRa, cyDec), cyBright }));

// How far along the sun's path from b to a (-180 to 180)
const cyAlong = (a, b) => ((a - b + 540) % 360) - 180;

function CyCloseUp({ cyMe, cyAll, cySky }) {
  const cySize = 260;
  const cyC = cySize / 2;
  const cyR = 124; // the circle: 25 from the middle
  const cyPx = cyR / cyHalf; // picture size of 1 degree
  // Flat picture: along the sun's path = left and right (east on the left), above it = up
  const cySpot = (o) => {
    const dx = cyAlong(o.cyPlace, cyMe.cyPlace);
    return { x: cyRound(cyC - dx * cyPx), y: cyRound(cyC - o.cyOff * cyPx), cyIn: Math.abs(dx) < cyHalf + 15 };
  };

  const cyStars = cyStarsOnPath.map((s) => ({ ...cySpot(s), r: cyRound(Math.max(0.6, 2.4 - 0.4 * s.cyBright)) }));
  const cyLines = cyMainLines.filter(([a, b]) => cyStars[a].cyIn && cyStars[b].cyIn);
  // Everyone in this circle, the farthest first, so the nearest is drawn on top
  const cyBodies = cyAll.map((o) => ({ ...o, ...cySpot(o) }))
    .filter((o) => Math.abs(cyAlong(o.cyPlace, cyMe.cyPlace)) <= cyHalf + 1)
    .sort((a, b) => b.cyFar - a.cyFar);
  // The moon's lit side faces the sun: along the sun's path, toward the sun
  const cyMoonPast = cyNorm(cySky.cyMoonPlace - cySky.cySunPlace);
  const cyDot = (o) => {
    if (o.cyName === 'Moon') {
      return <CyMoonShape x={o.x} y={o.y} r={9} cySky={cySky} cyToward={{ x: o.x + (cyMoonPast < 180 ? 10 : -10), y: o.y }} />;
    }
    if (o.cyName === 'Sun') return <circle cx={o.x} cy={o.y} r="10" fill={o.cyColor} stroke="#f59e0b" strokeWidth="1.5" />;
    return <circle cx={o.x} cy={o.y} r="5.5" fill={o.cyColor} stroke="#0f172a" />;
  };
  const cyClip = `cy-clip-${cyMe.cyName}`;

  return (
    <svg viewBox={`0 0 ${cySize} ${cySize}`} className="w-full h-full">
      <defs>
        <clipPath id={cyClip}><circle cx={cyC} cy={cyC} r={cyR} /></clipPath>
      </defs>
      <circle cx={cyC} cy={cyC} r={cyR} fill="#0b1530" stroke="#64748b" />
      <g clipPath={`url(#${cyClip})`}>
        {/* The sun's path: flat across the middle */}
        <line x1={cyC - cyR} y1={cyC} x2={cyC + cyR} y2={cyC} stroke={cySunColor} strokeOpacity="0.5" strokeWidth="1.2" />
        {/* The 12 mazalos: white lines. Other constellations: blue. */}
        {cyLines.map(([a, b], i) => {
          const cyZ = cyIsMazalLine([a, b]);
          return (
            <line key={`l${i}`} x1={cyStars[a].x} y1={cyStars[a].y} x2={cyStars[b].x} y2={cyStars[b].y}
              stroke={cyZ ? cyMazalLineColor : '#7dd3fc'} strokeOpacity={cyZ ? 0.75 : 0.4} strokeWidth={cyZ ? 1 : 0.7} />
          );
        })}
        {cyStars.filter((s) => s.cyIn).map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#f8fafc" />)}
        {/* Dotted lines straight up or down to the sun's path */}
        {cyBodies.map((o) => (
          <line key={`d${o.cyName}`} x1={o.x} y1={o.y} x2={o.x} y2={cyC} stroke={o.cyColor} strokeOpacity="0.8" strokeDasharray="2 2" />
        ))}
        {cyBodies.map((o) => <g key={o.cyName}>{cyDot(o)}</g>)}
      </g>
      <text x={cyC} y={16} fill={cyMe.cyColor} fontSize="14" fontWeight="bold" textAnchor="middle">{cyMe.cyName}</text>
    </svg>
  );
}

export default function CyStarsPlanets() {
  const cyT = useCyTime();
  if (!cyT.cyReady) {
    return <div className="min-h-screen bg-slate-900" />;
  }
  const cySky = cySkyAt(cyT.cyTime, cyT.cyCity);
  const cyAll = [
    { cyName: 'Sun', cyColor: cySunColor, cyPlace: cySky.cySunPlace, cyOff: 0, cyFar: 1 },
    { cyName: 'Moon', cyColor: cyMoonColor, cyPlace: cySky.cyMoonPlace, cyOff: cySky.cyMoonOff, cyFar: 0.00257 },
    ...cyPlanetsAt(cySky).map((p) => ({ cyName: p.cyName, cyColor: p.cyColor, cyPlace: p.cyPlace, cyOff: p.cyOff, cyFar: p.cyFar })),
  ];
  // Each tile: as big as fits. Wide screen: 4 across, 2 rows, all in one screen.
  const cyTile = 'flex items-center justify-center lg:h-[calc((100vh-56px)/2)]';

  return (
    <div className="min-h-screen bg-slate-900 text-white px-3 py-2">
      <Head>
        <title>Planets up close</title>
      </Head>
      <div className="flex items-center gap-4 text-sm text-slate-400 mb-2">
        <Link href="/learn" className="hover:text-white">← Home</Link>
        <Link href="/stars" className="hover:text-white">Stars</Link>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {cyAll.map((o) => (
          <div key={o.cyName} className={cyTile}>
            <CyCloseUp cyMe={o} cyAll={cyAll} cySky={cySky} />
          </div>
        ))}
        <div className={`${cyTile} col-span-2 lg:col-span-1`}>
          <CyTimePanel cyT={cyT} />
        </div>
      </div>
    </div>
  );
}
