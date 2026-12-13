// Stars: the night sky.
// Top: one round map of the whole night. Straight up (overhead) is in the middle.
// The white circle is the ground line (the horizon). Outside it is under the ground (grey).
// The map goes far under the ground, down to the bottom of the 12 mazalos, so all planets show.
// It is very stretched near the edge.
// Middle: the time. Move the slider (or the arrows) and the sky turns like a wheel.
// Bottom: looking out all around, from north to north (south in the middle).

import { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { cyStarList, cyMainLines } from '../data/cy-stars';
import {
  cyCities, cyHourMs, cySunColor, cyMoonColor, cyEquatorColor,
  cyRad, cyDeg, cyNorm, cyAllAround, cySkyAt, cyPlanetsAt, cyWhere, cyStarWhere,
  cyWhereFromNsTurn, cyDateText, cyNowHour, cyMazalos, cyStarNames,
} from '../lib/cy-sky';

const cyRound = (v) => Math.round(v * 100) / 100;
const cyLineStars = new Set(cyMainLines.flat()); // stars the constellation lines need
const cyMazalColor = '#fbbf24';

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
    cyLabel: cySpot(cyWhere(30 * k + 15, -6, cySky)),
    cyMid: cySpot(cyWhere(30 * k + 15, 0, cySky)),
  }));

  const cySun = cySpot(cyWhere(cySky.cySunPlace, 0, cySky));
  const cyMoon = cySpot(cyWhere(cySky.cyMoonPlace, cySky.cyMoonOff, cySky));
  const cyPlanetDots = cyPlanetsAt(cySky).map((p) => ({ ...p, ...cySpot(cyWhere(p.cyPlace, p.cyOff, cySky)) }));
  const cyNames = cyStarNames.filter(([, , cyNs]) => cyNs >= cyLowest)
    .map(([cyName, cyAround, cyNs]) => ({ cyName, ...cyStar(cyAround, cyNs) }));

  const cySides = [['N', 0, -1], ['S', 0, 1], ['E', -1, 0], ['W', 1, 0]];

  return (
    <svg viewBox={`0 0 ${cySize} ${cySize}`} className="w-full">
      {/* Under the ground: grey. Over the ground: dark blue sky. */}
      <circle cx={cyC} cy={cyC} r={cyR} fill="#334155" fillOpacity="0.55" />
      <circle cx={cyC} cy={cyC} r={cyGroundR} fill="#0b1530" />

      {/* The bottom of the mazalos: the edge of what is shown */}
      <polyline points={cyNsLine(cyLowest)} fill="none" stroke="#94a3b8" strokeOpacity="0.6" strokeDasharray="4 4" />
      {/* The sky's equator */}
      <polyline points={cyNsLine(0)} fill="none" stroke={cyEquatorColor} strokeOpacity="0.6" strokeWidth="1.2" />

      {/* Constellation lines, then the stars */}
      {cyLines.map(([a, b], i) => (
        <line key={`l${i}`} x1={cyStars[a].x} y1={cyStars[a].y} x2={cyStars[b].x} y2={cyStars[b].y}
          stroke="#7dd3fc" strokeOpacity={cyStars[a].cyUp && cyStars[b].cyUp ? 0.45 : 0.2} strokeWidth="0.8" />
      ))}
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
          <text x={m.cyLabel.x} y={m.cyLabel.y} fill={cyMazalColor} fillOpacity={m.cyLabel.cyUp ? 1 : 0.55}
            fontSize="13" fontWeight="bold" textAnchor="middle" dominantBaseline="middle">{m.cyName}</text>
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
        <circle cx={cyMoon.x} cy={cyMoon.y} r="7" fill={cyMoonColor} stroke="#94a3b8" />
        <text x={cyMoon.x + 9} y={cyMoon.y + 4} fill={cyMoonColor} fontSize="11" fontWeight="bold">Moon</text>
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

// ---- Bottom: looking out all around ----
// North on both sides, east on the left, south in the middle. Up = how high. Grey = under the ground.
function CyLookOut({ cySky }) {
  const cyW = 900;
  const cyH = 300;
  const cyTop = 14;
  const cyLow = -30;
  const cyHigh = 90;
  const cyY = (cyAlt) => cyTop + ((cyHigh - cyAlt) / (cyHigh - cyLow)) * (cyH - cyTop - 4);
  const cyX = (cyAz) => (cyAz / 360) * cyW;
  const cySpot = (cyB) => {
    const cyAz = cyNorm(cyDeg(Math.atan2(cyB.east, cyB.north)));
    const cyAlt = cyDeg(Math.asin(Math.max(-1, Math.min(1, cyB.up))));
    return { x: cyRound(cyX(cyAz)), y: cyRound(cyY(cyAlt)), cyIn: cyAlt >= cyLow };
  };
  // A line through many spots, cut where it jumps across the north edge
  const cyLine = (cyBs) => {
    const cyPieces = [[]];
    let cyLast = null;
    for (const cyB of cyBs) {
      const p = cySpot(cyB);
      if (cyLast && Math.abs(p.x - cyLast.x) > cyW / 2) cyPieces.push([]);
      cyPieces[cyPieces.length - 1].push(`${p.x},${p.y}`);
      cyLast = p;
    }
    return cyPieces.filter((c) => c.length > 1).map((c) => c.join(' '));
  };

  const cyStars = cyStarList.map(([cyAround, cyNs, cyBright], i) => ({
    ...cySpot(cyStarWhere(cyAround, cyNs, cySky)),
    r: cyRound(Math.max(0.6, 2.2 - 0.4 * cyBright)),
    cyShow: cyBright <= 3 || cyLineStars.has(i),
  }));
  const cyLines = cyMainLines.map(([a, b]) => [cyStars[a], cyStars[b]])
    .filter(([a, b]) => a.cyIn && b.cyIn && Math.abs(a.x - b.x) < cyW / 2);
  const cyEquator = cyLine(cyAllAround(2).map((h) => cyWhereFromNsTurn(0, cyRad(h), cySky.cyLat)));
  const cySunPath = cyMazalos.flatMap((_, k) => cyLine(Array.from({ length: 29 }, (__, i) => cyWhere(30 * k + 1 + i, 0, cySky))));
  const cySun = cySpot(cyWhere(cySky.cySunPlace, 0, cySky));
  const cyMoon = cySpot(cyWhere(cySky.cyMoonPlace, cySky.cyMoonOff, cySky));
  const cyPlanetDots = cyPlanetsAt(cySky).map((p) => ({ ...p, ...cySpot(cyWhere(p.cyPlace, p.cyOff, cySky)) }));
  const cyGround = cyY(0);
  const cySides = [['N', 0, 'start'], ['E', 90, 'middle'], ['S', 180, 'middle'], ['W', 270, 'middle'], ['N', 360, 'end']];

  return (
    <svg viewBox={`0 0 ${cyW} ${cyH}`} className="w-full">
      <rect x="0" y="0" width={cyW} height={cyGround} fill="#0b1530" />
      {cyLines.map(([a, b], i) => (
        <line key={`l${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#7dd3fc" strokeOpacity="0.4" strokeWidth="0.7" />
      ))}
      {cyStars.filter((s) => s.cyShow && s.cyIn).map((s, i) => (
        <circle key={`s${i}`} cx={s.x} cy={s.y} r={s.r} fill="#f8fafc" />
      ))}
      {cyEquator.map((p, i) => <polyline key={`e${i}`} points={p} fill="none" stroke={cyEquatorColor} strokeOpacity="0.6" />)}
      {cySunPath.map((p, i) => <polyline key={`p${i}`} points={p} fill="none" stroke={cyMazalColor} strokeWidth="1.5" />)}
      {cyPlanetDots.filter((p) => p.cyIn).map((p) => (
        <g key={p.cyName}>
          <circle cx={p.x} cy={p.y} r="3.5" fill={p.cyColor} stroke="#0f172a" strokeWidth="0.6" />
          <text x={p.x} y={p.y + 13} fill={p.cyColor} fontSize="10" fontWeight="bold" textAnchor="middle">{p.cyName}</text>
        </g>
      ))}
      {cyMoon.cyIn && <circle cx={cyMoon.x} cy={cyMoon.y} r="5" fill={cyMoonColor} />}
      {cySun.cyIn && <circle cx={cySun.x} cy={cySun.y} r="9" fill={cySunColor} stroke="#f59e0b" strokeWidth="1.5" />}
      {/* The ground */}
      <rect x="0" y={cyGround} width={cyW} height={cyH - cyGround} fill="#64748b" fillOpacity="0.5" />
      <line x1="0" y1={cyGround} x2={cyW} y2={cyGround} stroke="#f1f5f9" strokeOpacity="0.8" />
      {cySides.map(([cyName, cyAz, cyAnchor], i) => (
        <text key={`d${i}`} x={cyX(cyAz)} y={cyGround + 15} fill="#f1f5f9" fontSize="14" fontWeight="bold" textAnchor={cyAnchor}>{cyName}</text>
      ))}
    </svg>
  );
}

export default function CyStars() {
  // Starts empty, then set to now in the browser (the server does not know your clock)
  const [cyBase, setCyBase] = useState(null);
  const [cyShift, setCyShift] = useState(0); // the slider: minutes before (-) or after (+)
  const [cyStep, setCyStep] = useState(1); // the arrows: hours (starts at one hour, so it turns as a day)
  const [cyCity, setCyCity] = useState('Toronto');

  useEffect(() => {
    setCyBase(cyNowHour());
  }, []);

  // Keyboard arrows move the time too
  useEffect(() => {
    const cyOnKey = (e) => {
      if (e.key === 'ArrowRight') setCyBase((t) => t + cyStep * cyHourMs);
      if (e.key === 'ArrowLeft') setCyBase((t) => t - cyStep * cyHourMs);
    };
    window.addEventListener('keydown', cyOnKey);
    return () => window.removeEventListener('keydown', cyOnKey);
  }, [cyStep]);

  if (cyBase === null) {
    return <div className="min-h-screen bg-slate-900" />;
  }

  const cyTime = cyBase + cyShift * 60000;
  const cySky = cySkyAt(cyTime, cyCity);
  const cyButton = 'bg-slate-700 hover:bg-slate-600 rounded-lg px-4 py-2 text-xl';

  return (
    <div className="min-h-screen bg-slate-900 text-white px-3 py-3">
      <Head>
        <title>Stars</title>
      </Head>
      <div className="max-w-4xl mx-auto flex flex-col items-center gap-3">
        <div className="w-full flex items-center justify-between text-sm text-slate-400">
          <Link href="/learn" className="hover:text-white">← Home</Link>
          <span>{cySky.cyCityName}</span>
        </div>

        {/* Top: the round map */}
        <div className="w-full" style={{ maxWidth: 'min(100%, calc(100vh - 140px))' }}>
          <CyRoundMap cySky={cySky} />
        </div>

        {/* Middle: the time */}
        <div className="w-full bg-slate-800 border border-slate-600 rounded-xl p-3 flex flex-col gap-2">
          <p className="text-center text-lg font-semibold">{cyDateText(cyTime)}</p>
          <input
            type="range"
            min={-720}
            max={720}
            step={5}
            value={cyShift}
            onChange={(e) => setCyShift(Number(e.target.value))}
            className="w-full accent-sky-400"
            aria-label="Time"
          />
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button onClick={() => setCyBase((t) => t - cyStep * cyHourMs)} className={cyButton} aria-label="Back">←</button>
            <button onClick={() => setCyBase((t) => t + cyStep * cyHourMs)} className={cyButton} aria-label="Forward">→</button>
            <select value={cyStep} onChange={(e) => setCyStep(Number(e.target.value))}
              className="bg-slate-900 border border-slate-600 rounded-lg px-2 py-2">
              <option value={1}>1 hour</option>
              <option value={24}>1 day</option>
              <option value={720}>30 days</option>
              <option value={8760}>1 year</option>
            </select>
            <button onClick={() => { setCyBase(cyNowHour()); setCyShift(0); }}
              className="bg-slate-900 hover:bg-slate-700 border border-slate-600 rounded-lg px-3 py-2">Now</button>
            <select value={cyCity} onChange={(e) => setCyCity(e.target.value)}
              className="bg-slate-900 border border-slate-600 rounded-lg px-2 py-2" aria-label="City">
              {Object.keys(cyCities).map((cyName) => <option key={cyName} value={cyName}>{cyName}</option>)}
            </select>
          </div>
        </div>

        {/* Bottom: looking out all around */}
        <div className="w-full bg-slate-800 border border-slate-600 rounded-xl p-2">
          <CyLookOut cySky={cySky} />
        </div>
      </div>
    </div>
  );
}
