"use client";
/*
 * The tomb, unsealed.
 * Before launch, /games showed the sealed tomb (GameComingSoon). Now that the
 * game is out, the same chamber sits on top of the games hub with its door
 * open. The first time someone visits after launch they watch it open: the
 * "STILL SEALED" title breaks, the seal cracks, the slab slides up and the
 * guardian waves them in. What they did while it was sealed (knocks, scarabs,
 * the demo) carries over, read from the coming-soon page's saved progress.
 * "Enter the tomb" plays the entrance: the guardian greets you, the Pharaoh
 * wakes up and warns you, then the camera dives through the door and the page
 * hands over to the games hub (onEnter).
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "@/components/ui/AppImage";
import {
  FaDoorOpen,
  FaVolumeHigh,
  FaVolumeXmark,
  FaRotateRight,
  FaMapLocationDot,
  FaCamera,
  FaTrophy,
  FaGift,
  FaForward,
} from "react-icons/fa6";
import CoinIcon from "@/components/credits/CoinIcon";
import { GiScarabBeetle } from "react-icons/gi";
import useTranslate from "@/Contexts/useTranslation";
import { GLYPHS, createSfx, Guardian } from "@/components/games/tomb-shared";
import "@/styles/pages/tomb-unsealed.css";

/* ===== Settings ===== */
const SEALED_KEY = "m360-game-coming-soon"; // progress saved by the coming-soon page
const OPEN_KEY = "m360-tomb-unsealed"; // set once the visitor has watched it open
const SEALED_EXCAVATION = 78; // what the coming-soon page showed
const SECRET_COUNT = 5;
const SECRET_ICONS = [FaMapLocationDot, FaCamera, CoinIcon, FaTrophy, FaGift];

const readJSON = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch (e) {
    return {};
  }
};
const writeJSON = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {}
};

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

/* The Pharaoh is never fully shown: just his eye, opening in the dark. */
function PharaohEye() {
  return (
    <svg className="ph-eye" viewBox="-330 -175 660 350" aria-hidden="true">
      <defs>
        <clipPath id="tuPhClip">
          <path d="M-170 0 Q0 -100 170 0 Q0 100 -170 0 Z" />
        </clipPath>
        <radialGradient id="tuPhIris">
          <stop offset="0" stopColor="#ffe9a0" />
          <stop offset=".45" stopColor="#f9ac26" />
          <stop offset=".85" stopColor="#c23a14" />
          <stop offset="1" stopColor="#3a0a06" />
        </radialGradient>
        <radialGradient id="tuPhAura">
          <stop offset="0" stopColor="#ef6326" stopOpacity=".45" />
          <stop offset="1" stopColor="#ef6326" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse className="ph-aura" rx="320" ry="170" fill="url(#tuPhAura)" />
      <path d="M-170 0 Q0 -100 170 0 Q0 100 -170 0 Z" fill="#efe3c9" />
      <g clipPath="url(#tuPhClip)">
        <g className="ph-iris">
          <circle r="58" fill="url(#tuPhIris)" />
          <circle r="58" fill="none" stroke="#2a0806" strokeWidth="5" />
          <ellipse className="ph-pupil" rx="11" ry="42" fill="#050302" />
          <circle cx="-20" cy="-22" r="10" fill="#fff" opacity=".85" />
          <circle cx="18" cy="20" r="4" fill="#fff" opacity=".6" />
        </g>
        <rect
          className="ph-lid top"
          x="-190"
          y="-110"
          width="380"
          height="111"
          fill="#140c05"
        />
        <rect
          className="ph-lid bot"
          x="-190"
          y="-1"
          width="380"
          height="111"
          fill="#140c05"
        />
      </g>
      <path
        d="M-170 0 Q0 -100 170 0 Q0 100 -170 0 Z"
        fill="none"
        stroke="#050302"
        strokeWidth="13"
      />
      <path
        d="M-160 -9 Q0 -104 160 -9"
        fill="none"
        stroke="#f9ac26"
        strokeWidth="3"
      />
      <path
        d="M164 -3 Q222 -10 254 -36"
        stroke="#050302"
        strokeWidth="13"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M-186 -74 Q0 -156 206 -84"
        stroke="#050302"
        strokeWidth="17"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M-10 80 L-26 156"
        stroke="#050302"
        strokeWidth="13"
        strokeLinecap="round"
      />
      <path
        d="M44 78 Q72 154 122 144 Q152 134 138 110"
        stroke="#050302"
        strokeWidth="11"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function TombUnsealed({
  gridId = "quests-grid",
  onEnter,
  gate = false,
}) {
  const t = useTranslate();
  const c = t.sectionsTitles.game_unsealed;
  const cs = t.sectionsTitles.game_coming_soon;

  // "pre" (before we know) | "sealed" | "cracking" | "breaking" | "opening" | "open"
  const [phase, setPhase] = useState("pre");
  const [bubble, setBubble] = useState("");
  const [waving, setWaving] = useState(false);
  const [sound, setSound] = useState(false);
  const [sealed, setSealed] = useState({
    found: [],
    knocks: 0,
    gaveDemo: false,
  });
  const [pct, setPct] = useState(SEALED_EXCAVATION);
  // the entrance: null | "greet" | "dark" | "eye" | "eyeclose" | "go" | "zoom"
  const [scene, setScene] = useState(null);
  const [eyeLine, setEyeLine] = useState("");

  const chamberRef = useRef(null);
  const wallCanvasRef = useRef(null);
  const canvasRef = useRef(null);
  const tombRef = useRef(null);
  const stageRef = useRef(null);
  const enteredRef = useRef(false);
  const doorwayRef = useRef(null);
  const sealRef = useRef(null);
  const pupilRef = useRef(null);
  const lightRef = useRef(0); // 0 = sealed, 1 = fully open (the canvas eases toward it)
  const sparksRef = useRef([]);
  const sfxRef = useRef(null);
  const soundRef = useRef(false);
  const busyRef = useRef(false);
  const pokesRef = useRef(0);
  const reducedRef = useRef(false);
  const runIdRef = useRef(0);

  const play = useCallback((name) => {
    if (soundRef.current && sfxRef.current) sfxRef.current[name]?.();
  }, []);

  const wait = (ms) =>
    new Promise((r) =>
      setTimeout(r, reducedRef.current ? Math.min(ms, 200) : ms),
    );

  const burst = (bx, by, n, color) => {
    if (reducedRef.current) n = Math.min(n, 6);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 1 + Math.random() * 3.5;
      sparksRef.current.push({
        x: bx,
        y: by,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 1.2,
        life: 1,
        s: 1 + Math.random() * 2.4,
        c: color,
      });
    }
  };
  const pointIn = (el) => {
    const s = chamberRef.current?.getBoundingClientRect();
    const r = el?.getBoundingClientRect();
    if (!s || !r) return null;
    return {
      x: r.left - s.left + r.width / 2,
      y: r.top - s.top + r.height / 2,
    };
  };

  /* ----- the line the guardian greets you with ----- */
  const welcomeLine = (s) => {
    if (s.found.length >= SECRET_COUNT) return c.welcomeAllSecrets;
    if (s.found.length > 0)
      return c.welcomeHunter
        .replace("{n}", s.found.length)
        .replace("{total}", SECRET_COUNT);
    if (s.knocks >= 3) return c.welcomeKnocker.replace("{k}", s.knocks);
    if (s.gaveDemo) return c.welcomeDemo;
    return c.welcomeNew;
  };

  /* ----- excavation 78% -> 100% ----- */
  const finishDig = () => {
    let v = SEALED_EXCAVATION;
    const step = () => {
      v = Math.min(100, v + 1);
      setPct(v);
      if (v < 100) setTimeout(step, reducedRef.current ? 0 : 28);
    };
    step();
  };

  /* ----- the opening, played once per visitor ----- */
  const runOpening = useCallback(
    async (s) => {
      const id = ++runIdRef.current;
      const alive = () => runIdRef.current === id;
      busyRef.current = true;
      lightRef.current = 0;
      setBubble("");
      setWaving(false);
      setPct(SEALED_EXCAVATION);
      setPhase("sealed");
      await wait(900);
      if (!alive()) return;

      setPhase("cracking");
      play("crack");
      const sp = pointIn(sealRef.current);
      if (sp) burst(sp.x, sp.y, 10, "#f9ac26");
      await wait(700);
      if (!alive()) return;
      play("crack");
      if (sp) burst(sp.x, sp.y, 14, "#ffd27a");
      await wait(600);
      if (!alive()) return;

      setPhase("breaking");
      play("slam");
      if (sp) burst(sp.x, sp.y, 34, "#f9ac26");
      await wait(520);
      if (!alive()) return;

      setPhase("opening");
      play("unseal");
      lightRef.current = 1;
      finishDig();
      await wait(1500);
      if (!alive()) return;

      setPhase("open");
      setWaving(true);
      play("chime");
      await wait(380);
      if (!alive()) return;
      setBubble(welcomeLine(s));
      writeJSON(OPEN_KEY, { seen: true, at: Date.now() });
      await wait(3200);
      if (!alive()) return;
      setBubble(c.nextLine);
      await wait(2600);
      if (!alive()) return;
      setBubble("");
      setWaving(false);
      busyRef.current = false;
    },
    // c changes with the language; the sequence reads it when it runs
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [play, c],
  );

  /* ----- start: read what happened while it was sealed ----- */
  useEffect(() => {
    reducedRef.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    sfxRef.current = createSfx();
    let io;
    const id = requestAnimationFrame(() => {
      const s = readJSON(SEALED_KEY);
      const prev = {
        found: Array.isArray(s.found) ? s.found : [],
        knocks: s.knocks || 0,
        gaveDemo: !!s.gaveDemo,
      };
      setSealed(prev);
      if (s.sound) {
        setSound(true);
        soundRef.current = true;
      }
      const seen = readJSON(OPEN_KEY).seen;
      if (seen) {
        // already watched it open: start open, say hi
        lightRef.current = 1;
        setPct(100);
        setPhase("open");
        busyRef.current = true;
        setTimeout(() => {
          setWaving(true);
          setBubble(
            c.welcomeBack[Math.floor(Math.random() * c.welcomeBack.length)],
          );
        }, 900);
        setTimeout(() => {
          setBubble("");
          setWaving(false);
          busyRef.current = false;
        }, 3600);
        return;
      }
      // first time: wait until the chamber is actually on screen
      setPhase("sealed");
      io = new IntersectionObserver(
        ([e]) => {
          if (e.isIntersecting) {
            io.disconnect();
            runOpening(prev);
          }
        },
        { threshold: 0.45 },
      );
      if (chamberRef.current) io.observe(chamberRef.current);
    });
    return () => {
      cancelAnimationFrame(id);
      io?.disconnect();
      runIdRef.current++;
    };
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ----- wall, light from the doorway, dust -----
     Same wall as the sealed chamber (glyphs drawn once, lit copy offscreen),
     but the light now comes from the open door instead of a torch. While the
     door opens the lit layer is re-masked every frame; once it's open the
     masked layer is cached and only the flicker, rays and dust move. Pauses
     off screen and when the tab is hidden; idles at ~30fps. */
  useEffect(() => {
    const stage = chamberRef.current;
    const canvas = canvasRef.current;
    const wallCanvas = wallCanvasRef.current;
    if (!stage || !canvas || !wallCanvas) return;
    const ctx = canvas.getContext("2d");
    const wctx = wallCanvas.getContext("2d");
    const lit = document.createElement("canvas");
    const lctx = lit.getContext("2d");
    const masked = document.createElement("canvas"); // lit glyphs under the door light
    const mctx = masked.getContext("2d");
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const reduced = reducedRef.current;
    let W = 0;
    let H = 0;
    let ox = 0; // light origin (the doorway)
    let oy = 0;
    let light = lightRef.current;
    let maskedAt = -1; // light value the cached mask was made for
    let raf = 0;
    let lastFrame = 0;
    let visible = true;
    let fontAsked = false;
    let gone = false;
    let ptrX = 0;
    let ptrY = 0;
    const motes = [];

    const drawWall = () => {
      const fs = Math.max(24, Math.min(38, window.innerWidth * 0.028));
      const fam = getComputedStyle(stage)
        .getPropertyValue("--font-glyph")
        .trim();
      const font = `${fs}px ${fam ? fam + "," : ""} "Noto Sans Egyptian Hieroglyphs", "Segoe UI Historic", serif`;
      if (document.fonts && !fontAsked) {
        fontAsked = true;
        document.fonts.load(font, GLYPHS[0]).then(
          () => !gone && build(),
          () => {},
        );
      }
      const lineH = fs * 1.9;
      const track = fs * 0.32;
      const pad = 10;
      for (const cv of [wallCanvas, lit, masked]) {
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(H * dpr);
      }
      const setup = (x) => {
        x.setTransform(dpr, 0, 0, dpr, 0, 0);
        x.font = font;
        x.textBaseline = "middle";
      };
      setup(wctx);
      setup(lctx);
      const widths = new Map();
      const measure = (g) => {
        if (!widths.has(g)) widths.set(g, wctx.measureText(g).width);
        return widths.get(g);
      };
      for (let top = pad; top < H; top += lineH) {
        const ly = Math.round(top + lineH) - 1;
        wctx.fillStyle = "rgba(249,172,38,0.05)";
        wctx.fillRect(0, ly, W, 1);
        lctx.fillStyle = "rgba(249,172,38,0.3)";
        lctx.fillRect(0, ly, W, 1);
      }
      const placed = [];
      for (let top = pad; top < H + lineH; top += lineH) {
        let gx = pad;
        while (gx < W - pad) {
          const g = GLYPHS[(Math.random() * GLYPHS.length) | 0];
          const w = measure(g);
          if (gx + w > W - pad && gx > pad) break;
          placed.push([g, gx, top + lineH / 2]);
          gx += w + track;
        }
      }
      wctx.fillStyle = "#21190e";
      for (const [g, gx, gy] of placed) wctx.fillText(g, gx, gy);
      lctx.fillStyle = "#f9ac26";
      lctx.shadowColor = "rgba(249,172,38,0.55)";
      lctx.shadowBlur = 12 * dpr;
      for (const [g, gx, gy] of placed) lctx.fillText(g, gx, gy);
      lctx.shadowColor = "transparent";
      maskedAt = -1;
    };

    const locateDoor = () => {
      const d = doorwayRef.current?.getBoundingClientRect();
      const s = stage.getBoundingClientRect();
      if (d && s.width) {
        ox = d.left - s.left + d.width / 2;
        oy = d.top - s.top + d.height * 0.7;
      } else {
        ox = W / 2;
        oy = H * 0.6;
      }
    };

    const build = () => {
      const r = stage.getBoundingClientRect();
      if (!r.width) return;
      W = r.width;
      H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawWall();
      locateDoor();
      motes.length = 0;
      const n = reduced ? 18 : Math.round(Math.min(80, (W * H) / 8000));
      for (let i = 0; i < n; i++)
        motes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.15,
          vy: -0.06 - Math.random() * 0.2,
          s: 0.6 + Math.random() * 1.7,
          p: Math.random() * 6,
        });
      wake();
    };

    // the lit glyphs, faded out with distance from the doorway
    const remask = () => {
      const R = Math.max(W, H) * (0.12 + 0.78 * light);
      mctx.setTransform(1, 0, 0, 1, 0, 0);
      mctx.globalCompositeOperation = "source-over";
      mctx.clearRect(0, 0, masked.width, masked.height);
      mctx.drawImage(lit, 0, 0);
      mctx.globalCompositeOperation = "destination-in";
      const g = mctx.createRadialGradient(
        ox * dpr,
        oy * dpr,
        0,
        ox * dpr,
        oy * dpr,
        R * dpr,
      );
      g.addColorStop(0, `rgba(0,0,0,${0.15 + 0.85 * light})`);
      g.addColorStop(0.45, `rgba(0,0,0,${0.55 * light})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      mctx.fillStyle = g;
      mctx.fillRect(0, 0, masked.width, masked.height);
      mctx.globalCompositeOperation = "source-over";
      maskedAt = light;
    };

    const frame = (now) => {
      raf = 0;
      if (!visible || document.hidden) return;
      raf = requestAnimationFrame(frame);
      const target = lightRef.current;
      const moving =
        Math.abs(target - light) > 0.002 || sparksRef.current.length > 0;
      if (!moving && now - lastFrame < 33) return;
      lastFrame = now;
      light += (target - light) * (reduced ? 1 : 0.045);
      if (Math.abs(target - light) < 0.002) light = target;
      if (Math.abs(maskedAt - light) > 0.004) remask();

      ctx.clearRect(0, 0, W, H);
      const flicker =
        0.9 + Math.sin(now * 0.011) * 0.05 + (Math.random() - 0.5) * 0.06;

      // lit wall
      ctx.globalAlpha = Math.min(1, flicker + 0.1);
      ctx.drawImage(masked, 0, 0, W, H);
      ctx.globalAlpha = 1;

      ctx.globalCompositeOperation = "lighter";
      // warm glow pouring out of the door (a thin leak while it's still sealed)
      const gr = Math.max(60, Math.max(W, H) * 0.7 * light) * flicker;
      const gg = ctx.createRadialGradient(ox, oy, 0, ox, oy, gr);
      gg.addColorStop(0, `rgba(247,170,70,${0.12 + 0.2 * light})`);
      gg.addColorStop(0.4, `rgba(239,99,38,${0.08 * light})`);
      gg.addColorStop(1, "rgba(239,99,38,0)");
      ctx.fillStyle = gg;
      ctx.fillRect(ox - gr, oy - gr, gr * 2, gr * 2);

      // rays
      if (light > 0.02) {
        const len = Math.max(W, H) * 0.9 * light;
        for (let i = 0; i < 9; i++) {
          const a =
            -Math.PI / 2 +
            (i - 4) * 0.3 +
            Math.sin(now * 0.0004 + i * 1.7) * 0.05;
          const spread = 0.05 + (i % 3) * 0.015;
          const rg = ctx.createRadialGradient(ox, oy, 0, ox, oy, len);
          rg.addColorStop(0, `rgba(255,214,140,${0.11 * light})`);
          rg.addColorStop(1, "rgba(255,214,140,0)");
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.moveTo(ox, oy);
          ctx.lineTo(
            ox + Math.cos(a - spread) * len,
            oy + Math.sin(a - spread) * len,
          );
          ctx.lineTo(
            ox + Math.cos(a + spread) * len,
            oy + Math.sin(a + spread) * len,
          );
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.globalCompositeOperation = "source-over";

      // dust, brighter in the light
      const reach = Math.max(120, Math.max(W, H) * 0.6 * light);
      for (const m of motes) {
        m.x += m.vx + Math.sin(now * 0.001 + m.p) * 0.12;
        m.y += m.vy * (1 + light);
        if (m.y < -5) {
          m.y = H + 5;
          m.x = Math.random() * W;
        }
        if (m.x < -5) m.x = W + 5;
        if (m.x > W + 5) m.x = -5;
        const d = Math.hypot(m.x - ox, m.y - oy);
        const a = 0.05 + 0.7 * Math.max(0, 1 - d / reach);
        ctx.fillStyle = `rgba(247,195,85,${a})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.s, 0, 7);
        ctx.fill();
      }

      // sparks
      const sparks = sparksRef.current;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.06;
        p.vx *= 0.98;
        p.life -= 0.018;
        if (p.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.s, 0, 7);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // the guardian keeps an eye on you while he's out
      const pupil = pupilRef.current;
      if (pupil && tombRef.current?.classList.contains("out")) {
        const box = pupil.ownerSVGElement.getBoundingClientRect();
        const ex = box.left + box.width * 0.36;
        const ey = box.top + box.height * 0.51;
        const dx = ptrX - ex;
        const dy = ptrY - ey;
        const d = Math.hypot(dx, dy) || 1;
        const m = Math.min(7, d / 30);
        pupil.setAttribute(
          "transform",
          `translate(${(dx / d) * m} ${(dy / d) * m})`,
        );
      }
    };

    const wake = () => {
      if (!raf && visible && !document.hidden && !gone)
        raf = requestAnimationFrame(frame);
    };
    const onWinMove = (e) => {
      ptrX = e.clientX;
      ptrY = e.clientY;
    };

    build();
    if (document.fonts) document.fonts.ready.then(() => !gone && build());
    const ro = new ResizeObserver(() => {
      const b = stage.getBoundingClientRect();
      if (Math.abs(b.width - W) > 1 || Math.abs(b.height - H) > 1) build();
      else locateDoor();
    });
    ro.observe(stage);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      wake();
    });
    io.observe(stage);
    const onVis = () => wake();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pointermove", onWinMove, { passive: true });
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointermove", onWinMove);
    };
  }, []);

  /* ----- talking to the guardian once it's open ----- */
  const poke = async () => {
    if (busyRef.current || phase !== "open" || scene) return;
    busyRef.current = true;
    const n = pokesRef.current++;
    const line = c.pokes[n % c.pokes.length];
    const p = pointIn(doorwayRef.current);
    if (p) burst(p.x, p.y - 30, 12, "#f9ac26");
    play("knock");
    setWaving(true);
    setBubble(line);
    await wait(2300);
    setBubble("");
    setWaving(false);
    busyRef.current = false;
  };

  /* ----- the entrance: greet, the Pharaoh, then through the door ----- */
  const finishEntrance = () => {
    if (enteredRef.current) return;
    enteredRef.current = true;
    writeJSON(OPEN_KEY, {
      ...readJSON(OPEN_KEY),
      seen: true,
      entered: true,
      enteredAt: Date.now(),
    });
    const rect = chamberRef.current?.getBoundingClientRect();
    if (onEnter)
      onEnter(
        rect
          ? {
              top: rect.top,
              left: rect.left,
              width: rect.width,
              height: rect.height,
            }
          : null,
      );
    else
      document
        .getElementById(gridId)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const enter = async () => {
    if (scene || enteredRef.current) return;
    const id = ++runIdRef.current;
    const alive = () => runIdRef.current === id;
    busyRef.current = true;
    // the camera dives into the middle of the doorway
    const d = pointIn(doorwayRef.current);
    if (d && stageRef.current) {
      stageRef.current.style.setProperty("--zx", `${d.x}px`);
      stageRef.current.style.setProperty("--zy", `${d.y}px`);
    }

    setScene("greet");
    setWaving(true);
    play("chime");
    setBubble(c.enterGreet);
    await wait(2000);
    if (!alive()) return;

    // something wakes up
    setBubble("");
    setWaving(false);
    setScene("dark");
    play("rumble");
    await wait(450);
    if (!alive()) return;
    setBubble(c.uhOh);
    await wait(1100);
    if (!alive()) return;

    setBubble("");
    setScene("eye");
    play("unseal");
    await wait(700);
    if (!alive()) return;
    setEyeLine(pick(c.pharaohLines));
    await wait(3600);
    if (!alive()) return;

    setEyeLine("");
    setScene("eyeclose");
    await wait(700);
    if (!alive()) return;

    setScene("go");
    setWaving(true);
    setBubble(c.goGo);
    await wait(1500);
    if (!alive()) return;

    setBubble("");
    setScene("zoom");
    play("unseal");
    await wait(reducedRef.current ? 200 : 1150);
    if (!alive()) return;
    finishEntrance();
  };

  const skip = () => {
    runIdRef.current++;
    setBubble("");
    setEyeLine("");
    finishEntrance();
  };

  const replay = () => {
    if (scene) return;
    busyRef.current = false;
    runOpening(sealed);
  };

  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    soundRef.current = next;
    if (next) sfxRef.current?.chime();
    // share the choice with the sealed page's saved progress
    writeJSON(SEALED_KEY, { ...readJSON(SEALED_KEY), sound: next });
  };

  const isOpen = phase === "open";
  const doorClass = [
    "tu-tomb",
    phase,
    phase === "opening" || isOpen ? "lifted" : "",
    isOpen ? "out" : "",
    waving ? "waving" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const titleOpen = phase === "opening" || isOpen;

  return (
    <section
      className={`tomb-unsealed ${gate ? "is-gate" : ""}`}
      aria-label={c.ariaLabel}
    >
      <div
        className={`tu-chamber ${phase === "breaking" || scene === "dark" ? "shake" : ""} ${
          scene ? `in-scene scene-${scene}` : ""
        }`}
        ref={chamberRef}
      >
        <div className="tu-stage" ref={stageRef}>
          <canvas className="tu-wall" ref={wallCanvasRef} aria-hidden="true" />
          <canvas className="tu-fx" ref={canvasRef} aria-hidden="true" />
          <div className="tu-vignette" aria-hidden="true" />

          {/* the title the sealed page had, now broken open */}
          <div className={`tu-title ${titleOpen ? "is-open" : ""}`}>
            <span className="tu-tag">{c.tag}</span>
            <h2>
              <span className="l1">{cs.titleLine1}</span>
              <span className="l2">
                <span className="old" aria-hidden={titleOpen}>
                  {cs.titleLine2}
                </span>
                <span className="new" aria-hidden={!titleOpen}>
                  {c.titleLine2}
                </span>
              </span>
            </h2>
          </div>

          <div className={doorClass} ref={tombRef}>
            <div className="lintel">
              <span className="cartouche">
                M360 <i aria-hidden="true">𓂀</i>{" "}
                {titleOpen ? c.cartouche : cs.cartouche}
              </span>
            </div>
            <div className="doorway" ref={doorwayRef}>
              <div className="beyond" />
              <button
                className="guardian"
                onClick={poke}
                aria-label={c.doorLabel}
                tabIndex={isOpen ? 0 : -1}
              >
                <Guardian pupilRef={pupilRef} waving />
              </button>
              <div className="slab" aria-hidden="true">
                <svg
                  className="cracks"
                  viewBox="0 0 100 125"
                  preserveAspectRatio="none"
                >
                  <path d="M50 52 L44 40 L47 30 L40 16 L42 2" />
                  <path d="M50 52 L58 42 L56 31 L64 20 L62 6" />
                  <path d="M50 52 L36 58 L24 55 L12 64 L2 62" />
                  <path d="M50 52 L64 60 L76 57 L88 66 L98 64" />
                  <path d="M50 52 L47 70 L53 86 L48 104 L51 124" />
                </svg>
                <span className="seal" ref={sealRef}>
                  <span className="half left">
                    <Image
                      src="/eye of hours.webp"
                      alt=""
                      width={160}
                      height={96}
                    />
                  </span>
                  <span className="half right">
                    <Image
                      src="/eye of hours.webp"
                      alt=""
                      width={160}
                      height={96}
                    />
                  </span>
                </span>
                <span className="glyphrow">𓋹𓆣𓋹</span>
              </div>
            </div>
            <div
              className={`bubble ${bubble ? "show" : ""}`}
              role="status"
              aria-live="polite"
            >
              {bubble}
            </div>
          </div>

          <div className={`tu-actions ${isOpen ? "show" : ""}`}>
            <button
              className="main-button back-light-animation tu-enter"
              onClick={enter}
              tabIndex={isOpen ? 0 : -1}
            >
              {c.enter} <FaDoorOpen />
            </button>
            <p className="tu-hint">{c.hint}</p>
          </div>
          <button
            className={`tu-replay ${isOpen ? "show" : ""}`}
            onClick={replay}
            tabIndex={isOpen ? 0 : -1}
          >
            <FaRotateRight /> {c.replay}
          </button>

          {/* the Pharaoh wakes up */}
          <div className="tu-darkness" aria-hidden="true" />
          <div className="tu-pharaoh">
            <PharaohEye />
            <p
              className={`ph-line ${eyeLine ? "show" : ""}`}
              role="status"
              aria-live="polite"
            >
              {eyeLine}
            </p>
          </div>
        </div>

        {/* light at the end of the dive */}
        <div className="tu-light" aria-hidden="true" />
        <button
          className={`tu-skip ${scene && scene !== "zoom" ? "show" : ""}`}
          onClick={skip}
        >
          {c.skip} <FaForward />
        </button>
      </div>

      {/* status row, picking up where the sealed page left off */}
      <div className="tu-status">
        <div className="item excavation">
          <span className="label">{c.excavation}</span>
          <div className="bar" aria-hidden="true">
            <div className="fill" style={{ width: `${pct}%` }} />
          </div>
          <span className="value">{pct >= 100 ? c.complete : `${pct}%`}</span>
        </div>
        <hr />
        <div className="item">
          <span className="label">{c.secretsFound}</span>
          <span className="value main-color">
            {sealed.found.length}/{SECRET_COUNT}
          </span>
        </div>
        <hr />
        <button
          className="item sound-toggle"
          onClick={toggleSound}
          aria-pressed={sound}
        >
          {sound ? <FaVolumeHigh /> : <FaVolumeXmark />}
          <span className="label">{c.sound}</span>
        </button>
      </div>

      {/* the five secrets from behind the door: all real now */}
      <div className={`tu-secrets ${isOpen ? "show" : ""}`}>
        {cs.secrets.map((s, i) => {
          const Icon = SECRET_ICONS[i];
          const early = sealed.found.includes(i);
          return (
            <div
              key={i}
              className={`tu-secret ${early ? "early" : ""}`}
              style={{ "--i": i }}
            >
              <span className="icon">
                <Icon />
              </span>
              <span className="text">
                <strong>{s.title}</strong>
                <small>{s.sub}</small>
              </span>
              <span className="badge">
                {early && <GiScarabBeetle />}
                {early ? c.foundBadge : c.openBadge}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
