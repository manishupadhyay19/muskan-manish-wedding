'use strict';

/* ============================================================
   script.js: all the behaviour of the invitation
   (opening gate, petals, countdown, scroll animations, baraat
   journey, fireworks, add-to-calendar, share, music player)

   FILES AT A GLANCE
     index.html  all the text, event times, venues, maps
     style.css   colours, fonts, sizes, animations
     script.js   this file (behaviour). Settings are in CONFIG below
     music.js    the built-in soft background tune (only used if
                 assets/music.m4a is missing)
     assets/     couple.webp (hero photo) and music.m4a (song)

   WHAT TO EDIT HERE
     - CONFIG just below: countdown date, phone/WhatsApp, share text,
       journey distance, music start point
     - The baraat captions: search for "const lines" in startJourney()
   Everything else in this file should not need changes.
   ============================================================ */

/* ============================================================
   EDIT ME: the settings you are most likely to change
   ============================================================ */
const CONFIG = {
  // COUNTDOWN: the moment the hero counts down to.
  // Format: 'YYYY-MM-DDTHH:MM:SS+05:30'  (24-hour clock, +05:30 = Indian time).
  // Currently the Haldi on 22 Jan 2027 at 2:00 PM. If the first function's time
  // changes, change it here too (the visible time itself is edited in index.html).
  countdownTo: '2027-01-22T14:00:00+05:30',

  // CONTACT BUTTONS at the bottom ("Call" and "WhatsApp").
  // They stay hidden until you fill these in.
  //   phone:    digits with country code, e.g. '919876543210'   (no + or spaces)
  //   whatsapp: same format. Leave '' to hide that button.
  contact: { phone: '', whatsapp: '' },

  // BARAAT JOURNEY: distance shown on the km counter (Ranayara to Choti Sadri).
  totalKm: 100,

  // MUSIC: if you use your own song (assets/music.m4a), the second to start
  // playing from. 0 = from the beginning (the current file is already trimmed).
  musicStart: 0,

  // TEXT used by the "Share this invitation" button on phones.
  shareText: 'You are invited to the wedding of Manish & Muskan, 22–24 January 2027.'
};

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ============================================================
   Toast
   ============================================================ */
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), 2200);
}

/* ============================================================
   Falling marigold petals
   ============================================================ */
function startPetals() {
  if (reduceMotion) return;
  const cv = $('#petals'), c = cv.getContext('2d');
  const colors = ['#f59e0b', '#fbbf24', '#f97316', '#e11d48', '#fcd34d'];
  let W, H, P = [];

  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const make = init => ({
    x: Math.random() * W, y: init ? Math.random() * H : -20,
    s: 5 + Math.random() * 7, vy: .5 + Math.random() * 1.1, vx: -.3 + Math.random() * .6,
    r: Math.random() * 6.28, vr: (Math.random() - .5) * .04, sw: Math.random() * 6.28,
    c: colors[(Math.random() * colors.length) | 0], a: .5 + Math.random() * .35
  });
  size();
  addEventListener('resize', size);
  const n = W < 600 ? 16 : 28;
  for (let i = 0; i < n; i++) P.push(make(true));

  (function frame() {
    c.clearRect(0, 0, W, H);
    for (const p of P) {
      p.sw += .02; p.x += p.vx + Math.sin(p.sw) * .6; p.y += p.vy; p.r += p.vr;
      if (p.y > H + 20) Object.assign(p, make(false));
      c.save();
      c.translate(p.x, p.y); c.rotate(p.r);
      c.globalAlpha = p.a; c.fillStyle = p.c;
      c.beginPath(); c.ellipse(0, 0, p.s, p.s * .55, 0, 0, 6.283); c.fill();
      c.restore();
    }
    requestAnimationFrame(frame);
  })();
}

/* ============================================================
   Music: plays assets/music.mp3 if you add one,
   otherwise a soft built-in ambient tune (WebAudio).
   ============================================================ */
const Synth = (() => {
  // Built-in very soft background music: see music.js
  let ctx, eng, timer, next = 0, step = 0, running = false;
  function schedule() {
    while (next < ctx.currentTime + .8) { eng.playStep(next, step); next += eng.STEP; step++; }
  }
  return {
    async start() {
      if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); eng = WeddingMusic.createEngine(ctx); }
      await ctx.resume();
      eng.fadeTo(1.4, 4);
      if (!running) { running = true; next = ctx.currentTime + .15; timer = setInterval(schedule, 200); }
    },
    stop() {
      if (!ctx) return;
      eng.fadeTo(0, .8);
      clearInterval(timer); running = false;
    }
  };
})();

const Music = (() => {
  const audio = new Audio('assets/music.m4a');
  audio.loop = true; audio.volume = .5;
  let on = false, mode = null;
  const btn = () => $('#musicBtn');
  return {
    async start() {
      if (CONFIG.musicStart && !mode) audio.currentTime = CONFIG.musicStart;
      try { await audio.play(); mode = 'file'; }
      catch (e) { try { await Synth.start(); mode = 'synth'; } catch (_) { return; } }
      on = true; btn().classList.add('on');
    },
    stop() {
      if (mode === 'file') audio.pause(); else Synth.stop();
      on = false; btn().classList.remove('on');
    },
    toggle() { on ? this.stop() : this.start(); }
  };
})();

/* ============================================================
   Countdown
   ============================================================ */
function startCountdown() {
  const target = new Date(CONFIG.countdownTo).getTime();
  const els = { d: $('#cd-d'), h: $('#cd-h'), m: $('#cd-m'), s: $('#cd-s') };
  const pad = n => String(n).padStart(2, '0');
  const tick = () => {
    let diff = Math.max(0, target - Date.now());
    if (diff === 0) { $('#cdLabel').textContent = 'The celebrations have begun!'; }
    const s = Math.floor(diff / 1000);
    els.d.textContent = pad(Math.floor(s / 86400));
    els.h.textContent = pad(Math.floor(s % 86400 / 3600));
    els.m.textContent = pad(Math.floor(s % 3600 / 60));
    els.s.textContent = pad(s % 60);
  };
  tick(); setInterval(tick, 1000);
}

/* ============================================================
   Scroll reveal
   ============================================================ */
function startReveal() {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .15, rootMargin: '0px 0px -6% 0px' });
  $$('.r').forEach(el => io.observe(el));
}

/* ============================================================
   Baraat journey (scroll-driven)
   ============================================================ */
function startJourney() {
  const sec = $('#journey'), stage = $('.stage', sec);
  const path = $('#roadBase'), done = $('#roadDone'), trav = $('#traveler');
  const sun = $('#sun'), day = $('.sky.day'), stars = $('#stars');
  const km = $('#kmNum'), cap = $('#jCap');
  $('.km span', sec).textContent = 'of ' + CONFIG.totalKm + ' km';   // distance label comes from CONFIG.totalKm
  const len = path.getTotalLength();
  done.style.strokeDasharray = len;

  for (let i = 0; i < 40; i++) {
    const s = document.createElement('i');
    s.style.left = Math.random() * 100 + '%';
    s.style.top = Math.random() * 60 + '%';
    s.style.animationDelay = (Math.random() * 2.4) + 's';
    stars.appendChild(s);
  }

  // CAPTIONS under the km counter. Format: [progress below which this line shows (0 to 1), 'text'].
  // The last entry (2) is the line shown after arrival. Edit the text freely.
  const lines = [
    [.45, 'Dhol, band and dancing, with the whole baraat on the move.'],
    [.60, 'Halfway there, with the sun rising over the road.'],
    [.97, 'Almost at Choti Sadri…'],
    [2,   'The baraat has arrived!']
  ];
  let ticking = false;

  function update() {
    ticking = false;
    const r = sec.getBoundingClientRect();
    const p = clamp(-r.top / (r.height - innerHeight), 0, 1);
    const pt = path.getPointAtLength(len * p);
    const ahead = path.getPointAtLength(Math.min(len, len * p + 2));
    const flip = ahead.x < pt.x ? 1 : -1;           // horse emoji faces left
    trav.setAttribute('transform', `translate(${pt.x} ${pt.y}) scale(${flip} 1)`);
    done.style.strokeDashoffset = len * (1 - p);
    km.textContent = Math.round(p * CONFIG.totalKm);
    day.style.opacity = clamp(p * 1.7, 0, 1);
    stars.style.opacity = clamp(1 - p * 2.2, 0, 1);
    sun.style.top = (92 - p * 74) + '%';
    const line = lines.find(l => p < l[0] || l[0] > 1)[1];
    if (cap.textContent !== line) cap.textContent = line;
    stage.classList.toggle('arrived', p >= .985);
  }
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', req);
  update();
}

/* ============================================================
   Reception fireworks (only runs while visible)
   ============================================================ */
function startFireworks() {
  const cv = $('.reception .fw');
  if (!cv || reduceMotion) return;
  const c = cv.getContext('2d');
  const colors = ['#f3d98b', '#fbbf24', '#f97316', '#fda4af', '#ffffff'];
  let W, H, parts = [], raf = 0, nextAt = 0;

  const size = () => {
    const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const burst = () => {
    const x = W * (.15 + Math.random() * .7), y = H * (.15 + Math.random() * .5);
    const col = colors[(Math.random() * colors.length) | 0];
    for (let i = 0; i < 34; i++) {
      const a = i / 34 * 6.283, v = 1 + Math.random() * 2.2;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 70, max: 70, col });
    }
  };
  function frame(t) {
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'lighter';
    if (t > nextAt) { burst(); nextAt = t + 900 + Math.random() * 900; }
    parts = parts.filter(p => p.life > 0);
    for (const p of parts) {
      p.vx *= .985; p.vy = p.vy * .985 + .03; p.x += p.vx; p.y += p.vy; p.life--;
      c.globalAlpha = p.life / p.max; c.fillStyle = p.col;
      c.beginPath(); c.arc(p.x, p.y, 1.8, 0, 6.283); c.fill();
    }
    c.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  }
  size(); addEventListener('resize', size);
  new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { if (!raf) raf = requestAnimationFrame(frame); }
    else { cancelAnimationFrame(raf); raf = 0; c.clearRect(0, 0, W, H); parts = []; }
  })).observe(cv);
}

/* ============================================================
   Add to calendar (.ics)
   ============================================================ */
function startCalendar() {
  const esc = s => String(s || '').replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
  const toUTC = local => {                       // 'YYYY-MM-DDTHH:MM' is IST (UTC+5:30)
    const [d, t] = local.split('T'), [y, m, da] = d.split('-').map(Number), [h, mi] = t.split(':').map(Number);
    return new Date(Date.UTC(y, m - 1, da, h, mi) - 330 * 60000);
  };
  const fmt = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const vevent = (el, i) => {
    const s = toUTC(el.dataset.start), e = new Date(s.getTime() + (+el.dataset.dur) * 60000);
    return ['BEGIN:VEVENT', `UID:mm-wedding-${i}@invitation`, `DTSTAMP:${fmt(new Date())}`,
      `DTSTART:${fmt(s)}`, `DTEND:${fmt(e)}`,
      `SUMMARY:${esc('Manish & Muskan: ' + el.dataset.title)}`,
      `LOCATION:${esc(el.dataset.loc)}`, `DESCRIPTION:${esc((el.dataset.note || '') + (el.dataset.map ? '\nMap: ' + el.dataset.map : ''))}`, 'END:VEVENT'].join('\r\n');
  };
  const download = (els, name) => {
    const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wedding Invitation//EN', 'CALSCALE:GREGORIAN',
      ...els.map(vevent), 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar;charset=utf-8' }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('Added. Open the file to save it.');
  };
  const all = $$('[data-start]');
  $$('.cal').forEach(b => b.addEventListener('click', () => {
    const el = b.closest('[data-start]');
    download([el], el.dataset.title.toLowerCase().replace(/\W+/g, '-') + '.ics');
  }));
  $('#calAll').addEventListener('click', () => download(all, 'manish-muskan-wedding.ics'));
}

/* ============================================================
   Share + contact
   ============================================================ */
function startShareAndContact() {
  $('#shareBtn').addEventListener('click', async () => {
    const data = { title: document.title, text: CONFIG.shareText, url: location.href };
    if (navigator.share) { try { await navigator.share(data); } catch (_) {} }
    else {
      try { await navigator.clipboard.writeText(location.href); toast('Link copied'); }
      catch (_) { toast('Copy the link from the address bar'); }
    }
  });
  const { phone, whatsapp } = CONFIG.contact;
  if (phone || whatsapp) {
    $('#contact').hidden = false;
    if (phone) $('#callBtn').href = 'tel:+' + phone; else $('#callBtn').remove();
    if (whatsapp) $('#waBtn').href = 'https://wa.me/' + whatsapp + '?text=' + encodeURIComponent('Hello! Regarding the wedding invitation of Manish & Muskan.');
    else $('#waBtn').remove();
  }
}

/* ============================================================
   Boot
   ============================================================ */
startPetals();
startCountdown();
startCalendar();
startShareAndContact();
startJourney();
startFireworks();

const gate = $('#gate');
function openGate() {
  if (gate.classList.contains('open')) return;
  gate.classList.add('open');
  scrollTo(0, 0);
  $('#musicBtn').hidden = false;
  Music.start();
  setTimeout(() => {
    gate.remove();
    document.body.classList.remove('locked');
    startReveal();
  }, 1500);
}
$('#openBtn').addEventListener('click', openGate);
$('#musicBtn').addEventListener('click', () => Music.toggle());
