/**
 * Brings a character's drawing to life with the cast engine (components/cast/engine).
 * The engine and the drawing are only downloaded when a character is about to be seen.
 */
const COIN = '<image href="/brand/coins/coin-128.webp" x="-18" y="-18" width="36" height="36"/>';
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

let engine = null;
const loadEngine = () => {
  engine ??= import("./engine/m360-engine")
    .then(() => import("./engine/m360-cast"))
    .then(() => window.M360Cast)
    .catch((error) => {
      engine = null; // the next character tries again
      throw error;
    });
  return engine;
};

const drawings = {};
const loadDrawing = (id) => {
  drawings[id] ??= fetch(`/brand/cast/${id}/${id}.svg`)
    .then((res) => {
      if (!res.ok) throw new Error(`${id}.svg: ${res.status}`);
      return res.text();
    })
    .catch((error) => {
      delete drawings[id];
      throw error;
    });
  return drawings[id];
};

// The same character can be on a page twice: each copy gets its own gradient ids,
// or hiding one would take the colours off the other.
let copies = 0;
const withOwnIds = (svg) => {
  const own = `cast${++copies}-`;
  return svg
    .replace(/\bid="/g, `id="${own}`)
    .replace(/url\(#/g, `url(#${own}`)
    .replace(/href="#/g, `href="#${own}`);
};

/* what each one does between things, picked at random (the engine's own "quirks") */
const QUIRKS = {
  guardian: ["whistle", "peek", "nap", "shush", "trip"],
  bissa: ["groom", "slowblink", "blep", "sniff", "loaf"],
  hudhud: ["preen", "ahem", "peck", "crest", "hop"],
  qolla: ["hum", "sweat", "rock", "qena"],
};

/** Coins stream out of Qolla's rim: into `to` (a ref) when there is one. */
function pour(c, { to } = {}) {
  const { actor, stage } = c;
  let end = null;
  const target = to?.current; // a ref
  if (target) {
    const box = target.getBoundingClientRect();
    end = stage.toSvg(box.left + box.width / 2, box.top + box.height / 2);
  }
  const side = end && end[0] > actor.x ? 1 : -1;
  const from = stage.t;
  let next = 0.75;
  actor.setExpr("happy", 3200);
  c.job = (t) => {
    const u = (t - from) / 2.6;
    if (u >= 1) {
      actor.state.lean = 0;
      return false;
    }
    actor.state.lean =
      side * 58 * Math.sin(Math.min(1, u * 1.6) * (Math.PI / 2)) * (u > 0.8 ? (1 - u) / 0.2 : 1);
    if (t - from > next && u < 0.78) {
      next += 0.12;
      const { px, py, rot } = actor.p.upper;
      const a = (rot * Math.PI) / 180;
      const up = 138 - py; // the rim, turned with her
      const [x, y] = actor.artToStage(px - up * Math.sin(a), py + up * Math.cos(a));
      const coin = end
        ? stage.spawn("spark", x, y, {
            kind: "fly",
            x0: x,
            y0: y,
            tx: end[0] + rand(-40, 40),
            ty: end[1] + rand(-10, 10),
          })
        : stage.spawn("spark", x, y, {
            kind: "drop",
            vx: side * rand(40, 200),
            vy: rand(-420, -160),
            life: 1.3,
            floor: 436,
          });
      coin.el.innerHTML = COIN;
    }
    return true;
  };
}

/** Bissa takes a picture: camera up, a flash, a pleased face. */
function snap({ actor, stage }) {
  actor.setExpr("focus", 1500);
  actor.act("snap", 1700).then(() => actor.setExpr("smug", 1800));
  setTimeout(() => {
    const [x, y] = actor.artToStage(200, 170);
    stage.spawn("star", x, y, { kind: "pop", life: 0.5, sc: 7 });
  }, 750);
}

/** Hudhud unrolls his scroll. `banner`: [line, line, big word]. */
function announce({ actor, flipped }, { banner } = {}) {
  const texts = actor.holder.querySelectorAll('[data-part="banner"] text');
  texts.forEach((el, i) => {
    if (banner?.[i]) el.textContent = banner[i];
    // a mirrored bird still holds a scroll that reads the right way
    if (flipped) el.setAttribute("transform", `matrix(-1 0 0 1 ${2 * el.getAttribute("x")} 0)`);
  });
  actor.setExpr("announce", 4600);
  actor.act("announce", 4600);
  actor.act("flap", 500);
}

const jump = (actor, speed) => actor.grounded && actor.jump(speed);

const MOVES = {
  pour,
  snap,
  announce,
  wave: ({ actor }) => {
    actor.setExpr("happy", 2400);
    actor.act("wave", 2000);
    if (actor.id === "hudhud") actor.act("flap", 700);
  },
  cheer: ({ actor }) => {
    actor.setExpr(actor.id === "guardian" ? "excited" : "happy", 2800);
    actor.act("cheer", 2200);
    actor.act(actor.id === "bissa" ? "bat" : "flap", 900);
    jump(actor, -560);
    setTimeout(() => jump(actor, -420), 900);
  },
  peace: ({ actor }) => {
    actor.setExpr("happy", 2600);
    actor.act("peace", 2400);
  },
  trust: ({ actor }) => {
    actor.setExpr("love", 2400);
    actor.act("slowblink", 1400);
    const [x, y] = actor.headPoint();
    actor.stage.burst("heart", x, y + 40, 4);
  },
  startle: ({ actor }) => {
    actor.setExpr(actor.id === "guardian" ? "scared" : "shock", 1700);
    jump(actor, -460);
  },
  hush: ({ actor }) => actor.setExpr("shush", 3000),
  peck: ({ actor }) => actor.act("peck", 1500),
};

/** One live character inside `el`. Resolves once its first frame is drawn. */
export async function bringToLife(el, { id, arabic, flipped }) {
  const [cast, drawing] = await Promise.all([loadEngine(), loadDrawing(id)]);
  const handle = cast.mount(el, { id, art: withOwnIds(drawing) });
  await handle.ready;
  const { stage, actor } = handle;
  if (!actor) return null;
  stage.lang = arabic ? "ar" : "en";

  const c = {
    actor,
    stage,
    flipped,
    job: null,
    destroy: () => handle.destroy(),
    face(name) {
      if (name === actor.baseExpr) return;
      actor.baseExpr = name;
      actor.setExpr(name);
      actor.squash.kick(-2.5);
    },
    /** a pose kept until it is let go, e.g. hands over the eyes */
    hold(name, on) {
      if (on) actor.actions[name] = { t0: actor.t, dur: 1e9, opts: {}, token: {} };
      else delete actor.actions[name];
      if (name !== "cover") return;
      // the arms are drawn behind the head: in front of it while they cover the eyes
      const { "arm-l": left, "arm-r": right, head } = actor.p;
      clearTimeout(c.lowering);
      if (on) head.el.after(left.el, right.el);
      else c.lowering = setTimeout(() => head.el.before(left.el, right.el), 220);
    },
    move(name, options) {
      MOVES[name]?.(c, options);
    },
    talk(ms) {
      actor.talkUntil = actor.t + ms / 1000;
    },
    /** a tap: a wobble, and a face if there is one to make */
    tap(mood) {
      actor.squash.kick(-5.5);
      actor.tilt.kick(rand(-90, 90));
      if (id === "qolla") actor.spr("wob").kick(pick([-1, 1]) * 240);
      if (mood) actor.setExpr(mood, 2400);
    },
    /** something small of its own, only when nothing else is going on */
    idle() {
      const free = stage.running && !c.job && !actor.acting && !actor.busy && actor.exprName === actor.baseExpr;
      if (free) handle.quirk(pick(QUIRKS[id]));
    },
  };

  await new Promise((drawn) => {
    stage.tick = (dt, t) => {
      drawn();
      if (c.job && !c.job(t)) c.job = null;
    };
  });
  return c;
}
