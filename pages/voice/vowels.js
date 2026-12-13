// Vowels: talk, and see your sound.
// Bottom (calm): your wave. The page finds your base (how many repeats a second) and shows 3 repeats.
//   Each new picture is lined up with the last one and mixed in (90% old, 10% new), so it stays calm.
//   The dotted lines are one repeat of your base. The base number changes once a second.
// Top left (fast): the red chart, up to 5000. A new thin column every moment, sliding left.
//   Low waves at the bottom, high at the top. Dark = a big wave. Voice is orange, hiss is purple.
//   Slider "Quiet lines" (20 to 90): how many steps (dB) quieter than the strongest line still show.
// Top right: the hill. The same heights as the chart (0 to 5000), one point every 100.
//   Further right = a bigger wave. It follows your voice, a little calm, and stays when you stop talking.
//   So you can hold a vowel ("aaaa"), stop, and read its hills.
// The sound stays in this browser. Nothing is sent anywhere.

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

const cyRepeats = 3; // the wave drawing shows 3 repeats of the base
const cyTopHz = 5000; // the top of the red chart
const cyMix = 0.1; // how much of each new picture goes into the top wave (smaller = calmer)
const cyChartW = 720;
const cyChartH = 280;
const cyColW = 3; // how wide each chart column is
const cyHillW = 160; // how wide the hill drawing is
const cyHillStep = 100; // one hill point every 100
const cyHillN = cyTopHz / cyHillStep; // 50 points
const cyHillMix = 0.2; // how much of each new moment goes into the hill (smaller = calmer)
const cyHillRange = 45; // the hill shows lines down to 45 steps (dB) quieter than the biggest, so the hills stand out
const cyBg = '#0f172a';
const cyLabels = [5000, 4000, 3000, 2000, 1000, 0];

export default function CyVowels() {
  const cyWaveRef = useRef(null);
  const cyChartRef = useRef(null);
  const cyHillRef = useRef(null);
  const cyAudio = useRef({}); // the sound parts that are running now
  const cyQuietRef = useRef(30); // the slider, read while drawing
  const [cyQuiet, setCyQuiet] = useState(30);
  const [cyOnNow, setCyOnNow] = useState(false);
  const [cyError, setCyError] = useState('');

  // Stop everything: the drawing and the microphone. The pictures stay as they are.
  function cyStop() {
    const a = cyAudio.current;
    if (a.cyFrame) cancelAnimationFrame(a.cyFrame);
    if (a.cyStream) a.cyStream.getTracks().forEach((t) => t.stop());
    if (a.cyCtx) a.cyCtx.close();
    cyAudio.current = {};
    setCyOnNow(false);
  }

  useEffect(() => {
    // paint the chart and the hill dark once
    [cyChartRef.current, cyHillRef.current].forEach((cyCanvas) => {
      if (!cyCanvas) return;
      const ctx2 = cyCanvas.getContext('2d');
      ctx2.fillStyle = cyBg;
      ctx2.fillRect(0, 0, cyCanvas.width, cyCanvas.height);
    });
    return cyStop; // stop when leaving the page
  }, []);

  async function cyStart() {
    setCyError('');
    try {
      const cyStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      cyStop();
      const cyCtx = new AudioContext();
      const cyAnalyser = cyCtx.createAnalyser(); // the browser's wave sorter (FFT)
      cyAnalyser.fftSize = 4096;
      cyAnalyser.smoothingTimeConstant = 0.3; // small = fast chart
      cyAnalyser.minDecibels = -110; // hear very quiet lines too (the sorter's 0 to 1 = 90 dB)
      cyAnalyser.maxDecibels = -20;
      cyCtx.createMediaStreamSource(cyStream).connect(cyAnalyser);
      const a = { cyCtx, cyAnalyser, cyStream };
      cyAudio.current = a;
      setCyOnNow(true);
      cyDraw(a);
    } catch (e) {
      setCyError('The microphone did not start: ' + e.message);
    }
  }

  function cyDraw(a) {
    const { cyCtx, cyAnalyser } = a;
    const cyRate = cyCtx.sampleRate;
    const cyTime = new Float32Array(cyAnalyser.fftSize);
    const cyFreq = new Uint8Array(cyAnalyser.frequencyBinCount);
    const cyBinHz = cyRate / cyAnalyser.fftSize; // how many hz each box of the sorter holds
    const cyMinLag = Math.round(cyRate / 400); // highest base we look for: 400
    const cyMaxLag = Math.round(cyRate / 70); // lowest base we look for: 70
    const cyWave = cyWaveRef.current;
    const cyChart = cyChartRef.current;
    const cyHill = cyHillRef.current;
    const wc = cyWave.getContext('2d');
    const cc = cyChart.getContext('2d');
    const hc = cyHill.getContext('2d');

    let cyPeriod = Math.round(cyRate / 120); // one repeat, counted in numbers
    let cyPrev = null; // the calm wave we drew last time
    let cyBig = 0.05; // how tall the drawing is, changes slowly
    let cyHasBase = false;
    let cyVoice = 1; // near 1 = voice, near 0 = hiss
    let cyShownBase = null; // the base number we show, changed once a second
    let cyBaseSum = 0;
    let cyBaseCount = 0;
    let cyLastBase = performance.now();
    const cyHillNow = new Float32Array(cyHillN); // the hill: 0 to 1 for each 100

    // Find the base: shift the wave by each length, and see how well it matches itself.
    // The shortest shift that matches well = one repeat.
    function cyFindPeriod() {
      const N = 1024;
      let e0 = 0;
      for (let i = 0; i < N; i++) e0 += cyTime[i] * cyTime[i];
      if (e0 / N < 1e-5) return null; // too quiet
      const r = new Float32Array(cyMaxLag + 2);
      let cyBest = 0;
      for (let lag = cyMinLag; lag <= cyMaxLag + 1; lag++) {
        let s = 0;
        for (let i = 0; i < N; i++) s += cyTime[i] * cyTime[i + lag];
        r[lag] = s / e0;
        if (r[lag] > cyBest) cyBest = r[lag];
      }
      if (cyBest < 0.5) return null; // no clear repeat (like a hiss)
      for (let lag = cyMinLag + 1; lag <= cyMaxLag; lag++) {
        if (r[lag] > 0.85 * cyBest && r[lag] >= r[lag - 1] && r[lag] >= r[lag + 1]) return lag;
      }
      return null;
    }

    // ---- Bottom: the calm wave ----
    function cyDrawWave() {
      cyAnalyser.getFloatTimeDomainData(cyTime);
      const p = cyFindPeriod();
      cyHasBase = !!p;
      if (p) cyPeriod = Math.abs(p - cyPeriod) > cyPeriod * 0.2 ? p : Math.round(0.9 * cyPeriod + 0.1 * p);
      const cyShow = cyRepeats * cyPeriod;

      // Line up with the last picture: try every start inside one repeat, keep the best match
      let cyStart = 0;
      if (cyPrev) {
        const L = Math.min(cyPrev.length, cyShow);
        let cyScore = -Infinity;
        for (let s = 0; s < cyPeriod; s++) {
          let sc = 0;
          for (let j = 0; j < L; j += 4) sc += cyPrev[j] * cyTime[s + j];
          if (sc > cyScore) {
            cyScore = sc;
            cyStart = s;
          }
        }
      } else {
        for (let i = 1; i < cyPeriod; i++) {
          if (cyTime[i - 1] < 0 && cyTime[i] >= 0) {
            cyStart = i;
            break;
          }
        }
      }

      // Mix the new picture into the last one. This calms the wobble.
      const cyNew = cyTime.slice(cyStart, cyStart + cyShow);
      if (!cyPrev) {
        cyPrev = cyNew;
      } else {
        const cyMixed = new Float32Array(cyShow);
        const k = (cyPrev.length - 1) / Math.max(1, cyShow - 1); // stretch the old one if the base changed
        for (let i = 0; i < cyShow; i++) {
          const x = i * k;
          const i0 = Math.floor(x);
          const i1 = Math.min(i0 + 1, cyPrev.length - 1);
          const cyOld = cyPrev[i0] + (cyPrev[i1] - cyPrev[i0]) * (x - i0);
          cyMixed[i] = (1 - cyMix) * cyOld + cyMix * cyNew[i];
        }
        cyPrev = cyMixed;
      }

      // Once a second: the new base number (if there was enough voice)
      if (cyHasBase) {
        cyBaseSum += cyRate / cyPeriod;
        cyBaseCount++;
      }
      const cyNowMs = performance.now();
      if (cyNowMs - cyLastBase >= 1000) {
        if (cyBaseCount > 10) cyShownBase = Math.round(cyBaseSum / cyBaseCount);
        cyBaseSum = 0;
        cyBaseCount = 0;
        cyLastBase = cyNowMs;
      }

      const W = cyWave.width;
      const H = cyWave.height;
      wc.fillStyle = cyBg;
      wc.fillRect(0, 0, W, H);
      wc.strokeStyle = '#64748b';
      wc.lineWidth = 1;
      wc.setLineDash([5, 4]);
      for (let r = 0; r <= cyRepeats; r++) {
        const x = (r * W) / cyRepeats;
        wc.beginPath();
        wc.moveTo(x, 0);
        wc.lineTo(x, H);
        wc.stroke();
      }
      wc.setLineDash([]);
      wc.strokeStyle = '#334155';
      wc.beginPath();
      wc.moveTo(0, H / 2);
      wc.lineTo(W, H / 2);
      wc.stroke();

      let cyMax = 0.02;
      for (let i = 0; i < cyShow; i++) cyMax = Math.max(cyMax, Math.abs(cyPrev[i]));
      cyBig = Math.max(cyMax, cyBig * 0.98); // grow fast, shrink slowly, so it does not jump
      wc.strokeStyle = '#fb923c';
      wc.lineWidth = 2;
      wc.beginPath();
      for (let i = 0; i < cyShow; i++) {
        const x = (i / cyShow) * W;
        const y = H / 2 - (cyPrev[i] / cyBig) * H * 0.42;
        if (i) wc.lineTo(x, y);
        else wc.moveTo(x, y);
      }
      wc.stroke();

      wc.fillStyle = '#cbd5e1';
      wc.font = '15px sans-serif';
      wc.fillText(cyShownBase ? `base: ${cyShownBase}` : 'no repeat (quiet or hiss)', 8, 20);
    }

    // ---- Top left: the fast chart. Slide left, add one new column on the right ----
    // Gives back true when this column is a real voice (so the hill can use it).
    function cyDrawColumn() {
      cyAnalyser.getByteFrequencyData(cyFreq);
      cyVoice = 0.7 * cyVoice + 0.3 * (cyHasBase ? 1 : 0); // voice or hiss, decided quickly
      const cyIsVoice = cyVoice > 0.5;
      const cyColor = cyIsVoice ? '251, 146, 60' : '167, 139, 250'; // orange = voice, purple = hiss

      cc.drawImage(cyChart, -cyColW, 0);
      cc.fillStyle = cyBg;
      cc.fillRect(cyChartW - cyColW, 0, cyColW, cyChartH);

      const cyNear = cyTopHz / cyChartH; // hz in one row of the chart
      const cyVals = new Float32Array(cyChartH);
      for (let y = 0; y < cyChartH; y++) {
        const cyHz = (1 - y / cyChartH) * cyTopHz;
        // take the biggest box near this spot, so each wave shows as a thicker line
        let v = 0;
        for (let b = Math.round((cyHz - cyNear * 1.5) / cyBinHz); b <= Math.round((cyHz + cyNear * 1.5) / cyBinHz); b++) {
          if (b >= 0 && b < cyFreq.length) v = Math.max(v, cyFreq[b] / 255);
        }
        // high waves are naturally quieter, so lift them a little (more the higher they are)
        if (cyHz > 220) v += 0.07 * Math.log2(cyHz / 220) * Math.min(1, v / 0.45);
        cyVals[y] = v;
      }
      // Each column gets its own brightness: its strongest line is full bright,
      // and lines up to the slider's number of steps (dB) quieter still show.
      let cyColMax = 0;
      for (let y = 0; y < cyChartH; y++) cyColMax = Math.max(cyColMax, cyVals[y]);
      const cyRange = cyQuietRef.current / 90; // the slider (the sorter's 0 to 1 = 90 dB)
      const cyLoud = cyIsVoice && cyColMax > 0.6; // a real voice, not just room noise
      const cyFloor = cyLoud ? Math.max(0.02, cyColMax - cyRange) : 0.45; // otherwise: only strong sounds show
      const cySpan = cyLoud ? cyColMax - cyFloor : 0.43;
      for (let y = 0; y < cyChartH; y++) {
        let cyDark = Math.pow(Math.min(1, Math.max(0, (cyVals[y] - cyFloor) / cySpan)), 0.7);
        // voice: keep the tops of the lines strong, make the space between them almost dark
        if (cyIsVoice && cyDark > 0) {
          let cyTopNear = 0;
          for (let d = -2; d <= 2; d++) if (y + d >= 0 && y + d < cyChartH) cyTopNear = Math.max(cyTopNear, cyVals[y + d]);
          if (cyVals[y] < cyTopNear - 0.03) cyDark *= 0.12;
        }
        if (cyDark > 0) {
          cc.fillStyle = `rgba(${cyColor}, ${cyDark.toFixed(2)})`;
          cc.fillRect(cyChartW - cyColW, y, cyColW, 1);
        }
      }

      // ---- The hill: one point every 100, from this same moment ----
      // Only while there is a real voice. When you stop, the last hill stays.
      if (cyLoud) {
        const cyPts = new Float32Array(cyHillN);
        let cyPtsMax = 0;
        for (let i = 0; i < cyHillN; i++) {
          // the biggest box between i*100 and (i+1)*100
          let v = 0;
          const b0 = Math.floor((i * cyHillStep) / cyBinHz);
          const b1 = Math.ceil(((i + 1) * cyHillStep) / cyBinHz);
          for (let b = b0; b <= b1 && b < cyFreq.length; b++) v = Math.max(v, cyFreq[b] / 255);
          const cyHz = (i + 0.5) * cyHillStep;
          if (cyHz > 220) v += 0.07 * Math.log2(cyHz / 220) * Math.min(1, v / 0.45);
          cyPts[i] = v;
          cyPtsMax = Math.max(cyPtsMax, v);
        }
        // biggest = full, 45 steps (dB) quieter = nothing
        const cyHillFloor = Math.max(0.02, cyPtsMax - cyHillRange / 90);
        for (let i = 0; i < cyHillN; i++) {
          const v = Math.min(1, Math.max(0, (cyPts[i] - cyHillFloor) / (cyPtsMax - cyHillFloor)));
          cyHillNow[i] = (1 - cyHillMix) * cyHillNow[i] + cyHillMix * v;
        }
        cyDrawHill();
      }
    }

    // ---- Top right: draw the hill. Same heights as the chart, bigger = further right ----
    function cyDrawHill() {
      const W = cyHill.width;
      const H = cyHill.height;
      hc.fillStyle = cyBg;
      hc.fillRect(0, 0, W, H);
      // thin lines every 1000, the same as the numbers next to the chart
      hc.strokeStyle = '#334155';
      hc.lineWidth = 1;
      for (let f = 1000; f < cyTopHz; f += 1000) {
        const y = Math.round((1 - f / cyTopHz) * H) + 0.5;
        hc.beginPath();
        hc.moveTo(0, y);
        hc.lineTo(W, y);
        hc.stroke();
      }
      const X = (v) => 2 + v * (W - 6);
      const Y = (i) => (1 - ((i + 0.5) * cyHillStep) / cyTopHz) * H;
      // a smooth filled shape: start at the left at the bottom, go up through every point, back down the left
      hc.beginPath();
      hc.moveTo(2, H);
      hc.lineTo(X(cyHillNow[0]), H);
      hc.lineTo(X(cyHillNow[0]), Y(0));
      for (let i = 1; i < cyHillN; i++) {
        const cyMidY = (Y(i - 1) + Y(i)) / 2;
        hc.bezierCurveTo(X(cyHillNow[i - 1]), cyMidY, X(cyHillNow[i]), cyMidY, X(cyHillNow[i]), Y(i));
      }
      hc.lineTo(2, 0);
      hc.closePath();
      hc.fillStyle = 'rgba(251, 146, 60, 0.55)';
      hc.fill();
      hc.strokeStyle = '#fb923c';
      hc.lineWidth = 1.5;
      hc.stroke();
    }

    function cyStep() {
      if (cyAudio.current !== a) return; // stopped
      cyDrawWave();
      cyDrawColumn();
      a.cyFrame = requestAnimationFrame(cyStep);
    }
    cyStep();
  }

  const cyBtn = 'rounded-lg px-4 py-2 border border-slate-600';

  return (
    <div className="min-h-screen bg-slate-900 text-white px-4 py-4 flex flex-col items-center">
      <div className="w-full max-w-4xl flex gap-4 text-sm text-slate-400 mb-2">
        <Link href="/learn" className="hover:text-white">
          ← Home
        </Link>
        <Link href="/voice" className="hover:text-white">
          ← Voice
        </Link>
      </div>
      <h1 className="text-2xl mb-3">Vowels</h1>

      <div className="flex gap-2 justify-center mb-2">
        <button
          onClick={cyStart}
          className={`${cyBtn} ${cyOnNow ? 'bg-orange-600 border-orange-500' : 'bg-slate-800 hover:bg-slate-700'}`}
        >
          Start
        </button>
        <button onClick={cyStop} className={`${cyBtn} bg-slate-800 hover:bg-slate-700`}>
          Stop
        </button>
      </div>
      <p className="text-sm text-slate-400 mb-4">
        {cyError || (cyOnNow ? 'Listening. Hold a vowel, like "aaaa".' : 'Press Start and allow the microphone.')}
      </p>

      <div className="w-full max-w-4xl">
        <div className="flex gap-2 mb-1 text-sm text-slate-300">
          <p className="flex-1">The red chart, fast (dark = big wave, newest on the right)</p>
          <p className="w-28 sm:w-40 shrink-0">The hill (right = big)</p>
        </div>
        <label className="flex items-center gap-3 text-xs text-slate-400 mb-2">
          <span className="shrink-0">Quiet lines: {cyQuiet}</span>
          <span className="shrink-0">clean</span>
          <input
            type="range"
            min={20}
            max={90}
            value={cyQuiet}
            onChange={(e) => {
              const v = Number(e.target.value);
              cyQuietRef.current = v;
              setCyQuiet(v);
            }}
            className="flex-1 accent-orange-500"
          />
          <span className="shrink-0">more detail</span>
        </label>
        <div className="flex gap-2">
          <div className="flex flex-col justify-between text-xs text-slate-400 text-right w-10 shrink-0">
            {cyLabels.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </div>
          <canvas ref={cyChartRef} width={cyChartW} height={cyChartH} className="flex-1 min-w-0 rounded-lg border border-slate-700" />
          {/* the hill box takes the chart's height, so its 0 to 5000 lines up with the chart */}
          <div className="relative w-28 sm:w-40 shrink-0">
            <canvas
              ref={cyHillRef}
              width={cyHillW}
              height={cyChartH}
              className="absolute inset-0 w-full h-full rounded-lg border border-slate-700"
            />
          </div>
        </div>
        <p className="text-xs text-slate-400 mt-1 text-right">time →</p>

        {/* The wave: at the bottom */}
        <p className="text-sm text-slate-300 mt-4 mb-1">Your wave, calm (dotted lines = one repeat of your base)</p>
        <canvas ref={cyWaveRef} width={720} height={150} className="w-full rounded-lg border border-slate-700" />
      </div>
    </div>
  );
}
