// Voice waves: talk, and see your sound.
// Top (calm): your wave. The page finds your base (how many repeats a second) and shows 3 repeats.
//   Each new picture is lined up with the last one, so the wave stays in place and only its shape changes.
//   Each new picture is also mixed into the last ones (90% old, 10% new), so a shaky voice looks calm.
//   The dotted lines are one repeat of your base. The base number changes once a second.
// Bottom (fast): the red chart, up to 5000 so hiss like "s" shows too. A new thin column every moment,
//   so short letters like "m" and "n" show up as their own piece. The columns slide to the left.
//   Low waves at the bottom, high at the top. Dark = a big wave.
//   High waves are naturally quieter, so they get lifted a little, more the higher they are.
//   Voice is orange, with clean lines. Hiss (no repeat, like "s") is purple.
// Middle (moving): a row of little wave pictures that slides with the chart.
//   Every half second: one repeat of your lined-up wave, averaged over that half second.
//   The high wiggles are made louder, so the quiet high lines show in the shape too.
//   So you see the shape change over time (the start of "mmma" vs the "a"). Same colors as the chart.
//   Slider "Quiet lines" (20 to 90): how many steps (dB) quieter than the strongest line still show.
//     Left = clean, only strong lines. Right = more detail, but room noise can come in.
// The sound stays in this browser. Nothing is sent anywhere.

import { useEffect, useRef, useState } from 'react';

const cyRepeats = 3; // the top drawing shows 3 repeats of the base
const cyTopHz = 5000; // the top of the red chart
const cyMix = 0.1; // how much of each new picture goes into the top wave (smaller = calmer)
const cyChartW = 720;
const cyChartH = 280;
const cyColW = 3; // how wide each chart column is
const cyStripH = 90; // the row of moving wave pictures above the chart
const cyFilmW = 90; // each little wave picture is this wide (about half a second of sliding)
const cyFilmN = 180; // points in each little wave picture (2 per dot, so fast wiggles fit)
const cyBoost = 0.9; // how the high wiggles are made louder (closer to 1 = stronger boost)
const cyBg = '#0f172a';
const cyLabels = [5000, 4000, 3000, 2000, 1000, 0];

export default function CyVoice() {
  const cyWaveRef = useRef(null);
  const cyChartRef = useRef(null);
  const cyStripRef = useRef(null);
  const cyAudio = useRef({}); // the sound parts that are running now
  const cyQuietRef = useRef(70); // the slider, read while drawing
  const [cyQuiet, setCyQuiet] = useState(70); // how many steps (dB) quieter than the strongest line still show
  const [cyOnNow, setCyOnNow] = useState(false);
  const [cyError, setCyError] = useState('');

  // Stop everything: the drawing and the microphone.
  function cyStop() {
    const a = cyAudio.current;
    if (a.cyFrame) cancelAnimationFrame(a.cyFrame);
    if (a.cyStream) a.cyStream.getTracks().forEach((t) => t.stop());
    if (a.cyCtx) a.cyCtx.close();
    cyAudio.current = {};
    setCyOnNow(false);
  }

  useEffect(() => {
    // paint the chart and the moving strip dark once (skip any that is not on the page yet)
    [cyChartRef.current, cyStripRef.current].forEach((cyCanvas) => {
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
    const wc = cyWave.getContext('2d');
    const cc = cyChart.getContext('2d');
    const cyStrip = cyStripRef.current;
    const sc = cyStrip.getContext('2d');
    let cyLastShape = null; // one repeat of the newest lined-up wave
    let cyFilmSum = new Float32Array(cyFilmN); // adds up the repeats for the next little picture
    let cyFilmCount = 0;
    let cyFilmPx = 0; // how far the row slid since the last little picture
    let cyFilmBig = 0.02; // how tall the little pictures are, changes slowly

    let cyPeriod = Math.round(cyRate / 120); // one repeat, counted in numbers
    let cyPrev = null; // the calm wave we drew last time. New pictures line up with it and mix into it.
    let cyBig = 0.05; // how tall the drawing is, changes slowly
    let cyHasBase = false;
    let cyVoice = 1; // near 1 = voice, near 0 = hiss
    let cyShownBase = null; // the base number we show, changed once a second
    let cyBaseSum = 0;
    let cyBaseCount = 0;
    let cyLastBase = performance.now();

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

    // ---- Top: the calm wave ----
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
      cyLastShape = cyNew.subarray(0, cyPeriod); // one repeat, for the moving wave pictures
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

    // ---- Bottom: the fast chart. Slide left, add one new column on the right ----
    function cyDrawColumn() {
      cyAnalyser.getByteFrequencyData(cyFreq);
      cyVoice = 0.7 * cyVoice + 0.3 * (cyHasBase ? 1 : 0); // voice or hiss, decided quickly
      const cyIsVoice = cyVoice > 0.5;
      const cyColor = cyIsVoice ? '251, 146, 60' : '167, 139, 250'; // bright orange = voice, bright purple = hiss

      cc.drawImage(cyChart, -cyColW, 0);
      cc.fillStyle = cyBg;
      cc.fillRect(cyChartW - cyColW, 0, cyColW, cyChartH);

      // The moving wave pictures: they slide with the chart.
      sc.drawImage(cyStrip, -cyColW, 0);
      sc.fillStyle = cyBg;
      sc.fillRect(cyChartW - cyColW, 0, cyColW, cyStripH);
      cyFilmPx += cyColW;
      // add this moment's one repeat (squeezed to 180 points) to the sum
      if (cyLastShape && cyLastShape.length) {
        const n = cyLastShape.length;
        for (let i = 0; i < cyFilmN; i++) cyFilmSum[i] += cyLastShape[Math.floor((i * n) / cyFilmN)];
        cyFilmCount++;
      }
      // Every half second: draw the average as one little wave picture on the right
      if (cyFilmPx >= cyFilmW) {
        const x0 = cyChartW - cyFilmPx;
        const cyMid = cyStripH / 2;
        sc.fillStyle = cyBg;
        sc.fillRect(x0, 0, cyFilmPx, cyStripH);
        sc.strokeStyle = '#334155'; // a thin line between the pictures
        sc.lineWidth = 1;
        sc.beginPath();
        sc.moveTo(x0 + 0.5, 6);
        sc.lineTo(x0 + 0.5, cyStripH - 6);
        sc.stroke();
        if (cyFilmCount) {
          let cyAvgShape = new Float32Array(cyFilmN);
          for (let i = 0; i < cyFilmN; i++) cyAvgShape[i] = cyFilmSum[i] / cyFilmCount;
          // Make the high wiggles louder, once: each point minus 90% of the point before it.
          // Slow parts mostly cancel, fast wiggles stay. (It is one repeat, so the first point looks back to the last.)
          // (Twice was too strong: everything stacked into one sharp spike.)
          for (let k = 0; k < 1; k++) {
            const cyBoosted = new Float32Array(cyFilmN);
            for (let i = 0; i < cyFilmN; i++) cyBoosted[i] = cyAvgShape[i] - cyBoost * cyAvgShape[(i - 1 + cyFilmN) % cyFilmN];
            cyAvgShape = cyBoosted;
          }
          let cyPeak = 0;
          for (let i = 0; i < cyFilmN; i++) cyPeak = Math.max(cyPeak, Math.abs(cyAvgShape[i]));
          cyFilmBig = Math.max(cyPeak, cyFilmBig * 0.85); // grows fast, shrinks a bit slower, so loud and quiet still look different
          sc.strokeStyle = `rgb(${cyColor})`;
          sc.lineWidth = 1.5;
          sc.beginPath();
          for (let i = 0; i < cyFilmN; i++) {
            const x = x0 + 4 + (i / (cyFilmN - 1)) * (cyFilmPx - 8);
            const y = cyMid - (cyAvgShape[i] / cyFilmBig) * cyMid * 0.85;
            if (i) sc.lineTo(x, y);
            else sc.moveTo(x, y);
          }
          sc.stroke();
        }
        cyFilmSum = new Float32Array(cyFilmN);
        cyFilmCount = 0;
        cyFilmPx = 0;
      }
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
        // (only where there is a real wave, so empty space stays dark)
        if (cyHz > 220) v += 0.07 * Math.log2(cyHz / 220) * Math.min(1, v / 0.45);
        cyVals[y] = v;
      }
      // Each column gets its own brightness: its strongest line is full bright,
      // and lines up to the slider's number of steps (dB) quieter still show. So a quiet hum still shows its high lines.
      // Only when there is a real voice in the column. Otherwise room noise would show as fog.
      let cyColMax = 0;
      for (let y = 0; y < cyChartH; y++) cyColMax = Math.max(cyColMax, cyVals[y]);
      const cyRange = cyQuietRef.current / 90; // the slider (the sorter's 0 to 1 = 90 dB)
      const cyLoud = cyIsVoice && cyColMax > 0.6; // a real voice, not just room noise
      const cyFloor = cyLoud ? Math.max(0.02, cyColMax - cyRange) : 0.45; // otherwise: only strong sounds show
      const cySpan = cyLoud ? cyColMax - cyFloor : 0.43;
      for (let y = 0; y < cyChartH; y++) {
        // the 0.7 power lifts the soft lines, so they are easier to read
        let cyDark = Math.pow(Math.min(1, Math.max(0, (cyVals[y] - cyFloor) / cySpan)), 0.7);
        // voice: keep the tops of the lines strong, make the space between them almost dark, so each line stands alone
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
      <h1 className="text-2xl mb-3">Voice waves</h1>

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
        {cyError || (cyOnNow ? 'Listening. Talk!' : 'Press Start and allow the microphone.')}
      </p>

      <div className="w-full max-w-3xl">
        <p className="text-sm text-slate-300 mb-1">Your wave, calm (dotted lines = one repeat of your base)</p>
        <canvas ref={cyWaveRef} width={720} height={150} className="w-full rounded-lg border border-slate-700" />

        <p className="text-sm text-slate-300 mt-4 mb-1">
          Your wave, moving (each little picture = one repeat, averaged over half a second, high wiggles made louder)
        </p>
        <div className="flex gap-2">
          <div className="w-10 shrink-0" />
          <canvas ref={cyStripRef} width={cyChartW} height={cyStripH} className="flex-1 min-w-0 rounded-lg border border-slate-700" />
        </div>

        <p className="text-sm text-slate-300 mt-4 mb-1">The red chart, fast (dark = big wave, newest on the right)</p>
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
          <div className="flex flex-col justify-between text-xs text-slate-400 text-right w-10">
            {cyLabels.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </div>
          <canvas ref={cyChartRef} width={cyChartW} height={cyChartH} className="flex-1 min-w-0 rounded-lg border border-slate-700" />
        </div>
        <p className="text-xs text-slate-400 mt-1 text-right">time →</p>
      </div>
    </div>
  );
}
