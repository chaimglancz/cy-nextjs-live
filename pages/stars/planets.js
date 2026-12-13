// Planets up close: one round view for the sun, the moon and each planet.
// Each circle is 5 wide in the sky (2.5 each way from the middle), with that one in the middle.
// You see what is near it: stars, the moon, other planets. Move the time and watch them come close.
// North is up, east is on the left (like looking up at the sky). The yellow line is the sun's path.

import Head from 'next/head';
import Link from 'next/link';
import { useCyTime, CyTimePanel } from '../../lib/cy-time';
import { cyStarList } from '../../data/cy-stars';
import { cySunColor, cyMoonColor, cyDeg, cyNorm, cySkyAt, cyPlanetsAt, cySkySpot } from '../../lib/cy-sky';

const cyRound = (v) => Math.round(v * 100) / 100;
const cyHalf = 2.5; // degrees from the middle to the edge

// Place on the sun's path -> place around the sky and how far north, in degrees
function cyRaDec(cyPlace, cyOff) {
  const s = cySkySpot(cyPlace, cyOff);
  return { cyRa: cyNorm(cyDeg(s.cyAround)), cyDec: cyDeg(s.cyNs) };
}

// How far apart two spots are, in degrees (small and close is enough here)
function cyApart(a, b) {
  let cyDra = a.cyRa - b.cyRa;
  if (cyDra > 180) cyDra -= 360;
  if (cyDra < -180) cyDra += 360;
  const cyDx = cyDra * Math.cos((b.cyDec * Math.PI) / 180);
  return { cyDx, cyDy: a.cyDec - b.cyDec, cyFar: Math.hypot(cyDx, a.cyDec - b.cyDec) };
}

function CyCloseUp({ cyMe, cyAll }) {
  const cySize = 240;
  const cyC = cySize / 2;
  const cyR = 105; // the circle: 2.5 from the middle
  const cyPx = cyR / cyHalf; // picture size of 1 degree
  // A spot -> picture. East is on the left.
  const cySpot = (o) => {
    const d = cyApart(o, cyMe);
    return { x: cyRound(cyC - d.cyDx * cyPx), y: cyRound(cyC - d.cyDy * cyPx), cyFar: d.cyFar };
  };

  const cyStars = cyStarList.map(([cyRa, cyDec, cyBright]) => ({ ...cySpot({ cyRa, cyDec }), r: Math.max(1, 3.2 - 0.5 * cyBright) }))
    .filter((s) => s.cyFar <= cyHalf);
  // The sun's path through the circle
  const cyPath = Array.from({ length: 41 }, (_, i) => cySpot(cyRaDec(cyMe.cyPlace - 4 + i * 0.2, 0)))
    .map((p) => `${p.x},${p.y}`).join(' ');
  const cyOthers = cyAll.filter((o) => o.cyName !== cyMe.cyName).map((o) => ({ ...o, ...cySpot(o) }));
  const cyInside = cyOthers.filter((o) => o.cyFar <= cyHalf + o.cySize / 2);
  const cyNearest = [...cyOthers].sort((a, b) => a.cyFar - b.cyFar)[0];
  const cyDot = (o, x, y) => (o.cySize
    ? <circle cx={x} cy={y} r={(o.cySize / 2) * cyPx} fill={o.cyColor} />
    : <circle cx={x} cy={y} r="5" fill={o.cyColor} stroke="#0f172a" />);
  const cyClip = `cy-clip-${cyMe.cyName}`;

  return (
    <div className="flex flex-col items-center">
      <p className="font-semibold" style={{ color: cyMe.cyColor }}>{cyMe.cyName}</p>
      <svg viewBox={`0 0 ${cySize} ${cySize}`} className="w-full max-w-[240px]">
        <defs>
          <clipPath id={cyClip}><circle cx={cyC} cy={cyC} r={cyR} /></clipPath>
        </defs>
        <circle cx={cyC} cy={cyC} r={cyR} fill="#0b1530" stroke="#64748b" />
        <g clipPath={`url(#${cyClip})`}>
          <polyline points={cyPath} fill="none" stroke={cySunColor} strokeOpacity="0.4" strokeDasharray="4 4" />
          {cyStars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#f8fafc" />)}
          {cyInside.map((o) => (
            <g key={o.cyName}>
              {cyDot(o, o.x, o.y)}
              <text x={o.x + 8} y={o.y + 4} fill={o.cyColor} fontSize="11" fontWeight="bold">{o.cyName}</text>
            </g>
          ))}
          {cyDot(cyMe, cyC, cyC)}
        </g>
        <text x={cyC} y={14} fill="#94a3b8" fontSize="10" textAnchor="middle">N</text>
        <text x={8} y={cyC + 4} fill="#94a3b8" fontSize="10">E</text>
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
  // Sun and moon: real size (about half a degree). Planets: a dot.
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
            {cyAll.map((o) => <CyCloseUp key={o.cyName} cyMe={o} cyAll={cyAll} />)}
          </div>
          <div className="w-full lg:w-80 lg:shrink-0 lg:sticky lg:top-3">
            <CyTimePanel cyT={cyT} />
            <p className="text-xs text-slate-400 mt-2 px-1">
              Each circle is 5° across. North up, east left. Dashed yellow = the sun&apos;s path.
              Try 1 day steps to see planets pass each other.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
