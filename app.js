/* ============================================================
   Snið — jakkafataleiga
   Allt sem notandi getur gripið hreyfist með gormum (springs):
   byrjar frá núverandi gildi, erfir hraða og má grípa á miðri leið.
   ============================================================ */
(() => {
  'use strict';

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Gormur (Apple: damping ratio + response) ---------- */
  class Spring {
    constructor(value = 0, { response = 0.4, damping = 1 } = {}) {
      this.value = value;
      this.target = value;
      this.velocity = 0;
      this.setParams({ response, damping });
      this.onUpdate = null;
      this.onRest = null;
      this._raf = 0;
      this._last = 0;
    }
    setParams({ response, damping }) {
      // Apple-færibreytur → eðlisfræði (massi = 1)
      this.stiffness = Math.pow((2 * Math.PI) / response, 2);
      this.friction = (4 * Math.PI * damping) / response;
    }
    /** Setur gildi beint (t.d. 1:1 við fingur) og stöðvar hreyfingu. */
    set(value) {
      this.stop();
      this.value = value;
      this.target = value;
      this.velocity = 0;
      this.onUpdate && this.onUpdate(value);
    }
    /** Fer að nýju markmiði frá *núverandi* gildi; hraði er varðveittur. */
    to(target, opts = {}) {
      if (opts.response || opts.damping) {
        this.setParams({ response: opts.response ?? 0.4, damping: opts.damping ?? 1 });
      }
      if (typeof opts.velocity === 'number') this.velocity = opts.velocity;
      this.target = target;
      if (reduceMotion.matches) {
        this.set(target);
        this.onRest && this.onRest(target);
        return;
      }
      if (!this._raf) {
        this._last = performance.now();
        this._raf = requestAnimationFrame(this._tick);
      }
    }
    stop() {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
    _tick = (now) => {
      let dt = Math.min((now - this._last) / 1000, 1 / 20);
      this._last = now;
      const step = 1 / 240;
      while (dt > 0) {
        const h = Math.min(step, dt);
        const accel = -this.stiffness * (this.value - this.target) - this.friction * this.velocity;
        this.velocity += accel * h;
        this.value += this.velocity * h;
        dt -= h;
      }
      if (Math.abs(this.velocity) < 0.5 && Math.abs(this.value - this.target) < 0.05) {
        this.value = this.target;
        this.velocity = 0;
        this._raf = 0;
        this.onUpdate && this.onUpdate(this.value);
        this.onRest && this.onRest(this.value);
        return;
      }
      this.onUpdate && this.onUpdate(this.value);
      this._raf = requestAnimationFrame(this._tick);
    };
  }

  // Skriðþungi: hvert stefnir bendingin? (fall Apple úr "Designing Fluid Interfaces")
  const project = (v, d = 0.998) => ((v / 1000) * d) / (1 - d);
  // Gúmmíband við jaðra: viðnám vex eftir því sem lengra er dregið
  const rubberband = (o, dim, c = 0.55) => (o * dim * c) / (dim + c * Math.abs(o));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- Gögn: 5 sýnishorn ---------- */
  const SIZES = [46, 48, 50, 52, 54, 56];
  const SUITS = [
    {
      id: 'midnaetti', name: 'Miðnætti', fabric: 'Dökkblá ull · Super 120s', price: 14900,
      desc: 'Klassísk dökkblá jakkaföt úr ítalskri ull. Þrengra snið, tveir hnappar. Passar við allt frá brúðkaupi til stjórnarfundar.',
      jacket: '#1d2a4a', dark: '#111a30', lapel: '#16213b', shirt: '#f4f5f7', shirtShade: '#d9dce2', tie: '#7a1f2b', neck: 'tie',
      glow: 'rgba(64, 110, 255, .28)', badge: 'Vinsælast', missing: [],
    },
    {
      id: 'kol', name: 'Kol', fabric: 'Kolgrá ull · Flannel', price: 12900,
      desc: 'Kolgrá flannel-jakkaföt með mjúkri áferð. Hlý og formleg, fullkomin fyrir vetrarviðburði.',
      jacket: '#3a3b3f', dark: '#232427', lapel: '#2e2f33', shirt: '#f4f5f7', shirtShade: '#d9dce2', tie: '#1f3b63', neck: 'tie',
      glow: 'rgba(170, 170, 190, .22)', missing: [56],
    },
    {
      id: 'jokull', name: 'Jökull', fabric: 'Ljósgrátt hör og ull', price: 11900,
      desc: 'Létt og loftandi jakkaföt í jökulgráu. Fyrir sumarbrúðkaup, útskriftir og sólríka daga.',
      jacket: '#b9bec6', dark: '#8d939c', lapel: '#a7adb6', shirt: '#ffffff', shirtShade: '#e2e5ea', tie: '#3d5a80', neck: 'tie',
      glow: 'rgba(200, 220, 255, .22)', missing: [46],
    },
    {
      id: 'smoking', name: 'Smóking', fabric: 'Svört ull · Satínkragi', price: 19900,
      desc: 'Hinn eini sanni smóking með satínkraga og slaufu. Fyrir galakvöld, árshátíðir og stærstu stundirnar.',
      jacket: '#141416', dark: '#050506', lapel: '#2a2a2e', shirt: '#ffffff', shirtShade: '#e4e6ea', tie: '#0a0a0b', neck: 'bow', satin: true,
      glow: 'rgba(255, 255, 255, .14)', badge: 'Nýtt', missing: [],
    },
    {
      id: 'mosi', name: 'Mosi', fabric: 'Dökkgrænt flauel', price: 16900,
      desc: 'Djúpgrænn flauelsjakki sem grípur ljósið. Fyrir þá sem vilja skera sig úr, með stæl.',
      jacket: '#22402f', dark: '#13271c', lapel: '#1b3426', shirt: '#f4f5f7', shirtShade: '#d9dce2', tie: '#0f1a14', neck: 'bow',
      glow: 'rgba(60, 200, 120, .22)', missing: [48, 54],
    },
  ];

  // Íslensk snið óháð staðarstillingum vafrans (sumir vafrar vantar is-IS)
  const kr = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' kr.';
  const MANUDIR = ['janúar', 'febrúar', 'mars', 'apríl', 'maí', 'júní', 'júlí', 'ágúst', 'september', 'október', 'nóvember', 'desember'];
  const dagsetning = (d) => `${d.getDate()}. ${MANUDIR[d.getMonth()]}`;
  const dagar = (n) => (n % 10 === 1 && n % 100 !== 11 ? `${n} dagur` : `${n} dagar`);

  /* ---------- Jakkaföt teiknuð í SVG ---------- */
  let svgUid = 0;
  function suitSVG(s) {
    const u = `s${++svgUid}`;
    const neck = s.neck === 'bow'
      ? `<path d="M100 53 L84 45 Q81 53 84 61 Z M100 53 L116 45 Q119 53 116 61 Z" fill="${s.tie}"/>
         <rect x="96" y="49" width="8" height="8" rx="2" fill="${s.tie}"/>`
      : `<path d="M95 48 L105 48 L103.5 58 L109 112 L100 125 L91 112 L96.5 58 Z" fill="${s.tie}"/>
         <path d="M95 48 L105 48 L103.5 58 L96.5 58 Z" fill="#000" opacity=".2"/>`;
    const lapel = `<path d="M72 30 L100 133 L93 139 L67 84 L58 75 L73 65 L63 40 Z" fill="${s.satin ? `url(#${u}l)` : s.lapel}"/>
                   <path d="M72 30 L100 133" stroke="#000" stroke-opacity=".35" stroke-width="1" fill="none"/>`;
    return `
<svg viewBox="0 0 200 250" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${s.name} jakkaföt">
  <defs>
    <linearGradient id="${u}g" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="${s.dark}"/><stop offset=".3" stop-color="${s.jacket}"/>
      <stop offset=".7" stop-color="${s.jacket}"/><stop offset="1" stop-color="${s.dark}"/>
    </linearGradient>
    <linearGradient id="${u}v" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".14"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity=".3"/>
    </linearGradient>
    <linearGradient id="${u}l" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0" stop-color="#4a4a50"/><stop offset=".5" stop-color="#1c1c1f"/><stop offset="1" stop-color="#38383d"/>
    </linearGradient>
  </defs>
  <path d="M72 28 L128 28 L121 130 L79 130 Z" fill="${s.shirt}"/>
  <path d="M84 26 L100 46 L89 59 L77 35 Z M116 26 L100 46 L111 59 L123 35 Z" fill="${s.shirtShade}"/>
  ${neck}
  <path id="${u}j" d="M72 30 Q50 38 32 50 Q20 58 20 80 L16 238 Q16 245 23 245 L177 245 Q184 245 184 238 L180 80 Q180 58 168 50 Q150 38 128 30 L100 133 Z" fill="url(#${u}g)"/>
  <path d="M72 30 Q50 38 32 50 Q20 58 20 80 L16 238 Q16 245 23 245 L177 245 Q184 245 184 238 L180 80 Q180 58 168 50 Q150 38 128 30 L100 133 Z" fill="url(#${u}v)"/>
  <g stroke="#000" stroke-opacity=".35" fill="none" stroke-width="1.2" stroke-linecap="round">
    <path d="M38 58 Q31 140 29 243"/><path d="M162 58 Q169 140 171 243"/>
    <path d="M100 133 L100 245"/>
    <path d="M40 188 L78 190"/><path d="M122 190 L160 188"/>
    <path d="M125 94 L151 90"/>
  </g>
  <path d="M130 93 L136 84 L142 92 Z" fill="${s.shirt}" opacity=".9"/>
  ${lapel}
  <g transform="translate(200 0) scale(-1 1)">${lapel}</g>
  <circle cx="100" cy="152" r="3.2" fill="${s.dark}" stroke="#000" stroke-opacity=".3"/>
  <circle cx="100" cy="178" r="3.2" fill="${s.dark}" stroke="#000" stroke-opacity=".3"/>
</svg>`;
  }

  /* ---------- Hetja: fötin fylgja bendlinum (X og Y gormar sitt í hvoru lagi) ---------- */
  const hero = document.getElementById('hero');
  const heroSuit = document.getElementById('heroSuit');
  heroSuit.innerHTML = suitSVG(SUITS[0]);
  const hx = new Spring(0, { response: 0.6, damping: 1 });
  const hy = new Spring(0, { response: 0.6, damping: 1 });
  const applyHero = () => {
    heroSuit.style.transform =
      `translate3d(${hx.value * 14}px, ${hy.value * 8}px, 0) rotateY(${hx.value * 10}deg) rotateX(${-hy.value * 6}deg)`;
  };
  hx.onUpdate = applyHero;
  hy.onUpdate = applyHero;
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || reduceMotion.matches) return;
    const r = heroSuit.getBoundingClientRect();
    hx.to(clamp((e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2), -1, 1));
    hy.to(clamp((e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2), -1, 1));
  });
  hero.addEventListener('pointerleave', () => { hx.to(0); hy.to(0); });

  /* ---------- Grind ---------- */
  const grid = document.getElementById('grid');
  SUITS.forEach((s) => {
    const li = document.createElement('li');
    li.className = 'reveal';
    li.innerHTML = `
      <button class="card" type="button" data-id="${s.id}" style="--glow:${s.glow}" aria-label="${s.name}, ${kr(s.price)} á dag. Skoða og bóka">
        ${s.badge ? `<span class="card__badge">${s.badge}</span>` : ''}
        <div class="card__suit">${suitSVG(s)}</div>
        <h3 class="card__name">${s.name}</h3>
        <p class="card__fabric">${s.fabric}</p>
        <div class="swatches" aria-hidden="true">
          <span class="swatch" style="background:${s.jacket}"></span>
          <span class="swatch" style="background:${s.shirt}"></span>
          <span class="swatch" style="background:${s.tie}"></span>
        </div>
        <div class="card__foot">
          <span class="card__price"><strong>${kr(s.price)}</strong> <span>/ dag</span></span>
          <span class="card__cta">Bóka <span aria-hidden="true">›</span></span>
        </div>
      </button>`;
    grid.appendChild(li);
  });

  // Viðbragð strax á pointerdown (ekki bara :active sem sum tæki seinka)
  grid.addEventListener('pointerdown', (e) => {
    const card = e.target.closest('.card');
    if (!card) return;
    card.classList.add('is-pressed');
    const up = () => { card.classList.remove('is-pressed'); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  });
  grid.addEventListener('click', (e) => {
    const card = e.target.closest('.card');
    if (card) openSheet(SUITS.find((s) => s.id === card.dataset.id), card);
  });

  /* ---------- Bókunarblað ---------- */
  const page = document.getElementById('page');
  const sheet = document.getElementById('sheet');
  const scrim = document.getElementById('scrim');
  const grab = document.getElementById('sheetGrab');
  const closeBtn = document.getElementById('sheetClose');
  const sizesEl = document.getElementById('sizes');
  const dateFrom = document.getElementById('dateFrom');
  const dateTo = document.getElementById('dateTo');
  const dateError = document.getElementById('dateError');
  const bookBtn = document.getElementById('bookBtn');
  const form = document.getElementById('booking');

  let sheetH = 0;
  let current = null;
  let returnFocus = null;
  let selectedSize = null;
  let isOpen = false;

  const sy = new Spring(0, { response: 0.4, damping: 1 });
  sy.onUpdate = (y) => {
    sheet.style.transform = `translate3d(0, ${y}px, 0)`;
    const p = sheetH ? clamp(1 - y / sheetH, 0, 1) : 0;
    scrim.style.opacity = p;
    // Ýta síðunni aftur: módal verkefni = dimma + bakgrunnur víkur
    if (p > 0.001) {
      page.style.transform = `scale(${1 - 0.045 * p})`;
      page.style.borderRadius = `${16 * p}px`;
      page.style.overflow = 'hidden';
    } else {
      page.style.transform = '';
      page.style.borderRadius = '';
      page.style.overflow = '';
    }
  };
  sy.onRest = (y) => {
    if (!isOpen && y >= sheetH - 0.5) {
      sheet.hidden = true;
      scrim.hidden = true;
      document.body.classList.remove('is-locked');
      returnFocus && returnFocus.focus({ preventScroll: true });
    }
  };

  const iso = (d) => {
    const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return z.toISOString().slice(0, 10);
  };

  function openSheet(suit, trigger) {
    current = suit;
    returnFocus = trigger;
    selectedSize = null;

    document.getElementById('sheetTitle').textContent = suit.name;
    document.getElementById('sheetFabric').textContent = suit.fabric;
    document.getElementById('sheetDesc').textContent = suit.desc;
    document.getElementById('sheetSuit').innerHTML = suitSVG(suit);

    sizesEl.innerHTML = '';
    sizesEl.setAttribute('role', 'radiogroup');
    sizesEl.setAttribute('aria-label', 'Stærð');
    SIZES.forEach((n) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = n;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', 'false');
      if (suit.missing.includes(n)) {
        b.disabled = true;
        b.setAttribute('aria-label', `${n}, uppseld`);
      }
      b.addEventListener('click', () => {
        selectedSize = n;
        sizesEl.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-checked', String(c === b)));
        updateSummary();
      });
      sizesEl.appendChild(b);
    });

    const today = new Date();
    const from = new Date(today); from.setDate(today.getDate() + 1);
    const to = new Date(today); to.setDate(today.getDate() + 4);
    dateFrom.min = iso(from);
    dateTo.min = iso(from);
    dateFrom.value = iso(from);
    dateTo.value = iso(to);
    updateSummary();

    // Sýna og mæla; byrja neðan skjás ef blaðið var lokað, annars frá núverandi stöðu
    const wasHidden = sheet.hidden;
    sheet.hidden = false;
    scrim.hidden = false;
    sheet.querySelector('.sheet__body').scrollTop = 0;
    sheetH = sheet.getBoundingClientRect().height;
    page.style.transformOrigin = `50% ${window.scrollY + window.innerHeight / 2}px`;
    if (wasHidden) sy.set(sheetH);
    document.body.classList.add('is-locked');
    isOpen = true;
    sy.to(0, { response: 0.4, damping: 1 });
    if (reduceMotion.matches) sheet.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease' });
    requestAnimationFrame(() => closeBtn.focus({ preventScroll: true }));
  }

  function closeSheet(velocity = 0) {
    if (!isOpen) return;
    isOpen = false;
    // Sama leið út og inn: niður
    sy.to(sheetH, { response: 0.4, damping: 1, velocity });
  }

  function updateSummary() {
    if (!current) return;
    const a = new Date(dateFrom.value);
    const b = new Date(dateTo.value);
    const days = Math.round((b - a) / 86400000);
    const validDates = dateFrom.value && dateTo.value && days > 0;

    dateError.hidden = validDates;
    dateTo.setAttribute('aria-invalid', String(!validDates));

    document.getElementById('sumDays').textContent = validDates ? `${dagar(days)} × ${kr(current.price)}` : 'Leigutími';
    document.getElementById('sumBase').textContent = validDates ? kr(days * current.price) : '—';
    document.getElementById('sumTotal').textContent = validDates ? kr(days * current.price) : '—';

    if (!selectedSize) {
      bookBtn.disabled = true;
      bookBtn.textContent = 'Veldu stærð';
    } else if (!validDates) {
      bookBtn.disabled = true;
      bookBtn.textContent = 'Lagaðu dagsetningar';
    } else {
      bookBtn.disabled = false;
      bookBtn.textContent = `Bóka · ${kr(days * current.price)}`;
    }
  }

  dateFrom.addEventListener('input', () => {
    if (dateFrom.value) dateTo.min = dateFrom.value;
    updateSummary();
  });
  dateTo.addEventListener('input', updateSummary);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (bookBtn.disabled) return;
    const [yy, mm, dd] = dateFrom.value.split('-').map(Number);
    const from = dagsetning(new Date(yy, mm - 1, dd));
    const name = current.name;
    const size = selectedSize;
    if (navigator.vibrate) navigator.vibrate(12); // á sama ramma og staðfestingin
    closeSheet();
    showToast(`${name} í stærð ${size} frátekið frá ${from}`);
  });

  closeBtn.addEventListener('click', () => closeSheet());
  scrim.addEventListener('click', () => closeSheet());
  document.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); closeSheet(); }
    if (e.key === 'Tab') {
      // Halda fókus inni í blaðinu
      const f = [...sheet.querySelectorAll('button:not([disabled]), input, [tabindex]:not([tabindex="-1"])')];
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- Draga blaðið: 1:1, gúmmíband, skriðþungi, hraðaflutningur ---------- */
  let drag = null;
  grab.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || e.button > 0) return;
    grab.setPointerCapture(e.pointerId);
    sy.stop(); // grípa á miðri leið: byrja frá gildinu sem sést á skjánum
    sheetH = sheet.getBoundingClientRect().height || sheetH;
    drag = { id: e.pointerId, startY: e.clientY, startVal: sy.value, raw: sy.value, hist: [{ y: e.clientY, t: e.timeStamp }] };
    isOpen = true;
  });
  grab.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const raw = drag.startVal + (e.clientY - drag.startY);
    drag.raw = raw;
    sy.set(raw < 0 ? rubberband(raw, sheetH) : raw);
    drag.hist.push({ y: e.clientY, t: e.timeStamp });
    if (drag.hist.length > 6) drag.hist.shift();
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    // Hraði úr síðustu ~100ms
    const h = drag.hist.filter((p) => e.timeStamp - p.t < 100);
    let v = 0;
    if (h.length >= 2) {
      const a = h[0], b = h[h.length - 1];
      v = b.t > a.t ? ((b.y - a.y) / (b.t - a.t)) * 1000 : 0;
    }
    const projected = sy.value + project(v);
    drag = null;
    if (projected > sheetH * 0.5) {
      closeSheet(v);
    } else {
      // Smá skoppun aðeins ef bendingin bar skriðþunga
      sy.to(0, { response: 0.35, damping: Math.abs(v) > 300 ? 0.8 : 1, velocity: v });
    }
  };
  grab.addEventListener('pointerup', endDrag);
  grab.addEventListener('pointercancel', endDrag);

  window.addEventListener('resize', () => {
    if (!isOpen) return;
    sheetH = sheet.getBoundingClientRect().height;
  });

  /* ---------- Tilkynning: kemur að ofan, fer sömu leið ---------- */
  const toast = document.getElementById('toast');
  const ty = new Spring(0, { response: 0.45, damping: 1 });
  ty.onUpdate = (p) => {
    toast.style.transform = `translate(-50%, ${(-150 + 150 * p).toFixed(2)}%) scale(${0.9 + 0.1 * p})`;
    toast.style.opacity = clamp(p, 0, 1);
  };
  let toastTimer = 0;
  function showToast(msg) {
    toast.innerHTML = `<span class="toast__icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span></span>`;
    toast.lastElementChild.textContent = msg;
    ty.to(1, { response: 0.45, damping: 0.85 });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ty.to(0, { response: 0.4, damping: 1 }), 3600);
  }

  /* ---------- Valmynd: skrunbrún ---------- */
  const nav = document.getElementById('nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Birting við skrun ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      const sibs = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
      el.style.transitionDelay = `${Math.min(sibs.indexOf(el), 5) * 60}ms`;
      el.classList.add('is-in');
      io.unobserve(el);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
})();
