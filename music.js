'use strict';
/* ============================================================
   Built-in background music: very soft and slow.
   Soft piano-like broken chords + a gentle melody + warm pad.
   No drums, no sharp sounds. Generated live in the browser (no audio file).
   This tune only plays when assets/music.m4a is missing.
   The real song file (assets/music.m4a) always takes priority.

   WHAT TO EDIT HERE (only if you want to tweak the built-in tune)
     STEP ........ speed. Seconds per beat: bigger = slower (0.46 is about 65 BPM)
     CHORDS ...... the chord for each of the 8 bars
     MELODY ...... the tune: [semitones from C, octave, length in beats]
     volumes ..... the numbers after "piano(" and "pad(" inside playStep()
   Overall loudness is set in script.js (Synth.start -> eng.fadeTo(1.4, ...)).
   ============================================================ */
(function () {
  const STEP = 0.46;                 // seconds per eighth note (about 65 BPM)
  const BAR = 8;                     // steps per bar
  const LOOP_BARS = 8;
  const LOOP = BAR * LOOP_BARS;      // 64 steps, about 29 s

  const note = (semi, oct) => 261.63 * Math.pow(2, (semi + 12 * (oct - 4)) / 12);   // C4 = 261.63 Hz

  // 8-bar loop in C major: C | Am | F | G | C | Em | F | G
  // chord tones in semitones from C: [root, third, fifth]
  const CHORDS = [
    [0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14],
    [0, 4, 7], [4, 7, 11],  [5, 9, 12], [7, 11, 14]
  ];
  // broken-chord pattern per bar (indexes: 0 root, 1 third, 2 fifth, 3 octave-root)
  const ARP = [0, 2, 1, 2, 3, 2, 1, 2];

  // gentle melody: [semitones from C, octave, steps]  (null = rest). Each bar sums to 8 steps.
  const MELODY = [
    [[4,5,4],[7,5,2],[4,5,2]],
    [[4,5,4],[2,5,2],[0,5,2]],
    [[0,5,4],[9,4,2],[0,5,2]],
    [[11,4,4],[2,5,4]],
    [[4,5,4],[7,5,2],[9,5,2]],
    [[7,5,4],[4,5,2],[2,5,2]],
    [[9,5,4],[7,5,2],[5,5,2]],
    [[2,5,6],[null,0,2]]
  ];
  const LEAD = {};
  MELODY.forEach((bar, b) => { let s = b * BAR; bar.forEach(([semi, oct, len]) => { if (semi !== null) LEAD[s] = { f: note(semi, oct), len }; s += len; }); });

  function createEngine(ctx) {
    // ---- output chain
    const master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -26; comp.ratio.value = 3; comp.attack.value = .02; comp.release.value = .4;
    master.connect(comp); comp.connect(ctx.destination);

    // ---- soft, dark reverb
    const verb = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 3.2), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c); let prev = 0;
      for (let i = 0; i < len; i++) { prev = prev * .7 + (Math.random() * 2 - 1) * .3; d[i] = prev * Math.pow(1 - i / len, 2.6); }
    }
    verb.buffer = ir;
    const send = ctx.createGain();
    const wet = ctx.createGain(); wet.gain.value = .55;
    send.connect(verb); verb.connect(wet); wet.connect(master);

    // soft piano-like note: a few harmonics, quick tiny attack, long gentle decay
    function piano(t, f, vol, dur) {
      const g = ctx.createGain(), lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = Math.min(3200, f * 5); lp.Q.value = .3;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + .012);
      g.gain.exponentialRampToValueAtTime(vol * .4, t + .4);
      g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      lp.connect(g); g.connect(master); g.connect(send);
      [[1, 1], [2, .3], [3, .1], [4, .04]].forEach(([m, a], i) => {
        const o = ctx.createOscillator(), og = ctx.createGain();
        o.type = 'sine'; o.frequency.value = f * m; o.detune.value = i ? (i % 2 ? 3 : -3) : 0;
        og.gain.value = a; o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + .1);
      });
    }

    // warm string-like pad for one bar
    function pad(t, notes, dur) {
      const lp = ctx.createBiquadFilter(), g = ctx.createGain();
      lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = .4;
      const peak = .014;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(peak, t + 1.0);
      g.gain.setValueAtTime(peak, t + dur - .2);
      g.gain.linearRampToValueAtTime(0, t + dur + 1.2);
      lp.connect(g); g.connect(master); g.connect(send);
      notes.forEach(s => {
        const f = note(s, 3);
        [-4, 4].forEach(dt => {
          const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = dt;
          const og = ctx.createGain(); og.gain.value = .5;
          o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + 1.4);
        });
      });
    }

    // ---- one grid step
    function playStep(t, stepNo) {
      const s = stepNo % LOOP, beat = s % BAR, bar = Math.floor(s / BAR);
      const chord = CHORDS[bar];
      if (beat === 0) {
        pad(t, chord, BAR * STEP);
        piano(t, note(chord[0] % 12, 2), .05, 3.5);                       // quiet low root
      }
      const idx = ARP[beat];
      const semi = idx === 3 ? chord[0] + 12 : chord[idx];
      piano(t, note(semi, 4), beat === 0 ? .034 : .024, 2.4);          // broken chord
      const ev = LEAD[s];
      if (ev) piano(t + .01, ev.f, .03, Math.min(4.5, ev.len * STEP + 1.4));   // melody
    }

    return {
      STEP, master, playStep,
      fadeTo(v, secs) {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
        master.gain.linearRampToValueAtTime(v, ctx.currentTime + secs);
      }
    };
  }

  window.WeddingMusic = { createEngine, STEP };
})();
