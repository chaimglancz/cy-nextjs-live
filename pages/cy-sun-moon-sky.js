// The real sun and moon, seen from very high above. North is up.
// Two maps: Toronto (big, middle), Equator (small, right).
// The green circle is the ground around you. On it: the sky's equator, and dotted lines 23.5 north and south.
// The blue circle outside (0 to 360) is the sun's path. It turns around the North Pole once a day.
// Toronto: the moon rides on its own circle, 5 off the sun's path, on its small circle.
// Real data: starts at the real date and time in Toronto. The sun moves about 1 a day on the circle,
// the moon about 13 a day, so you can watch the moon catch up to the sun.
// Buttons at the bottom left move time one hour or one day, back or forward.

import { useState, useEffect } from 'react';
import { cyStarList, cyStarLines, cyMainLines } from '../data/cy-stars';

const cyTilt = 23.44; // tilt of the Earth
// The cities you can pick: how far north (lat), and how far east (lon, west is minus).
// Both are on the same clock (Eastern time).
const cyCities = {
  Toronto: { cyLat: 43.65, cyLon: -79.38 },
  'New York': { cyLat: 40.71, cyLon: -74.01 },
};

const cyHourMs = 60 * 60 * 1000;

const cySize = 480;
const cyCenter = cySize / 2;
const cyRing = 150; // the ground. The equator lines are drawn this size.
const cyOuterRing = cyRing + 46; // the one circle the sun and moon ride on
const cyLabelRing = cyRing + 72;

const cySunColor = '#facc15';
const cyMoonColor = '#e2e8f0';
const cyCircleColor = '#38bdf8';
const cyMarks = [0, 90, 180, 270];

const cyRad = (d) => (d * Math.PI) / 180;
const cyDeg = (r) => (r * 180) / Math.PI;
const cyNorm = (d) => ((d % 360) + 360) % 360;

// Real sky at a moment: sun place, moon place (and how far the moon is off the circle),
// and how much the sky has turned for Toronto. Simple formulas, good to about 1.
function cySkyAt(cyMs, cyCityName = 'Toronto') {
  const cyCity = cyCities[cyCityName];
  const n = cyMs / 86400000 + 2440587.5 - 2451545; // days from the year 2000
  const cyL = 280.46 + 0.9856474 * n;
  const cyG = cyRad(357.528 + 0.9856003 * n);
  const cySunPlace = cyNorm(cyL + 1.915 * Math.sin(cyG) + 0.02 * Math.sin(2 * cyG));
  const cyMoonMean = 218.316 + 13.176396 * n;
  const cyMoonAnomaly = cyRad(134.963 + 13.064993 * n);
  const cyMoonNode = cyRad(93.272 + 13.22935 * n);
  const cyMoonPlace = cyNorm(cyMoonMean + 6.289 * Math.sin(cyMoonAnomaly));
  const cyMoonOff = 5.128 * Math.sin(cyMoonNode); // the moon is a little above or below the circle
  const cyTurn = cyNorm(280.46061837 + 360.98564736629 * n + cyCity.cyLon);
  return {
    cyCityName, // the city picked
    cyLat: cyCity.cyLat, // how far north the city is
    cyDays: n,
    cySunPlace,
    cyMoonPlace,
    cyMoonOff,
    cyTurn,
    cyMoonMiddle: cyNorm(cyMoonMean), // the moon's middle place, with no small circle
    cyMoonOnSmall: cyNorm(cyDeg(cyMoonAnomaly)), // how far around the small circle the moon is
    cyMoonHead: cyNorm(125.04 - 0.0529539 * n), // ראש: where the moon's circle crosses up through the blue circle
  };
}

// ---- Planets: the developer's numbers (stars / planets.xlsx), counted from the start of 1990 ----
// ap = where it is on its oval at the start, d = how much it moves a day, s and s2 = the two oval fixes,
// e = how oval, a = how far from the sun, x = its close point to the sun,
// m = where it starts going up, y = how much it goes up.
const cyPlanets = [
  { cyName: 'Mercury', cyColor: '#a8a29e', ap: 343.451, d: 4.092336, s: 23.439, s2: 3.03, e: 0.206, a: 0.387, x: 77.3, m: 48.213, y: 7.005 },
  { cyName: 'Venus', cyColor: '#fef3c7', ap: 317.026, d: 1.602129, s: 0.777, s2: 0.003, e: 0.007, a: 0.723, x: 131.43, m: 76.59, y: 3.395 },
  { cyName: 'Mars', cyColor: '#f87171', ap: 264.865, d: 0.524021, s: 10.696, s2: 0.63, e: 0.093, a: 1.524, x: 335.875, m: 49.48, y: 1.85 },
  { cyName: 'Jupiter', cyColor: '#fdba74', ap: 76.467, d: 0.083085, s: 5.609, s2: 0.17, e: 0.048, a: 5.203, x: 14.171, m: 100.353, y: 1.304 },
  { cyName: 'Saturn', cyColor: '#fde68a', ap: 194.829, d: 0.033444, s: 6.375, s2: 0.22, e: 0.056, a: 9.555, x: 92.861, m: 113.576, y: 2.489 },
];

// Where each planet is, seen from the Earth: place on the circle (0-360) and how far off it
function cyPlanetsAt(cySky) {
  const cyD = cySky.cyDays + 3653.5; // days from the start of 1990
  const cyEarth = cyRad(cySky.cySunPlace + 180); // the Earth, seen from the sun
  return cyPlanets.map((p) => {
    const cyM = p.ap + p.d * cyD;
    const cyL = cyRad(p.x + cyM + p.s * Math.sin(cyRad(cyM)) + p.s2 * Math.sin(cyRad(2 * cyM)));
    const cyR = (p.a * (1 - p.e * p.e)) / (1 + p.e * Math.cos(cyL - cyRad(p.x)));
    const cyUp = cyRad(p.m);
    const cyI = cyRad(p.y);
    const cyOff = Math.asin(Math.sin(cyL - cyUp) * Math.sin(cyI)); // how far above the flat circle
    const cyFlatL = cyUp + Math.atan2(Math.sin(cyL - cyUp) * Math.cos(cyI), Math.cos(cyL - cyUp));
    const cyFlatR = cyR * Math.cos(cyOff);
    const x = cyFlatR * Math.cos(cyFlatL) - Math.cos(cyEarth);
    const y = cyFlatR * Math.sin(cyFlatL) - Math.sin(cyEarth);
    const z = cyR * Math.sin(cyOff);
    return {
      ...p,
      cyHelioPlace: cyNorm(cyDeg(cyFlatL)), // seen from the sun
      cyHelioR: cyFlatR, // how far from the sun (the Earth = 1)
      cyPlace: cyNorm(cyDeg(Math.atan2(y, x))),
      cyOff: cyDeg(Math.atan2(z, Math.hypot(x, y))),
    };
  });
}

// A spot on the sky (place on the circle, and how far off it) -> how far north/south, and how far around
function cySkySpot(cyPlace, cyOff = 0) {
  const cyL = cyRad(cyPlace);
  const cyB = cyRad(cyOff);
  const cyE = cyRad(cyTilt);
  return {
    cyNs: Math.asin(Math.sin(cyB) * Math.cos(cyE) + Math.cos(cyB) * Math.sin(cyE) * Math.sin(cyL)),
    cyAround: Math.atan2(Math.sin(cyL) * Math.cos(cyE) - Math.tan(cyB) * Math.sin(cyE), Math.cos(cyL)),
  };
}

// Where a spot is for someone at this latitude: east part, north part, up part
function cyWhereFromNsTurn(cyNs, cyTurn, cyLatitude) {
  const cyLat = cyRad(cyLatitude);
  return {
    east: -Math.cos(cyNs) * Math.sin(cyTurn),
    north: Math.cos(cyLat) * Math.sin(cyNs) - Math.sin(cyLat) * Math.cos(cyNs) * Math.cos(cyTurn),
    up: Math.sin(cyLat) * Math.sin(cyNs) + Math.cos(cyLat) * Math.cos(cyNs) * Math.cos(cyTurn),
  };
}

function cyWhere(cyPlace, cyOff, cySky, cyLatitude) {
  const cyS = cySkySpot(cyPlace, cyOff);
  return cyWhereFromNsTurn(cyS.cyNs, cyRad(cySky.cyTurn) - cyS.cyAround, cyLatitude);
}

// ---- The moon's small circle ----
// Size of the small circle, compared to the moon's big circle. Same as the 6.289 in the formula.
const cySmallCircle = Math.sin(cyRad(6.289));

// Points are [x, y, z]: x toward 0 on the blue circle, y toward 90, z = above the blue circle.
// Same as cyWhere, but for any point (it does not have to sit right on the big circle)
function cyPointWhere([x, y, z], cySky, cyLatitude) {
  const cyE = cyRad(cyTilt);
  const cyX = x;
  const cyY = y * Math.cos(cyE) - z * Math.sin(cyE);
  const cyUpPole = y * Math.sin(cyE) + z * Math.cos(cyE);
  const cyT = cyRad(cySky.cyTurn);
  const cyLat = cyRad(cyLatitude);
  const cyToHigh = cyX * Math.cos(cyT) + cyY * Math.sin(cyT);
  return {
    east: -(cyX * Math.sin(cyT) - cyY * Math.cos(cyT)),
    north: Math.cos(cyLat) * cyUpPole - Math.sin(cyLat) * cyToHigh,
    up: Math.sin(cyLat) * cyUpPole + Math.cos(cyLat) * cyToHigh,
  };
}

// ---- The moon's circle is tilted 5 from the blue circle ----
// Drawn on the Toronto map and in the small tilt picture.
const cyMoonTilt = 5.145;

// Two arrows that lie flat in the moon's tilted circle:
// cyToHead points at the ראש, cySide points 90 further along the moon's circle
function cyMoonCircleArrows(cySky) {
  const cyH = cyRad(cySky.cyMoonHead);
  const cyI = cyRad(cyMoonTilt);
  return {
    cyToHead: [Math.cos(cyH), Math.sin(cyH), 0],
    cySide: [-Math.sin(cyH) * Math.cos(cyI), Math.cos(cyH) * Math.cos(cyI), Math.sin(cyI)],
  };
}

// A point on the moon's tilted circle, cyPastHead = how far past the ראש
function cyOnMoonCircle(cySky, cyPastHead) {
  const { cyToHead, cySide } = cyMoonCircleArrows(cySky);
  const c = Math.cos(cyRad(cyPastHead));
  const s = Math.sin(cyRad(cyPastHead));
  return [cyToHead[0] * c + cySide[0] * s, cyToHead[1] * c + cySide[1] * s, cyToHead[2] * c + cySide[2] * s];
}

// Middle of the small circle, any point on it, and where the moon sits on it.
// The small circle lies flat, lifted by how far the moon is above or below the blue circle.
function cyMoonSmall(cySky) {
  const cyZ = Math.sin(cyRad(cySky.cyMoonOff));
  const cyFlat = (cyAngle) => [Math.cos(cyRad(cyAngle)), Math.sin(cyRad(cyAngle))];
  const [cyMx, cyMy] = cyFlat(cySky.cyMoonMiddle);
  const cyAt = (cyAngle) => {
    const [dx, dy] = cyFlat(cyAngle);
    return [cyMx + cySmallCircle * dx, cyMy + cySmallCircle * dy, cyZ];
  };
  return {
    cyMiddle: [cyMx, cyMy, cyZ],
    cyAt,
    cyMoon: cyAt(cySky.cyMoonMiddle + cySky.cyMoonOnSmall),
  };
}

// Cut a closed line of points into pieces over the ground and under it
function cyPiecesFromPoints(cyList) {
  const cyPieces = [];
  let cyNow = null;
  for (const { cyOver, cyPt } of cyList) {
    if (!cyNow || cyNow.cyOver !== cyOver) {
      cyNow = { cyOver, cyPts: [] };
      cyPieces.push(cyNow);
    }
    cyNow.cyPts.push(cyPt);
  }
  // The first and last point are the same spot: join the last piece onto the first
  if (cyPieces.length > 1 && cyPieces[0].cyOver === cyPieces[cyPieces.length - 1].cyOver) {
    const cyLast = cyPieces.pop();
    cyPieces[0].cyPts = [...cyLast.cyPts, ...cyPieces[0].cyPts];
  }
  return cyPieces.map((cyP) => ({ cyOver: cyP.cyOver, cyPoints: cyP.cyPts.join(' ') }));
}

// Looking straight down: east goes right, north goes up.
// cyR = how big the circle is: the ground, the moon's circle, or the sun's circle.
function cyToPicture(cyB, cyR = cyRing) {
  // Rounded, so the numbers stay short and steady
  const cyRound = (v) => Math.round(v * 100) / 100;
  return { x: cyRound(cyCenter + cyR * cyB.east), y: cyRound(cyCenter - cyR * cyB.north) };
}

function cyDateText(cyMs) {
  return new Date(cyMs).toLocaleString('en-US', {
    timeZone: 'America/Toronto',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

// 0, 3, 6 ... 360 (or another step)
const cyAllAround = (cyStep) => Array.from({ length: 360 / cyStep + 1 }, (_, i) => i * cyStep);

// A list of spots in the sky -> pieces over the ground and under it, at this size
function cyLineParts(cyBs, cyR) {
  return cyPiecesFromPoints(cyBs.map((cyB) => {
    const cyP = cyToPicture(cyB, cyR);
    return { cyOver: cyB.up >= 0, cyPt: `${cyP.x},${cyP.y}` };
  }));
}

// The sun's path (0 to 360) at this moment
function cyBigCircleParts(cySky, cyLatitude, cyR) {
  return cyLineParts(cyAllAround(2).map((p) => cyWhere(p, 0, cySky, cyLatitude)), cyR);
}

// The moon's own circle, tilted 5 from the sun's path
function cyMoonCircleParts(cySky, cyLatitude) {
  return cyLineParts(cyAllAround(3).map((u) => cyPointWhere(cyOnMoonCircle(cySky, u), cySky, cyLatitude)), cyOuterRing);
}

// The moon's small circle at this moment
function cySmallCircleParts(cySky, cyLatitude) {
  const cySmall = cyMoonSmall(cySky);
  return cyLineParts(cyAllAround(6).map((a) => cyPointWhere(cySmall.cyAt(a), cySky, cyLatitude)), cyOuterRing);
}

// The sky's equator (cyNs = 0), or a line that far north (+) or south (-) of it.
// These lines do not turn with the hours: the sky turns along them.
function cyEquatorParts(cyNs, cyLatitude) {
  return cyLineParts(cyAllAround(3).map((h) => cyWhereFromNsTurn(cyRad(cyNs), cyRad(h), cyLatitude)), cyRing);
}

const cyEquatorColor = '#c4b5fd';

// One map. Used twice:
// Toronto (full): one outer circle for the sun, the moon on its own circle 5 off it, with its small circle.
// Equator (cySimple): only the outer circle, the sun and moon both right on it.
function CySkyMap({ cyLatitude, cyPlaceName, cySky, cySimple = false }) {
  const cyPicAndUp = (cyB) => ({ ...cyToPicture(cyB, cyOuterRing), cyUp: cyB.up >= 0 });

  // On the ground circle: the sky's equator, and the two lines 23.5 north and south of it
  const cyEquatorLines = [0, cyTilt, -cyTilt].map((cyNs) => ({ cyMain: cyNs === 0, cyPieces: cyEquatorParts(cyNs, cyLatitude) }));

  // The outer circle (0 to 360): the sun's path
  const cyPathPieces = cyBigCircleParts(cySky, cyLatitude, cyOuterRing);
  const cySun = cyPicAndUp(cyWhere(cySky.cySunPlace, 0, cySky, cyLatitude));

  // The moon. Simple: right on the circle. Full: on its small circle, on its own tilted circle.
  const cySmall = cyMoonSmall(cySky);
  const cyMoon = cyPicAndUp(cySimple
    ? cyWhere(cySky.cyMoonPlace, 0, cySky, cyLatitude)
    : cyPointWhere(cySmall.cyMoon, cySky, cyLatitude));
  const cyMiddle = cyPicAndUp(cyPointWhere(cySmall.cyMiddle, cySky, cyLatitude));
  const cyMoonTiltPieces = cySimple ? [] : cyMoonCircleParts(cySky, cyLatitude);
  const cySmallPieces = cySimple ? [] : cySmallCircleParts(cySky, cyLatitude);
  // ראש and זנב: where the moon's circle crosses the sun's path
  const cyHeadTail = cySimple ? [] : [
    { cyName: 'ראש', ...cyPicAndUp(cyPointWhere(cyOnMoonCircle(cySky, 0), cySky, cyLatitude)) },
    { cyName: 'זנב', ...cyPicAndUp(cyPointWhere(cyOnMoonCircle(cySky, 180), cySky, cyLatitude)) },
  ];

  const cyPole = cyToPicture(cyWhereFromNsTurn(cyRad(90), 0, cyLatitude));

  // Small dots on the globe: where the sun and moon are, the size of the ground circle
  const cyOnGlobe = (cyB) => ({ ...cyToPicture(cyB), cyUp: cyB.up >= 0 });
  const cyGlobeDots = [
    { cyKey: 'sun', cyColor: cySunColor, ...cyOnGlobe(cyWhere(cySky.cySunPlace, 0, cySky, cyLatitude)) },
    { cyKey: 'moon', cyColor: cyMoonColor, ...cyOnGlobe(cyWhere(cySky.cyMoonPlace, cySky.cyMoonOff, cySky, cyLatitude)) },
  ];
  const cyGlobeStuff = (cyOver) => cyGlobeDots.filter((d) => d.cyUp === cyOver).map((d) => (
    <circle key={`g${cyOver}${d.cyKey}`} cx={d.x} cy={d.y} r="5" fill={d.cyColor} opacity={cyOver ? 1 : 0.5} />
  ));

  // Number marks on the outer circle (not on the simple map)
  const cyMarkSpots = cySimple ? [] : cyMarks.map((m) => ({ m, ...cyPicAndUp(cyWhere(m, 0, cySky, cyLatitude)) }));

  // Draws the pieces that are over (or under) the ground
  const cyDraw = (cyPieces, cyOver, cyKey, cyLook) => cyPieces.filter((p) => p.cyOver === cyOver).map((p, i) => (
    <polyline key={`${cyKey}${i}`} points={p.cyPoints} fill="none" {...cyLook} />
  ));
  // Everything on and around the outer circle. cyOver = the half over the ground.
  // Things under the ground are drawn faded.
  const cyOuterStuff = (cyOver) => {
    const cyFade = cyOver ? 1 : 0.35;
    const cyIs = (s) => s.cyUp === cyOver;
    return (
      <>
        {cyDraw(cyPathPieces, cyOver, `p${cyOver}`, { stroke: cySunColor, strokeOpacity: cyFade * 0.8, strokeWidth: 2 })}
        {cyDraw(cyMoonTiltPieces, cyOver, `t${cyOver}`, { stroke: cyMoonColor, strokeOpacity: cyFade * 0.8, strokeDasharray: '2 4', strokeWidth: 1.5 })}
        {cyMarkSpots.filter(cyIs).map((s) => (
          <text key={`m${cyOver}${s.m}`} x={s.x} y={s.y - 8} fill={cyCircleColor} fillOpacity={cyFade} fontSize="11" textAnchor="middle">{s.m}</text>
        ))}
        {cyHeadTail.filter(cyIs).map((h) => (
          <g key={`h${cyOver}${h.cyName}`} opacity={cyFade}>
            <circle cx={h.x} cy={h.y} r="3" fill="#f0abfc" />
          </g>
        ))}
        {cyDraw(cySmallPieces, cyOver, `s${cyOver}`, { stroke: cyMoonColor, strokeOpacity: cyFade * 0.9, strokeWidth: 1.5 })}
        {!cySimple && cyIs(cyMiddle) && <circle cx={cyMiddle.x} cy={cyMiddle.y} r="2.5" fill={cyMoonColor} opacity={cyFade} />}
        {cyIs(cyMoon) && (
          <g opacity={cyOver ? 1 : 0.3}>
            {!cySimple && <line x1={cyMiddle.x} y1={cyMiddle.y} x2={cyMoon.x} y2={cyMoon.y} stroke={cyMoonColor} strokeOpacity="0.8" />}
            <circle cx={cyMoon.x} cy={cyMoon.y} r="8" fill={cyMoonColor} stroke="#94a3b8" strokeWidth="1.5" />
          </g>
        )}
        {cyIs(cySun) && (
          <circle cx={cySun.x} cy={cySun.y} r="16" fill={cySunColor} stroke="#f59e0b" strokeWidth="3" opacity={cyOver ? 1 : 0.3} />
        )}
      </>
    );
  };
  // Equator: a full line. The two 23.5 lines: dotted.
  const cyEquatorStuff = (cyOver) => cyEquatorLines.map((cyL, n) => cyDraw(cyL.cyPieces, cyOver, `e${cyOver}${n}`, {
    stroke: cyEquatorColor,
    strokeOpacity: cyOver ? 0.9 : 0.35,
    strokeWidth: cyL.cyMain ? 2 : 1.5,
    strokeDasharray: cyL.cyMain ? undefined : '3 5',
  }));

  const cyLabels = [
    { cyText: 'N', x: cyCenter, y: cyCenter - cyLabelRing },
    { cyText: 'E', x: cyCenter + cyLabelRing, y: cyCenter },
    { cyText: 'S', x: cyCenter, y: cyCenter + cyLabelRing },
    { cyText: 'W', x: cyCenter - cyLabelRing, y: cyCenter },
  ];

  return (
    <svg viewBox={`0 0 ${cySize} ${cySize}`} className="w-full">
      {/* Under the ground: drawn first, so the ground covers it */}
      {cyEquatorStuff(false)}
      {cyGlobeStuff(false)}
      {cyOuterStuff(false)}

      {/* The ground. A little see-through, so things under it show faded */}
      <circle cx={cyCenter} cy={cyCenter} r={cyRing} fill="#14532d" fillOpacity="0.75" stroke="#4ade80" strokeOpacity="0.4" />

      {/* Over the ground: drawn last, so it is on top */}
      {cyEquatorStuff(true)}

      {cyLabels.map((cyL) => (
        <text key={cyL.cyText} x={cyL.x} y={cyL.y} fill="#e2e8f0" fontSize="22" fontWeight="bold"
          textAnchor="middle" dominantBaseline="middle">
          {cyL.cyText}
        </text>
      ))}

      {/* North Pole of the sky: the circles turn around it */}
      <text x={cyPole.x} y={cyPole.y} fill="#fde68a" fontSize="16" textAnchor="middle" dominantBaseline="middle">★</text>
      <text x={cyPole.x} y={cyPole.y - 14} fill="#fde68a" fontSize="11" textAnchor="middle">North Pole</text>

      {/* You */}
      <circle cx={cyCenter} cy={cyCenter} r="6" fill="#f87171" />
      <text x={cyCenter} y={cyCenter + 22} fill="#fecaca" fontSize="13" textAnchor="middle">You ({cyPlaceName})</text>

      {cyGlobeStuff(true)}

      {/* The outer circle with the sun and moon */}
      {cyOuterStuff(true)}
    </svg>
  );
}

// ---- Numbers box: where the sun, moon and ראש are ----

// "+3°", "-4°" or "0°"
function cyTiltText(cyOff) {
  const cyWhole = Math.round(cyOff);
  return `${cyWhole > 0 ? '+' : ''}${cyWhole}°`;
}

// ---- The numbers: sun, moon, moon tilt, ראש, moon past the sun ----
// They sit with the city map and the Equator map (under the Equator map).
function CyNumbers({ cySky }) {
  const cyApart = cyNorm(cySky.cyMoonPlace - cySky.cySunPlace); // how far the moon is past the sun

  return (
    <div className="flex justify-center">
      {/* Places, one line under the other */}
      <div className="text-sm leading-6 lg:text-xs lg:leading-5 whitespace-nowrap">
        <p><span className="text-yellow-300 font-semibold">Sun:</span> {Math.round(cySky.cySunPlace)}°</p>
        <p><span className="text-slate-200 font-semibold">Moon:</span> {Math.round(cySky.cyMoonPlace)}°</p>
        {/* How far the moon is off the flat circle: + above, - below, whole degrees */}
        <p><span className="text-slate-200 font-semibold">Moon tilt:</span> {cyTiltText(cySky.cyMoonOff)}</p>
        {/* Where the ראש is on the circle */}
        <p><span className="text-fuchsia-300 font-semibold"><bdi>ראש</bdi>:</span> {Math.round(cySky.cyMoonHead)}°</p>
        <p><span className="text-sky-300 font-semibold">Moon past the sun:</span> {Math.round(cyApart)}°</p>
      </div>
    </div>
  );
}

// ---- Day view: all around Toronto, from north to north ----
// South in the middle, east on the left: the sun and moon come up on the left, are highest
// in the middle, and go down on the right. Up and down = how high in the sky.
// Gray = under the ground (things there are faded).
// Stars from the developer's star file (bigger dot = brighter), with the constellation lines.
// Lines: the sky's equator (purple) and the sun's path (yellow).
// The moon is a small dot, a little above or below the sun's path (up to 5 off). Planets have their names.
const cyDayLow = -75; // lowest height shown
const cyDayHigh = 90; // straight up
const cyBrightEnough = 2.5; // stars this bright or brighter always show (smaller number = brighter)
const cyLineStars = new Set(cyStarLines.flat()); // stars the constellation lines need

// Famous star shapes, drawn as dotted lines. Numbers = place in cyStarList:
// 0 Sirius, 4 Vega, 5 Capella, 6 Rigel, 7 Procyon, 11 Altair, 13 Aldebaran, 16 Pollux, 19 Deneb
const cyShapes = [
  { cyName: 'Winter Hexagon', cyColor: '#f9a8d4', cyStarsInOrder: [0, 7, 16, 5, 13, 6, 0] },
  { cyName: 'Summer Triangle', cyColor: '#fcd34d', cyStarsInOrder: [4, 19, 11, 4] },
];

// Names for some bright stars: name, place around the sky (0-360, along the equator), how far north (+) or south (-)
const cyStars = [
  ['Sirius', 101.29, -16.72],
  ['Arcturus', 213.92, 19.18],
  ['Vega', 279.23, 38.78],
  ['Capella', 79.17, 46.0],
  ['Rigel', 78.63, -8.2],
  ['Procyon', 114.83, 5.22],
  ['Betelgeuse', 88.79, 7.41],
  ['Aldebaran', 68.98, 16.51],
  ['Spica', 201.3, -11.16],
  ['Antares', 247.35, -26.43],
  ['Pollux', 116.33, 28.03],
  ['Deneb', 310.36, 45.28],
  ['Altair', 297.7, 8.87],
  ['Regulus', 152.09, 11.97],
  ['Fomalhaut', 344.41, -29.62],
  ['North Star', 37.95, 89.26],
];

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
    Array.from({ length: 29 }, (_, i) => cyWhere(30 * k + 1 + i, 0, cySky, cySky.cyLat)),
  ));
  const cySun = cySpotOf(cyWhere(cySky.cySunPlace, 0, cySky, cySky.cyLat));
  const cyMoon = cySpotOf(cyWhere(cySky.cyMoonPlace, cySky.cyMoonOff, cySky, cySky.cyLat));
  // The stars from the star file. Bigger dot = brighter.
  // Shown: only bright stars, and the stars the constellation lines need.
  const cyAllStars = cyStarList.map(([cyAround, cyNs, cyBright], i) => ({
    ...cyStarSpot(cyAround, cyNs),
    r: cyRound(Math.max(0.6, 2.1 - 0.38 * cyBright)),
    cyShow: cyBright <= cyBrightEnough || cyLineStars.has(i),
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
  const cyConLines = cyWrapLines(cyMainLines);
  // The famous shapes: each star joined to the next one
  const cyShapeLines = cyShapes.map((cyS) => ({
    ...cyS,
    cyLines: cyWrapLines(cyS.cyStarsInOrder.slice(1).map((b, i) => [cyS.cyStarsInOrder[i], b])),
  }));
  const cyStarSpots = cyStars.map(([cyName, cyAround, cyNs]) => ({ cyName, ...cyStarSpot(cyAround, cyNs) }));
  const cyPlanetSpots = cyPlanetsAt(cySky).map((p) => ({ ...p, ...cySpotOf(cyWhere(p.cyPlace, p.cyOff, cySky, cySky.cyLat)) }));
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
    // Phone: under Toronto. Wide screen: fixed at the top left.
    <div className="w-full max-w-sm mt-3 lg:mt-0 lg:fixed lg:left-4 lg:top-4 lg:z-10 lg:w-[560px] lg:max-w-none bg-slate-800/95 border border-slate-600 rounded-xl p-2 shadow-lg">
      <svg viewBox={`0 0 ${cyW} ${cyH}`} className="w-full">
        <text x="2" y="10" fill="#94a3b8" fontSize="10">{cySky.cyCityName}, all around (south in the middle)</text>
        {/* Constellation lines, then the stars */}
        {cyConLines.map(([a, b], i) => (
          <line key={`cn${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#7dd3fc" strokeOpacity="0.35" strokeWidth="0.6" />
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
        <circle cx={cyMoon.x} cy={cyMoon.y} r="3" fill={cyMoonColor} />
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

// ---- Close-up: the Earth, seen from the sun ----
// The middle of the Earth is the spot right under the sun (yellow dot).
// Up = north of the flat circle. Shows the equator, the two 23.5 lines, the North Pole stick,
// Toronto (red) and the spot under the moon (white). Things on the back side are faded or hidden.
function CyEarthCloseUp({ cySky }) {
  const cyW = 200;
  const cyH = 130;
  const cyMx = cyW / 2;
  const cyMy = cyH / 2 + 4;
  const cyR = 44;
  const cyRound = (v) => Math.round(v * 100) / 100;
  const cyE = cyRad(cyTilt);
  const cyS = cyRad(cySky.cySunPlace);
  const cyToSun = [Math.cos(cyS), Math.sin(cyS), 0]; // from the Earth toward the sun
  const cyRight = [-Math.sin(cyS), Math.cos(cyS), 0]; // right side of the picture
  const cyDot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // Earth's own lines (north = the stick) -> the flat circle's lines
  const cyFromEarth = ([x, y, z]) => [x, y * Math.cos(cyE) + z * Math.sin(cyE), -y * Math.sin(cyE) + z * Math.cos(cyE)];
  // A point -> spot in the picture, and if it is on the side facing the sun (the side we see)
  const cyShow = (p, cyLen = 1) => ({
    x: cyRound(cyMx + cyR * cyLen * cyDot3(p, cyRight)),
    y: cyRound(cyMy - cyR * cyLen * p[2]),
    cySeen: cyDot3(p, cyToSun) >= 0,
  });
  const cyOnEarth = (cyLatDeg, cyLonDeg) => {
    const cyA = cyRad(cyLatDeg);
    const cyO = cyRad(cyLonDeg);
    return cyFromEarth([Math.cos(cyA) * Math.cos(cyO), Math.cos(cyA) * Math.sin(cyO), Math.sin(cyA)]);
  };

  // Equator and the two 23.5 lines: only the part on the side we see
  const cyLines = [0, cyTilt, -cyTilt].map((cyLat) => ({
    cyMain: cyLat === 0,
    cyPieces: cyPiecesFromPoints(cyAllAround(4).map((l) => {
      const p = cyShow(cyOnEarth(cyLat, l));
      return { cyOver: p.cySeen, cyPt: `${p.x},${p.y}` };
    })).filter((p) => p.cyOver),
  }));

  // North Pole stick
  const cyNorth = cyFromEarth([0, 0, 1]);
  const cySouth = cyNorth.map((v) => -v);
  const cyStick = (cyPole) => ({ cyIn: cyShow(cyPole), cyOut: cyShow(cyPole, 1.4) });
  const cyN = cyStick(cyNorth);
  const cySo = cyStick(cySouth);

  const cyToronto = cyShow(cyOnEarth(cySky.cyLat, cySky.cyTurn));
  const cyMl = cyRad(cySky.cyMoonPlace);
  const cyMb = cyRad(cySky.cyMoonOff);
  const cyMoonDot = cyShow([Math.cos(cyMb) * Math.cos(cyMl), Math.cos(cyMb) * Math.sin(cyMl), Math.sin(cyMb)]);

  return (
    <svg viewBox={`0 0 ${cyW} ${cyH}`} className="w-full">
      <text x="4" y="11" fill="#94a3b8" fontSize="9">Earth, seen from the sun</text>
      {/* The whole stick, behind the Earth: only the ends stick out */}
      <line x1={cySo.cyOut.x} y1={cySo.cyOut.y} x2={cyN.cyOut.x} y2={cyN.cyOut.y} stroke="#fde68a" strokeOpacity="0.5" strokeWidth="2" />
      <circle cx={cyMx} cy={cyMy} r={cyR} fill="#15803d" stroke="#4ade80" strokeOpacity="0.6" />
      {/* The stick's end, bright where its pole is on our side */}
      {[cyN, cySo].filter((s) => s.cyIn.cySeen).map((s, i) => (
        <line key={`st${i}`} x1={s.cyIn.x} y1={s.cyIn.y} x2={s.cyOut.x} y2={s.cyOut.y} stroke="#fde68a" strokeWidth="2" />
      ))}
      {cyN.cyIn.cySeen && <text x={cyN.cyOut.x + 6} y={cyN.cyOut.y + 3} fill="#fde68a" fontSize="9">N</text>}
      {/* Equator: a full line. The two 23.5 lines: dotted. */}
      {cyLines.map((cyL, n) => cyL.cyPieces.map((p, i) => (
        <polyline key={`cl${n}${i}`} points={p.cyPoints} fill="none" stroke={cyEquatorColor}
          strokeWidth={cyL.cyMain ? 1.5 : 1} strokeDasharray={cyL.cyMain ? undefined : '3 3'} />
      )))}
      {/* Dots: under the sun (always the middle), under the moon, Toronto */}
      <circle cx={cyMx} cy={cyMy} r="3.5" fill={cySunColor} />
      <circle cx={cyMoonDot.x} cy={cyMoonDot.y} r="3" fill={cyMoonColor} opacity={cyMoonDot.cySeen ? 1 : 0} />
      <circle cx={cyToronto.x} cy={cyToronto.y} r="3" fill="#f87171" opacity={cyToronto.cySeen ? 1 : 0} />
    </svg>
  );
}

// ---- Planet drawings: real distances ----
// Saturn is the farthest, so it sets the size: everything else is real size next to it.
const cySaturnFar = 9.555; // Saturn's distance from the sun (the Earth = 1)
const cyEdge = 116; // how far from the middle the drawing may reach
// Dot size of each planet (not real: real ones would be too small to see)
const cyDotSize = { Mercury: 1.6, Venus: 2.2, Mars: 2, Jupiter: 4, Saturn: 3.5 };

// ---- Small drawing: the sun in the middle ----
// Seen from above. The planets go around the sun, at their real distances.
// 0 is on the right, 90 at the top.
function CySunCenterView({ cySky }) {
  const cySize2 = 250;
  const cyMid = cySize2 / 2;
  // The Earth-sun distance, in the picture. Same as in the Earth-in-the-middle drawing,
  // so the two drawings are the same size and can be compared side by side.
  const cyAU = cyEdge / (cySaturnFar + 1);
  const cyRound = (v) => Math.round(v * 100) / 100;
  const cySpot = (cyCx, cyCy, cyR, cyPlace) => ({
    x: cyRound(cyCx + cyR * Math.cos(cyRad(cyPlace))),
    y: cyRound(cyCy - cyR * Math.sin(cyRad(cyPlace))),
  });

  // The Earth is on the other side of the sun from where we see the sun
  const cyEarth = cySpot(cyMid, cyMid, cyAU, cySky.cySunPlace + 180);

  // The other planets, each on its own circle around the sun
  const cyPlanetDots = cyPlanetsAt(cySky).map((p) => ({
    ...p,
    cyRing: p.a * cyAU,
    ...cySpot(cyMid, cyMid, p.cyHelioR * cyAU, p.cyHelioPlace),
  }));

  return (
      <svg viewBox={`0 0 ${cySize2} ${cySize2}`} className="w-full">
        {/* Planet circles */}
        {cyPlanetDots.map((p) => (
          <circle key={`pr${p.cyName}`} cx={cyMid} cy={cyMid} r={p.cyRing} fill="none" stroke={p.cyColor} strokeOpacity="0.3" />
        ))}
        {/* Earth's circle around the sun, with 0, 90, 180, 270 at the outside */}
        <circle cx={cyMid} cy={cyMid} r={cyAU} fill="none" stroke="#4ade80" strokeOpacity="0.6" />
        {cyMarks.map((m) => {
          const p = cySpot(cyMid, cyMid, cyMid - 6, m);
          return (
            <text key={`sc${m}`} x={p.x} y={p.y} fill={cyCircleColor} fontSize="9" textAnchor="middle" dominantBaseline="middle">{m}</text>
          );
        })}

        {/* Sun in the middle (small, so the close planets show) */}
        <circle cx={cyMid} cy={cyMid} r="2" fill={cySunColor} />

        {/* Earth and the planets */}
        <circle cx={cyEarth.x} cy={cyEarth.y} r="2.3" fill="#4ade80" />
        {cyPlanetDots.map((p) => (
          <circle key={`pd${p.cyName}`} cx={p.x} cy={p.y} r={cyDotSize[p.cyName]} fill={p.cyColor} />
        ))}
      </svg>
  );
}

// ---- Small drawing: the Earth going around the sun (big, not to size) ----
// Seen from above. The moon goes around the Earth.
// The Earth has its North Pole stick, the equator, Toronto, and dots right under the sun and the moon.
// 0 is on the right, 90 at the top. Not to size: the Earth and the moon's circle are drawn much bigger.
function CyEarthOrbitView({ cySky }) {
  const cySize2 = 220;
  const cyMid = cySize2 / 2;
  const cyEarthR = 62;
  const cyMoonR = 30;
  const cyGlobe = 13; // size of the Earth
  const cyRound = (v) => Math.round(v * 100) / 100;
  const cySpot = (cyCx, cyCy, cyR, cyPlace) => ({
    x: cyRound(cyCx + cyR * Math.cos(cyRad(cyPlace))),
    y: cyRound(cyCy - cyR * Math.sin(cyRad(cyPlace))),
  });

  // The Earth is on the other side of the sun from where we see the sun
  const cyEarth = cySpot(cyMid, cyMid, cyEarthR, cySky.cySunPlace + 180);
  const cyMoon = cySpot(cyEarth.x, cyEarth.y, cyMoonR, cySky.cyMoonPlace);

  // The Earth's stick (North Pole): tilted 23.5, always leaning toward 90 (up in this drawing).
  // Seen from above, so it looks short.
  const cyLean = Math.sin(cyRad(cyTilt));
  const cyPoleTop = { x: cyEarth.x, y: cyRound(cyEarth.y - cyGlobe * 1.9 * cyLean) };
  const cyPoleBottom = { x: cyEarth.x, y: cyRound(cyEarth.y + cyGlobe * 1.9 * cyLean) };
  const cyPoleOnGlobe = { x: cyEarth.x, y: cyRound(cyEarth.y - cyGlobe * cyLean) };
  // The equator, tilted with the stick: from above it looks a little flat.
  // Only the half toward 270 (down here) is on the side we see.
  const cyEquatorRy = cyRound(cyGlobe * Math.cos(cyRad(cyTilt)));
  // Small dots on the Earth: right under the sun, and right under the moon
  const cySunDot = cySpot(cyEarth.x, cyEarth.y, cyGlobe, cySky.cySunPlace);
  const cyMoonDot = cySpot(cyEarth.x, cyEarth.y, cyGlobe * Math.cos(cyRad(cySky.cyMoonOff)), cySky.cyMoonPlace);
  // Moon below the flat circle: its dot is on the bottom side of the Earth, which we can't see
  const cyMoonDotSeen = cySky.cyMoonOff >= 0;

  // Toronto on the Earth. It turns around the stick once a day.
  const cyLat = cyRad(cySky.cyLat);
  const cyT = cyRad(cySky.cyTurn);
  const cyE = cyRad(cyTilt);
  const cyQx = Math.cos(cyLat) * Math.cos(cyT);
  const cyQy = Math.cos(cyLat) * Math.sin(cyT);
  const cyQz = Math.sin(cyLat);
  const cyToronto = {
    x: cyRound(cyEarth.x + cyGlobe * cyQx),
    y: cyRound(cyEarth.y - cyGlobe * (cyQy * Math.cos(cyE) + cyQz * Math.sin(cyE))),
    cySeen: -cyQy * Math.sin(cyE) + cyQz * Math.cos(cyE) >= 0, // on the top side, which we see
  };

  return (
    <svg viewBox={`0 0 ${cySize2} ${cySize2}`} className="w-full">
      {/* Earth's circle around the sun, with 0, 90, 180, 270 */}
      <circle cx={cyMid} cy={cyMid} r={cyEarthR} fill="none" stroke={cyCircleColor} strokeOpacity="0.6" strokeDasharray="3 5" />
      {cyMarks.map((m) => {
        const p = cySpot(cyMid, cyMid, cyEarthR + 14, m);
        return (
          <text key={`oc${m}`} x={p.x} y={p.y} fill={cyCircleColor} fontSize="9" textAnchor="middle" dominantBaseline="middle">{m}</text>
        );
      })}

      {/* Sun in the middle */}
      <circle cx={cyMid} cy={cyMid} r="12" fill={cySunColor} stroke="#f59e0b" strokeWidth="2" />

      {/* Line from the Earth to the sun */}
      <line x1={cyEarth.x} y1={cyEarth.y} x2={cyMid} y2={cyMid} stroke={cySunColor} strokeOpacity="0.3" />

      {/* Moon's circle around the Earth */}
      <circle cx={cyEarth.x} cy={cyEarth.y} r={cyMoonR} fill="none" stroke={cyMoonColor} strokeOpacity="0.5" strokeDasharray="2 3" />

      {/* Earth: the stick's bottom half is under the Earth, so drawn first */}
      <line x1={cyEarth.x} y1={cyEarth.y} x2={cyPoleBottom.x} y2={cyPoleBottom.y} stroke="#fde68a" strokeOpacity="0.4" strokeWidth="2" />
      <circle cx={cyEarth.x} cy={cyEarth.y} r={cyGlobe} fill="#15803d" stroke="#4ade80" strokeOpacity="0.6" />
      {/* Equator: the half we see bright, the back half faded */}
      <path d={`M ${cyEarth.x - cyGlobe} ${cyEarth.y} A ${cyGlobe} ${cyEquatorRy} 0 0 0 ${cyEarth.x + cyGlobe} ${cyEarth.y}`}
        fill="none" stroke={cyEquatorColor} strokeWidth="1.5" />
      <path d={`M ${cyEarth.x - cyGlobe} ${cyEarth.y} A ${cyGlobe} ${cyEquatorRy} 0 0 1 ${cyEarth.x + cyGlobe} ${cyEarth.y}`}
        fill="none" stroke={cyEquatorColor} strokeOpacity="0.3" strokeWidth="1" />
      {/* The stick out the North Pole */}
      <line x1={cyPoleOnGlobe.x} y1={cyPoleOnGlobe.y} x2={cyPoleTop.x} y2={cyPoleTop.y} stroke="#fde68a" strokeWidth="2" />
      <circle cx={cyPoleOnGlobe.x} cy={cyPoleOnGlobe.y} r="1.5" fill="#fde68a" />
      {/* Dots on the Earth: under the sun (yellow), under the moon (white) */}
      <circle cx={cySunDot.x} cy={cySunDot.y} r="2.5" fill={cySunColor} />
      <circle cx={cyMoonDot.x} cy={cyMoonDot.y} r="2.5" fill={cyMoonColor} opacity={cyMoonDotSeen ? 1 : 0.35} />
      {/* Toronto (red, like "You" on the big map). Faded when on the side we can't see. */}
      <circle cx={cyToronto.x} cy={cyToronto.y} r="2.5" fill="#f87171" opacity={cyToronto.cySeen ? 1 : 0.35} />
      <circle cx={cyMoon.x} cy={cyMoon.y} r="4" fill={cyMoonColor} stroke="#94a3b8" />
    </svg>
  );
}

// ---- Small drawing: the Earth in the middle ----
// The sun goes around the Earth. Mercury and Venus go around the sun.
// Mars, Jupiter and Saturn each go on a big circle around the Earth, and ride on a small circle
// that copies the Earth's own circle (seen from the other side): the planet is always
// toward the sun from the middle of its small circle. Real distances: every small circle is
// the same size as the sun's circle around the Earth.
function CyEarthCenterView({ cySky }) {
  const cySize2 = 250;
  const cyMid = cySize2 / 2;
  const cyAU = cyEdge / (cySaturnFar + 1); // Saturn's big circle plus its small circle must fit
  const cyRound = (v) => Math.round(v * 100) / 100;
  const cySpot = (cyCx, cyCy, cyR, cyPlace) => ({
    x: cyRound(cyCx + cyR * Math.cos(cyRad(cyPlace))),
    y: cyRound(cyCy - cyR * Math.sin(cyRad(cyPlace))),
  });
  // The sun stays still in the middle, like in the sun-in-the-middle drawing next to it.
  // The Earth moves around it, and the planets' big circles move with the Earth.
  // So every planet lands on the same spot as in the other drawing.
  const cySun = { x: cyMid, y: cyMid };
  const cyEarthAt = cySpot(cyMid, cyMid, cyAU, cySky.cySunPlace + 180);
  const cyEx = cyEarthAt.x;
  const cyEy = cyEarthAt.y;
  const cyPlanetBits = cyPlanetsAt(cySky).map((p) => {
    if (p.a < 1) {
      // Mercury and Venus: a circle around the sun
      const cyR = cyAU * p.cyHelioR;
      return { ...p, cyInner: true, cyR, cyMiddle: cySun, ...cySpot(cySun.x, cySun.y, cyR, p.cyHelioPlace) };
    }
    // Outer planets: middle of the small circle on the big circle, the planet toward the sun from there
    const cyBig = cyAU * p.a;
    const cySmall = cyAU;
    const cyMiddle = cySpot(cyEx, cyEy, cyAU * p.cyHelioR, p.cyHelioPlace);
    return { ...p, cyInner: false, cyBig, cySmall, cyMiddle, ...cySpot(cyMiddle.x, cyMiddle.y, cySmall, cySky.cySunPlace) };
  });

  return (
    <svg viewBox={`0 0 ${cySize2} ${cySize2}`} className="w-full">
      {/* Big circles of Mars, Jupiter, Saturn around the Earth */}
      {cyPlanetBits.filter((p) => !p.cyInner).map((p) => (
        <circle key={`eb${p.cyName}`} cx={cyEx} cy={cyEy} r={p.cyBig} fill="none" stroke={p.cyColor} strokeOpacity="0.3" />
      ))}
      {/* The sun's circle around the Earth */}
      <circle cx={cyEx} cy={cyEy} r={cyAU} fill="none" stroke={cySunColor} strokeOpacity="0.5" strokeDasharray="2 2" />
      {cyMarks.map((m) => {
        const p = cySpot(cyMid, cyMid, cyMid - 6, m);
        return (
          <text key={`ec${m}`} x={p.x} y={p.y} fill={cyCircleColor} fontSize="9" textAnchor="middle" dominantBaseline="middle">{m}</text>
        );
      })}
      {/* Small circles: Mercury and Venus around the sun; the outer planets' copies of the Earth's circle */}
      {cyPlanetBits.map((p) => (
        <circle key={`es${p.cyName}`} cx={p.cyMiddle.x} cy={p.cyMiddle.y} r={p.cyInner ? p.cyR : p.cySmall}
          fill="none" stroke={p.cyColor} strokeOpacity="0.55" strokeDasharray={p.cyInner ? undefined : '2 2'} />
      ))}
      {/* Thin lines: Earth to the middle of each small circle, and from there to the planet */}
      {cyPlanetBits.filter((p) => !p.cyInner).map((p) => (
        <line key={`el${p.cyName}`} x1={cyEx} y1={cyEy} x2={p.cyMiddle.x} y2={p.cyMiddle.y} stroke={p.cyColor} strokeOpacity="0.3" />
      ))}
      {cyPlanetBits.map((p) => (
        <line key={`em${p.cyName}`} x1={p.cyMiddle.x} y1={p.cyMiddle.y} x2={p.x} y2={p.y} stroke={p.cyColor} strokeOpacity="0.6" />
      ))}
      {/* Sun, Earth, moon, planets */}
      <line x1={cyEx} y1={cyEy} x2={cySun.x} y2={cySun.y} stroke={cySunColor} strokeOpacity="0.3" />
      <circle cx={cySun.x} cy={cySun.y} r="2" fill={cySunColor} />
      <circle cx={cyEx} cy={cyEy} r="2.5" fill="#4ade80" />
      {cyPlanetBits.map((p) => (
        <circle key={`ed${p.cyName}`} cx={p.x} cy={p.y} r={cyDotSize[p.cyName]} fill={p.cyColor} />
      ))}
    </svg>
  );
}

// ---- Earth box: the Earth going around the sun, and the Earth seen from the sun ----
// Phone: under the planets box. Wide screen: bottom left, under the day view.
function CyEarthBox({ cySky }) {
  return (
    <div className="w-full max-w-sm mt-3 lg:mt-0 lg:fixed lg:left-4 lg:bottom-4 lg:z-10 lg:w-[560px] lg:h-[326px] lg:max-w-none bg-slate-800/95 border border-slate-600 rounded-xl p-2 shadow-lg flex items-center justify-center">
      <div className="w-1/2 px-1">
        <CyEarthOrbitView cySky={cySky} />
      </div>
      <div className="w-1/2 px-1">
        <CyEarthCloseUp cySky={cySky} />
      </div>
    </div>
  );
}

// ---- Planets box: sun in the middle and Earth in the middle, side by side, same size ----
// No color key: the day view already shows the planet names.
// Phone: one under the other. Wide screen: bottom right.
function CyPlanetsBox({ cySky }) {
  return (
    <div className="w-full max-w-sm mt-3 lg:mt-0 lg:fixed lg:right-4 lg:bottom-4 lg:z-10 lg:w-[672px] lg:max-w-none bg-slate-800/95 border border-slate-600 rounded-xl p-2 shadow-lg flex flex-wrap lg:flex-nowrap justify-center gap-y-2 lg:gap-x-4">
      <div className="w-full lg:w-1/2">
        <p className="text-center text-xs font-semibold text-slate-300">Sun in the middle</p>
        <CySunCenterView cySky={cySky} />
      </div>
      <div className="w-full lg:w-1/2">
        <p className="text-center text-xs font-semibold text-slate-300">Earth in the middle</p>
        <CyEarthCenterView cySky={cySky} />
      </div>
    </div>
  );
}

// Now, rounded down to the whole hour
function cyNowHour() {
  return Math.floor(Date.now() / cyHourMs) * cyHourMs;
}

export default function CySunMoonSky() {
  // Starts empty, then set to now in the browser (the server does not know your clock)
  const [cyTime, setCyTime] = useState(null);
  const [cyCity, setCyCity] = useState('Toronto'); // Toronto or New York
  const [cyStep, setCyStep] = useState(1); // in hours: 1 = one hour, 24 = one day, 720 = 30 days, 8760 = one year (365 days)

  useEffect(() => {
    setCyTime(cyNowHour());
  }, []);

  const cyMove = (cyDir) => setCyTime((t) => t + cyDir * cyStep * cyHourMs);

  // Keyboard arrows work too. Right = forward, left = back.
  useEffect(() => {
    const cyOnKey = (e) => {
      if (e.key === 'ArrowRight') setCyTime((t) => t + cyStep * cyHourMs);
      if (e.key === 'ArrowLeft') setCyTime((t) => t - cyStep * cyHourMs);
    };
    window.addEventListener('keydown', cyOnKey);
    return () => window.removeEventListener('keydown', cyOnKey);
  }, [cyStep]);

  // Wide screen: everything is laid out for 1280 x 720, then shrunk (or grown) to fit the window,
  // so the boxes never run into each other. Phone: no shrinking (null).
  const [cyScale, setCyScale] = useState(null);
  useEffect(() => {
    const cyFit = () => setCyScale(window.innerWidth >= 1024
      ? Math.min(window.innerWidth / 1280, window.innerHeight / 720)
      : null);
    cyFit();
    window.addEventListener('resize', cyFit);
    return () => window.removeEventListener('resize', cyFit);
  }, []);

  if (cyTime === null) {
    return <div className="min-h-screen bg-slate-900" />;
  }

  const cySky = cySkyAt(cyTime, cyCity);

  return (
    // Outside: the dark background. Wide screen: holds the 1280 x 720 stage in the middle.
    <div className="min-h-screen bg-slate-900 lg:h-screen lg:overflow-hidden lg:flex lg:justify-center">
    {/* The stage. pb-24 on a phone: room so the button bar at the bottom does not cover anything.
        Wide screen: the "fixed" boxes inside stick to this stage, not to the window. */}
    <div className="min-h-screen lg:min-h-0 lg:shrink-0 bg-slate-900 text-white px-3 lg:px-4 pt-3 pb-36 lg:pb-3 flex flex-col items-center"
      style={cyScale ? { width: 1280, height: 720, transform: `scale(${cyScale})`, transformOrigin: 'top center' } : undefined}>
      {/* Date and time */}
      {/* Wide screen: fixed at the top right, right above the buttons */}
      <p className="text-lg font-semibold mb-2 lg:mb-0 lg:fixed lg:top-4 lg:right-4 lg:z-20 lg:w-[216px] lg:text-center lg:text-sm lg:whitespace-nowrap">{cyDateText(cyTime)}</p>

      {/* How to use it. Phone: under the date. Wide screen: at the top, over the city map. */}
      <p className="text-sm text-sky-300 text-center mb-2 lg:mb-0 lg:fixed lg:top-3 lg:left-[592px] lg:w-[446px] lg:z-20 lg:text-xs lg:whitespace-nowrap">
        Press the arrows ← → to move the time, and see how everything moves.
      </p>

      {/* Maps.
          Wide screen: city map, then Equator map with the numbers, next to the day view.
          Phone: city map, Equator map with the numbers, day view, planets box. */}
      <div className="w-full max-w-6xl lg:max-w-none lg:mt-6 grid grid-cols-2 gap-2 lg:flex lg:flex-row lg:items-center lg:justify-start lg:gap-4">
        {/* Sun in the middle. Phone: right under Toronto, above the two small maps.
            Wide screen: it is fixed at the left side, so this wrapper disappears (lg:contents). */}
        {/* Day view. Phone: right under Toronto. Wide screen: fixed at the top left. */}
        <div className="col-span-2 flex justify-center order-2 lg:contents">
          <CyDayView cySky={cySky} />
        </div>
        {/* Planets box (sun in the middle, Earth in the middle). Phone: under the day view.
            Wide screen: fixed at the bottom right. */}
        <div className="col-span-2 flex justify-center order-2 lg:contents">
          <CyPlanetsBox cySky={cySky} />
        </div>
        {/* Wide screen: empty space on the left (the day view is there) */}
        <div className="hidden lg:block lg:order-1 lg:w-[560px] lg:shrink-0" />
        <div className="col-span-2 justify-self-center w-full order-1 lg:order-2" style={{ maxWidth: cyScale ? '270px' : 'min(30rem, calc(100vh - 380px))' }}>
          <p className="text-center text-sm font-semibold text-slate-200">{cySky.cyCityName}</p>
          <CySkyMap cyLatitude={cySky.cyLat} cyPlaceName={cySky.cyCityName} cySky={cySky} />
        </div>
        {/* Small Equator map, right next to the city map, to compare them. The numbers under it. */}
        <div className="col-span-2 justify-self-center order-1 lg:order-2 lg:w-[150px] lg:shrink-0 flex items-center gap-3 lg:flex-col lg:gap-1">
          <div className="w-36 lg:w-[140px]">
            <p className="text-center text-xs font-semibold text-slate-300">Equator</p>
            <CySkyMap cyLatitude={0} cyPlaceName="Equator" cySky={cySky} cySimple />
          </div>
          <CyNumbers cySky={cySky} />
        </div>
      </div>

      {/* Two pictures of the Earth: under the planets box on a phone, bottom left on a wide screen */}
      <div className="flex justify-center w-full">
        <CyEarthBox cySky={cySky} />
      </div>

      {/* Buttons: fixed, so they never move when the words change.
          Phone: one bar across the bottom. Wide screen: top right, under the date (two rows). */}
      <div className="fixed bottom-2 inset-x-2 lg:inset-x-auto lg:bottom-auto lg:top-12 lg:right-4 lg:w-[216px] flex-wrap z-10 flex items-center justify-center gap-2 bg-slate-800/95 border border-slate-600 rounded-xl p-2 shadow-lg">
        {/* Left arrow = back, right arrow = forward */}
        <button
          onClick={() => cyMove(-1)}
          className="bg-slate-700 hover:bg-slate-600 rounded-lg w-14 py-2 text-2xl"
          aria-label="Back"
        >
          ←
        </button>
        <button
          onClick={() => cyMove(1)}
          className="bg-slate-700 hover:bg-slate-600 rounded-lg w-14 py-2 text-2xl"
          aria-label="Forward"
        >
          →
        </button>
        <select
          value={cyStep}
          onChange={(e) => setCyStep(Number(e.target.value))}
          className="bg-slate-900 border border-slate-600 rounded-lg px-2 py-2"
        >
          <option value={1}>1 hour</option>
          <option value={24}>1 day</option>
          <option value={720}>30 days</option>
          {/* A year = exactly 365 days, so the clock stays at the same hour */}
          <option value={8760}>1 year</option>
        </select>
        <button
          onClick={() => setCyTime(cyNowHour())}
          className="bg-slate-900 hover:bg-slate-700 border border-slate-600 rounded-lg px-3 py-2"
        >
          Now
        </button>
        {/* Pick the city */}
        <select
          value={cyCity}
          onChange={(e) => setCyCity(e.target.value)}
          className="bg-slate-900 border border-slate-600 rounded-lg px-2 py-2"
          aria-label="City"
        >
          {Object.keys(cyCities).map((cyName) => (
            <option key={cyName} value={cyName}>{cyName}</option>
          ))}
        </select>
      </div>
    </div>
    </div>
  );
}
