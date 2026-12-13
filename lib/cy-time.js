// The time buttons, shared by the Stars pages.
// The slider moves the hours of one day (12 hours back, 12 forward), so the sky turns as a day.
// The arrows (or the keyboard arrows) move by the step: 1 hour, 1 day, 30 days, 1 year.

import { useState, useEffect } from 'react';
import { cyCities, cyHourMs, cyNowHour, cyDateText } from './cy-sky';

export function useCyTime() {
  // Starts empty, then set to now in the browser (the server does not know your clock)
  const [cyBase, setCyBase] = useState(null);
  const [cyShift, setCyShift] = useState(0); // the slider: minutes before (-) or after (+)
  const [cyStep, setCyStep] = useState(1);
  const [cyCity, setCyCity] = useState('Toronto');

  useEffect(() => {
    setCyBase(cyNowHour());
  }, []);

  useEffect(() => {
    const cyOnKey = (e) => {
      if (e.key === 'ArrowRight') setCyBase((t) => t + cyStep * cyHourMs);
      if (e.key === 'ArrowLeft') setCyBase((t) => t - cyStep * cyHourMs);
    };
    window.addEventListener('keydown', cyOnKey);
    return () => window.removeEventListener('keydown', cyOnKey);
  }, [cyStep]);

  return {
    cyReady: cyBase !== null,
    cyTime: (cyBase ?? 0) + cyShift * 60000,
    cyCity,
    cyShift, setCyShift, cyStep, setCyStep, setCyCity,
    cyMove: (cyDir) => setCyBase((t) => t + cyDir * cyStep * cyHourMs),
    cyNow: () => { setCyBase(cyNowHour()); setCyShift(0); },
  };
}

// The box with the date, the slider and the buttons
export function CyTimePanel({ cyT }) {
  const cyButton = 'bg-slate-700 hover:bg-slate-600 rounded-lg px-4 py-2 text-xl';
  return (
    <div className="w-full bg-slate-800 border border-slate-600 rounded-xl p-3 flex flex-col gap-3">
      <p className="text-center text-lg font-semibold">{cyDateText(cyT.cyTime)}</p>
      <input
        type="range"
        min={-720}
        max={720}
        step={5}
        value={cyT.cyShift}
        onChange={(e) => cyT.setCyShift(Number(e.target.value))}
        className="w-full accent-sky-400"
        aria-label="Time"
      />
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button onClick={() => cyT.cyMove(-1)} className={cyButton} aria-label="Back">←</button>
        <button onClick={() => cyT.cyMove(1)} className={cyButton} aria-label="Forward">→</button>
        <select value={cyT.cyStep} onChange={(e) => cyT.setCyStep(Number(e.target.value))}
          className="bg-slate-900 border border-slate-600 rounded-lg px-2 py-2">
          <option value={1}>1 hour</option>
          <option value={24}>1 day</option>
          <option value={720}>30 days</option>
          <option value={8760}>1 year</option>
        </select>
        <button onClick={cyT.cyNow}
          className="bg-slate-900 hover:bg-slate-700 border border-slate-600 rounded-lg px-3 py-2">Now</button>
        <select value={cyT.cyCity} onChange={(e) => cyT.setCyCity(e.target.value)}
          className="bg-slate-900 border border-slate-600 rounded-lg px-2 py-2" aria-label="City">
          {Object.keys(cyCities).map((cyName) => <option key={cyName} value={cyName}>{cyName}</option>)}
        </select>
      </div>
      <p className="text-center text-xs text-slate-400">Slider = the hours of one day. Arrows = one step.</p>
    </div>
  );
}
