// The real sun and moon, seen from very high above. North is up.
// Three maps: Toronto (big, middle), North Pole (small, left), Equator (small, right).
// The green circle is the ground around you.
// The blue circle (0 to 360) is the path of the sun and moon. It turns around the North Pole once a day.
// The sun and moon also ride on their own bigger copies of the blue circle (moon's, then sun's).
// Real data: starts at the real date and time in Toronto. The sun moves about 1 a day on the circle,
// the moon about 13 a day, so you can watch the moon catch up to the sun.
// Buttons at the bottom left move time one hour or one day, back or forward.

import { useState, useEffect } from 'react';

const cyTilt = 23.44; // tilt of the Earth
const cyTorontoLat = 43.65;
const cyTorontoLon = -79.38; // west is minus. All three maps use this clock.

const cyHourMs = 60 * 60 * 1000;

const cySize = 480;
const cyCenter = cySize / 2;
const cyRing = 150; // the ground
const cyMoonRing = cyRing + 22;
const cySunRing = cyRing + 46;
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
function cySkyAt(cyMs) {
  const n = cyMs / 86400000 + 2440587.5 - 2451545; // days from the year 2000
  const cyL = 280.46 + 0.9856474 * n;
  const cyG = cyRad(357.528 + 0.9856003 * n);
  const cySunPlace = cyNorm(cyL + 1.915 * Math.sin(cyG) + 0.02 * Math.sin(2 * cyG));
  const cyMoonMean = 218.316 + 13.176396 * n;
  const cyMoonAnomaly = cyRad(134.963 + 13.064993 * n);
  const cyMoonNode = cyRad(93.272 + 13.22935 * n);
  const cyMoonPlace = cyNorm(cyMoonMean + 6.289 * Math.sin(cyMoonAnomaly));
  const cyMoonOff = 5.128 * Math.sin(cyMoonNode); // the moon is a little above or below the circle
  const cyTurn = cyNorm(280.46061837 + 360.98564736629 * n + cyTorontoLon);
  return {
    cySunPlace,
    cyMoonPlace,
    cyMoonOff,
    cyTurn,
    cyMoonMiddle: cyNorm(cyMoonMean), // the moon's middle place, with no small circle
    cyMoonOnSmall: cyNorm(cyDeg(cyMoonAnomaly)), // how far around the small circle the moon is
    cyMoonHead: cyNorm(125.04 - 0.0529539 * n), // ראש: where the moon's circle crosses up through the blue circle
  };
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
// Not drawn on the big maps (too messy). Kept for a small side picture later.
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

// The circle at this moment, cut into pieces over the ground and under it
function cyBigCircleParts(cySky, cyLatitude, cyR) {
  const cyList = [];
  for (let p = 0; p <= 360; p += 2) {
    const cyB = cyWhere(p, 0, cySky, cyLatitude);
    const cyP = cyToPicture(cyB, cyR);
    cyList.push({ cyOver: cyB.up >= 0, cyPt: `${cyP.x},${cyP.y}` });
  }
  return cyPiecesFromPoints(cyList);
}

// The moon's small circle at this moment, cut into pieces over and under the ground
function cySmallCircleParts(cySky, cyLatitude) {
  const cySmall = cyMoonSmall(cySky);
  const cyList = [];
  for (let a = 0; a <= 360; a += 6) {
    const cyB = cyPointWhere(cySmall.cyAt(a), cySky, cyLatitude);
    const cyP = cyToPicture(cyB, cyMoonRing);
    cyList.push({ cyOver: cyB.up >= 0, cyPt: `${cyP.x},${cyP.y}` });
  }
  return cyPiecesFromPoints(cyList);
}

// One map. Used three times: Toronto, North Pole, Equator.
function CySkyMap({ cyLatitude, cyPlaceName, cySky, cyShowDirections = true }) {
  const cySun = cyWhere(cySky.cySunPlace, 0, cySky, cyLatitude);
  const cyMoon = cyWhere(cySky.cyMoonPlace, cySky.cyMoonOff, cySky, cyLatitude);
  const cySunUp = cySun.up >= 0;
  const cyMoonUp = cyMoon.up >= 0;
  const cySunSpot = cyToPicture(cySun);
  const cyMoonSpot = cyToPicture(cyMoon);
  // The real sun and moon, on their own bigger copies of the blue circle
  // The big moon rides on its small circle
  const cySmall = cyMoonSmall(cySky);
  const cyMoonBig = cyPointWhere(cySmall.cyMoon, cySky, cyLatitude);
  const cyMoonBigUp = cyMoonBig.up >= 0;
  const cyMoonOut = cyToPicture(cyMoonBig, cyMoonRing);
  const cySmallMiddleB = cyPointWhere(cySmall.cyMiddle, cySky, cyLatitude);
  const cySmallMiddle = cyToPicture(cySmallMiddleB, cyMoonRing);
  const cySmallMiddleUp = cySmallMiddleB.up >= 0;
  const cySmallPieces = cySmallCircleParts(cySky, cyLatitude);
  const cySunOut = cyToPicture(cySun, cySunRing);
  const cyPieces = cyBigCircleParts(cySky, cyLatitude, cyRing);
  const cyMoonPieces = cyBigCircleParts(cySky, cyLatitude, cyMoonRing);
  const cySunPieces = cyBigCircleParts(cySky, cyLatitude, cySunRing);
  const cyPole = cyToPicture(cyWhereFromNsTurn(cyRad(90), 0, cyLatitude));

  // Number marks on the blue circle
  const cyMarkSpots = cyMarks.map((m) => {
    const cyB = cyWhere(m, 0, cySky, cyLatitude);
    return { m, cyUp: cyB.up >= 0, ...cyToPicture(cyB) };
  });

  const cyLabels = [
    { cyText: 'N', x: cyCenter, y: cyCenter - cyLabelRing },
    { cyText: 'E', x: cyCenter + cyLabelRing, y: cyCenter },
    { cyText: 'S', x: cyCenter, y: cyCenter + cyLabelRing },
    { cyText: 'W', x: cyCenter - cyLabelRing, y: cyCenter },
  ];

  return (
    <svg viewBox={`0 0 ${cySize} ${cySize}`} className="w-full">
      {/* Under the ground: drawn first, so the ground covers it */}
      {cySunPieces.filter((cyP) => !cyP.cyOver).map((cyP, i) => (
        <polyline key={`su${i}`} points={cyP.cyPoints} fill="none" stroke={cySunColor}
          strokeOpacity="0.35" strokeDasharray="3 5" strokeWidth="1.5" />
      ))}
      {cyMoonPieces.filter((cyP) => !cyP.cyOver).map((cyP, i) => (
        <polyline key={`muu${i}`} points={cyP.cyPoints} fill="none" stroke={cyMoonColor}
          strokeOpacity="0.35" strokeDasharray="3 5" strokeWidth="1.5" />
      ))}
      {/* Faded by itself too: these can stick out past the ground */}
      {!cySunUp && <circle cx={cySunOut.x} cy={cySunOut.y} r="16" fill={cySunColor} opacity="0.25" />}
      {cySmallPieces.filter((cyP) => !cyP.cyOver).map((cyP, i) => (
        <polyline key={`smu${i}`} points={cyP.cyPoints} fill="none" stroke={cyMoonColor}
          strokeOpacity="0.35" strokeWidth="1.5" />
      ))}
      {!cySmallMiddleUp && <circle cx={cySmallMiddle.x} cy={cySmallMiddle.y} r="2.5" fill={cyMoonColor} opacity="0.35" />}
      {!cyMoonBigUp && (
        <>
          <line x1={cySmallMiddle.x} y1={cySmallMiddle.y} x2={cyMoonOut.x} y2={cyMoonOut.y} stroke={cyMoonColor} strokeOpacity="0.25" />
          <circle cx={cyMoonOut.x} cy={cyMoonOut.y} r="8" fill={cyMoonColor} opacity="0.25" />
        </>
      )}
      {cyPieces.filter((cyP) => !cyP.cyOver).map((cyP, i) => (
        <polyline key={`u${i}`} points={cyP.cyPoints} fill="none" stroke={cyCircleColor}
          strokeOpacity="0.5" strokeDasharray="3 5" strokeWidth="2" />
      ))}
      {cyMarkSpots.filter((s) => !s.cyUp).map((s) => (
        <text key={`mu${s.m}`} x={s.x} y={s.y - 8} fill={cyCircleColor} fillOpacity="0.5" fontSize="11" textAnchor="middle">{s.m}</text>
      ))}
      {!cySunUp && <circle cx={cySunSpot.x} cy={cySunSpot.y} r="5" fill={cySunColor} />}
      {!cyMoonUp && <circle cx={cyMoonSpot.x} cy={cyMoonSpot.y} r="5" fill={cyMoonColor} />}

      {/* The ground. A little see-through, so things under it show faded */}
      <circle cx={cyCenter} cy={cyCenter} r={cyRing} fill="#14532d" fillOpacity="0.75" stroke="#4ade80" strokeOpacity="0.4" />

      {/* Over the ground: drawn last, so it is on top */}
      {cyPieces.filter((cyP) => cyP.cyOver).map((cyP, i) => (
        <polyline key={`o${i}`} points={cyP.cyPoints} fill="none" stroke={cyCircleColor} strokeDasharray="3 5" strokeWidth="2" />
      ))}
      {cyMarkSpots.filter((s) => s.cyUp).map((s) => (
        <text key={`mo${s.m}`} x={s.x} y={s.y - 8} fill={cyCircleColor} fontSize="11" textAnchor="middle">{s.m}</text>
      ))}
      {cyMoonPieces.filter((cyP) => cyP.cyOver).map((cyP, i) => (
        <polyline key={`moo${i}`} points={cyP.cyPoints} fill="none" stroke={cyMoonColor} strokeOpacity="0.8" strokeDasharray="3 5" strokeWidth="1.5" />
      ))}
      {cySunPieces.filter((cyP) => cyP.cyOver).map((cyP, i) => (
        <polyline key={`so${i}`} points={cyP.cyPoints} fill="none" stroke={cySunColor} strokeOpacity="0.8" strokeDasharray="3 5" strokeWidth="1.5" />
      ))}

      {cyShowDirections && cyLabels.map((cyL) => (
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

      {/* Small dots on the blue circle */}
      {cySunUp && <circle cx={cySunSpot.x} cy={cySunSpot.y} r="5" fill={cySunColor} />}
      {cyMoonUp && <circle cx={cyMoonSpot.x} cy={cyMoonSpot.y} r="5" fill={cyMoonColor} />}

      {/* The real sun and moon, on their own circles */}
      {/* The moon's small circle: a dot in the middle, the circle, and the moon riding on it */}
      {cySmallPieces.filter((cyP) => cyP.cyOver).map((cyP, i) => (
        <polyline key={`smo${i}`} points={cyP.cyPoints} fill="none" stroke={cyMoonColor} strokeOpacity="0.9" strokeWidth="1.5" />
      ))}
      {cySmallMiddleUp && <circle cx={cySmallMiddle.x} cy={cySmallMiddle.y} r="2.5" fill={cyMoonColor} />}
      {cyMoonBigUp && (
        <>
          <line x1={cySmallMiddle.x} y1={cySmallMiddle.y} x2={cyMoonOut.x} y2={cyMoonOut.y} stroke={cyMoonColor} strokeOpacity="0.8" />
          <circle cx={cyMoonOut.x} cy={cyMoonOut.y} r="8" fill={cyMoonColor} stroke="#94a3b8" strokeWidth="1.5" />
        </>
      )}
      {cySunUp && <circle cx={cySunOut.x} cy={cySunOut.y} r="16" fill={cySunColor} stroke="#f59e0b" strokeWidth="3" />}
    </svg>
  );
}

// ---- Small picture: the moon's circle, 5 tilted from the flat circle ----
// Seen from low on the side (12 up), so the small tilt shows.
// Front half bright, back half faded. Earth in the middle.
const cyTiltLook = cyRad(12);

// "+3°", "-4°" or "0°"
function cyTiltText(cyOff) {
  const cyWhole = Math.round(cyOff);
  return `${cyWhole > 0 ? '+' : ''}${cyWhole}°`;
}

function CyTiltView({ cySky }) {
  const cyW = 260;
  const cyH = 120;
  const cyMidX = cyW / 2;
  const cyMidY = 66;
  const cyR = 104; // leaves room for W and E at the sides
  const cyRound = (v) => Math.round(v * 100) / 100;

  // Turns with the big Toronto map: each place on the circle points the same way
  // as it does on the Toronto map right now. Seen from the south: W left, E right.
  // Up and down in this picture is only the 5 tilt.
  const cyMapAngle = (cyPlace) => {
    const cyB = cyWhere(cyPlace, 0, cySky, cyTorontoLat);
    return Math.atan2(cyB.north, cyB.east);
  };

  // [x, y, z] -> spot in this small picture. South half = the front.
  const cyToSmall = ([x, y, z]) => {
    const cyLen = Math.hypot(x, y);
    const cyA = cyMapAngle(cyDeg(Math.atan2(y, x)));
    const cyEast = cyLen * Math.cos(cyA);
    const cyNorth = cyLen * Math.sin(cyA);
    return {
      x: cyRound(cyMidX + cyR * cyEast),
      y: cyRound(cyMidY - cyR * (cyNorth * Math.sin(cyTiltLook) + z * Math.cos(cyTiltLook))),
      cyFront: cyNorth < 0,
    };
  };

  const cyParts = (cyPointAt) => {
    const cyList = [];
    for (let a = 0; a <= 360; a += 3) {
      const p = cyToSmall(cyPointAt(a));
      cyList.push({ cyOver: p.cyFront, cyPt: `${p.x},${p.y}` });
    }
    return cyPiecesFromPoints(cyList);
  };

  const cyFlat = cyParts((a) => [Math.cos(cyRad(a)), Math.sin(cyRad(a)), 0]);
  const cyTilted = cyParts((u) => cyOnMoonCircle(cySky, u));

  const cyL = cyRad(cySky.cyMoonPlace);
  const cyB = cyRad(cySky.cyMoonOff);
  const cyMoon = cyToSmall([Math.cos(cyB) * Math.cos(cyL), Math.cos(cyB) * Math.sin(cyL), Math.sin(cyB)]);
  const cyS = cyRad(cySky.cySunPlace);
  const cySun = cyToSmall([Math.cos(cyS), Math.sin(cyS), 0]);
  const cyHeadTail = [
    { cyName: 'ראש', ...cyToSmall(cyOnMoonCircle(cySky, 0)) },
    { cyName: 'זנב', ...cyToSmall(cyOnMoonCircle(cySky, 180)) },
  ];
  // Number marks on the flat circle
  const cySmallMarks = cyMarks.map((m) => ({ m, ...cyToSmall([Math.cos(cyRad(m)), Math.sin(cyRad(m)), 0]) }));
  const cyApart = cyNorm(cySky.cyMoonPlace - cySky.cySunPlace); // how far the moon is past the sun

  return (
    // Phone: sits under the maps. Wide screen: fixed at the bottom right.
    <div className="w-full max-w-sm mt-3 lg:mt-0 lg:fixed lg:bottom-4 lg:right-4 lg:z-10 lg:w-80 bg-slate-800/95 border border-slate-600 rounded-xl px-3 py-2 shadow-lg">
      {/* Places, one line under the other */}
      <div className="text-sm leading-6">
        <p><span className="text-yellow-300 font-semibold">Sun:</span> {Math.round(cySky.cySunPlace)}°</p>
        <p><span className="text-slate-200 font-semibold">Moon:</span> {Math.round(cySky.cyMoonPlace)}°</p>
        {/* How far the moon is off the flat circle: + above, - below, whole degrees */}
        <p><span className="text-slate-200 font-semibold">Moon tilt:</span> {cyTiltText(cySky.cyMoonOff)}</p>
        <p><span className="text-sky-300 font-semibold">Moon past the sun:</span> {Math.round(cyApart)}°</p>
      </div>
      <svg viewBox={`0 0 ${cyW} ${cyH}`} className="w-full">
        {/* Back half: faded */}
        {cyFlat.filter((p) => !p.cyOver).map((p, i) => (
          <polyline key={`fb${i}`} points={p.cyPoints} fill="none" stroke={cyCircleColor} strokeOpacity="0.35" strokeWidth="1.5" />
        ))}
        {cyTilted.filter((p) => !p.cyOver).map((p, i) => (
          <polyline key={`tb${i}`} points={p.cyPoints} fill="none" stroke={cyMoonColor} strokeOpacity="0.35" strokeDasharray="3 4" strokeWidth="1.5" />
        ))}

        {/* Earth in the middle */}
        <circle cx={cyMidX} cy={cyMidY} r="6" fill="#22c55e" />

        {/* Front half: bright */}
        {cyFlat.filter((p) => p.cyOver).map((p, i) => (
          <polyline key={`ff${i}`} points={p.cyPoints} fill="none" stroke={cyCircleColor} strokeWidth="1.5" />
        ))}
        {cyTilted.filter((p) => p.cyOver).map((p, i) => (
          <polyline key={`tf${i}`} points={p.cyPoints} fill="none" stroke={cyMoonColor} strokeDasharray="3 4" strokeWidth="1.5" />
        ))}

        {/* W and E, like the big map */}
        <text x="6" y={cyMidY + 4} fill="#e2e8f0" fontSize="11" fontWeight="bold">W</text>
        <text x={cyW - 6} y={cyMidY + 4} fill="#e2e8f0" fontSize="11" fontWeight="bold" textAnchor="end">E</text>

        {/* 0, 90, 180, 270 on the flat circle */}
        {cySmallMarks.map((s) => (
          <text key={`sm${s.m}`} x={s.x} y={s.y - 5} fill={cyCircleColor} fillOpacity={s.cyFront ? 1 : 0.5}
            fontSize="9" textAnchor="middle">{s.m}</text>
        ))}

        {/* ראש and זנב: where the two circles cross */}
        {cyHeadTail.map((h) => (
          <g key={h.cyName} opacity={h.cyFront ? 1 : 0.5}>
            <circle cx={h.x} cy={h.y} r="2.5" fill="#f0abfc" />
            <text x={h.x} y={h.y + 13} fill="#f0abfc" fontSize="11" textAnchor="middle">{h.cyName}</text>
          </g>
        ))}

        <circle cx={cySun.x} cy={cySun.y} r="6" fill={cySunColor} opacity={cySun.cyFront ? 1 : 0.6} />
        <circle cx={cyMoon.x} cy={cyMoon.y} r="5" fill={cyMoonColor} stroke="#94a3b8" opacity={cyMoon.cyFront ? 1 : 0.6} />
      </svg>
    </div>
  );
}

// ---- Small drawing: the sun in the middle ----
// Seen from above. The Earth goes around the sun, the moon goes around the Earth.
// 0 is on the right, 90 at the top. Not to size: the moon's circle is drawn much bigger.
function CySunCenterView({ cySky }) {
  const cySize2 = 200;
  const cyMid = cySize2 / 2;
  const cyEarthR = 68;
  const cyMoonR = 20;
  const cyRound = (v) => Math.round(v * 100) / 100;
  const cySpot = (cyCx, cyCy, cyR, cyPlace) => ({
    x: cyRound(cyCx + cyR * Math.cos(cyRad(cyPlace))),
    y: cyRound(cyCy - cyR * Math.sin(cyRad(cyPlace))),
  });

  // The Earth is on the other side of the sun from where we see the sun
  const cyEarth = cySpot(cyMid, cyMid, cyEarthR, cySky.cySunPlace + 180);
  const cyMoon = cySpot(cyEarth.x, cyEarth.y, cyMoonR, cySky.cyMoonPlace);

  return (
    <div className="w-full max-w-sm mt-3 lg:mt-0 lg:fixed lg:left-4 lg:bottom-24 lg:z-10 lg:w-56 bg-slate-800/95 border border-slate-600 rounded-xl p-2 shadow-lg">
      <svg viewBox={`0 0 ${cySize2} ${cySize2}`} className="w-full">
        {/* Earth's circle around the sun, with 0, 90, 180, 270 */}
        <circle cx={cyMid} cy={cyMid} r={cyEarthR} fill="none" stroke={cyCircleColor} strokeOpacity="0.6" strokeDasharray="3 5" />
        {cyMarks.map((m) => {
          const p = cySpot(cyMid, cyMid, cyEarthR + 14, m);
          return (
            <text key={`sc${m}`} x={p.x} y={p.y} fill={cyCircleColor} fontSize="9" textAnchor="middle" dominantBaseline="middle">{m}</text>
          );
        })}

        {/* Sun in the middle */}
        <circle cx={cyMid} cy={cyMid} r="12" fill={cySunColor} stroke="#f59e0b" strokeWidth="2" />

        {/* Line from the Earth to the sun */}
        <line x1={cyEarth.x} y1={cyEarth.y} x2={cyMid} y2={cyMid} stroke={cySunColor} strokeOpacity="0.3" />

        {/* Moon's circle around the Earth */}
        <circle cx={cyEarth.x} cy={cyEarth.y} r={cyMoonR} fill="none" stroke={cyMoonColor} strokeOpacity="0.5" strokeDasharray="2 3" />

        {/* Earth and moon */}
        <circle cx={cyEarth.x} cy={cyEarth.y} r="6" fill="#22c55e" />
        <circle cx={cyMoon.x} cy={cyMoon.y} r="4" fill={cyMoonColor} stroke="#94a3b8" />
      </svg>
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
  const [cyStep, setCyStep] = useState(1); // in hours: 1 = one hour, 24 = one day, 720 = 30 days

  useEffect(() => {
    setCyTime(cyNowHour());
  }, []);

  const cyMove = (cyDir) => setCyTime((t) => t + cyDir * cyStep * cyHourMs);

  // Keyboard arrows work too. Left = forward, right = back (the way the sky turns in the picture).
  useEffect(() => {
    const cyOnKey = (e) => {
      if (e.key === 'ArrowLeft') setCyTime((t) => t + cyStep * cyHourMs);
      if (e.key === 'ArrowRight') setCyTime((t) => t - cyStep * cyHourMs);
    };
    window.addEventListener('keydown', cyOnKey);
    return () => window.removeEventListener('keydown', cyOnKey);
  }, [cyStep]);

  if (cyTime === null) {
    return <div className="min-h-screen bg-slate-900" />;
  }

  const cySky = cySkyAt(cyTime);

  return (
    // pb-24 on a phone: room so the button bar at the bottom does not cover anything
    <div className="min-h-screen bg-slate-900 text-white px-3 lg:px-4 pt-3 pb-24 lg:pb-3 flex flex-col items-center">
      {/* Date and time */}
      <p className="text-lg font-semibold mb-2">{cyDateText(cyTime)}</p>

      {/* Three maps.
          Wide screen: North Pole (left), Toronto (middle), Equator (right), sized so no scrolling.
          Phone: Toronto on top, then North Pole and Equator side by side under it. */}
      <div className="w-full max-w-6xl grid grid-cols-2 gap-2 lg:flex lg:flex-row lg:items-start lg:justify-center lg:gap-4">
        {/* Sun in the middle. Phone: right under Toronto, above the two small maps.
            Wide screen: it is fixed at the left side, so this wrapper disappears (lg:contents). */}
        <div className="col-span-2 flex justify-center order-2 lg:contents">
          <CySunCenterView cySky={cySky} />
        </div>
        <div className="order-3 lg:order-1 lg:w-56">
          <p className="text-center text-sm font-semibold text-slate-200">North Pole</p>
          <CySkyMap cyLatitude={90} cyPlaceName="North Pole" cySky={cySky} cyShowDirections={false} />
        </div>
        <div className="col-span-2 justify-self-center w-full order-1 lg:order-2" style={{ maxWidth: 'min(32rem, calc(100vh - 120px))' }}>
          <p className="text-center text-sm font-semibold text-slate-200">Toronto</p>
          <CySkyMap cyLatitude={cyTorontoLat} cyPlaceName="Toronto" cySky={cySky} />
        </div>
        <div className="order-4 lg:order-3 lg:w-56">
          <p className="text-center text-sm font-semibold text-slate-200">Equator</p>
          <CySkyMap cyLatitude={0} cyPlaceName="Equator" cySky={cySky} />
        </div>
      </div>

      {/* Small tilt picture with the places: under the maps on a phone, bottom right on a wide screen */}
      <CyTiltView cySky={cySky} />

      {/* Buttons: fixed, so they never move when the words change.
          Phone: one bar across the bottom. Wide screen: bottom left
          (left-16 leaves room for the small Next.js "N" badge that shows on this computer). */}
      <div className="fixed bottom-2 inset-x-2 lg:inset-x-auto lg:bottom-4 lg:left-16 z-10 flex items-center justify-center gap-2 bg-slate-800/95 border border-slate-600 rounded-xl p-2 shadow-lg">
        {/* Left arrow = forward, right arrow = back */}
        <button
          onClick={() => cyMove(1)}
          className="bg-slate-700 hover:bg-slate-600 rounded-lg w-14 py-2 text-2xl"
          aria-label="Forward"
        >
          ←
        </button>
        <button
          onClick={() => cyMove(-1)}
          className="bg-slate-700 hover:bg-slate-600 rounded-lg w-14 py-2 text-2xl"
          aria-label="Back"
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
        </select>
        <button
          onClick={() => setCyTime(cyNowHour())}
          className="bg-slate-900 hover:bg-slate-700 border border-slate-600 rounded-lg px-3 py-2"
        >
          Now
        </button>
      </div>
    </div>
  );
}
