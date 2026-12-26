/* M360 Cast v1.0, from the characters kit. Kept as delivered: change components/cast/ instead. */
/* M360 cast engine v1.0
 * Small puppet engine for layered SVG characters.
 * - parts:   <g data-part="head" data-pivot="200 212">  -> engine writes transform each frame
 * - chains:  <path data-chain="tail">                   -> rebuilt every frame (follow-through)
 * - faces:   data-eyes / data-brows / data-mouth / data-fx variants switched by expressions
 * Everything runs in one requestAnimationFrame loop, transforms + opacity only.
 */
(function (global) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const TAU = Math.PI * 2, D2R = Math.PI / 180;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const r1 = (v) => Math.round(v * 10) / 10;
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const ease = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
  const svgEl = (tag, attrs = {}, parent) => {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(el);
    return el;
  };
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- spring ---------- */
  class Spring {
    constructor(x = 0, k = 160, d = 16) { this.x = x; this.v = 0; this.t = x; this.k = k; this.d = d; }
    step(dt) { const a = this.k * (this.t - this.x) - this.d * this.v; this.v += a * dt; this.x += this.v * dt; return this.x; }
    kick(v) { this.v += v; return this; }
    set(x) { this.x = this.t = x; this.v = 0; return this; }
  }

  /* ---------- part ---------- */
  class Part {
    constructor(el) {
      this.el = el;
      const p = (el.getAttribute('data-pivot') || '0 0').split(/[ ,]+/).map(Number);
      this.px = p[0]; this.py = p[1];
      this.rest = Number(el.getAttribute('data-rest') || 0);
      this.last = null; this.reset();
    }
    reset() { this.tx = 0; this.ty = 0; this.rot = 0; this.sx = 1; this.sy = 1; this.op = 1; }
    apply() {
      const idle = !this.tx && !this.ty && !this.rot && this.sx === 1 && this.sy === 1;
      const s = idle ? '' : `translate(${r1(this.px + this.tx)} ${r1(this.py + this.ty)}) rotate(${r1(this.rot)}) scale(${r3(this.sx)} ${r3(this.sy)}) translate(${-this.px} ${-this.py})`;
      if (s !== this.last) { this.last = s; s ? this.el.setAttribute('transform', s) : this.el.removeAttribute('transform'); }
      const o = r3(this.op);
      if (o !== this.lastOp) { this.lastOp = o; this.el.style.opacity = o === 1 ? '' : o; }
    }
  }

  /* ---------- chain (tails, cords) ---------- */
  function smooth(pts) {
    let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
    if (pts.length === 2) return d + ` L${r1(pts[1][0])} ${r1(pts[1][1])}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      d += ` Q${r1(pts[i][0])} ${r1(pts[i][1])} ${r1(mx)} ${r1(my)}`;
    }
    const L = pts[pts.length - 1];
    return d + ` L${r1(L[0])} ${r1(L[1])}`;
  }
  class Chain {
    constructor(root, name, cfg) {
      this.cfg = Object.assign({ k: 90, d: 9, follow: 0.85, len: 16 }, cfg);
      this.paths = [...root.querySelectorAll(`[data-chain="${name}"]`)].map((el) => ({ el, from: Number(el.getAttribute('data-from') || 0), w: Number(el.getAttribute('data-w') || 0) }));
      this.end = root.querySelector(`[data-chain-end="${name}"]`);
      this.springs = this.cfg.bends.map(() => new Spring(0, this.cfg.k, this.cfg.d));
      this.wMul = 1; this.lastW = 1;
    }
    update(dt, drive, waveFn, t) {
      const c = this.cfg; let prev = drive;
      for (let i = 0; i < this.springs.length; i++) {
        const s = this.springs[i];
        s.t = prev * (i === 0 ? 1 : c.follow) + (waveFn ? waveFn(i, t) : 0);
        s.step(dt); prev = s.x;
      }
      let a = c.base, x = c.anchor[0], y = c.anchor[1];
      const pts = [[x, y]];
      for (let i = 0; i < c.bends.length; i++) {
        a += c.bends[i] + this.springs[i].x;
        const len = Array.isArray(c.len) ? c.len[i] : c.len;
        x += Math.cos(a * D2R) * len; y += Math.sin(a * D2R) * len;
        pts.push([x, y]);
      }
      for (const p of this.paths) {
        const from = Math.floor(p.from * (pts.length - 1));
        p.el.setAttribute('d', smooth(from ? pts.slice(from) : pts));
      }
      if (Math.abs(this.wMul - this.lastW) > 0.01) {
        this.lastW = this.wMul;
        for (const p of this.paths) if (p.w) p.el.setAttribute('stroke-width', r1(p.w * this.wMul));
      }
      if (this.end) this.end.setAttribute('transform', `translate(${r1(x)} ${r1(y)}) rotate(${r1(a)})`);
      this.tip = [x, y]; this.tipAngle = a;
    }
  }

  /* ---------- actor ---------- */
  class Actor {
    constructor(stage, def, artText) {
      this.stage = stage; this.def = def; this.id = def.id;
      this.g = svgEl('g', { class: 'actor', 'data-id': def.id, tabindex: '0', role: 'button', 'aria-label': def.name });
      this.shadow = svgEl('ellipse', { class: 'shadow', fill: '#000', opacity: '.38' }, stage.shadowLayer);
      this.root = svgEl('g', {}, this.g);
      this.art = svgEl('g', { transform: 'translate(-200 -412)' }, this.root);
      const hb = def.hit || [110, 40, 180, 376];
      svgEl('rect', { x: hb[0], y: hb[1], width: hb[2], height: hb[3], rx: 40, fill: 'transparent' }, this.art);
      const holder = svgEl('g', {}, this.art);
      holder.innerHTML = artText.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
      this.p = {};
      holder.querySelectorAll('[data-part]').forEach((el) => { this.p[el.getAttribute('data-part')] = new Part(el); });
      this.partList = Object.values(this.p);
      this.vars = {};
      for (const k of ['eyes', 'brows', 'mouth']) this.vars[k] = [...holder.querySelectorAll(`[data-${k}]`)];
      this.fxEls = [...holder.querySelectorAll('[data-fx]')].map((el) => ({ el, list: el.getAttribute('data-fx').split(' ') }));
      this.fxnEls = [...holder.querySelectorAll('[data-fxn]')].map((el) => ({ el, list: el.getAttribute('data-fxn').split(' ') }));
      this.chains = {};
      for (const name in def.chains || {}) this.chains[name] = new Chain(holder, name, def.chains[name]);
      this.holder = holder;

      this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.s = 0.6;
      this.grounded = true; this.held = false; this.gi = 0; this.home = { x: 0, gi: 0 };
      this.tilt = new Spring(0, 150, 11); this.squash = new Spring(1, 300, 13); this.face = new Spring(def.face || 1, 120, 16);
      this.pup = [new Spring(0, 260, 22), new Spring(0, 260, 22)];
      this.turn = new Spring(0, 90, 13);
      this.springs = {};
      this.t = 0; this.dt = 0.016;
      this.exprName = 'neutral'; this.exprUntil = 0; this.baseExpr = 'neutral';
      this.talkUntil = 0; this.mouthAt = 0; this.talkMouth = null;
      this.nextBlink = rand(1, 3); this.blinkAt = -9;
      this.actions = {}; this.busy = 0; this.pokes = 0; this.lastPoke = -9;
      this.lookTarget = null; this.lookUntil = 0; this.nextGlance = rand(1, 3);
      this.walk = null; this.tween = null; this.walkPhase = 0; this.walking = false;
      this.nextQuirk = rand(5, 10); this.faceKey = '';
      this.state = {}; // free space for character code
      this.setExpr('neutral');
    }

    /* helpers for character code */
    sp(key, target, k = 170, d = 16) {
      let s = this.springs[key];
      if (!s) s = this.springs[key] = new Spring(target, k, d);
      s.t = target; s.k = k; s.d = d; return s.step(this.dt);
    }
    spr(key, k = 170, d = 16) { return this.springs[key] || (this.springs[key] = new Spring(0, k, d)); }
    u(name) { const A = this.actions[name]; if (!A) return null; return clamp((this.t - A.t0) / A.dur, 0, 1); }
    act(name, ms, opts = {}) {
      const token = {};
      this.actions[name] = { t0: this.t, dur: ms / 1000, opts, token };
      return sleep(ms).then(() => { if (this.actions[name] && this.actions[name].token === token) delete this.actions[name]; });
    }
    get acting() { for (const k in this.actions) return true; return false; }
    get E() { return this._E; }
    setExpr(name, ms = 0) {
      const ex = this.def.expr;
      if (!ex[name]) name = 'neutral';
      this.exprName = name; this._E = Object.assign({ eyes: 'open', brows: 'flat', mouth: this.def.restMouth || 'o', lid: 0, pupil: 1, fx: [] }, ex.neutral, ex[name]);
      this.exprUntil = ms ? this.t + ms / 1000 : 0;
      return this;
    }
    say(text, ms) {
      const words = String(text).length;
      ms = ms || clamp(900 + words * 55, 1400, 4200);
      this.talkUntil = this.t + Math.min(ms / 1000, 0.45 + words * 0.055);
      if (!this.stage.mini || this.stage.opts.bubbles) this.stage.bubble(this, text, ms);
      for (const o of this.stage.actors) if (o !== this) o.glance(this, ms * 0.9);
      return sleep(ms);
    }
    line(key, ms) { const l = this.stage.line(this.id, key); return this.say(l, ms); }
    glance(target, ms) { this.lookTarget = target; this.lookUntil = this.t + ms / 1000; }
    artToStage(ax, ay) {
      const fx = this.s * this.face.x * (2 - this.squash.x), fy = this.s * this.squash.x;
      let dx = (ax - 200) * fx, dy = (ay - 412) * fy;
      const a = this.tilt.x * D2R, c = Math.cos(a), s = Math.sin(a);
      return [this.x + dx * c - dy * s, this.y + dx * s + dy * c];
    }
    headPoint() { const h = this.def.headTop || [200, 60]; return this.artToStage(h[0], h[1]); }
    eyePoint() { const e = this.def.eye || [200, 150]; return this.artToStage(e[0], e[1]); }

    /* movement */
    walkTo(x, speed = 280) {
      this.walk = null;
      return new Promise((res) => { this.walk = { x, speed, res }; });
    }
    hopTo(x, gi = this.gi, dur = 0.7, height = 160) {
      const g = this.stage.grounds[gi];
      return new Promise((res) => {
        this.walk = null; this.grounded = false;
        this.tween = { x0: this.x, y0: this.y, x1: x, y1: g, t0: this.t, dur, height, res, gi };
        this.squash.kick(-3);
      });
    }
    goTo(x, gi = this.gi, speed) {
      if (gi !== this.gi || !this.grounded) return this.hopTo(x, gi);
      return this.walkTo(x, speed);
    }
    goHome(speed) { return this.goTo(this.home.x, this.home.gi, speed); }
    jump(vy = -700, vx = 0) { this.grounded = false; this.vy = vy; this.vx = vx; this.squash.kick(-4); }
    faceTo(dir) { if (this.def.canFlip) this.face.t = dir < 0 ? -1 : 1; }

    poke() {
      if (this.t - this.lastPoke > 4) this.pokes = 0;
      this.pokes++; this.lastPoke = this.t;
      this.squash.kick(-5.5); this.tilt.kick(rand(-90, 90));
      this.stage.lastInput = performance.now();
      for (const o of this.stage.actors) if (o !== this && !o.busy) o.glance(this, 1500);
      if (this.def.onPoke) this.def.onPoke(this, this.pokes);
    }
    hold() {
      this.held = true; this.grounded = false; this.walk = null; this.tween = null;
      if (this.def.onHold) this.def.onHold(this);
    }
    release(vx, vy) {
      this.held = false; this.vx = clamp(vx, -2400, 2400); this.vy = clamp(vy, -2400, 2400);
      const gs = this.stage.grounds; this.gi = gs.findIndex((g) => this.y <= g + 4); if (this.gi < 0) this.gi = gs.length - 1;
      if (this.def.onRelease) this.def.onRelease(this);
    }
    land(speed) {
      this.grounded = true; this.vy = 0;
      const hard = speed > 1300;
      this.squash.kick(-clamp(speed / 120, 2, 12));
      this.stage.dust(this.x, this.y, clamp(speed / 260, 2, 9), this.s);
      if (this.def.onLand) this.def.onLand(this, speed, hard);
    }

    /* main update */
    update(dt, t) {
      this.dt = dt; this.t = t;
      const st = this.stage, def = this.def;
      if (this.exprUntil && t > this.exprUntil) this.setExpr(this.baseExpr);

      // ---- movement
      const gY = st.grounds[this.gi] ?? st.grounds[0];
      this.walking = false;
      if (this.tween) {
        const T = this.tween, u = clamp((t - T.t0) / T.dur, 0, 1);
        const px = this.x;
        this.x = lerp(T.x0, T.x1, ease(u));
        this.y = lerp(T.y0, T.y1, u) - Math.sin(u * Math.PI) * T.height;
        this.vx = (this.x - px) / dt;
        if (u >= 1) { this.tween = null; this.gi = T.gi; this.y = T.y1; this.land(700); T.res(); }
      } else if (this.held) {
        const tx = st.pointer[0] + this.grab[0], ty = st.pointer[1] + this.grab[1];
        const px = this.x, py = this.y;
        const k = Math.min(1, dt * 22);
        this.x += (tx - this.x) * k; this.y += (ty - this.y) * k;
        this.vx = lerp(this.vx, (this.x - px) / dt, 0.35); this.vy = lerp(this.vy, (this.y - py) / dt, 0.35);
      } else if (!this.grounded) {
        this.vy += 2300 * dt; this.x += this.vx * dt; this.y += this.vy * dt;
        if (this.y >= gY) { this.y = gY; const sp = this.vy; if (sp > 650) { this.vy = -sp * 0.32; this.squash.kick(-6); this.stage.dust(this.x, this.y, 3, this.s); } else this.land(Math.max(sp, this.peak || 0)); }
        this.peak = Math.max(this.peak || 0, this.vy);
        if (this.grounded) this.peak = 0;
      } else if (this.walk) {
        const W = this.walk, d = W.x - this.x, dir = Math.sign(d);
        if (Math.abs(d) < 4) { this.x = W.x; this.walk = null; this.vx = 0; W.res(); }
        else { this.x += dir * Math.min(Math.abs(d), W.speed * dt); this.vx = dir * W.speed; this.walking = true; this.faceTo(dir); this.walkPhase += dt * W.speed / 26; }
        this.y = gY;
      } else {
        this.vx *= Math.exp(-9 * dt); this.x += this.vx * dt; this.y = gY;
      }
      const m = 60 * this.s / 0.6;
      if (this.x < m) { this.x = m; this.vx = Math.abs(this.vx) * 0.5; }
      if (this.x > st.W - m) { this.x = st.W - m; this.vx = -Math.abs(this.vx) * 0.5; }
      if (this.y < 60) { this.y = 60; this.vy = Math.abs(this.vy) * 0.3; }

      // ---- body springs
      this.tilt.t = this.held ? clamp(-this.vx * 0.022, -40, 40) : this.walking ? Math.sign(this.vx) * 3 : (this.tiltBias || 0);
      this.squash.t = 1 + (this.squashBias || 0);
      this.tilt.step(dt); this.squash.step(dt); this.face.step(dt);
      if (!this.held && this.grounded && !this.walking && !this.walk) this.faceTo(def.face || 1);

      // ---- gaze
      let target = null;
      if (this.lookTarget && t < this.lookUntil) target = this.lookTarget instanceof Actor ? this.lookTarget.eyePoint() : this.lookTarget;
      else if (st.pointerActive()) target = st.pointer;
      else if (t > this.nextGlance) {
        this.nextGlance = t + rand(2, 4.5);
        const others = st.actors.filter((o) => o !== this);
        this.lookTarget = Math.random() < 0.45 ? null : pick(others); this.lookUntil = t + rand(1.2, 2.6);
      }
      const ep = this.eyePoint();
      let gx = 0, gy = 0;
      if (target) {
        const dx = target[0] - ep[0], dy = target[1] - ep[1], dd = Math.hypot(dx, dy) || 1;
        const m2 = Math.min(1, dd / (140 * this.s));
        gx = dx / dd * m2; gy = dy / dd * m2;
      }
      if (this.face.x < 0) gx = -gx;
      const pm = def.pupilMax || 6;
      this.pup[0].t = gx * pm; this.pup[1].t = gy * pm * 0.8;
      this.pup[0].step(dt); this.pup[1].step(dt);
      this.turn.t = gx; this.turn.step(dt);
      this.gaze = [gx, gy];

      // ---- blink
      if (t > this.nextBlink) { this.blinkAt = t; this.nextBlink = t + (Math.random() < 0.18 ? 0.25 : rand(2.2, 5.5)); }
      const bu = (t - this.blinkAt) / 0.16;
      const blink = bu >= 0 && bu <= 1 ? Math.sin(bu * Math.PI) : 0;

      // ---- talking mouth
      const talking = t < this.talkUntil;
      if (talking && t > this.mouthAt) { this.mouthAt = t + rand(0.07, 0.14); this.talkMouth = pick(def.talkMouths || ['open', 'o']); }
      this.talking = talking;

      // ---- faces
      const E = this._E;
      const fx = E.fx.concat(this.extraFx || []);
      const mouth = talking && !E.lockMouth ? this.talkMouth : E.mouth;
      const key = `${E.eyes}|${E.brows}|${mouth}|${fx.join(',')}`;
      if (key !== this.faceKey) {
        this.faceKey = key;
        const show = (els, k, v) => { for (const el of els) el.style.display = el.getAttribute(`data-${k}`) === v ? '' : 'none'; };
        show(this.vars.eyes, 'eyes', E.eyes); show(this.vars.brows, 'brows', E.brows); show(this.vars.mouth, 'mouth', mouth);
        for (const f of this.fxEls) f.el.style.display = f.list.some((x) => fx.includes(x)) ? '' : 'none';
        for (const f of this.fxnEls) f.el.style.display = f.list.some((x) => fx.includes(x)) ? 'none' : '';
      }

      // ---- parts
      for (const p of this.partList) p.reset();
      this.breath = Math.sin(t * TAU * (def.breath || 0.4) + (def.phase || 0));
      if (def.animate) def.animate(this, dt, t);
      const lidV = Math.max(this.lidOverride ?? E.lid, blink);
      for (const n of ['lid', 'lid-l', 'lid-r']) if (this.p[n]) { this.p[n].sy = Math.max(0.001, lidV); }
      if (this.p.pupils) { const P = this.p.pupils; P.tx += this.pup[0].x; P.ty += this.pup[1].x; P.sx *= E.pupil; P.sy *= E.pupil; }
      for (const p of this.partList) p.apply();

      // ---- root + shadow
      const sy = this.squash.x, sx = 2 - sy;
      this.root.setAttribute('transform', `translate(${r1(this.x)} ${r1(this.y)}) rotate(${r1(this.tilt.x)}) scale(${r3(this.s * this.face.x * sx)} ${r3(this.s * sy)})`);
      const gyN = this.held || !this.grounded ? (st.grounds.find((g) => this.y <= g + 4) ?? st.grounds[st.grounds.length - 1]) : this.y;
      const h = clamp((gyN - this.y) / 400, 0, 1);
      this.shadow.setAttribute('cx', r1(this.x)); this.shadow.setAttribute('cy', r1(gyN + 2));
      this.shadow.setAttribute('rx', r1((def.shadow || 82) * this.s * (1 - h * 0.6) * sx)); this.shadow.setAttribute('ry', r1(11 * this.s * (1 - h * 0.6)));
      this.shadow.setAttribute('opacity', r3(0.38 * (1 - h * 0.7)));
    }
  }

  /* ---------- particles ---------- */
  const FX = {
    dust(p, dt) { p.age += dt; const u = p.age / p.life; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; p.el.setAttribute('transform', `translate(${r1(p.x)} ${r1(p.y)}) scale(${r3(p.sc * (0.6 + u * 1.4))})`); p.el.style.opacity = r3((1 - u) * 0.75); return u < 1; },
    float(p, dt) { p.age += dt; const u = p.age / p.life; p.x += (p.vx + Math.sin(p.age * 6 + p.ph) * 22) * dt; p.y += p.vy * dt; p.el.setAttribute('transform', `translate(${r1(p.x)} ${r1(p.y)}) scale(${r3(p.sc * Math.min(1, u * 6))}) rotate(${r1(Math.sin(p.age * 5) * 12)})`); p.el.style.opacity = r3(u < 0.7 ? 1 : (1 - u) / 0.3); return u < 1; },
    pop(p, dt) { p.age += dt; const u = p.age / p.life; const s = p.sc * Math.sin(Math.min(1, u * 1.4) * Math.PI); p.el.setAttribute('transform', `translate(${r1(p.x)} ${r1(p.y)}) rotate(${r1(u * 90)}) scale(${r3(Math.max(0.01, s))})`); return u < 1; },
    drop(p, dt) { p.age += dt; p.vy += 1800 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const u = p.age / p.life; p.el.setAttribute('transform', `translate(${r1(p.x)} ${r1(p.y)}) scale(${r3(p.sc)})`); p.el.style.opacity = r3(1 - u); return u < 1 && p.y < p.floor; },
  };
  const ART = {
    dust: '<circle r="14" fill="#d9c3a0"/>',
    heart: '<path d="M0 10 C-16 0 -12 -14 -4 -11 Q0 -9 0 -5 Q0 -9 4 -11 C12 -14 16 0 0 10 Z" fill="#e8475a" stroke="#7a1a24" stroke-width="1.5"/>',
    note: '<text font-family="Georgia,serif" font-size="30" font-weight="700" fill="#f7c355" text-anchor="middle">♪</text>',
    star: '<path d="M0 -14 L4 -4 L14 0 L4 4 L0 14 L-4 4 L-14 0 L-4 -4 Z" fill="#fff3c4"/>',
    spark: '<path d="M0 -10 L3 -3 L10 0 L3 3 L0 10 L-3 3 L-10 0 L-3 -3 Z" fill="#f7c355"/>',
    drop: '<path d="M0 -8 Q6 0 0 5 Q-6 0 0 -8 Z" fill="#9fd7ff" stroke="#3a7fb0" stroke-width="1.2"/>',
    knock: '<text font-family="Cinzel,Georgia,serif" font-size="22" font-weight="900" fill="#f7c355" text-anchor="middle" letter-spacing="2">KNOCK</text>',
    coin: '<g><circle r="13" fill="url(#st-gold)" stroke="#7a4a10" stroke-width="2"/><circle r="9" fill="none" stroke="#fff1b0" stroke-width="1.2" opacity=".7"/><text y="4.5" text-anchor="middle" font-family="Cinzel,serif" font-weight="900" font-size="12" fill="#6b3f08">M</text></g>',
  };

  /* ---------- stage ---------- */
  class Stage {
    constructor(wrap, opts = {}) {
      this.wrap = wrap; this.opts = opts; this.lang = 'en'; this.lines = opts.lines || {};
      this.mini = !!opts.mini; // mini: one character, no floor, no input, eyes follow the cursor anywhere on the page
      this.svg = svgEl('svg', { class: 'stage-svg', role: 'img', 'aria-label': 'M360 characters stage' });
      if (this.mini) this.svg.setAttribute('style', 'display:block;width:100%;height:100%;overflow:visible;pointer-events:none');
      wrap.prepend(this.svg);
      const defs = svgEl('defs', {}, this.svg);
      defs.innerHTML = `
        <linearGradient id="st-gold" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#fff1b0"/><stop offset=".5" stop-color="#f3ae1c"/><stop offset="1" stop-color="#b9780f"/></linearGradient>
        <radialGradient id="st-spot" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#f3ae1c" stop-opacity=".16"/><stop offset="1" stop-color="#f3ae1c" stop-opacity="0"/></radialGradient>
        <linearGradient id="st-wall" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0c0906"/><stop offset="1" stop-color="#1a130b"/></linearGradient>
        <linearGradient id="st-floor" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2a1f12"/><stop offset="1" stop-color="#120d07"/></linearGradient>`;
      this.bgLayer = svgEl('g', { class: 'bg' }, this.svg);
      this.dimLayer = svgEl('g', { class: 'dim' }, this.svg);
      this.shadowLayer = svgEl('g', {}, this.svg);
      this.actorLayer = svgEl('g', {}, this.svg);
      this.fxLayer = svgEl('g', { class: 'fx' }, this.svg);
      this.overlay = svgEl('g', { class: 'overlay' }, this.svg);
      this.bubbleLayer = document.createElement('div'); this.bubbleLayer.className = 'bubbles'; wrap.appendChild(this.bubbleLayer);
      this.actors = []; this.byId = {}; this.parts = []; this.bubbles = new Map();
      this.pointer = [0, 0]; this.pointerAt = -1e9; this.lastInput = performance.now();
      this.credits = 0; this.knocks = []; this.t = 0; this.running = false; this.visible = true;
      this.listeners = {};
      // safe defaults; the full cast (M360Cast.install) replaces these with real scenes and effects
      this.scene = () => Promise.resolve(); this.stars = () => {}; this.flash = () => {};
      this.layout();
      if (this.mini) {
        this._pm = (e) => { this.pointer = this.toSvg(e.clientX, e.clientY); this.pointerAt = performance.now(); };
        window.addEventListener('pointermove', this._pm, { passive: true });
        if (opts.interactive) {
          this.svg.style.pointerEvents = 'auto'; this.svg.style.cursor = 'pointer';
          this.svg.addEventListener('pointerdown', (e) => { const a = this.actors[0]; if (a && !a.busy && e.target.closest('.actor')) a.poke(); });
        }
      } else this.bindInput();
      this.ro = new ResizeObserver(() => this.layout()); this.ro.observe(wrap);
      this.io = new IntersectionObserver((es) => { this.visible = es[0].isIntersecting; if (this.visible) this.start(); });
      this.io.observe(wrap);
      this._vis = () => { if (!document.hidden) this.start(); };
      document.addEventListener('visibilitychange', this._vis);
    }
    destroy() {
      this.dead = true; this.ro.disconnect(); this.io.disconnect();
      document.removeEventListener('visibilitychange', this._vis);
      if (this._pm) window.removeEventListener('pointermove', this._pm);
      this.svg.remove(); this.bubbleLayer.remove();
    }
    on(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
    emit(ev, ...a) { (this.listeners[ev] || []).forEach((f) => f(...a)); }
    line(id, key) {
      const L = this.lines[id]?.[key]; if (!L) return key;
      const v = Array.isArray(L) ? pick(L) : L;
      return typeof v === 'string' ? v : (v[this.lang] || v.en);
    }

    layout() {
      if (this.mini) {
        if (this.W) return;
        this.W = 400; this.H = 440; this.grounds = [420]; this.scale = 1; this.narrow = false;
        this.svg.setAttribute('viewBox', '0 0 400 440');
        for (const a of this.actors) { a.home = { x: 200, gi: 0 }; a.s = a.def.size || 1; a.x = 200; a.gi = 0; a.y = 420; a.grounded = true; }
        return;
      }
      const w = this.wrap.clientWidth || 1000;
      const narrow = w < 720;
      if (narrow === this.narrow && this.W) return;
      this.narrow = narrow;
      if (narrow) { this.W = 720; this.H = 1160; this.grounds = [545, 1110]; this.scale = 0.8; }
      else { this.W = 1200; this.H = 620; this.grounds = [585]; this.scale = 0.8; }
      this.svg.setAttribute('viewBox', `0 0 ${this.W} ${this.H}`);
      this.drawBg();
      const homes = narrow
        ? { guardian: [185, 0], bissa: [530, 0], hudhud: [215, 1], qolla: [530, 1] }
        : { guardian: [165, 0], bissa: [450, 0], hudhud: [745, 0], qolla: [1045, 0] };
      for (const a of this.actors) {
        const h = homes[a.id] || [this.W / 2, 0];
        a.home = { x: h[0], gi: h[1] }; a.s = this.scale * (a.def.size || 1);
        a.x = h[0]; a.gi = h[1]; a.y = this.grounds[h[1]]; a.grounded = true; a.vx = a.vy = 0; a.walk = null; a.tween = null;
      }
    }
    drawBg() {
      const W = this.W, H = this.H, g = this.bgLayer; g.innerHTML = '';
      svgEl('rect', { width: W, height: H, fill: 'url(#st-wall)' }, g);
      // faint wall frieze: ankh, eye, scarab, feather — repeated, very low contrast
      const frieze = svgEl('g', { opacity: '.07', fill: 'none', stroke: '#f3ae1c', 'stroke-width': '3', 'stroke-linecap': 'round' }, g);
      const icons = [
        'M0 -18 a8 10 0 1 1 0.1 0 M0 -8 V20 M-12 0 H12',
        'M-16 0 Q0 -12 16 0 Q0 12 -16 0 Z M0 0 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 M-6 8 Q-8 18 -2 22',
        'M0 -14 a9 12 0 1 1 -0.1 0 M-9 -4 L-18 -10 M9 -4 L18 -10 M-9 6 L-18 12 M9 6 L18 12',
        'M0 22 Q-10 0 0 -22 Q10 0 0 22 M0 -18 V20',
      ];
      for (const gy of this.grounds) {
        const top = gy - (this.narrow ? 470 : 500);
        for (let x = 50, i = 0; x < W; x += 90, i++) svgEl('path', { d: icons[i % 4], transform: `translate(${x} ${top + 40})` }, frieze);
        svgEl('path', { d: `M0 ${top + 72} H${W} M0 ${top + 8} H${W}`, opacity: '.6' }, frieze);
        svgEl('rect', { x: 0, y: gy - 6, width: W, height: (this.narrow && gy === this.grounds[0]) ? 70 : H - gy + 6, fill: 'url(#st-floor)' }, g);
        svgEl('path', { d: `M0 ${gy - 6} H${W}`, stroke: '#f3ae1c', 'stroke-opacity': '.25', 'stroke-width': '2' }, g);
        const tiles = svgEl('g', { stroke: '#f3ae1c', 'stroke-opacity': '.06', 'stroke-width': '2' }, g);
        for (let x = -40; x < W + 40; x += 120) svgEl('path', { d: `M${x} ${gy - 6} L${x - 30} ${gy + 60}` }, tiles);
      }
      const homes = this.narrow ? [[185, 0], [530, 0], [215, 1], [530, 1]] : [[165, 0], [450, 0], [745, 0], [1045, 0]];
      for (const [x, gi] of homes) svgEl('ellipse', { cx: x, cy: this.grounds[gi] - 150, rx: 220, ry: 260, fill: 'url(#st-spot)' }, g);
    }

    add(def, art) {
      const a = new Actor(this, def, art);
      this.actors.push(a); this.byId[def.id] = a; this.actorLayer.appendChild(a.g);
      if (this.mini) { a.g.style.outline = 'none'; if (!this.opts.interactive) { a.g.removeAttribute('tabindex'); a.g.removeAttribute('role'); } }
      this.W = 0; this.narrow = undefined; this.layout();
      return a;
    }
    sortActors() {
      const list = [...this.actors].sort((a, b) => (a.z || 0) - (b.z || 0) || a.y - b.y);
      list.forEach((a) => this.actorLayer.appendChild(a.g));
    }

    /* coords */
    toSvg(cx, cy) { const pt = this.svg.createSVGPoint(); pt.x = cx; pt.y = cy; const p = pt.matrixTransform(this.svg.getScreenCTM().inverse()); return [p.x, p.y]; }
    toWrap(x, y) { const pt = this.svg.createSVGPoint(); pt.x = x; pt.y = y; const p = pt.matrixTransform(this.svg.getScreenCTM()); const r = this.wrap.getBoundingClientRect(); return [p.x - r.left, p.y - r.top]; }
    pointerActive() { return performance.now() - this.pointerAt < 2500; }

    /* input */
    bindInput() {
      const svg = this.svg; let cand = null, down = null, dragging = false, hist = [];
      svg.addEventListener('pointerdown', (e) => {
        this.lastInput = performance.now();
        const p = this.toSvg(e.clientX, e.clientY); this.pointer = p; this.pointerAt = performance.now();
        const coin = e.target.closest('.coin');
        if (coin) { this.collect(coin.__p); return; }
        const g = e.target.closest('.actor');
        if (g) {
          cand = this.byId[g.getAttribute('data-id')]; down = p; dragging = false; hist = [[p, performance.now()]];
          svg.setPointerCapture(e.pointerId); e.preventDefault();
        } else this.knock(p);
      });
      svg.addEventListener('pointermove', (e) => {
        const p = this.toSvg(e.clientX, e.clientY); this.pointer = p; this.pointerAt = performance.now();
        if (cand) {
          hist.push([p, performance.now()]); if (hist.length > 6) hist.shift();
          if (!dragging && Math.hypot(p[0] - down[0], p[1] - down[1]) > 10 && !cand.busy) {
            dragging = true; cand.grab = [cand.x - p[0], cand.y - p[1]]; cand.hold(); cand.z = 10; this.sortActors(); this.svg.classList.add('dragging');
          }
        } else if (e.pointerType === 'mouse') {
          const g = e.target.closest('.actor');
          if (g) { const a = this.byId[g.getAttribute('data-id')]; if (a.def.onRub) a.def.onRub(a, p); }
        }
      });
      const up = () => {
        if (!cand) return;
        if (dragging) {
          const a = hist[0], b = hist[hist.length - 1]; const dt = Math.max(16, b[1] - a[1]) / 1000;
          cand.release((b[0][0] - a[0][0]) / dt, (b[0][1] - a[0][1]) / dt); cand.z = 0;
          setTimeout(() => this.sortActors(), 600); this.svg.classList.remove('dragging');
        } else if (!cand.busy) cand.poke();
        cand = null; dragging = false;
      };
      svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
      svg.addEventListener('pointerleave', () => { this.pointerAt = -1e9; });
      svg.addEventListener('keydown', (e) => {
        const g = e.target.closest && e.target.closest('.actor');
        if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const a = this.byId[g.getAttribute('data-id')]; if (!a.busy) a.poke(); }
      });
    }
    knock(p) {
      const now = performance.now();
      this.knocks = this.knocks.filter((k) => now - k < 1600); this.knocks.push(now);
      this.spawn('knock', p[0], p[1], { kind: 'float', vy: -40, life: 0.9, sc: 0.8 + this.knocks.length * 0.15 });
      for (const a of this.actors) if (!a.busy) { a.glance(p, 900); a.squash.kick(-1); }
      this.emit('knock', this.knocks.length, p);
    }

    /* particles */
    spawn(type, x, y, o = {}) {
      const el = svgEl('g', { class: type === 'coin' ? 'coin' : '' }, this.fxLayer);
      el.innerHTML = ART[type] || ART.spark;
      const p = Object.assign({ type, el, x, y, vx: 0, vy: 0, age: 0, life: 1, sc: 1, ph: rand(0, 6), kind: 'float' }, o);
      el.__p = p; this.parts.push(p); return p;
    }
    dust(x, y, n = 4, s = 0.6) {
      for (let i = 0; i < n; i++) this.spawn('dust', x + rand(-40, 40) * s, y - 4, { kind: 'dust', vx: rand(-260, 260) * s, vy: rand(-90, -20), life: rand(0.45, 0.8), sc: rand(0.35, 0.7) * s / 0.6 });
    }
    burst(type, x, y, n = 6, o = {}) {
      for (let i = 0; i < n; i++) this.spawn(type, x + rand(-30, 30), y + rand(-20, 20), Object.assign({ kind: 'float', vx: rand(-40, 40), vy: rand(-140, -70), life: rand(1, 1.6), sc: rand(0.6, 1) }, o));
    }
    coins(x, y, n = 8, spread = 1) {
      for (let i = 0; i < n; i++) {
        const gi = this.grounds.findIndex((g) => y <= g);
        this.spawn('coin', x, y, { kind: 'coin', vx: rand(-420, 420) * spread, vy: rand(-1050, -650), life: 99, floor: this.grounds[gi < 0 ? 0 : gi], spin: rand(6, 14), sc: 1 });
      }
    }
    collect(p) {
      if (!p || p.collecting) return;
      p.collecting = true; p.kind = 'fly'; p.age = 0; p.x0 = p.x; p.y0 = p.y;
      const hud = this.opts.hud; if (hud) { const r = hud.getBoundingClientRect(); const t = this.toSvg(r.left + 18, r.top + r.height / 2); p.tx = t[0]; p.ty = t[1]; } else { p.tx = this.W - 40; p.ty = 30; }
    }
    stepParts(dt) {
      this.parts = this.parts.filter((p) => {
        let alive;
        if (p.kind === 'coin') {
          p.age += dt; p.vy += 2100 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.x < 20 || p.x > this.W - 20) p.vx = -p.vx;
          if (p.y > p.floor - 14) { p.y = p.floor - 14; if (Math.abs(p.vy) > 160) { p.vy = -p.vy * 0.45; p.vx *= 0.7; } else { p.vy = 0; p.vx *= 0.9; } }
          if (p.age > 3.6) this.collect(p);
          const spin = Math.cos(p.age * p.spin);
          p.el.setAttribute('transform', `translate(${r1(p.x)} ${r1(p.y)}) scale(${r3(Math.max(0.15, Math.abs(spin)))} 1)`);
          alive = true;
        } else if (p.kind === 'fly') {
          p.age += dt; const u = clamp(p.age / 0.55, 0, 1), e = ease(u);
          const x = lerp(p.x0, p.tx, e), y = lerp(p.y0, p.ty, e) - Math.sin(u * Math.PI) * 120;
          p.el.setAttribute('transform', `translate(${r1(x)} ${r1(y)}) scale(${r3(1 - u * 0.4)})`);
          if (u >= 1) { this.credits += 10; this.emit('credits', this.credits); alive = false; } else alive = true;
        } else alive = FX[p.kind](p, dt);
        if (!alive) p.el.remove();
        return alive;
      });
    }

    /* bubbles */
    bubble(actor, text, ms) {
      let b = this.bubbles.get(actor);
      if (!b) { b = document.createElement('div'); b.className = 'bubble'; this.bubbleLayer.appendChild(b); this.bubbles.set(actor, b); }
      b.textContent = text; b.dir = this.lang === 'ar' ? 'rtl' : 'ltr';
      b.classList.remove('out'); b.classList.add('in'); b.style.setProperty('--pop', Math.random() < 0.5 ? '-3deg' : '3deg');
      clearTimeout(b._t); b._t = setTimeout(() => { b.classList.remove('in'); b.classList.add('out'); }, ms);
      b._actor = actor; this.placeBubble(b);
    }
    placeBubble(b) {
      const [hx, hy] = b._actor.headPoint(); const [x, y] = this.toWrap(hx, hy);
      const W = this.wrap.clientWidth, bw = b.offsetWidth || 160;
      const left = clamp(x - bw / 2, 6, W - bw - 6);
      b.style.transform = `translate(${Math.round(left)}px, ${Math.round(y - b.offsetHeight - 10)}px)`;
      b.style.setProperty('--tail', `${clamp(x - left, 16, bw - 16)}px`);
    }

    /* loop */
    start() {
      if (this.running) return; this.running = true; let last = performance.now();
      const loop = (now) => {
        if (this.dead || !this.visible || document.hidden) { this.running = false; return; }
        const dt = Math.min(0.033, (now - last) / 1000); last = now; this.t += dt;
        for (const a of this.actors) a.update(dt, this.t);
        this.stepParts(dt);
        for (const [, b] of this.bubbles) if (b.classList.contains('in')) this.placeBubble(b);
        if (this.tick) this.tick(dt, this.t);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  }

  global.M360 = { Stage, Actor, Spring, Chain, Part, svgEl, clamp, lerp, rand, pick, sleep, ease, REDUCED, TAU, D2R };
})(window);
