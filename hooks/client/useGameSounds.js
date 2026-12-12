"use client";
import { useCallback, useEffect, useState } from "react";

/**
 * Tiny synthesized sound kit for the game (Web Audio API, no audio files).
 * Sounds only start after a user gesture (every call site is a click handler,
 * except "intro", which the page plays only once the user has interacted).
 */
const STORAGE_KEY = "game_sound_muted";

let audioCtx = null;
const getCtx = () => {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
};

// One enveloped oscillator note
const tone = (ctx, { freq, type = "sine", at = 0, dur = 0.15, gain = 0.18, slideTo, attack = 0.008 }) => {
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
};

// Short filtered noise burst (whooshes)
const noise = (ctx, { at = 0, dur = 0.35, gain = 0.12, from = 400, to = 2400 }) => {
  const t0 = ctx.currentTime + at;
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + dur * 0.3);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t0);
  src.stop(t0 + dur + 0.05);
};

const SOUNDS = {
  tick: (c) => tone(c, { freq: 1046, type: "triangle", dur: 0.06, gain: 0.07 }),
  // Step change: an airy whoosh while the card dissolves out, then a soft
  // weighted landing as the next one settles. Rises going forward, falls back.
  step: (c, { dir = "next" } = {}) => {
    const fwd = dir !== "prev";
    noise(c, { dur: 0.42, gain: 0.05, from: fwd ? 500 : 2600, to: fwd ? 2600 : 500 });
    tone(c, { freq: fwd ? 392 : 523.25, type: "sine", dur: 0.3, gain: 0.05, slideTo: fwd ? 523.25 : 392 });
    tone(c, { freq: 98, type: "sine", at: 0.4, dur: 0.22, gain: 0.12, slideTo: 70 });
    tone(c, { freq: fwd ? 1046.5 : 880, type: "triangle", at: 0.42, dur: 0.28, gain: 0.04 });
  },
  // First open of the questions: a downward whoosh, two soft "thuds" as the
  // HUD and step road land, a golden chime as the card settles, then a light
  // pluck per answer option popping in.
  intro: (c, { items = 0 } = {}) => {
    noise(c, { dur: 0.55, gain: 0.06, from: 3200, to: 380 });
    tone(c, { freq: 110, type: "sine", at: 0.34, dur: 0.26, gain: 0.16, slideTo: 68 });
    tone(c, { freq: 98, type: "sine", at: 0.5, dur: 0.24, gain: 0.12, slideTo: 62 });
    [659.25, 783.99, 987.77, 1318.5].forEach((f, i) => {
      tone(c, { freq: f, type: "triangle", at: 0.78 + i * 0.07, dur: 0.55, gain: 0.07 });
    });
    tone(c, { freq: 2637, type: "sine", at: 1.08, dur: 0.6, gain: 0.03 });
    for (let i = 0; i < Math.min(items, 6); i += 1) {
      tone(c, { freq: 1568 + i * 110, type: "sine", at: 1.12 + i * 0.08, dur: 0.07, gain: 0.03 });
    }
  },
  correct: (c) => {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      tone(c, { freq: f, type: "triangle", at: i * 0.08, dur: 0.32, gain: 0.16 }),
    );
    tone(c, { freq: 2093, type: "sine", at: 0.32, dur: 0.4, gain: 0.05 });
  },
  coin: (c) => {
    tone(c, { freq: 988, type: "square", dur: 0.08, gain: 0.06 });
    tone(c, { freq: 1319, type: "square", at: 0.07, dur: 0.28, gain: 0.06 });
  },
  wrong: (c) => {
    tone(c, { freq: 233, type: "sawtooth", dur: 0.18, gain: 0.08, slideTo: 196 });
    tone(c, { freq: 175, type: "sawtooth", at: 0.16, dur: 0.28, gain: 0.08, slideTo: 130 });
  },
  fail: (c) => {
    [392, 330, 262, 196].forEach((f, i) =>
      tone(c, { freq: f, type: "triangle", at: i * 0.14, dur: 0.3, gain: 0.12 }),
    );
  },
  // Whole run lost: slow "wah-wah-wah-waah" going down
  defeat: (c) => {
    [
      [311, 0, 0.34],
      [294, 0.36, 0.34],
      [277, 0.72, 0.34],
    ].forEach(([f, at, dur]) => {
      tone(c, { freq: f, type: "sawtooth", at, dur, gain: 0.06 });
      tone(c, { freq: f, type: "triangle", at, dur, gain: 0.1 });
    });
    tone(c, { freq: 262, type: "sawtooth", at: 1.1, dur: 1.1, gain: 0.06, slideTo: 196 });
    tone(c, { freq: 262, type: "triangle", at: 1.1, dur: 1.1, gain: 0.1, slideTo: 196 });
  },
  hint: (c) => {
    [1568, 1976, 2349, 2637, 3136].forEach((f, i) =>
      tone(c, { freq: f, type: "sine", at: i * 0.045, dur: 0.22, gain: 0.05 }),
    );
  },
  upload: (c) => {
    noise(c, { dur: 0.45, gain: 0.09, from: 300, to: 3500 });
    tone(c, { freq: 440, type: "sine", dur: 0.4, gain: 0.06, slideTo: 1320 });
  },
  pending: (c) => {
    tone(c, { freq: 660, type: "sine", dur: 0.2, gain: 0.08 });
    tone(c, { freq: 880, type: "sine", at: 0.18, dur: 0.3, gain: 0.08 });
  },
  victory: (c) => {
    const notes = [
      [392, 0, 0.16],
      [523.25, 0.15, 0.16],
      [659.25, 0.3, 0.16],
      [783.99, 0.45, 0.5],
      [659.25, 0.72, 0.14],
      [783.99, 0.84, 0.7],
    ];
    notes.forEach(([f, at, dur]) => {
      tone(c, { freq: f, type: "triangle", at, dur, gain: 0.15 });
      tone(c, { freq: f * 2, type: "sine", at, dur, gain: 0.04 });
    });
    noise(c, { at: 0.84, dur: 0.8, gain: 0.04, from: 2000, to: 6000 });
  },
};

export default function useGameSounds() {
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read persisted preference once
      setMuted(localStorage.getItem(STORAGE_KEY) === "true");
    } catch {
      /* storage unavailable */
    }
  }, []);

  const play = useCallback(
    (name, opts) => {
      if (muted) return;
      const ctx = getCtx();
      const sound = SOUNDS[name];
      if (!ctx || !sound) return;
      try {
        sound(ctx, opts);
      } catch {
        /* ignore audio errors */
      }
    },
    [muted],
  );

  const toggleMuted = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        /* storage unavailable */
      }
      if (!next) {
        const ctx = getCtx();
        if (ctx) SOUNDS.tick(ctx);
      }
      return next;
    });
  }, []);

  return { play, muted, toggleMuted };
}
