/* M360 Cast v1.0, from the characters kit. Kept as delivered: change components/cast/ instead. */
/* M360 cast v1.0: the four characters, their lines, quirks, the ensemble scenes and mount(). */
(function (global) {
  'use strict';
  const { clamp, lerp, rand, pick, sleep, ease, svgEl, REDUCED } = global.M360;
  const S = (x) => Math.sin(x);

  /* ------------------------------------------------------------------ lines */
  const L = (en, ar) => ({ en, ar });
  const LINES = {
    guardian: {
      poke1: [L("psst. yes you. don't scream.", 'بص. إنت. متصرخش.'), L('oh! a visitor!', 'أوه! زيارة!')],
      poke2: L("AH! oh. it's you.", 'آه! آه ده إنت.'),
      poke3: L('Shhh! Not yet.', 'هششش! مش دلوقتي.'),
      poke4: L("Knock once more and I'm telling the pharaoh.", 'خبّط تاني وهقول للفرعون.'),
      held: [L("PUT ME DOWN, I'M ANCIENT", 'نزّلني! أنا أثري!'), L('my bandages!!', 'اللفافات بتاعتي!!')],
      land: [L('...ow. 3,000 years and nobody threw me.', '...آي. ٣٠٠٠ سنة ومحدش رماني.'), L('I saw the whole tomb spin.', 'شفت المقبرة كلها بتلف.')],
      soft: L('I meant to do that.', 'كنت قاصد.'),
      trip: L('oop. stepped on my own bandage.', 'أوبس. دُست على اللفافة بتاعتي.'),
      whistle: L('♪ nothing to see here ♪', '♪ مفيش حاجة هنا ♪'),
      peek: L('...is he watching?', '...هو بيبص؟'),
      awake: L("I'M AWAKE. I'm guarding.", 'صاحي! صاحي. أنا بحرس.'),
      mission: L('A MISSION?!', 'مهمة؟!'),
      rain: L('CREDITS!', 'كريدت!'),
      uhoh: L("he's coming... hide!", 'جاي... استخبوا!'),
      close: L('...that was close.', '...كانت قريبة.'),
      leak: L('psst... the game has 27 governorates.', 'بص... اللعبة فيها ٢٧ محافظة.'),
      photo: L('say "koshary"!', 'قولوا "كشري"!'),
    },
    bissa: {
      poke1: [L('I know a shortcut.', 'أنا عارفة طريق مختصر.'), L('mrrp?', 'مرررب؟')],
      poke2: L('hsss.', 'هسسس.'),
      poke3: L('*ignores you professionally*', '*بتتجاهلك باحترافية*'),
      poke4: L('one more and I bite.', 'كمان واحدة وهعض.'),
      poke5: L('gotcha. you blinked.', 'مسكتك. رمشت.'),
      held: [L('I will remember this.', 'هفتكرلك دي.'), L('put. me. down.', 'نزّلني. حالًا.')],
      land: [L('nailed it.', 'مظبوطة.'), L('cats always land on their feet. obviously.', 'القطط دايمًا بتنزل على رجليها. طبعًا.')],
      pet: [L('prrrrr...', 'خررررر...'), L('ok. you may stay.', 'ماشي. ممكن تفضل.')],
      blep: L('blep.', 'بلب.'),
      mission: L('I know a shortcut.', 'أنا عارفة طريق مختصر.'),
      rain: L('mine. mine. also mine.', 'بتاعي. بتاعي. وده كمان.'),
      bomb: L('worth it.', 'تستاهل.'),
      stalk: L('...', '...'),
      pounce: L('TAIL!', 'ديل!'),
      leak: L('I knew that already.', 'كنت عارفة.'),
    },
    hudhud: {
      poke1: [L('Hear ye, explorer!', 'اسمعوا يا مستكشفين!'), L('Yes? An appointment is required.', 'نعم؟ لازم ميعاد.')],
      poke2: L('Do you MIND?', 'لو سمحت؟!'),
      poke3: L('I am a messenger, not a button!', 'أنا ساعي بريد، مش زرار!'),
      poke4: L('NEW MISSION: stop poking me.', 'مهمة جديدة: بطّل تزغزغني.'),
      ahem: L('ahem.', 'إحم.'),
      ahem2: L('ahem. AHEM. testing.', 'إحم. إحم! تجربة.'),
      held: [L('UNHAND ME!', 'سيبني!'), L('this is NOT the official route!', 'ده مش الطريق الرسمي!')],
      land: L('...my monocle. MY MONOCLE.', '...المونوكل. المونوكل بتاعي!'),
      soft: L('...as planned.', '...زي ما خططت.'),
      announce: L('Hear ye! New mission!', 'اسمعوا! مهمة جديدة!'),
      rain: L('+100 credits. Officially.', '+١٠٠ كريدت. رسميًا.'),
      bomb: L('BISSA!', 'بِسّة!'),
      pose: L('My good side, please.', 'الجنب الحلو لو سمحت.'),
      leak: L('I HEARD THAT. that was classified.', 'سمعت! ده سر رسمي.'),
      pounce: L('HOW DARE YOU', 'إزاي تجرؤي'),
    },
    qolla: {
      poke1: [L('hehe, cold!', 'هيهي، ساقعة!'), L('*sloshes happily*', '*بتتهز بسعادة*')],
      poke2: L('never empty~', 'عمري ما أفضى~'),
      poke3: L('whoaaaa', 'وااااه'),
      poke4: L('fine, FINE, take credits!', 'خلاص خلاص، خد كريدت!'),
      held: L("I'm full of water!!", 'أنا مليانة مية!!'),
      land: L('...still cold. still full.', '...لسه ساقعة. لسه مليانة.'),
      soft: L('boing.', 'بوينج.'),
      rain1: L('Credits for everyone!', 'كريدت للكل!'),
      mission: L('Credits ready!', 'الكريدت جاهز!'),
      hum: L('♪ la la la ♪', '♪ لا لا لا ♪'),
      sweat: L("I'm not sweating, I'm cooling the water.", 'أنا مش بعرق، أنا بساقع المية.'),
      bomb: L('hehe', 'هيهي'),
      leak: L('no way!!', 'لا يا شيخ!!'),
      qena: L('made in Qena, by real hands.', 'صنع في قنا، بإيدين بجد.'),
    },
  };
  const MISSIONS = [
    { place: L('ASWAN', 'أسوان'), text: L('Aswan: photograph a Nubian door.', 'أسوان: صوّر باب نوبي.') },
    { place: L('LUXOR', 'الأقصر'), text: L('Luxor: catch a felucca at sunset.', 'الأقصر: صوّر فلوكة وقت الغروب.') },
    { place: L('CAIRO', 'القاهرة'), text: L('Cairo: find the oldest koshary shop downtown.', 'القاهرة: لاقي أقدم محل كشري في وسط البلد.') },
    { place: L('SIWA', 'سيوة'), text: L('Siwa: float in a salt lake.', 'سيوة: اعوم في بحيرة ملح.') },
    { place: L('ALEX', 'إسكندرية'), text: L('Alexandria: eat fish by the Qaitbay citadel.', 'إسكندرية: كُل سمك جنب قلعة قايتباي.') },
    { place: L('SINAI', 'سيناء'), text: L('Sinai: watch sunrise from the mountain.', 'سيناء: اتفرج على الشروق من فوق الجبل.') },
  ];

  /* ------------------------------------------------------------ guardian */
  const guardian = {
    id: 'guardian', name: 'The Guardian', eye: [172, 112], headTop: [200, 28], breath: 0.42, shadow: 80, pupilMax: 6, hit: [96, 24, 220, 392],
    talkMouths: ['open', 'wide', 'o', 'open', 'flat', 'o'], restMouth: 'o',
    expr: {
      neutral: { eyes: 'open', brows: 'flat', mouth: 'o' },
      happy: { eyes: 'happy', brows: 'up', mouth: 'smile', fx: ['blush'] },
      excited: { brows: 'up', mouth: 'wide', pupil: 1.18, fx: ['sparkle'] },
      scared: { brows: 'worried', mouth: 'wide', pupil: 0.62, fx: ['sweat'] },
      smug: { lid: 0.5, brows: 'down', mouth: 'smirk' },
      sad: { lid: 0.35, brows: 'worried', mouth: 'frown' },
      angry: { lid: 0.3, brows: 'down', mouth: 'flat', fx: ['anger'] },
      sleepy: { eyes: 'closed', mouth: 'o', fx: ['zzz'] },
      dizzy: { eyes: 'swirl', brows: 'worried', mouth: 'wobble' },
      shush: { brows: 'up', mouth: 'o', fx: ['shush'], lockMouth: true },
      innocent: { lid: 0.2, brows: 'up', mouth: 'o', lockMouth: true },
    },
    chains: { tail: { anchor: [244, 298], base: 2, bends: [0, 22, 30, 4, -40, -30], len: 17, k: 60, d: 7, follow: 0.9 } },
    animate(a, dt, t) {
      // parts that a version of the art doesn't have are simply skipped
      const P = a.pp || (a.pp = new Proxy(a.p, { get: (o, k) => o[k] || o['__' + String(k)] || (o['__' + String(k)] = {}) }));
      const b = a.breath, ex = a.exprName, st = a.state;
      const held = a.held, air = !a.grounded && !held;
      P.upper.sy = 1 + b * 0.014 * (st.crouch ? 0 : 1) - (st.crouch ? 0.13 : 0);
      P.upper.rot = a.sp('lean', (a.walking ? S(a.walkPhase) * 3 : 0) + (st.lean || 0));
      const shiver = ex === 'scared' ? S(t * 55) * 1.3 : 0;
      P.head.rot = a.sp('hr', a.turn.x * 6 + S(t * 0.8) * 1.6 + (st.headTilt || 0) + (ex === 'innocent' ? S(t * 2) * 5 : 0)) + shiver;
      P.head.tx = a.turn.x * 4; P.head.ty = -b * 1.6 - (a.walking ? Math.abs(S(a.walkPhase)) * 5 : 0);
      let al = S(t * 1.3) * 3, ar = -S(t * 1.3 + 1) * 3;
      if (held || air) { al = 105 + S(t * 17) * 30; ar = -105 - S(t * 17 + 1) * 30; }
      if (a.walking) { al = S(a.walkPhase) * 24; ar = S(a.walkPhase) * 24; }
      if (a.u('wave') !== null) ar = -131 + S(t * 14) * 22;
      if (a.u('cheer') !== null) { al = 132 + S(t * 16) * 12; ar = -132 - S(t * 16) * 12; }
      if (a.u('cover') !== null) { al = 160; ar = -160; }
      if (a.u('peace') !== null) { ar = -120; al = 10; }
      P['arm-l'].rot = a.sp('al', al, 130, 12); P['arm-r'].rot = a.sp('ar', ar, 130, 12);
      let ll = 0, lr = 0;
      if (held || air) { ll = S(t * 15) * 24; lr = -S(t * 15) * 24; }
      if (a.walking) { ll = S(a.walkPhase) * 20; lr = -ll; }
      const tr = a.u('trip'); if (tr !== null) { lr = -30 * S(tr * Math.PI); }
      P['leg-l'].rot = a.sp('ll', ll, 220, 15); P['leg-r'].rot = a.sp('lr', lr, 220, 15);
      const sway = -a.vx * 0.03 - a.tilt.x * 0.6;
      P.ribbons.rot = a.sp('rib', sway * 0.8 + S(t * 2.1) * 5, 60, 5);
      P.wrapend.rot = a.sp('wrap', -sway * 0.6 + S(t * 1.7 + 1) * 4, 50, 4);
      P.strip.rot = a.sp('strip', sway * 0.7 + S(t * 2.4) * 5 - P['arm-l'].rot * 0.5, 50, 4);
      P.key.rot = a.sp('key', sway + S(t * 1.5) * 3 + (held ? S(t * 15) * 20 : 0), 70, 4);
      P.note.rot = a.sp('note', sway * 0.15 + (air || held ? S(t * 30) * 7 : S(t * 3) * 1.2), 120, 6);
      P.thread.rot = S(t * 2) * 6 + sway * 0.4;
      const glow = ex === 'excited' ? 1.5 : ex === 'scared' ? 0.25 : 1;
      P.slit.sx = 1 + S(t * 2.6) * 0.14 * glow;
      P.slit.op = clamp((st.dark ? 0.05 : 0.72 + 0.28 * S(t * 2.6)) * glow, 0, 1);
      P.glow.op = clamp(0.3 + 0.28 * S(t * 2.6 + 1), 0, 1) * glow; P.glow.sx = P.glow.sy = 1 + 0.18 * S(t * 2.6 + 1);
      a.chains.tail.update(dt, sway * 1.2 + (a.walking ? S(a.walkPhase * 0.5) * 10 : 0), (i, t) => S(t * 2.2 - i * 0.7) * (ex === 'excited' || ex === 'happy' ? 10 : 4), t);
      if (ex === 'innocent' && t > (st.noteAt || 0)) { st.noteAt = t + 0.5; const p = a.artToStage(214, 158); a.stage.spawn('note', p[0], p[1], { vx: rand(10, 50), vy: -70, life: 1.4, sc: 0.7 }); }
    },
    onPoke(a, n) {
      if (n === 1) { a.setExpr('excited', 1700); a.line('poke1'); }
      else if (n === 2) { a.setExpr('scared', 1500); a.jump(-520); a.line('poke2'); }
      else if (n === 3) { a.setExpr('shush', 2200); a.line('poke3'); }
      else if (n === 4) { a.setExpr('angry', 2300); a.line('poke4'); }
      else { a.pokes = 0; a.stage.scene('pharaoh'); }
    },
    onHold(a) { a.baseExpr = 'scared'; a.setExpr('scared'); a.line('held'); },
    onRelease(a) { a.baseExpr = 'neutral'; },
    onLand(a, sp, hard) { if (hard) { a.setExpr('dizzy', 2400); a.stage.stars(a, 2.4); a.line('land', 2600); } else if (sp > 900) { a.setExpr('smug', 1500); a.line('soft'); } },
    quirks: {
      async whistle(a) { a.setExpr('innocent', 2600); a.line('whistle', 2400); await sleep(2600); },
      async trip(a) { a.act('trip', 700); await sleep(250); a.tilt.kick(-260); a.squash.kick(-4); a.setExpr('scared', 900); await sleep(500); a.setExpr('sad', 1400); await a.line('trip', 1600); },
      async peek(a) {
        a.setExpr('scared', 2600); const h = a.headPoint();
        a.glance([h[0] - 400, h[1] - 50], 700); await sleep(700); a.glance([h[0] + 400, h[1] - 50], 700); await sleep(700);
        await a.line('peek', 1500);
      },
      async nap(a) { a.setExpr('sleepy', 3600); a.state.lean = 6; await sleep(3600); a.state.lean = 0; a.jump(-420); a.setExpr('scared', 1400); await a.line('awake', 1600); },
      async shush(a) { a.setExpr('shush', 2000); await a.line('poke3', 2000); },
    },
  };

  /* --------------------------------------------------------------- bissa */
  const bissa = {
    id: 'bissa', name: 'Bissa', eye: [200, 164], headTop: [200, 52], breath: 0.5, phase: 1.3, shadow: 86, pupilMax: 5, hit: [96, 46, 196, 370],
    talkMouths: ['open', 'w', 'open', 'smirk'], restMouth: 'w',
    expr: {
      neutral: { eyes: 'open', brows: 'flat', mouth: 'w' },
      happy: { eyes: 'happy', brows: 'up', mouth: 'w', fx: ['blush'], ears: 0.3 },
      smug: { lid: 0.5, brows: 'down', mouth: 'smirk' },
      love: { eyes: 'heart', brows: 'up', mouth: 'w', fx: ['blush'] },
      shock: { eyes: 'wide', brows: 'up', mouth: 'open', puff: 1, ears: 0.6 },
      angry: { lid: 0.35, brows: 'down', mouth: 'hiss', ears: -1, puff: 0.6, fx: ['anger'], lockMouth: true },
      sleepy: { eyes: 'closed', mouth: 'w', fx: ['zzz'], ears: -0.2 },
      dizzy: { eyes: 'swirl', brows: 'worried', mouth: 'wobble', ears: -0.5 },
      blep: { eyes: 'happy', mouth: 'blep', lockMouth: true },
      sad: { lid: 0.3, brows: 'worried', mouth: 'wobble', ears: -0.7 },
      focus: { lid: 0.25, brows: 'down', mouth: 'w', pupil: 1.45, ears: 0.8 },
      blink: { brows: 'flat', mouth: 'w' },
    },
    chains: { tail: { anchor: [156, 394], base: 182, bends: [8, 22, 24, 24, 20, 14, 8, 4], len: 16, k: 55, d: 6, follow: 0.9 } },
    animate(a, dt, t) {
      const P = a.p, b = a.breath, E = a.E, st = a.state, ex = a.exprName;
      const held = a.held, air = !a.grounded && !held;
      const puff = a.sp('puff', E.puff || 0, 160, 10);
      const stalk = a.u('stalk');
      P.upper.sy = 1 + b * 0.016 + puff * 0.06 - (stalk !== null ? 0.16 : 0); P.upper.sx = 1 + puff * 0.09;
      if (stalk !== null && stalk > 0.6) P.upper.rot = S(t * 22) * 2.5;
      a.chains.tail.wMul = 1 + puff * 0.8;
      P.head.rot = a.sp('hr', a.turn.x * 7 + S(t * 0.7) * 2 + (st.headTilt || 0)) + (a.u('groom') !== null ? -10 : 0);
      P.head.tx = a.turn.x * 5; P.head.ty = -b * 1.3;
      // ears: base pose + random flicks
      if (t > (st.nextFlick || 0)) { st.flick = pick(['l', 'r']); st.flickAt = t; st.nextFlick = t + rand(2.5, 6); }
      const fu = (t - (st.flickAt || -9)) / 0.28; const flick = fu >= 0 && fu <= 1 ? S(fu * Math.PI) * 22 : 0;
      const eb = E.ears || 0;
      P['ear-l'].rot = a.sp('el', -eb * 26 - (st.flick === 'l' ? flick : 0), 200, 14);
      P['ear-r'].rot = a.sp('er', eb * 26 + (st.flick === 'r' ? flick : 0), 200, 14);
      P.whiskers.rot = a.sp('wh', (a.talking ? S(t * 20) * 2 : 0) + (st.sniff ? S(t * 30) * 3 : 0), 200, 12);
      P.whiskers.sy = 1 + (st.sniff ? S(t * 30) * 0.05 : 0);
      // paws
      let ll = 0, lr = 0;
      if (held || air) { ll = 30 + S(t * 9) * 10; lr = -30 - S(t * 9 + 1) * 10; }
      if (a.walking) { ll = S(a.walkPhase) * 18; lr = -ll; }
      const g = a.u('groom'); if (g !== null) ll = -160 + S(t * 13) * 8;
      const bat = a.u('bat'); if (bat !== null) lr = -115 + S(t * 22) * 32;
      const wv = a.u('wave'); if (wv !== null) ll = 130 + S(t * 12) * 15;
      if (stalk !== null) { ll = S(t * 3) * 4; lr = -ll; }
      const ln = a.sp('ll', ll, 240, 16), rn = a.sp('lr', lr, 240, 16);
      P['leg-l'].rot = ln; P['leg-r'].rot = rn;
      a.extraFx = []; if (Math.abs(ln) > 60) a.extraFx.push('beans-l'); if (Math.abs(rn) > 60) a.extraFx.push('beans-r');
      // camera
      const snap = a.u('snap');
      const cam = snap !== null ? (snap < 0.2 ? ease(snap / 0.2) : snap > 0.8 ? 1 - ease((snap - 0.8) / 0.2) : 1) : 0;
      const sway = -a.vx * 0.03 - a.tilt.x * 0.6;
      P.camera.ty = -98 * cam; P.camera.sx = P.camera.sy = 1 + cam * 0.18; P.camera.rot = a.sp('cam', sway * 0.5 + (held ? S(t * 12) * 14 : 0), 90, 6) * (1 - cam);
      P.charm.rot = a.sp('charm', sway + S(t * 1.8) * 6 + (held ? S(t * 14) * 25 : 0), 60, 4);
      P.scarf.rot = sway * 0.08;
      // tail moods
      const mood = ex === 'angry' ? 2 : ex === 'happy' || ex === 'love' ? 1 : stalk !== null ? 3 : 0;
      a.chains.tail.update(dt, sway * 1.4, (i, t) => {
        if (mood === 2) return S(t * 9 - i * 0.8) * 13;
        if (mood === 3) return i > 5 ? S(t * 16) * 18 : 0;
        if (mood === 1) return S(t * 2 - i * 0.5) * 5 + (i > 5 ? 9 : 0);
        return S(t * 1.6 - i * 0.55) * 6;
      }, t);
      // slow blink ("I love you" in cat)
      const sb = a.u('slowblink');
      a.lidOverride = sb !== null ? (sb < 0.45 ? ease(sb / 0.45) : sb < 0.65 ? 1 : 1 - ease((sb - 0.65) / 0.35)) : null;
    },
    onRub(a, p) {
      const st = a.state; const now = a.t;
      if (a.busy || now < (st.petCool || 0)) return;
      if (st.lastRub && now - st.lastRubT < 0.25) st.rub = (st.rub || 0) + Math.hypot(p[0] - st.lastRub[0], p[1] - st.lastRub[1]);
      else st.rub = 0;
      st.lastRub = p; st.lastRubT = now;
      if (st.rub > 1300) {
        st.rub = 0; st.petCool = now + 5;
        a.setExpr('love', 2800); a.act('slowblink', 1400); a.line('pet');
        const h = a.headPoint(); a.stage.burst('heart', h[0], h[1] + 30, 5);
      }
    },
    onPoke(a, n) {
      if (n === 1) { a.setExpr('smug', 1600); a.line('poke1'); }
      else if (n === 2) { a.setExpr('angry', 1500); a.line('poke2'); }
      else if (n === 3) { a.setExpr('blink', 2000); a.act('groom', 2000); a.line('poke3'); }
      else if (n === 4) { a.setExpr('focus', 1100); a.act('bat', 1000); a.line('poke4'); }
      else { a.pokes = 0; a.setExpr('smug', 2200); a.act('snap', 1300); setTimeout(() => a.stage.flash(), 560); setTimeout(() => a.line('poke5'), 700); }
    },
    onHold(a) { a.baseExpr = 'angry'; a.setExpr('angry'); a.line('held'); },
    onRelease(a) { a.baseExpr = 'neutral'; },
    onLand(a, sp, hard) {
      // cats land on their feet. always.
      if (sp > 900) { a.setExpr('smug', 2000); a.squash.kick(4); a.stage.burst('spark', a.x, a.y - 60, 4, { kind: 'pop', life: 0.6, sc: 1.3 }); a.line('land'); }
    },
    quirks: {
      async groom(a) { a.setExpr('blink', 2400); a.act('groom', 2400); await sleep(2400); },
      async slowblink(a) { a.glance(a.stage.pointer, 1800); a.act('slowblink', 1500); await sleep(1600); },
      async blep(a) { a.setExpr('blep', 2600); await a.line('blep', 2400); },
      async loaf(a) { a.setExpr('sleepy', 3400); await sleep(3400); },
      async sniff(a) { a.state.sniff = true; a.state.headTilt = 8; await sleep(1500); a.state.sniff = false; a.state.headTilt = 0; },
    },
  };

  /* -------------------------------------------------------------- hudhud */
  const hudhud = {
    id: 'hudhud', name: 'Hudhud', eye: [290, 172], headTop: [262, 30], breath: 0.55, phase: 2.1, shadow: 92, pupilMax: 3.2, canFlip: true, face: 1, hit: [40, 30, 340, 384],
    talkMouths: ['open', 'o', 'flat'],
    expr: {
      neutral: { lid: 0.12, crest: 0.12 },
      proud: { lid: 0.45, crest: 1 },
      happy: { eyes: 'happy', crest: 0.7, fx: ['blush'] },
      shock: { lid: 0, crest: 1.18, pupil: 0.7, pop: 1, fx: ['sweat'] },
      angry: { lid: 0.38, crest: 0.95, fx: ['anger'] },
      sad: { lid: 0.42, crest: 0 },
      afraid: { lid: 0, crest: -0.05, pupil: 0.6, fx: ['sweat'] },
      dizzy: { eyes: 'swirl', crest: 0.3, pop: 1 },
      sleepy: { eyes: 'closed', crest: 0 },
      announce: { lid: 0.2, crest: 1 },
    },
    chains: { cord: { anchor: [262, 112], base: 180, bends: [0, -20, -35, -25], len: 10, k: 80, d: 6, follow: 0.9 } },
    animate(a, dt, t) {
      const P = a.p, b = a.breath, E = a.E, st = a.state, ex = a.exprName;
      const held = a.held, air = !a.grounded && !held;
      P.upper.sy = 1 + b * 0.015; P.upper.ty = 0;
      // crest: each feather on its own spring, so it ripples open
      const open = E.crest ?? 0.12;
      for (let i = 1; i <= 6; i++) {
        const c = P['crest-' + i]; if (!c) continue;
        c.rot = a.sp('c' + i, c.rest * (1 - open) + S(t * 3 + i) * 1.4 * Math.max(0, open), 150 - i * 14, 8 + i * 0.4);
      }
      // bird head: snaps to new aims instead of smooth tracking
      if (Math.abs(a.turn.x - (st.aim || 0)) > 0.3 || t > (st.aimAt || 0)) { st.aim = a.turn.x; st.aimAt = t + rand(0.8, 2); st.aimY = (a.gaze ? a.gaze[1] : 0); }
      const pk = a.u('peck'); const peck = pk !== null ? Math.max(0, S(pk * Math.PI * 6)) * 42 : 0;
      const preen = a.u('preen'); const pr = preen !== null ? 48 * S(preen * Math.PI) : 0;
      P.head.rot = a.sp('hr', (st.aimY || 0) * 14 + peck + pr + (st.headTilt || 0) + (ex === 'proud' ? -8 : 0), 420, 26);
      P.head.tx = a.walking ? S(a.walkPhase * 2) * 7 : 0;
      P.head.ty = -b * 1.5 + (a.walking ? -Math.abs(S(a.walkPhase)) * 4 : 0);
      // beak talks
      const beak = a.talking ? (a.talkMouth === 'open' ? 14 : a.talkMouth === 'o' ? 7 : 2) : (st.beak || 0);
      P['beak-low'].rot = a.sp('bk', beak, 600, 30);
      // wing + tail
      const flap = a.u('flap');
      let w = S(t * 1.1) * 2;
      if (flap !== null || held || air) w = -28 + S(t * 30) * 26;
      P.wing.rot = a.sp('w', w, 400, 18);
      P.tail.rot = a.sp('tl', -a.vx * 0.012 + S(t * 1.2) * 3 + (st.tailFlick ? S(t * 18) * 10 : 0) + (held ? S(t * 20) * 14 : 0), 90, 7);
      P.satchel.rot = a.sp('sat', -a.vx * 0.012 - a.tilt.x * 0.4 + (held ? S(t * 14) * 8 : 0), 70, 5);
      // legs
      let ll = 0, lr = 0;
      if (a.walking) { ll = S(a.walkPhase) * 16; lr = -ll; }
      if (held || air) { ll = 18 + S(t * 16) * 10; lr = 22 + S(t * 16 + 1) * 10; }
      P['leg-l'].rot = a.sp('ll', ll, 240, 16); P['leg-r'].rot = a.sp('lr', lr, 240, 16);
      // fez + tassel cord keeps hanging down
      P.fez.rot = a.sp('fez', -(P.head.rot) * 0.05 + (held ? S(t * 16) * 4 : 0), 160, 8);
      a.chains.cord.update(dt, -(P.head.rot + a.tilt.x) * 0.85 - a.vx * 0.03, (i, t) => S(t * 2.4 - i * 0.8) * 3, t);
      // monocle: pops off and dangles on its chain
      const popT = E.pop || st.pop ? 1 : 0;
      const pop = a.sp('pop', popT, 120, 10);
      const swing = a.sp('mswing', -a.vx * 0.04 - a.tilt.x * 0.8 + (pop > 0.5 ? S(t * 3) * 10 : 0), 30, 2.5);
      const M = P.monocle; M.tx = -10 * pop; M.ty = 64 * pop; M.rot = swing * pop;
      const mx = 290 + M.tx, my = 188.5 + M.ty;
      if (!st.chainEl) st.chainEl = a.holder.querySelector('[data-monochain]');
      st.chainEl.setAttribute('d', `M258 228 Q${Math.round((258 + mx) / 2)} ${Math.round(Math.max(228, my) + 16 - pop * 10)} ${Math.round(mx)} ${Math.round(my)}`);
      // banner
      const an = a.u('announce');
      if (an !== null) { P.banner.sy = Math.max(0.01, ease(clamp(an / 0.18, 0, 1))); P.banner.op = an > 0.92 ? 1 - (an - 0.92) / 0.08 : 1; P.banner.rot = S(t * 2) * 1.5; }
      else { P.banner.sy = 0.01; P.banner.op = 0; }
    },
    onPoke(a, n) {
      if (n === 1) { a.setExpr('proud', 1700); a.line('poke1'); }
      else if (n === 2) { a.setExpr('shock', 1800); a.line('poke2'); setTimeout(() => !a.busy && a.line('ahem', 1200), 2100); }
      else if (n === 3) { a.setExpr('angry', 1800); a.act('flap', 900); a.jump(-620); a.line('poke3'); }
      else { a.pokes = 0; a.setPlace({ en: 'STOP!', ar: 'كفاية!' }); a.setExpr('announce', 3200); a.act('announce', 3200); a.line('poke4', 3000); }
    },
    onHold(a) { a.baseExpr = 'shock'; a.setExpr('shock'); a.line('held'); },
    onRelease(a) { a.baseExpr = 'neutral'; },
    onLand(a, sp, hard) {
      if (hard) { a.setExpr('dizzy', 2600); a.stage.stars(a, 2.6); a.line('land', 2600); setTimeout(() => !a.busy && a.line('ahem', 1200), 3000); }
      else if (sp > 900) { a.setExpr('proud', 1500); a.line('soft'); }
    },
    quirks: {
      async preen(a) { a.act('preen', 1600); a.setExpr('sleepy', 1600); await sleep(1700); },
      async ahem(a) { a.setExpr('proud', 2200); a.state.tailFlick = true; await a.line('ahem2', 2200); a.state.tailFlick = false; },
      async peck(a) { a.act('peck', 1500); await sleep(1600); },
      async crest(a) { a.setExpr('announce', 700); await sleep(900); a.setExpr('proud', 900); await sleep(900); },
      async hop(a) { a.act('flap', 500); a.jump(-480); await sleep(900); },
    },
  };

  /* --------------------------------------------------------------- qolla */
  const qolla = {
    id: 'qolla', name: 'Qolla', eye: [200, 282], headTop: [200, 96], breath: 0.35, phase: 0.6, shadow: 98, pupilMax: 6, hit: [56, 90, 288, 326],
    talkMouths: ['open', 'o', 'smile', 'open', 'wide'], restMouth: 'smile',
    expr: {
      neutral: { eyes: 'open', brows: 'flat', mouth: 'smile' },
      happy: { eyes: 'happy', brows: 'up', mouth: 'grin', fx: ['blush'] },
      shy: { eyes: 'down', brows: 'worried', mouth: 'wobble', fx: ['blush'], lockMouth: true },
      shock: { brows: 'up', mouth: 'wide', pupil: 0.65, fx: ['sweat'] },
      love: { eyes: 'heart', brows: 'up', mouth: 'grin', fx: ['blush'] },
      sad: { lid: 0.35, brows: 'worried', mouth: 'wobble' },
      sleepy: { eyes: 'closed', mouth: 'o', fx: ['zzz'] },
      dizzy: { eyes: 'swirl', brows: 'worried', mouth: 'wobble' },
      squint: { eyes: 'closed', brows: 'down', mouth: 'flat', lockMouth: true },
      proud: { lid: 0.3, brows: 'up', mouth: 'grin' },
    },
    animate(a, dt, t) {
      const P = a.p, b = a.breath, st = a.state, ex = a.exprName;
      const held = a.held;
      const wob = a.spr('wob', 70, 3.4);
      const pour = a.u('pour'); const lean = pour !== null ? -58 * S(Math.min(1, pour * 1.6) * Math.PI / 2) * (pour > 0.8 ? (1 - pour) / 0.2 : 1) : (st.lean || 0);
      wob.t = lean + (held ? clamp(-a.vx * 0.02, -30, 30) : 0); wob.step(dt);
      P.upper.rot = wob.x + (ex === 'squint' || st.shiver ? S(t * 70) * 1.6 : 0);
      P.upper.sy = 1 + b * 0.012; P.upper.sx = 1 - b * 0.006;
      P['foot-l'].ty = -Math.max(0, wob.x) * 0.5; P['foot-r'].ty = -Math.max(0, -wob.x) * 0.5;
      let al = S(t * 1.2) * 3, ar = -S(t * 1.2 + 1) * 3;
      if (a.u('wave') !== null) ar = -55 + S(t * 12) * 16;
      if (a.u('cheer') !== null || held) { al = 50 + S(t * 14) * 14; ar = -50 - S(t * 14) * 14; }
      if (ex === 'shy') { al = -20; ar = 20; }
      P['arm-l'].rot = a.sp('al', al, 140, 10); P['arm-r'].rot = a.sp('ar', ar, 140, 10);
      const sway = -a.vx * 0.03 - wob.v * 0.06;
      for (let i = 1; i <= 5; i++) P['tuft-' + i].rot = a.sp('tf' + i, sway * (0.8 + i * 0.15) + S(t * 2 + i * 1.3) * 3, 90 - i * 9, 5);
      P.tag.rot = a.sp('tag', sway * 1.2 + S(t * 1.5) * 4, 50, 3);
      P.face.tx = a.turn.x * 7; P.face.ty = (a.gaze ? a.gaze[1] : 0) * 4;
      // condensation: a real qolla "sweats" to keep the water cold
      if (!st.dropLayer) { st.dropLayer = a.holder.querySelector('[data-layer=drops]'); st.drops = []; st.nextDrop = t + 1; }
      if (t > st.nextDrop && st.drops.length < 6) {
        st.nextDrop = t + rand(0.9, 2.2) / (held ? 3 : 1);
        const x = rand(112, 290), y = rand(252, 320), r = rand(2.2, 3.8);
        const el = svgEl('g', {}, st.dropLayer);
        el.innerHTML = `<ellipse rx="${r}" ry="${r * 1.25}" fill="#cfeaff" opacity=".55"/><circle cx="${-r * 0.35}" cy="${-r * 0.4}" r="${r * 0.35}" fill="#fff" opacity=".8"/>`;
        st.drops.push({ el, x, y, v: 0, wait: rand(0.4, 1.6), r });
      }
      st.drops = st.drops.filter((d) => {
        d.wait -= dt; if (d.wait < 0) { d.v += 60 * dt; d.y += d.v * dt * 10; }
        const stretch = 1 + Math.min(0.8, d.v * 0.02);
        d.el.setAttribute('transform', `translate(${d.x.toFixed(1)} ${d.y.toFixed(1)}) scale(1 ${stretch.toFixed(2)})`);
        if (d.y > 392) { d.el.remove(); return false; } return true;
      });
      // water splashes out of the rim when shaken
      if ((held && Math.abs(a.vx) > 900) || Math.abs(wob.v) > 140) {
        if (t > (st.splashAt || 0)) { st.splashAt = t + 0.08; const p = a.artToStage(200, 146); a.stage.spawn('drop', p[0], p[1], { kind: 'drop', vx: rand(-220, 220), vy: rand(-520, -260), life: 1, sc: rand(0.6, 1.1), floor: a.stage.grounds[a.gi] }); }
      }
    },
    onPoke(a, n) {
      a.spr('wob').kick(pick([-1, 1]) * (n >= 3 ? 420 : 240));
      if (n === 1) { a.setExpr('happy', 1600); a.line('poke1'); }
      else if (n === 2) { a.setExpr('shy', 1800); a.line('poke2'); }
      else if (n === 3) { a.setExpr('dizzy', 1900); a.stage.stars(a, 1.9); a.line('poke3'); }
      else { a.pokes = 0; a.stage.scene('creditRain', { quick: true }); }
    },
    onHold(a) { a.baseExpr = 'shock'; a.setExpr('shock'); a.line('held'); },
    onRelease(a) { a.baseExpr = 'neutral'; },
    onLand(a, sp, hard) {
      a.spr('wob').kick(pick([-1, 1]) * clamp(sp * 0.25, 80, 420));
      if (hard) { a.setExpr('dizzy', 2400); a.stage.stars(a, 2.4); a.line('land', 2600); }
      else if (sp > 900) { a.setExpr('happy', 1400); a.line('soft'); }
    },
    quirks: {
      async hum(a) { a.setExpr('happy', 2400); for (let i = 0; i < 4; i++) setTimeout(() => { const p = a.artToStage(220, 300); a.stage.spawn('note', p[0], p[1], { vx: rand(-10, 40), vy: -80, life: 1.4, sc: 0.8 }); }, i * 500); await a.line('hum', 2400); },
      async sweat(a) { a.setExpr('proud', 3000); await a.line('sweat', 3000); },
      async rock(a) { a.spr('wob').kick(160); await sleep(1500); },
      async qena(a) { a.setExpr('proud', 2600); await a.line('qena', 2600); },
      async nap(a) { a.setExpr('sleepy', 3200); await sleep(3200); },
    },
  };

  const DEFS = { guardian, bissa, hudhud, qolla };

  /* ------------------------------------------------------------- scenes */
  function install(stage, ui) {
    const A = stage.byId; const G = A.guardian, B = A.bissa, H = A.hudhud, Q = A.qolla;
    stage.lines = LINES;
    H.setPlace = (p) => { const el = H.holder.querySelector('[data-text=place]'); el.textContent = p[stage.lang] || p.en; el.setAttribute('font-size', stage.lang === 'ar' ? 17 : 15); };
    const say = (a, k, ms) => a.line(k, ms);
    stage.stars = (a, secs) => {
      for (let i = 0; i < 3; i++) {
        const p = stage.spawn('star', 0, 0, { kind: 'orbit', life: secs, sc: 0.55, i });
        p.kind = 'custom'; p.tick = (p, dt) => { p.age += dt; const [hx, hy] = a.headPoint(); const ang = p.age * 5 + p.i * 2.1; p.el.setAttribute('transform', `translate(${(hx + Math.cos(ang) * 60 * a.s / 0.6).toFixed(1)} ${(hy + 26 + Math.sin(ang) * 14).toFixed(1)}) scale(${p.sc})`); return p.age < p.life; };
      }
    };
    // custom particles (orbiting stars) run outside the default stepper
    const stepParts = stage.stepParts.bind(stage);
    stage.stepParts = (dt) => {
      const custom = stage.parts.filter((p) => p.kind === 'custom'); stage.parts = stage.parts.filter((p) => p.kind !== 'custom');
      stepParts(dt);
      stage.parts = stage.parts.concat(custom.filter((p) => { const ok = p.tick(p, dt); if (!ok) p.el.remove(); return ok; }));
    };

    stage.flash = () => { ui.flash(); };
    let running = null;
    const all = () => stage.actors;
    async function run(name, fn) {
      if (running) return; running = name; ui.sceneState(name);
      all().forEach((a) => { a.busy++; a.held = false; a.walk = null; });
      try { await fn(); } catch (e) { console.error(e); }
      finally {
        await Promise.all(all().map((a) => { a.state.crouch = false; a.state.lean = 0; a.z = 0; a.extraFx = []; return a.goHome(); }));
        stage.sortActors();
        all().forEach((a) => { a.busy = Math.max(0, a.busy - 1); a.baseExpr = 'neutral'; a.setExpr('neutral'); a.faceTo(1); });
        running = null; ui.sceneState(null); stage.lastAuto = performance.now();
      }
    }
    const rowX = (xs) => stage.narrow ? xs.map((x) => x * 0.6) : xs;

    const SCENES = {
      async missionDrop() {
        const m = pick(MISSIONS); H.setPlace(m.place);
        H.setExpr('proud', 1500); await say(H, 'ahem', 1100);
        all().forEach((a) => a !== H && a.glance(H, 6000));
        H.setExpr('announce', 5600); H.act('announce', 5600); H.act('flap', 500); H.jump(-420);
        await sleep(450);
        H.say(`${stage.line('hudhud', 'announce')} ${m.text[stage.lang]}`, 3400);
        await sleep(1500);
        G.setExpr('excited', 2600); G.act('cheer', 1500); G.jump(-560); say(G, 'mission', 1600);
        await sleep(1300);
        B.setExpr('smug', 2200); say(B, 'mission', 1800);
        await sleep(1300);
        Q.setExpr('happy', 2200); Q.act('wave', 1600); say(Q, 'mission', 1800);
        await sleep(2200);
      },
      async creditRain(opts = {}) {
        Q.setExpr('happy', 4000); if (!opts.quick) await say(Q, 'rain1', 1400); else say(Q, 'poke4', 1600);
        Q.act('pour', 1800); await sleep(650);
        const rim = () => Q.artToStage(200, 150);
        for (let k = 0; k < 3; k++) { const p = rim(); stage.coins(p[0], p[1], 5, 0.9); await sleep(220); }
        ui.hint('tap the coins!');
        G.setExpr('excited', 2400); G.act('cheer', 1400); G.jump(-600); say(G, 'rain', 1400);
        const coin = stage.parts.find((p) => p.kind === 'coin');
        B.setExpr('focus', 2600);
        if (coin && B.gi === Q.gi) { await B.walkTo(clamp(coin.x, 120, stage.W - 120), 520); }
        B.act('bat', 900); say(B, 'rain', 1600);
        await sleep(700);
        H.setExpr('proud', 2000); say(H, 'rain', 1800);
        await sleep(2400);
      },
      async photobomb() {
        const xs = stage.narrow ? [150, 360, 575] : [380, 600, 840];
        await Promise.all([G.goTo(xs[0], 0), H.goTo(xs[1], 0), Q.goTo(xs[2], 0), B.goTo(stage.narrow ? 640 : 120, 0)]);
        say(G, 'photo', 1500);
        G.act('peace', 6000); G.setExpr('happy', 6000); H.setExpr('proud', 6000); Q.setExpr('happy', 6000); Q.act('wave', 6000);
        await sleep(600); say(H, 'pose', 1500);
        for (const n of [3, 2, 1]) {
          ui.countdown(n);
          if (n === 2) { B.setExpr('focus', 1500); B.walkTo(xs[1] - 30, 700); }
          await sleep(800);
        }
        B.walk = null; B.z = 20; stage.sortActors(); B.hopTo(xs[1], 0, 0.35, 120);
        await sleep(330); B.s *= 1.32; B.setExpr('blep', 3000); B.act('wave', 2400);
        await sleep(160);
        ui.flash(); ui.snapshot();
        await sleep(500);
        H.setExpr('shock', 2600); say(H, 'bomb', 1700);
        await sleep(900); say(B, 'bomb', 1700); Q.setExpr('shy', 1800); say(Q, 'bomb', 1200);
        await sleep(1900);
        B.s /= 1.32;
      },
      async pharaoh() {
        G.setExpr('scared', 6000); say(G, 'uhoh', 1500);
        G.state.dark = true; G.z = -1; stage.sortActors();
        const hideX = Q.x + (stage.narrow ? 0 : -28);
        G.goTo(hideX, Q.gi, 760).then(() => { G.state.crouch = true; G.act('cover', 6000); });
        await sleep(500);
        ui.pharaohIn();
        B.setExpr('shock', 6200); H.setExpr('afraid', 6200); H.state.pop = true; Q.setExpr('squint', 6200);
        await sleep(600);
        await ui.pharaohSweep([B, H, Q, G]);
        ui.pharaohOut();
        await sleep(700);
        G.state.dark = false; G.state.crouch = false; delete G.actions.cover;
        G.setExpr('sad', 1800); await say(G, 'close', 1800);
        H.state.pop = false; say(H, 'ahem', 1000);
        await sleep(600);
      },
      async stalk() {
        if (B.gi !== H.gi) await B.hopTo(H.x - 220 * stage.scale, H.gi);
        else await B.walkTo(H.x - 220 * stage.scale, 200);
        B.setExpr('focus', 4000); B.act('stalk', 2600); say(B, 'stalk', 1200);
        H.setExpr('proud', 3000); H.state.tailFlick = true;
        await sleep(2600);
        H.state.tailFlick = false;
        B.jump(-640, 360); say(B, 'pounce', 900);
        await sleep(330);
        H.setExpr('shock', 2600); H.act('flap', 1200); H.jump(-760, 260); say(H, 'pounce', 1800);
        await sleep(1400);
        B.setExpr('smug', 2000); say(B, 'bomb', 1500);
        await sleep(1800);
      },
      async whisper() {
        if (G.gi !== Q.gi) await G.hopTo(Q.x - 170 * stage.scale, Q.gi); else await G.walkTo(Q.x - 170 * stage.scale, 300);
        G.setExpr('shush', 1200); await sleep(900);
        G.setExpr('excited', 2600); G.state.headTilt = 10; await say(G, 'leak', 2600); G.state.headTilt = 0;
        Q.setExpr('shock', 1800); Q.spr('wob').kick(260); say(Q, 'leak', 1500);
        await sleep(900);
        H.setExpr('angry', 2200); H.act('flap', 600); say(H, 'leak', 2000);
        await sleep(1300); B.setExpr('smug', 1600); say(B, 'leak', 1500);
        await sleep(1700);
        if (Math.random() < 0.5) { await sleep(300); await SCENES.pharaoh(); }
      },
    };
    stage.scene = (name, opts) => run(name, () => SCENES[name](opts));
    stage.sceneRunning = () => running;

    // knocking on the wall 3 times summons the Pharaoh
    stage.on('knock', (n) => { if (n >= 3 && !running) { stage.knocks = []; stage.scene('pharaoh'); } });

    // director: idle quirks, drifting home, auto scenes
    stage.lastAuto = performance.now(); stage.auto = !REDUCED;
    stage.tick = (dt, t) => {
      if (running) return;
      for (const a of all()) {
        const free = !a.busy && !a.held && a.grounded && !a.walk && !a.tween && !a.talking && !a.acting;
        if (!free) { a.idleSince = t; continue; }
        if (Math.abs(a.x - a.home.x) > 30 || a.gi !== a.home.gi) { if (t - (a.idleSince || t) > 3) { a.idleSince = t; a.goHome(220); } continue; }
        if (t > a.nextQuirk && a.exprName === a.baseExpr) {
          a.nextQuirk = t + rand(7, 15);
          const q = a.def.quirks; const k = pick(Object.keys(q));
          a.busy++; q[k](a).finally(() => { a.busy = Math.max(0, a.busy - 1); });
        }
      }
      if (stage.auto && performance.now() - Math.max(stage.lastInput, stage.lastAuto) > 20000) {
        stage.lastAuto = performance.now();
        stage.scene(pick(['missionDrop', 'creditRain', 'photobomb', 'stalk', 'whisper', 'pharaoh']));
      }
    };
    return SCENES;
  }

  /* ------------------------------------------------------------- mount
   * Put one live character anywhere:
   *   const g = M360Cast.mount(el, { id: 'guardian', art: svgText, expression: 'happy', interactive: true });
   *   g.setExpression('excited', 2000); g.act('wave', 1500); g.quirk('whistle'); g.poke(); g.destroy();
   * art: the character's SVG as text (or pass artUrl and it is fetched).
   */
  function mount(el, opts) {
    const { id, expression, interactive = false, bubbles = false } = opts;
    let stage, actor, dead = false;
    const ready = (opts.art ? Promise.resolve(opts.art) : fetch(opts.artUrl).then((r) => r.text())).then((art) => {
      if (dead) return null;
      stage = new global.M360.Stage(el, { mini: true, interactive, bubbles, lines: LINES });
      actor = stage.add(DEFS[id], art);
      if (expression) { actor.baseExpr = expression; actor.setExpr(expression); }
      stage.start();
      return actor;
    });
    return {
      ready,
      get actor() { return actor; },
      get stage() { return stage; },
      setExpression(name, ms) { if (!actor) return; actor.setExpr(name, ms || 0); if (!ms) actor.baseExpr = name; },
      act(name, ms = 1500) { return actor ? actor.act(name, ms) : Promise.resolve(); },
      quirk(name) {
        const q = DEFS[id].quirks[name || pick(Object.keys(DEFS[id].quirks))];
        if (!actor || actor.busy || !q) return Promise.resolve();
        actor.busy++; return q(actor).finally(() => { actor.busy--; });
      },
      poke() { if (actor) actor.poke(); },
      say(text, ms) { return actor ? actor.say(text, ms) : Promise.resolve(); },
      destroy() { dead = true; if (stage) stage.destroy(); },
      expressions: Object.keys(DEFS[id].expr),
      quirks: Object.keys(DEFS[id].quirks),
    };
  }

  global.M360Cast = { DEFS, LINES, MISSIONS, install, mount };
})(window);
