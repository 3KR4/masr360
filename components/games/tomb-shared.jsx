"use client";
/*
 * Shared pieces of the games "tomb": used by the coming-soon page (sealed)
 * and by the games hub once the game is out (TombUnsealed), so both look and
 * sound like the same place.
 */
import React from "react";

export const GLYPHS = [..."𓀀𓀁𓀃𓀉𓀔𓀠𓁐𓁷𓂋𓂝𓂧𓃀𓃭𓃒𓃹𓄿𓅃𓅓𓅱𓆑𓆓𓆛𓇋𓇌𓇳𓈖𓉐𓊃𓊖𓊪𓋴𓌳𓍯𓎛𓏏𓏤𓐍𓇯𓊹𓋞𓌻𓎟𓏲"];

/* ----- tiny synth, silent until the visitor turns sound on ----- */
export function createSfx() {
  let ac = null;
  const ensure = () => {
    if (!ac) {
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
        return null;
      }
    }
    if (ac.state === "suspended") ac.resume();
    return ac;
  };
  const tone = (f0, f1, dur, type = "sine", g = 0.3, delay = 0) => {
    const a = ensure();
    if (!a) return;
    const t0 = a.currentTime + delay;
    const o = a.createOscillator();
    const v = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    v.gain.setValueAtTime(g, t0);
    v.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(v).connect(a.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  };
  const noise = (dur, ftype, freq, g = 0.3, attack = 0.005) => {
    const a = ensure();
    if (!a) return;
    const t0 = a.currentTime;
    const len = Math.ceil(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = a.createBufferSource();
    const f = a.createBiquadFilter();
    const v = a.createGain();
    s.buffer = buf;
    f.type = ftype;
    f.frequency.value = freq;
    v.gain.setValueAtTime(0.001, t0);
    v.gain.exponentialRampToValueAtTime(g, t0 + attack);
    v.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    s.connect(f).connect(v).connect(a.destination);
    s.start(t0);
  };
  return {
    knock() {
      noise(0.09, "lowpass", 500, 0.5);
      tone(140, 60, 0.12, "sine", 0.5);
      tone(140, 60, 0.12, "sine", 0.45, 0.17);
    },
    rumble() {
      noise(0.7, "lowpass", 140, 0.6, 0.15);
    },
    shh() {
      noise(0.8, "bandpass", 4200, 0.22, 0.12);
    },
    slam() {
      tone(110, 38, 0.4, "sine", 0.9);
      noise(0.35, "lowpass", 320, 0.7);
    },
    // used when the tomb opens for good
    crack() {
      noise(0.22, "highpass", 2600, 0.35);
      tone(620, 180, 0.22, "triangle", 0.18);
    },
    unseal() {
      noise(1.8, "lowpass", 120, 0.7, 0.45);
      tone(92, 38, 1.6, "sine", 0.55);
    },
    chime() {
      tone(880, 880, 0.5, "triangle", 0.18);
      tone(1320, 1320, 0.6, "triangle", 0.12, 0.08);
      tone(1760, 1760, 0.7, "sine", 0.08, 0.16);
    },
  };
}

export function Guardian({ pupilRef, waving = false }) {
  return (
    <svg viewBox="0 0 200 220" aria-hidden="true">
      <defs>
        <clipPath id="gcsHeadClip">
          <ellipse cx="100" cy="128" rx="72" ry="88" />
        </clipPath>
        <radialGradient id="gcsEyeGlow">
          <stop offset="0" stopColor="#fff6d2" />
          <stop offset=".5" stopColor="#f9ac26" />
          <stop offset="1" stopColor="#f9ac26" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="gcsGoldBand" x1="0" x2="1">
          <stop offset="0" stopColor="#f9ac26" />
          <stop offset="1" stopColor="#ef6326" />
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="128" rx="72" ry="88" fill="#efcf9e" />
      <g clipPath="url(#gcsHeadClip)" fill="none" strokeLinecap="round">
        <g stroke="#c99b5c" strokeWidth="6" opacity=".85">
          <path d="M20 66 L180 84" />
          <path d="M20 140 L180 124" />
          <path d="M20 180 L180 198" />
          <path d="M20 206 L180 176" />
        </g>
        <g stroke="#fbe8c6" strokeWidth="4" opacity=".9">
          <path d="M20 152 L180 140" />
          <path d="M20 76 L180 94" />
        </g>
      </g>
      <path d="M34 82 Q100 18 166 82" stroke="url(#gcsGoldBand)" strokeWidth="11" fill="none" strokeLinecap="round" />
      <circle cx="100" cy="46" r="8" fill="#f9ac26" stroke="#7a4a10" strokeWidth="2" />
      <path d="M98 100 L174 94 L172 122 L98 124 Z" fill="#dcb47c" />
      <ellipse className="slit" cx="134" cy="110" rx="14" ry="3.5" fill="url(#gcsEyeGlow)" />
      <circle cx="72" cy="112" r="18" fill="#fffaf0" stroke="#c99b5c" strokeWidth="3" />
      <g ref={pupilRef}>
        <circle cx="72" cy="112" r="8" fill="#0b0b0b" />
        <circle cx="69" cy="109" r="2.4" fill="#fff" />
      </g>
      <path className="brow" d="M54 88 Q72 80 90 92" stroke="#7a5428" strokeWidth="5" fill="none" strokeLinecap="round" />
      <ellipse cx="56" cy="144" rx="10" ry="5" fill="#ef6326" opacity=".25" />
      <ellipse cx="100" cy="160" rx="7" ry="6" fill="#3b2410" />
      <g className="arm">
        <rect x="92" y="130" width="16" height="46" rx="8" fill="#f6dcae" stroke="#c99b5c" strokeWidth="3" />
        <path d="M94 148 h12" stroke="#c99b5c" strokeWidth="3" />
        <rect x="90" y="166" width="50" height="38" rx="14" fill="#f6dcae" stroke="#c99b5c" strokeWidth="3" />
        <path d="M110 166 v12 M122 166 v12 M104 189 h26" stroke="#c99b5c" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
      {waving && (
        <g className="wave-arm">
          <path d="M150 232 Q182 196 178 150" stroke="#c99b5c" strokeWidth="22" fill="none" strokeLinecap="round" />
          <path d="M150 232 Q182 196 178 150" stroke="#efcf9e" strokeWidth="16" fill="none" strokeLinecap="round" />
          <path d="M160 206 l14 6 M170 184 l13 3" stroke="#c99b5c" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="178" cy="140" r="13" fill="#f6dcae" stroke="#c99b5c" strokeWidth="3" />
          <path d="M171 131 v-7 M178 129 v-8 M185 131 v-7" stroke="#c99b5c" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
