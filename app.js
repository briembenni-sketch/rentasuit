/* ============================================================
   Jakkafataleigan
   Mátunarklefi: flettu fötum á slá (draga, kasta, örvatakkar),
   veldu hálsbúnað og lit, bókaðu í blaði sem má draga niður.
   Allt sem má grípa hreyfist með gormum sem byrja frá núverandi
   gildi og erfa hraða bendingarinnar.
   ============================================================ */
(() => {
  'use strict';

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Gormur (Apple: damping ratio + response) ---------- */
  class Spring {
    constructor(value = 0, { response = 0.4, damping = 1 } = {}) {
      this.value = value; this.target = value; this.velocity = 0;
      this.setParams({ response, damping });
      this.onUpdate = null; this.onRest = null;
      this._raf = 0; this._last = 0;
    }
    setParams({ response, damping }) {
      this.stiffness = Math.pow((2 * Math.PI) / response, 2);
      this.friction = (4 * Math.PI * damping) / response;
    }
    set(value) {
      this.stop();
      this.value = value; this.target = value; this.velocity = 0;
      this.onUpdate && this.onUpdate(value);
    }
    to(target, opts = {}) {
      this.setParams({ response: opts.response ?? 0.4, damping: opts.damping ?? 1 });
      if (typeof opts.velocity === 'number') this.velocity = opts.velocity;
      this.target = target;
      this.onRest = opts.onRest || null;
      if (reduceMotion.matches) {
        this.set(target);
        const cb = this.onRest; this.onRest = null; cb && cb(target);
        return;
      }
      if (!this._raf) { this._last = performance.now(); this._raf = requestAnimationFrame(this._tick); }
    }
    stop() { cancelAnimationFrame(this._raf); this._raf = 0; }
    _tick = (now) => {
      let dt = Math.min((now - this._last) / 1000, 1 / 20);
      this._last = now;
      while (dt > 0) {
        const h = Math.min(1 / 240, dt);
        const a = -this.stiffness * (this.value - this.target) - this.friction * this.velocity;
        this.velocity += a * h; this.value += this.velocity * h; dt -= h;
      }
      if (Math.abs(this.velocity) < 0.5 && Math.abs(this.value - this.target) < 0.05) {
        this.value = this.target; this.velocity = 0; this._raf = 0;
        this.onUpdate && this.onUpdate(this.value);
        const cb = this.onRest; this.onRest = null; cb && cb(this.value);
        return;
      }
      this.onUpdate && this.onUpdate(this.value);
      this._raf = requestAnimationFrame(this._tick);
    };
  }

  const project = (v, d = 0.998) => ((v / 1000) * d) / (1 - d);
  const rubberband = (o, dim, c = 0.55) => (o * dim * c) / (dim + c * Math.abs(o));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const velocityFrom = (hist, now) => {
    const h = hist.filter((p) => now - p.t < 100);
    if (h.length < 2) return 0;
    const a = h[0], b = h[h.length - 1];
    return b.t > a.t ? ((b.v - a.v) / (b.t - a.t)) * 1000 : 0;
  };

  /* ---------- Gögn ---------- */
  const SIZES = [46, 48, 50, 52, 54, 56];
  const COLORS = [
    { id: 'vinrautt', name: 'Vínrautt', hex: '#6b1f2a' },
    { id: 'floskugraent', name: 'Flöskugrænt', hex: '#24493a' },
    { id: 'dokkblatt', name: 'Dökkblátt', hex: '#22355c' },
    { id: 'svart', name: 'Svart', hex: '#141414' },
    { id: 'messing', name: 'Messing', hex: '#a8884e' },
  ];
  const NECK = { tie: 'Bindi', bow: 'Slaufa', none: 'Opið hálsmál' };
  // Ljósmyndir: Unsplash (ókeypis samkvæmt Unsplash-leyfinu). Ef mynd hleðst ekki birtist teikning.
  const SUITS = [
    { id: 'midnaetti', name: 'Miðnætti', fabric: 'Dökkblá ull, Super 120s', price: 14900,
      desc: 'Dökkblá ull, þrengra snið og tveir hnappar. Gengur í brúðkaup, fermingar og vinnuviðburði.',
      photo: '1636452147682-e624f9fc70c4', pos: '55% 0%', page: 'https://unsplash.com/photos/4L-ZdOiSONs',
      jacket: '#1f2b45', lapel: '#18223a', neck: 'tie', color: 'vinrautt', missing: [] },
    { id: 'steinn', name: 'Steinn', fabric: 'Gráköflótt ull', price: 12900,
      desc: 'Gráköflótt ull með tveimur hnöppum og þrengri buxum. Fyrir vinnuviðburði, útskriftir og veislur.',
      photo: '1604822106141-d9dccd171fad', page: 'https://unsplash.com/photos/1mdpEQXnJ0A',
      jacket: '#7d7f82', lapel: '#6f7174', neck: 'tie', color: 'dokkblatt', missing: [56] },
    { id: 'jokull', name: 'Jökull', fabric: 'Hör og ull', price: 11900,
      desc: 'Rjómaljós blanda af hör og ull sem andar vel í hlýju veðri. Fyrir sumarbrúðkaup og útskriftir.',
      photo: '1766104800514-409da295c71b', pos: '40% 30%', page: 'https://unsplash.com/photos/t7xDQNwwEXk',
      jacket: '#d6cbb3', lapel: '#c9bea5', neck: 'tie', color: 'floskugraent', missing: [46] },
    { id: 'smoking', name: 'Smóking', fabric: 'Svört ull, satínkragi', price: 19900,
      desc: 'Svartur smóking með satínkraga. Fyrir galakvöld og árshátíðir.',
      photo: '1539025828301-b314ca222fa9', page: 'https://unsplash.com/photos/tmbl2wyg6SY',
      jacket: '#161616', lapel: '#2b2b2b', satin: true, neck: 'bow', color: 'svart', missing: [] },
    { id: 'tobak', name: 'Tóbak', fabric: 'Brúnköflótt ull, með vesti', price: 16900,
      desc: 'Brúnköflótt þriggja hluta jakkaföt með vesti. Fyrir haustbrúðkaup og kvöld þar sem þú mátt sjást.',
      photo: '1712773663204-9dce38ddae57', page: 'https://unsplash.com/photos/WO0cn-xjX4k',
      jacket: '#6b4e36', lapel: '#5e4430', neck: 'tie', color: 'messing', missing: [48, 54] },
  ];
  const photoUrl = (s, w) => `https://images.unsplash.com/photo-${s.photo}?w=${w}&auto=format&q=72`;

  const kr = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' kr.';
  const MANUDIR = ['janúar', 'febrúar', 'mars', 'apríl', 'maí', 'júní', 'júlí', 'ágúst', 'september', 'október', 'nóvember', 'desember'];
  const dagsetning = (d) => `${d.getDate()}. ${MANUDIR[d.getMonth()]}`;
  const dagar = (n) => (n % 10 === 1 && n % 100 !== 11 ? `${n} dagur` : `${n} dagar`);
  const colorOf = (id) => COLORS.find((c) => c.id === id) || COLORS[0];

  /* ---------- Jakkaföt í SVG: sléttir litir, engin litabrigði ---------- */
  const JACKET = 'M72 30 Q50 38 32 50 Q20 58 20 80 L16 238 Q16 245 23 245 L177 245 Q184 245 184 238 L180 80 Q180 58 168 50 Q150 38 128 30 L100 133 Z';
  function suitSVG(s, neck, colorHex, { hanger = true, label = true } = {}) {
    const shirt = '#f7f4ec', shirtShade = '#dcd6c8';
    let neckArt = '';
    if (neck === 'tie') {
      neckArt = `<path d="M95 48 L105 48 L103.5 58 L109 112 L100 125 L91 112 L96.5 58 Z" fill="${colorHex}"/>
        <path d="M95 48 L105 48 L103.5 58 L96.5 58 Z" fill="#000" opacity=".22"/>
        <path d="M97 66 L106 75 M95 82 L107.5 94 M94 98 L108.5 112" stroke="#fff" stroke-opacity=".14" stroke-width="2"/>`;
    } else if (neck === 'bow') {
      neckArt = `<path d="M100 53 L84 45 Q81 53 84 61 Z M100 53 L116 45 Q119 53 116 61 Z" fill="${colorHex}"/>
        <path d="M100 53 L84 45 L84 53 Z M100 53 L116 45 L116 53 Z" fill="#000" opacity=".16"/>
        <rect x="96" y="49" width="8" height="8" rx="2" fill="${colorHex}"/>
        <rect x="96" y="49" width="8" height="8" rx="2" fill="#000" opacity=".2"/>`;
    } else {
      neckArt = `<path d="M100 46 L100 132" stroke="${shirtShade}" stroke-width="1.2"/>
        <circle cx="100" cy="70" r="1.8" fill="${shirtShade}"/><circle cx="100" cy="96" r="1.8" fill="${shirtShade}"/>
        <path d="M92 38 L100 52 L108 38" fill="none" stroke="${shirtShade}" stroke-width="1.4"/>`;
    }
    const lapelFill = s.lapel;
    const lapel = `<path d="M72 30 L100 133 L93 139 L67 84 L58 75 L73 65 L63 40 Z" fill="${lapelFill}"/>
      <path d="M72 30 L100 133 L93 139 L67 84 L58 75 L73 65 L63 40 Z" fill="none" stroke="${s.satin ? '#4a4a4a' : '#000'}" stroke-opacity="${s.satin ? 1 : .3}" stroke-width="1"/>`;
    const pocketSquare = neck === 'none' ? shirt : colorHex;
    const suit = `
      <path d="M72 28 L128 28 L121 130 L79 130 Z" fill="${shirt}"/>
      <path d="M84 26 L100 46 L89 59 L77 35 Z M116 26 L100 46 L111 59 L123 35 Z" fill="${shirtShade}"/>
      ${neckArt}
      <path d="${JACKET}" fill="${s.jacket}"/>
      <path d="M32 50 Q20 58 20 80 L16 238 Q16 245 23 245 L44 245 L40 80 Q38 62 32 50 Z" fill="#000" opacity=".16"/>
      <path d="M168 50 Q180 58 180 80 L184 238 Q184 245 177 245 L156 245 L160 80 Q162 62 168 50 Z" fill="#000" opacity=".16"/>
      <path d="M16 214 L184 214 L184 238 Q184 245 177 245 L23 245 Q16 245 16 238 Z" fill="#000" opacity=".08"/>
      <g stroke="#000" stroke-opacity=".32" fill="none" stroke-width="1.2" stroke-linecap="round">
        <path d="M100 133 L100 245"/><path d="M40 188 L78 190"/><path d="M122 190 L160 188"/><path d="M125 94 L151 90"/>
      </g>
      <path d="M130 93 L136 84 L142 92 Z" fill="${pocketSquare}"/>
      ${lapel}
      <g transform="translate(200 0) scale(-1 1)">${lapel}</g>
      <circle cx="100" cy="152" r="3.2" fill="#0d0d0d" opacity=".75"/>
      <circle cx="100" cy="178" r="3.2" fill="#0d0d0d" opacity=".75"/>`;
    const aria = label ? `role="img" aria-label="${s.name}, ${NECK[neck].toLowerCase()}"` : 'aria-hidden="true"';
    if (!hanger) return `<svg viewBox="0 0 200 250" xmlns="http://www.w3.org/2000/svg" ${aria}>${suit}</svg>`;
    return `<svg viewBox="0 0 200 290" xmlns="http://www.w3.org/2000/svg" ${aria}>
      <path d="M94 12 a6 6 0 1 1 6 6 V58" fill="none" stroke="#a8884e" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M36 90 Q100 52 164 90" fill="none" stroke="#7a5b38" stroke-width="7" stroke-linecap="round"/>
      <g transform="translate(0 38)">${suit}</g>
    </svg>`;
  }

  /* ---------- Ástand ---------- */
  let idx = 0;
  let neck = SUITS[0].neck;
  let colorId = SUITS[0].color;
  let touched = false; // hefur notandinn valið hálsbúnað sjálfur?

  const $ = (id) => document.getElementById(id);
  const stage = $('stage'), hang = $('hang'), rack = $('rack');
  const prevBtn = $('prevBtn'), nextBtn = $('nextBtn');
  const neckSeg = $('neckSeg'), swatches = $('swatches'), colorOpt = $('colorOpt');

  /* Slá neðst: litlar ljósmyndir, teikning ef mynd hleðst ekki */
  rack.innerHTML = SUITS.map((s, i) => `
    <li><button class="rack__item" type="button" data-i="${i}" aria-label="${s.name}, ${kr(s.price)} á dag">
      <span class="rack__hook" aria-hidden="true"></span>
      <span class="rack__photo"><img src="${photoUrl(s, 320)}" alt="" loading="lazy" draggable="false" /></span>
      <span class="rack__name">${s.name}</span>
      <span class="rack__price">${kr(s.price)} / dag</span>
    </button></li>`).join('');
  rack.querySelectorAll('.rack__photo img').forEach((img, i) => {
    img.addEventListener('error', () => {
      const s = SUITS[i];
      img.parentElement.classList.add('is-drawing');
      img.parentElement.innerHTML = suitSVG(s, s.neck, colorOf(s.color).hex, { hanger: false, label: false });
    }, { once: true });
  });

  swatches.innerHTML = COLORS.map((c) => `
    <button class="sw" type="button" role="radio" data-c="${c.id}" style="background:${c.hex}" aria-label="${c.name}"></button>`).join('');

  // Forhlaða stóru myndunum svo skiptin verði strax
  const failed = new Set();
  SUITS.forEach((s) => { const i = new Image(); i.onerror = () => failed.add(s.id); i.src = photoUrl(s, 1000); });

  function renderNeck() {
    const s = SUITS[idx];
    $('neckPreview').innerHTML = suitSVG(s, neck, colorOf(colorId).hex, { hanger: false, label: false })
      .replace('viewBox="0 0 200 250"', 'viewBox="64 20 72 72"');
    if (hang.classList.contains('is-drawing')) hang.innerHTML = suitSVG(s, neck, colorOf(colorId).hex);
  }
  function drawInstead(s) {
    failed.add(s.id);
    hang.classList.add('is-drawing');
    hang.innerHTML = suitSVG(s, neck, colorOf(colorId).hex);
  }
  function renderStage() {
    const s = SUITS[idx];
    $('credit').href = s.page;
    if (failed.has(s.id)) { drawInstead(s); renderNeck(); return; }
    const img = new Image();
    img.className = 'hang__photo';
    img.alt = `${s.name}, ${s.fabric.toLowerCase()}`;
    img.draggable = false;
    img.style.objectPosition = s.pos || '50% 20%';
    img.addEventListener('error', () => { if (SUITS[idx] === s) { drawInstead(s); renderNeck(); } }, { once: true });
    img.src = photoUrl(s, 1000);
    hang.classList.remove('is-drawing');
    hang.replaceChildren(img);
    renderNeck();
  }
  function renderDetail() {
    const s = SUITS[idx];
    $('dName').textContent = s.name;
    $('dFabric').textContent = s.fabric;
    $('dDesc').textContent = s.desc;
    $('dPrice').textContent = kr(s.price);
    $('count').textContent = `${idx + 1} af ${SUITS.length}`;
    $('openBook').textContent = `Bóka ${s.name}`;
    prevBtn.disabled = idx === 0;
    nextBtn.disabled = idx === SUITS.length - 1;
    rack.querySelectorAll('.rack__item').forEach((b, i) => b.setAttribute('aria-current', String(i === idx)));
    neckSeg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.neck === neck)));
    swatches.querySelectorAll('.sw').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.c === colorId)));
    colorOpt.disabled = neck === 'none';
    $('colorName').textContent = neck === 'none' ? '' : `· ${colorOf(colorId).name}`;
  }

  /* ---------- Hreyfing á slánni: X og snúningur sitt í hvoru lagi ---------- */
  const sx = new Spring(0);
  const sr = new Spring(0);
  // Ljósmynd hallar minna en teikning á herðatré, og er stækkuð aðeins svo hornin sjáist ekki
  const applyHang = () => {
    const drawing = hang.classList.contains('is-drawing');
    hang.style.transform = drawing
      ? `translateX(${sx.value}px) rotate(${sr.value}deg)`
      : `translateX(${sx.value}px) rotate(${sr.value * 0.3}deg) scale(1.06)`;
  };
  sx.onUpdate = applyHang;
  sr.onUpdate = applyHang;
  const sway = (kick) => { sr.velocity += kick; sr.to(0, { response: 1.1, damping: 0.3 }); };

  function select(next, velocity = 0) {
    next = clamp(next, 0, SUITS.length - 1);
    if (next === idx) { sx.to(0, { response: 0.4, damping: 0.8, velocity }); sway(velocity * 0.02); return; }
    const dir = next > idx ? 1 : -1;
    idx = next;
    if (!touched) { neck = SUITS[idx].neck; colorId = SUITS[idx].color; }
    renderDetail();
    const W = stage.clientWidth;
    if (reduceMotion.matches) { renderStage(); sx.set(0); sr.set(0); return; }
    // Út sömu leið og bendingin, inn frá hinni hliðinni (samhverf leið)
    sx.to(-dir * W * 0.9, {
      response: 0.28, damping: 1, velocity,
      onRest: () => {
        renderStage();
        sx.set(dir * W * 0.9);
        sx.to(0, { response: 0.45, damping: 0.86, velocity: -dir * 400 });
        sr.set(dir * 10);
        sway(-dir * 40);
      },
    });
    sr.to(-dir * 12, { response: 0.28, damping: 1 });
  }

  prevBtn.addEventListener('click', () => select(idx - 1));
  nextBtn.addEventListener('click', () => select(idx + 1));
  rack.addEventListener('click', (e) => {
    const b = e.target.closest('.rack__item');
    if (b) select(+b.dataset.i);
  });
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); select(idx - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); select(idx + 1); }
  });

  neckSeg.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    touched = true;
    neck = b.dataset.neck;
    renderNeck(); renderDetail();
    popNeck();
  });
  swatches.addEventListener('click', (e) => {
    const b = e.target.closest('.sw');
    if (!b) return;
    touched = true;
    colorId = b.dataset.c;
    renderNeck(); renderDetail();
    popNeck();
  });

  // Hálsbúnaðarsýnin skoppar aðeins þegar valið breytist (bendingin var smellur, svo smá yfirsveifla)
  const np = new Spring(1);
  np.onUpdate = (v) => { $('neckPreview').style.transform = `scale(${v})`; };
  function popNeck() { np.velocity -= 4; np.to(1, { response: 0.45, damping: 0.55 }); if (hang.classList.contains('is-drawing')) sway(14); }

  /* Draga fötin til hliðar: 1:1, gúmmíband við enda, skriðþungi ákveður */
  let drag = null;
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || e.button > 0) return;
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, start: sx.value, live: false, hist: [{ v: e.clientX, t: e.timeStamp }] };
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (!drag.live) {
      if (Math.abs(dx) < 10) { if (Math.abs(dy) > 10) drag = null; return; }
      drag.live = true;
      stage.setPointerCapture(e.pointerId);
      stage.classList.add('is-dragging');
      sx.stop(); sr.stop();
      drag.start = sx.value;
    }
    let x = drag.start + dx;
    const W = stage.clientWidth;
    if ((idx === 0 && x > 0) || (idx === SUITS.length - 1 && x < 0)) x = rubberband(x, W);
    sx.set(x);
    sr.set(clamp(x * 0.035, -10, 10)); // hallar í átt að drættinum
    drag.hist.push({ v: e.clientX, t: e.timeStamp });
    if (drag.hist.length > 6) drag.hist.shift();
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const wasLive = drag.live;
    const v = velocityFrom(drag.hist, e.timeStamp);
    drag = null;
    stage.classList.remove('is-dragging');
    if (!wasLive) return;
    const W = stage.clientWidth;
    const projected = sx.value + project(v, 0.99);
    if (projected < -W * 0.3 && idx < SUITS.length - 1) select(idx + 1, v);
    else if (projected > W * 0.3 && idx > 0) select(idx - 1, v);
    else { sx.to(0, { response: 0.4, damping: 0.8, velocity: v }); sway(-v * 0.015); sr.to(0, { response: 1.1, damping: 0.3 }); }
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  renderStage();
  renderDetail();

  /* ---------- Bókunarblað ---------- */
  const page = $('page'), sheet = $('sheet'), scrim = $('scrim'), grab = $('sheetGrab');
  const closeBtn = $('sheetClose'), sizesEl = $('sizes');
  const dateFrom = $('dateFrom'), dateTo = $('dateTo'), dateError = $('dateError');
  const bookBtn = $('bookBtn'), form = $('booking');

  let sheetH = 0, current = null, selectedSize = null, isOpen = false, returnFocus = null;

  const sy = new Spring(0);
  sy.onUpdate = (y) => {
    sheet.style.transform = `translate3d(0, ${y}px, 0)`;
    const p = sheetH ? clamp(1 - y / sheetH, 0, 1) : 0;
    scrim.style.opacity = p;
    if (p > 0.001) {
      page.style.transform = `scale(${1 - 0.04 * p})`;
      page.style.borderRadius = `${14 * p}px`;
      page.style.overflow = 'hidden';
    } else {
      page.style.transform = ''; page.style.borderRadius = ''; page.style.overflow = '';
    }
  };
  const onSheetRest = () => {
    if (!isOpen) {
      sheet.hidden = true; scrim.hidden = true;
      document.body.classList.remove('is-locked');
      returnFocus && returnFocus.focus({ preventScroll: true });
    }
  };

  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const parseIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

  function openSheet(trigger) {
    const suit = SUITS[idx];
    current = { suit, neck, color: colorOf(colorId) };
    returnFocus = trigger;
    selectedSize = null;

    $('sheetTitle').textContent = suit.name;
    $('sheetFabric').textContent = suit.fabric;
    $('sumNeck').textContent = neck === 'none' ? NECK.none : `${NECK[neck]}, ${current.color.name.toLowerCase()}`;

    sizesEl.innerHTML = '';
    sizesEl.setAttribute('role', 'radiogroup');
    sizesEl.setAttribute('aria-label', 'Stærð');
    SIZES.forEach((n) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.textContent = n;
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false');
      if (suit.missing.includes(n)) { b.disabled = true; b.setAttribute('aria-label', `${n}, uppseld`); }
      b.addEventListener('click', () => {
        selectedSize = n;
        sizesEl.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-checked', String(c === b)));
        updateSummary();
      });
      sizesEl.appendChild(b);
    });

    const today = new Date();
    const from = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    const to = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 4);
    dateFrom.min = iso(from); dateTo.min = iso(from);
    dateFrom.value = iso(from); dateTo.value = iso(to);
    updateSummary();

    const wasHidden = sheet.hidden;
    sheet.hidden = false; scrim.hidden = false;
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
    sy.to(sheetH, { response: 0.4, damping: 1, velocity, onRest: onSheetRest });
  }

  function updateSummary() {
    if (!current) return;
    const days = dateFrom.value && dateTo.value ? Math.round((parseIso(dateTo.value) - parseIso(dateFrom.value)) / 86400000) : 0;
    const ok = days > 0;
    const price = current.suit.price;
    dateError.hidden = ok;
    dateTo.setAttribute('aria-invalid', String(!ok));
    $('sumDays').textContent = ok ? `${dagar(days)} × ${kr(price)}` : 'Leigutími';
    $('sumBase').textContent = ok ? kr(days * price) : '–';
    $('sumTotal').textContent = ok ? kr(days * price) : '–';
    if (!selectedSize) { bookBtn.disabled = true; bookBtn.textContent = 'Veldu stærð'; }
    else if (!ok) { bookBtn.disabled = true; bookBtn.textContent = 'Lagaðu dagsetningar'; }
    else { bookBtn.disabled = false; bookBtn.textContent = `Bóka · ${kr(days * price)}`; }
  }

  $('openBook').addEventListener('click', (e) => openSheet(e.currentTarget));
  dateFrom.addEventListener('input', () => { if (dateFrom.value) dateTo.min = dateFrom.value; updateSummary(); });
  dateTo.addEventListener('input', updateSummary);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (bookBtn.disabled) return;
    const msg = `${current.suit.name} í stærð ${selectedSize} frátekið frá ${dagsetning(parseIso(dateFrom.value))}`;
    if (navigator.vibrate) navigator.vibrate(12);
    closeSheet();
    showToast(msg);
  });

  closeBtn.addEventListener('click', () => closeSheet());
  scrim.addEventListener('click', () => closeSheet());
  document.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); closeSheet(); }
    if (e.key === 'Tab') {
      const f = [...sheet.querySelectorAll('button:not([disabled]), input')];
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  let sdrag = null;
  grab.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || e.button > 0) return;
    grab.setPointerCapture(e.pointerId);
    sy.stop();
    sheetH = sheet.getBoundingClientRect().height || sheetH;
    sdrag = { id: e.pointerId, y0: e.clientY, start: sy.value, hist: [{ v: e.clientY, t: e.timeStamp }] };
    isOpen = true;
  });
  grab.addEventListener('pointermove', (e) => {
    if (!sdrag || e.pointerId !== sdrag.id) return;
    const raw = sdrag.start + (e.clientY - sdrag.y0);
    sy.set(raw < 0 ? rubberband(raw, sheetH) : raw);
    sdrag.hist.push({ v: e.clientY, t: e.timeStamp });
    if (sdrag.hist.length > 6) sdrag.hist.shift();
  });
  const endSheetDrag = (e) => {
    if (!sdrag || e.pointerId !== sdrag.id) return;
    const v = velocityFrom(sdrag.hist, e.timeStamp);
    sdrag = null;
    if (sy.value + project(v) > sheetH * 0.5) closeSheet(v);
    else sy.to(0, { response: 0.35, damping: Math.abs(v) > 300 ? 0.8 : 1, velocity: v });
  };
  grab.addEventListener('pointerup', endSheetDrag);
  grab.addEventListener('pointercancel', endSheetDrag);
  window.addEventListener('resize', () => { if (isOpen) sheetH = sheet.getBoundingClientRect().height; });

  /* ---------- Tilkynning ---------- */
  const toast = $('toast');
  const ty = new Spring(0);
  ty.onUpdate = (p) => {
    toast.style.transform = `translate(-50%, ${(-150 + 150 * p).toFixed(2)}%)`;
    toast.style.opacity = clamp(p, 0, 1);
  };
  let toastTimer = 0;
  function showToast(msg) {
    toast.innerHTML = `<span class="toast__icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#f3eee3" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span></span>`;
    toast.lastElementChild.textContent = msg;
    ty.to(1, { response: 0.45, damping: 0.85 });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ty.to(0, { response: 0.4, damping: 1 }), 3600);
  }

  /* ---------- Valmynd og birting við skrun ---------- */
  const nav = $('nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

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
