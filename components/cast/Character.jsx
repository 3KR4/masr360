"use client";
import "@/styles/components/cast.css";
import {
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import Image from "@/components/ui/AppImage";
import { bringToLife } from "@/components/cast/live";
import { mainContext } from "@/Contexts/mainContext";
import useTranslate from "@/Contexts/useTranslation";

/* the faces a tap brings out, one after the other */
const MOODS = {
  guardian: ["excited", "shush", "smug"],
  bissa: ["smug", "love", "blep"],
  hudhud: ["proud", "happy", "shock"],
  qolla: ["happy", "shy", "love"],
};
/* Everything is drawn on a stage of 400 × 440, mostly empty. On the page a
   character only takes the room of its body: [x, y, width, height] on the stage.
   Tails, coins and banners may stick out. */
const BODY = {
  guardian: [98, 41, 204, 375],
  bissa: [104, 34, 192, 384],
  hudhud: [38, 18, 350, 396],
  qolla: [52, 95, 296, 321],
};
/* hudhud is shorter with his crest folded */
const FOLDED = [38, 86, 350, 328];
const FOLDED_FACES = ["afraid", "neutral", "sad", "sleepy"];
/* what the still files in public/brand/cast show of the stage */
const STILL = {
  guardian: [95, 41, 254, 375],
  bissa: [100, 20, 216, 398],
  hudhud: [38, 18, 350, 396],
  qolla: [51, 95, 299, 321],
};
const LIVE_DROP = 8; // the live drawing stands a little lower than the still one

const bodyStyle = (id, face) => {
  const [x, y, w, h] = id === "hudhud" && FOLDED_FACES.includes(face) ? FOLDED : BODY[id];
  return { "--x": x, "--y": y, "--w": w, "--h": h };
};
const stillStyle = ([x, y, w, h]) => ({
  left: `${x / 4}%`,
  top: `${(y + LIVE_DROP) / 4.4}%`,
  width: `${w / 4}%`,
  height: `${h / 4.4}%`,
});

const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const readingTime = (text) => Math.min(6500, Math.max(2600, 1400 + text.length * 55));

/** What a character says, kept inside the screen whatever side it stands on. */
function Bubble({ text, leaving, silent }) {
  const ref = useRef(null);
  useBrowserLayoutEffect(() => {
    const el = ref.current;
    el.style.setProperty("--shift", "0px");
    const box = el.getBoundingClientRect();
    const right = document.documentElement.clientWidth - 10;
    const shift = box.left < 10 ? 10 - box.left : box.right > right ? right - box.right : 0;
    el.style.setProperty("--shift", `${Math.round(shift)}px`);
  }, [text]);
  return (
    <span ref={ref} className={`cast-bubble ${leaving ? "is-leaving" : ""}`} aria-hidden={silent || undefined}>
      {text}
    </span>
  );
}

/**
 * One of the four M360 characters, alive: breathes, blinks, looks at the pointer
 * and has small habits of its own.
 *
 *   guardian: the games · bissa: places, nights, photos
 *   hudhud: messages and support · qolla: credits and the marketplace
 *
 * face    its mood while nothing happens (a file in public/brand/cast/<id>/)
 * enter   a move for the first time it is seen (see MOVES in cast/live.js)
 * options what that move needs, e.g. { banner: [...] }
 * hold    a pose to keep for as long as it is passed, e.g. "cover"
 * hello   said on its own when it is first seen
 * lines   said one by one when tapped: text, or { text, face, move }
 * looks   hudhud is drawn from the side: which way he faces, "start" or "end"
 * ref     { play(move, options), say(text) } for things that happen on the page
 *
 * With reduced motion (or before it loads) it is a still drawing of the same face.
 */
export default function Character({
  id,
  face = "neutral",
  enter,
  options,
  hold,
  hello,
  lines,
  looks,
  className = "",
  style,
  ref,
}) {
  const { locale } = useContext(mainContext);
  const t = useTranslate();
  const box = useRef(null);
  const stage = useRef(null);
  const actor = useRef(null); // the live character, once there is one
  const waiting = useRef(null); // what was asked of it before that
  const timers = useRef([]);
  const taps = useRef(0);
  const [live, setLive] = useState(false);
  const [seen, setSeen] = useState(false);
  const [bubble, setBubble] = useState(null);

  const say = useCallback((text, silent = false) => {
    if (!text) return;
    timers.current.forEach(clearTimeout);
    const ms = readingTime(text);
    setBubble({ text, silent });
    actor.current?.talk(Math.min(ms, 400 + text.length * 50));
    timers.current = [
      setTimeout(() => setBubble((b) => b && { ...b, leaving: true }), ms),
      setTimeout(() => setBubble(null), ms + 260),
    ];
  }, []);

  const play = useCallback((move, moveOptions) => {
    if (actor.current) actor.current.move(move, moveOptions);
    else waiting.current = [move, moveOptions];
  }, []);

  useImperativeHandle(ref, () => ({ play, say }), [play, say]);

  /* near the screen: load it. On the screen: it says hello. */
  useEffect(() => {
    const el = box.current;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let gone = false;
    let character = null;
    let habit = 0;

    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || calm) return;
        near.disconnect();
        const flipped = getComputedStyle(stage.current).scale.startsWith("-1");
        bringToLife(stage.current, { id, arabic: locale === "AR", flipped })
          .then((c) => {
            if (!c || gone) return c?.destroy();
            character = c;
            actor.current = c;
            setLive(true);
            const next = () => {
              habit = setTimeout(() => {
                c.idle();
                next();
              }, 6000 + Math.random() * 7000);
            };
            next();
          })
          .catch(() => {}); // the still drawing stays
      },
      { rootMargin: "240px" },
    );
    const onScreen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        onScreen.disconnect();
        setSeen(true);
      },
      { threshold: 0.6 },
    );
    near.observe(el);
    onScreen.observe(el);

    return () => {
      gone = true;
      near.disconnect();
      onScreen.disconnect();
      clearTimeout(habit);
      character?.destroy();
      actor.current = null;
      setLive(false);
    };
  }, [id, locale]);

  useEffect(() => {
    if (!live) return;
    actor.current?.face(face);
    if (waiting.current) actor.current?.move(...waiting.current);
    waiting.current = null;
  }, [live, face]);

  useEffect(() => {
    if (!live || !hold) return undefined;
    const c = actor.current;
    c?.hold(hold, true);
    return () => c?.hold(hold, false);
  }, [live, hold]);

  // once, on the first look at it
  const greeted = useRef(false);
  const greet = useRef(null);
  useEffect(() => {
    greet.current = () => {
      if (enter) play(enter, options);
      say(hello, true);
    };
  });
  useEffect(() => {
    if (!seen || greeted.current) return undefined;
    // a beat after it shows up. A still drawing only talks.
    const timer = setTimeout(
      () => {
        greeted.current = true;
        greet.current();
      },
      live ? 350 : 1600,
    );
    return () => clearTimeout(timer);
  }, [seen, live]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tap = () => {
    const n = taps.current++;
    const line = lines[n % lines.length];
    const { text, face: mood, move } = typeof line === "string" ? { text: line } : line;
    actor.current?.tap(move ? null : mood || MOODS[id][n % MOODS[id].length]);
    if (move) actor.current?.move(move, options);
    say(text);
  };

  return (
    <div
      ref={box}
      // never changes: the scroll reveals (MotionFX) add classes of their own here
      className={["cast", `cast--${id}`, looks && `looks-${looks}`, className].filter(Boolean).join(" ")}
      data-live={live || undefined}
      style={{ ...bodyStyle(id, face), ...style }}
    >
      <div className="cast-stage" ref={stage} aria-hidden="true">
        <Image
          src={`/brand/cast/${id}/${face}.svg`}
          alt=""
          width={STILL[id][2]}
          height={STILL[id][3]}
          style={stillStyle(STILL[id])}
          draggable={false}
        />
      </div>
      {lines?.length > 0 && (
        <button type="button" className="cast-hit" onClick={tap} aria-label={t.cast.names[id]} />
      )}
      <span className="cast-says" aria-live="polite">
        {bubble && <Bubble {...bubble} />}
      </span>
    </div>
  );
}
