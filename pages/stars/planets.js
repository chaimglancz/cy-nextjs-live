// Planets up close: one round view for the sun, the moon and each planet.
// Each circle is 50 wide in the sky (25 each way from the middle), with that one in the middle.
// You see what is near it: stars, the moon, other planets. Move the time and watch them come close.
// North is up, east is on the left (like looking up at the sky). The yellow line is the sun's path.

import Head from 'next/head';
import Link from 'next/link';
import { useCyTime, CyTimePanel } from '../../lib/cy-time';
import { cyStarList, cyMainLines } from '../../data/cy-stars';
import { CyMoonShape, cyTowardSunPlace, cyIsMazalLine, cyMazalLineColor } from '../../lib/cy-moon';
import { cySunColor, cyMoonColor, cyDeg, cyNorm, cySkyAt, cyPlanetsAt, cySkySpot } from '../../lib/cy-sky';

const cyRound = (v) => Math.round(v * 100) / 100;
const cyHalf = 25; // degrees from the middle to the edge

// Place on the sun's path -> place around the sky and how far north, in degrees
function cyRaDec(cyPlace, cyOff) {
  const s = cySkySpot(cyPlace, cyOff);
  return { cyRa: cyNorm(cyDeg(s.cyAround)), cyDec: cyDeg(s.cyNs) };
}

// Where spot a is, seen from spot b: how far east (cyDx) and north (cyDy) on the picture, in degrees,
// and how far apart (cyFar). Distance from the middle = real degrees apart, so a 50 circle is right.
function cyApart(a, b) {
  const R = Math.PI / 180;
  const cyDra = (a.cyRa - b.cyRa) * R;
  const cyE = Math.cos(a.cyDec * R) * Math.sin(cyDra);
  const cyN = Math.cos(b.cyDec * R) * Math.sin(a.cyDec * R) - Math.sin(b.cyDec * R) * Math.cos(a.cyDec * R) * Math.cos(cyDra);
  const cyCos = Math.sin(a.cyDec * R) * Math.sin(b.cyDec * R) + Math.cos(a.cyDec * R) * Math.cos(b.cyDec * R) * Math.cos(cyDra);
  const cyFar = Math.acos(Math.max(-1, Math.min(1, cyCos))) / R;
  const cyDir = Math.atan2(cyE, cyN);
  return { cyDx: cyFar * Math.sin(cyDir), cyDy: cyFar * Math.cos(cyDir), cyFar };
}

function CyCloseUp({ cyMe, cyAll, cySky }) {
  const cySize = 260;
  const cyC = cySize / 2;
  const cyR = 118; // the circle: 25 from the middle
  const cyPx = cyR / cyHalf; // picture size of 1 degree
  // A spot -> picture, measured from this one in the middle. East is on the left.
  const cySpot = (o) => {
    const d = cyApart(o, cyMe);
    return { x: cyRound(cyC - d.cyDx * cyPx), y: cyRound(cyC - d.cyDy * cyPx), cyFar: d.cyFar };
  };

  // Stars a bit past the edge too, so lines that cross the edge still show (the circle cuts them)
  const cyStars = cyStarList.map(([cyRa, cyDec, cyBright]) => ({ ...cySpot({ cyRa, cyDec }), r: cyRound(Math.max(0.6, 2.4 - 0.4 * cyBright)) }));
  const cyNear = (s) => s.cyFar <= cyHalf + 15;
  const cyLines = cyMainLines.filter(([a, b]) => cyNear(cyStars[a]) && cyNear(cyStars[b]));
  // The sun's path through the circle
  const cyPath = Array.from({ length: 81 }, (_, i) => cySpot(cyRaDec(cyMe.cyPlace - 40 + i, 0)))
    .map((p) => `${p.x},${p.y}`).join(' ');
  const cyOthers = cyAll.filter((o) => o.cyName !== cyMe.cyName).map((o) => ({ ...o, ...cySpot(o) }));
  const cyInside = cyOthers.filter((o) => o.cyFar <= cyHalf + 1);
  const cyNearest = [...cyOthers].sort((a, b) => a.cyFar - b.cyFar)[0];
  // Sun, moon (with its shape) and planets: drawn bigger than real, so they show
  const cyToward = (x, y) => {
    const t = cySpot(cyRaDec(cyTowardSunPlace(cySky), cySky.cyMoonOff));
    // Where the moon sits in this picture, and the spot toward the sun next to it
    return { x: x + (t.x - cySpot(cyAll[1]).x), y: y + (t.y - cySpot(cyAll[1]).y) };
  };
  const cyDot = (o, x, y) => {
    if (o.cyName === 'Moon') return <CyMoonShape x={x} y={y} r={8} cySky={cySky} cyToward={cyToward(x, y)} />;
    if (o.cyName === 'Sun') return <circle cx={x} cy={y} r="9" fill={o.cyColor} stroke="#f59e0b" strokeWidth="1.5" />;
    return <circle cx={x} cy={y} r="5" fill={o.cyColor} stroke="#0f172a" />;
  };
  const cyClip = `cy-clip-${cyMe.cyName}`;

  return (
    <div className="flex flex-col items-center">
      <p className="font-semibold" style={{ color: cyMe.cyColor }}>{cyMe.cyName}</p>
      <svg viewBox={`0 0 ${cySize} ${cySize}`} className="w-full max-w-[260px]">
        <defs>
          <clipPath id={cyClip}><circle cx={cyC} cy={cyC} r={cyR} /></clipPath>
        </defs>
        <circle cx={cyC} cy={cyC} r={cyR} fill="#0b1530" stroke="#64748b" />
        <g clipPath={`url(#${cyClip})`}>
          <polyline points={cyPath} fill="none" stroke={cySunColor} strokeOpacity="0.45" strokeDasharray="4 4" />
          {/* The 12 mazalos: white lines. Other constellations: blue. */}
          {cyLines.map(([a, b], i) => {
            const cyZ = cyIsMazalLine([a, b]);
            return (
              <line key={`l${i}`} x1={cyStars[a].x} y1={cyStars[a].y} x2={cyStars[b].x} y2={cyStars[b].y}
                stroke={cyZ ? cyMazalLineColor : '#7dd3fc'} strokeOpacity={cyZ ? 0.75 : 0.4} strokeWidth={cyZ ? 1 : 0.7} />
            );
          })}
          {cyStars.filter(cyNear).map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#f8fafc" />)}
          {cyInside.map((o) => (
            <g key={o.cyName}>
              {cyDot(o, o.x, o.y)}
              <text x={o.x + 10} y={o.y + 4} fill={o.cyColor} fontSize="11" fontWeight="bold">{o.cyName}</text>
            </g>
          ))}
          {cyDot(cyMe, cyC, cyC)}
        </g>
        <text x={cyC} y={9} fill="#94a3b8" fontSize="10" textAnchor="middle">N</text>
        <text x={1} y={cyC + 4} fill="#94a3b8" fontSize="10">E</text>
      </svg>
      <p className="text-xs text-slate-400">
        Closest: <span style={{ color: cyNearest.cyColor }}>{cyNearest.cyName}</span> {cyNearest.cyFar.toFixed(1)}° away
      </p>
    </div>
  );
}

export default function CyStarsPlanets() {
  const cyT = useCyTime();
  if (!cyT.cyReady) {
    return <div className="min-h-screen bg-slate-900" />;
  }
  const cySky = cySkyAt(cyT.cyTime, cyT.cyCity);
    const cyAll = [
    { cyName: 'Sun', cyColor: cySunColor, cySize: 0.53, cyPlace: cySky.cySunPlace, ...cyRaDec(cySky.cySunPlace, 0) },
    { cyName: 'Moon', cyColor: cyMoonColor, cySize: 0.52, cyPlace: cySky.cyMoonPlace, ...cyRaDec(cySky.cyMoonPlace, cySky.cyMoonOff) },
    ...cyPlanetsAt(cySky).map((p) => ({ cyName: p.cyName, cyColor: p.cyColor, cySize: 0, cyPlace: p.cyPlace, ...cyRaDec(p.cyPlace, p.cyOff) })),
  ];

  return (
    <div className="min-h-screen bg-slate-900 text-white px-3 py-3">
      <Head>
        <title>Planets up close</title>
      </Head>
      <div className="max-w-6xl mx-auto flex flex-col gap-3">
        <div className="flex items-center gap-4 text-sm text-slate-400">
          <Link href="/learn" className="hover:text-white">← Home</Link>
          <Link href="/stars" className="hover:text-white">Stars</Link>
        </div>
        <div className="flex flex-col lg:flex-row gap-3 items-start">
          <div className="w-full lg:flex-1 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {cyAll.map((o) => <CyCloseUp key={o.cyName} cyMe={o} cyAll={cyAll} cySky={cySky} />)}
          </div>
          <div className="w-full lg:w-80 lg:shrink-0 lg:sticky lg:top-3">
            <CyTimePanel cyT={cyT} />
            <p className="text-xs text-slate-400 mt-2 px-1">
              Each circle is 50° across (25° each side). White lines = the 12 mazalos. North up, east left. Dashed yellow = the sun&apos;s path.
              Try 1 day steps to see planets pass each other.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
