// Sky math for the Stars page. A copy of the math in pages/cy-sun-moon-sky.js
// (that page stays as it is). Sun, moon, planets, and where a spot in the sky is for a city.

export const cyTilt = 23.44; // tilt of the Earth
export const cyCities = {
  Toronto: { cyLat: 43.65, cyLon: -79.38 },
  'New York': { cyLat: 40.71, cyLon: -74.01 },
};
export const cyHourMs = 60 * 60 * 1000;

export const cySunColor = '#facc15';
export const cyMoonColor = '#e2e8f0';
export const cyEquatorColor = '#c4b5fd';

export const cyRad = (d) => (d * Math.PI) / 180;
export const cyDeg = (r) => (r * 180) / Math.PI;
export const cyNorm = (d) => ((d % 360) + 360) % 360;
export const cyAllAround = (cyStep) => Array.from({ length: 360 / cyStep + 1 }, (_, i) => i * cyStep);

// Real sky at a moment: sun place, moon place, and how much the sky has turned for the city
export function cySkyAt(cyMs, cyCityName = 'Toronto') {
  const cyCity = cyCities[cyCityName];
  const n = cyMs / 86400000 + 2440587.5 - 2451545; // days from the year 2000
  const cyL = 280.46 + 0.9856474 * n;
  const cyG = cyRad(357.528 + 0.9856003 * n);
  const cySunPlace = cyNorm(cyL + 1.915 * Math.sin(cyG) + 0.02 * Math.sin(2 * cyG));
  const cyMoonMean = 218.316 + 13.176396 * n;
  const cyMoonAnomaly = cyRad(134.963 + 13.064993 * n);
  const cyMoonNode = cyRad(93.272 + 13.22935 * n);
  return {
    cyCityName,
    cyLat: cyCity.cyLat,
    cyDays: n,
    cySunPlace,
    cyMoonPlace: cyNorm(cyMoonMean + 6.289 * Math.sin(cyMoonAnomaly)),
    cyMoonOff: 5.128 * Math.sin(cyMoonNode),
    cyTurn: cyNorm(280.46061837 + 360.98564736629 * n + cyCity.cyLon),
  };
}

// Planets: the developer's numbers (stars / planets.xlsx), counted from the start of 1990
const cyPlanets = [
  { cyName: 'Mercury', cyColor: '#a8a29e', ap: 343.451, d: 4.092336, s: 23.439, s2: 3.03, e: 0.206, a: 0.387, x: 77.3, m: 48.213, y: 7.005 },
  { cyName: 'Venus', cyColor: '#fef3c7', ap: 317.026, d: 1.602129, s: 0.777, s2: 0.003, e: 0.007, a: 0.723, x: 131.43, m: 76.59, y: 3.395 },
  { cyName: 'Mars', cyColor: '#f87171', ap: 264.865, d: 0.524021, s: 10.696, s2: 0.63, e: 0.093, a: 1.524, x: 335.875, m: 49.48, y: 1.85 },
  { cyName: 'Jupiter', cyColor: '#fdba74', ap: 76.467, d: 0.083085, s: 5.609, s2: 0.17, e: 0.048, a: 5.203, x: 14.171, m: 100.353, y: 1.304 },
  { cyName: 'Saturn', cyColor: '#fde68a', ap: 194.829, d: 0.033444, s: 6.375, s2: 0.22, e: 0.056, a: 9.555, x: 92.861, m: 113.576, y: 2.489 },
];

// Where each planet is, seen from the Earth: place on the sun's path (0-360) and how far off it
export function cyPlanetsAt(cySky) {
  const cyD = cySky.cyDays + 3653.5;
  const cyEarth = cyRad(cySky.cySunPlace + 180);
  return cyPlanets.map((p) => {
    const cyM = p.ap + p.d * cyD;
    const cyL = cyRad(p.x + cyM + p.s * Math.sin(cyRad(cyM)) + p.s2 * Math.sin(cyRad(2 * cyM)));
    const cyR = (p.a * (1 - p.e * p.e)) / (1 + p.e * Math.cos(cyL - cyRad(p.x)));
    const cyUp = cyRad(p.m);
    const cyI = cyRad(p.y);
    const cyOff = Math.asin(Math.sin(cyL - cyUp) * Math.sin(cyI));
    const cyFlatL = cyUp + Math.atan2(Math.sin(cyL - cyUp) * Math.cos(cyI), Math.cos(cyL - cyUp));
    const cyFlatR = cyR * Math.cos(cyOff);
    const x = cyFlatR * Math.cos(cyFlatL) - Math.cos(cyEarth);
    const y = cyFlatR * Math.sin(cyFlatL) - Math.sin(cyEarth);
    const z = cyR * Math.sin(cyOff);
    // cyFar = how far from the Earth (the sun = 1)
    return { ...p, cyPlace: cyNorm(cyDeg(Math.atan2(y, x))), cyOff: cyDeg(Math.atan2(z, Math.hypot(x, y))), cyFar: Math.hypot(x, y, z) };
  });
}

// A spot on the sun's path (place, how far off) -> how far north/south (cyNs), and how far around (cyAround)
export function cySkySpot(cyPlace, cyOff = 0) {
  const cyL = cyRad(cyPlace);
  const cyB = cyRad(cyOff);
  const cyE = cyRad(cyTilt);
  return {
    cyNs: Math.asin(Math.sin(cyB) * Math.cos(cyE) + Math.cos(cyB) * Math.sin(cyE) * Math.sin(cyL)),
    cyAround: Math.atan2(Math.sin(cyL) * Math.cos(cyE) - Math.tan(cyB) * Math.sin(cyE), Math.cos(cyL)),
  };
}

// Where a spot is for someone at this latitude: east part, north part, up part
export function cyWhereFromNsTurn(cyNs, cyTurn, cyLatitude) {
  const cyLat = cyRad(cyLatitude);
  return {
    east: -Math.cos(cyNs) * Math.sin(cyTurn),
    north: Math.cos(cyLat) * Math.sin(cyNs) - Math.sin(cyLat) * Math.cos(cyNs) * Math.cos(cyTurn),
    up: Math.sin(cyLat) * Math.sin(cyNs) + Math.cos(cyLat) * Math.cos(cyNs) * Math.cos(cyTurn),
  };
}

// A spot on the sun's path -> east, north, up
export function cyWhere(cyPlace, cyOff, cySky) {
  const cyS = cySkySpot(cyPlace, cyOff);
  return cyWhereFromNsTurn(cyS.cyNs, cyRad(cySky.cyTurn) - cyS.cyAround, cySky.cyLat);
}

// A star (place around the sky, how far north or south, in degrees) -> east, north, up
export function cyStarWhere(cyAround, cyNs, cySky) {
  return cyWhereFromNsTurn(cyRad(cyNs), cyRad(cySky.cyTurn - cyAround), cySky.cyLat);
}

export function cyDateText(cyMs) {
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

// Now, rounded down to the whole hour
export function cyNowHour() {
  return Math.floor(Date.now() / cyHourMs) * cyHourMs;
}

// The 12 mazalos, one for each 30 on the sun's path, starting at 0
export const cyMazalos = ['טלה', 'שור', 'תאומים', 'סרטן', 'אריה', 'בתולה', 'מאזנים', 'עקרב', 'קשת', 'גדי', 'דלי', 'דגים'];

// Names for some bright stars: name, place around the sky, how far north (+) or south (-)
export const cyStarNames = [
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
