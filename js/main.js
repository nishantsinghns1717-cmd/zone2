/* =========================================================
   ZONE — page interactions & scroll animation
   Smooth scroll (Lenis) + GSAP ScrollTrigger.
   ========================================================= */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const hasGSAP = !!(window.gsap && window.ScrollTrigger);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(max-width: 900px)').matches;
  if (hasGSAP) gsap.registerPlugin(ScrollTrigger);

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    if (hasGSAP) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
    }
    lenis.stop(); // until the gate is passed
  }
  // anchor links glide
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); const el = id.length > 1 && $(id);
    if (!el) return; e.preventDefault(); closeMenu();
    if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.6 }); else el.scrollIntoView({ behavior: 'smooth' });
  }));

  /* ---------- Enter (after the age gate) ---------- */
  function onEnter() {
    if (lenis) lenis.start();
    if (hasGSAP) {
      gsap.fromTo('.hero__logo .hw', { yPercent: 120, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.4, stagger: .07, ease: 'expo.out', delay: .2 });
      gsap.to('.reveal-up', { y: 0, opacity: 1, duration: 1.1, stagger: .08, ease: 'power3.out', delay: .7 });
      gsap.fromTo('.nav', { yPercent: -100 }, { yPercent: 0, duration: 1, ease: 'expo.out', delay: .4, clearProps: 'transform' });
      ScrollTrigger.refresh();
    } else $$('.reveal-up').forEach(e => { e.style.opacity = 1; e.style.transform = 'none'; });
  }
  window.addEventListener('zone:enter', onEnter, { once: true });

  /* ---------- Nav: solid on scroll, hide when scrolling down ---------- */
  const nav = $('#nav'), chat = $('#chat');
  let lastY = 0;
  function onScroll(y) {
    nav.classList.toggle('is-solid', y > 40);
    nav.classList.toggle('is-hidden', y > lastY && y > innerHeight * .8 && !menuOpen);
    if (chat) chat.classList.toggle('is-on', y > innerHeight * .6);
    lastY = y;
  }
  if (lenis) lenis.on('scroll', e => onScroll(e.scroll)); else addEventListener('scroll', () => onScroll(scrollY), { passive: true });

  /* ---------- Mobile menu ---------- */
  const burger = $('#burger'), menu = $('#menu');
  let menuOpen = false;
  function closeMenu() { menuOpen = false; menu.hidden = true; burger.setAttribute('aria-expanded', 'false'); if (lenis) lenis.start(); }
  burger.addEventListener('click', () => {
    menuOpen = !menuOpen; menu.hidden = !menuOpen; burger.setAttribute('aria-expanded', String(menuOpen));
    if (menuOpen) { if (lenis) lenis.stop(); if (hasGSAP) gsap.from('#menu a', { y: 40, opacity: 0, stagger: .06, duration: .7, ease: 'expo.out' }); }
    else if (lenis) lenis.start();
  });

  /* ---------- Scroll scenes ---------- */
  if (hasGSAP && !reduce) {
    // hero letters break apart, blur and drift as you scroll
    const spread = { l: [-260, -80, -18], z: [-120, 140, 10], o: [0, 0, 0], n: [120, -120, -12], e: [200, 90, 16], r: [300, -60, 22] };
    $$('.hero__logo .hw').forEach(g => {
      const k = g.classList[1].replace('hw-', ''), [x, y, r] = spread[k] || [0, 0, 0];
      gsap.to(g, { x, y, rotate: r, opacity: k === 'o' ? 1 : 0, filter: 'blur(10px)', ease: 'none',
        scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
    });
    gsap.to('.hero__label, .hero__side, .hero__pill, .hero__thumb, .hero__season, .hero .terrain', {
      y: -60, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#hero', start: '10% top', end: '60% top', scrub: true } });

    // story (sticky section scrubbed)
    const st = gsap.timeline({ scrollTrigger: { trigger: '#story', start: 'top top', end: 'bottom bottom', scrub: 1 } });
    st.from('.chips span', { y: 30, opacity: 0, stagger: .05, duration: .3 })
      .from('.story__title .line > *', { yPercent: 110, stagger: .08, duration: .5 }, '<.1')
      .from('.story__copy, .story__cta', { y: 30, opacity: 0, stagger: .1, duration: .4 }, '<.2')
      .from('.story__big', { xPercent: 40, opacity: 0, duration: 1.2 }, 0)
      .from('.packs .p1', { y: 220, rotate: -30, opacity: 0, duration: .8 }, .2)
      .from('.packs .p2', { y: 300, rotate: 30, opacity: 0, duration: .8 }, .35)
      .from('.packs .p3', { y: 340, rotate: 0, opacity: 0, duration: .8 }, .5)
      .to('.packs .p1', { y: -40, rotate: -4, duration: 1 }, 1.1)
      .to('.packs .p2', { y: -80, rotate: 12, duration: 1 }, 1.1)
      .to('.packs .p3', { y: -60, rotate: 2, duration: 1 }, 1.1)
      .to('.story__big', { xPercent: -20, duration: 1 }, 1.1);
    const dots = $$('.dots i');
    ScrollTrigger.create({ trigger: '#story', start: 'top top', end: 'bottom bottom', onUpdate: s => {
      const i = Math.min(dots.length - 1, Math.floor(s.progress * dots.length));
      dots.forEach((d, j) => d.classList.toggle('on', j === i));
    } });

    // immersive captions
    const im = gsap.timeline({ scrollTrigger: { trigger: '#immerse', start: 'top top', end: 'bottom bottom', scrub: 1 } });
    im.to('#railFill', { height: '100%', ease: 'none', duration: 3 }, 0)
      .fromTo('.immerse__cap.c1', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .35 }, .1)
      .to('.immerse__cap.c1', { opacity: 0, y: -40, duration: .3 }, .8)
      .fromTo('.immerse__cap.c2', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .35 }, 1.1)
      .to('.immerse__cap.c2', { opacity: 0, y: -40, duration: .3 }, 1.8)
      .fromTo('.immerse__cap.c3', { opacity: 0, scale: .85 }, { opacity: 1, scale: 1, duration: .45 }, 2.1)
      .to('.immerse__cap.c3', { opacity: 0, duration: .3 }, 2.75);

    // lab + drop + stats reveals
    gsap.from('.lab__inner > *', { y: 50, opacity: 0, stagger: .1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '#lab', start: 'top 60%' } });
    gsap.from('.footer__title, .footer__top p, .news', { y: 40, opacity: 0, stagger: .1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '#footer', start: 'top 75%' } });
    gsap.from('.footer__word', { yPercent: 40, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.footer__word', start: 'top 95%' } });
  } else {
    $$('.immerse__cap').forEach(c => (c.style.opacity = 1));
  }

  /* ---------- Stat counters ---------- */
  const counters = $$('[data-count]');
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; cio.unobserve(e.target);
    const end = +e.target.dataset.count, t0 = performance.now();
    (function tick(now) { const k = Math.min(1, (now - t0) / 1600); e.target.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); })(t0);
  }), { threshold: .5 });
  counters.forEach(c => cio.observe(c));

  /* ---------- Wireframe terrain panels ---------- */
  $$('[data-terrain]').forEach(cv => {
    const ctx = cv.getContext('2d'); let w, h, vis = false;
    const size = () => { const r = cv.getBoundingClientRect(); w = r.width; h = r.height; const d = Math.min(devicePixelRatio, 2); cv.width = w * d; cv.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
    size(); addEventListener('resize', size);
    new IntersectionObserver(es => (vis = es[0].isIntersecting)).observe(cv);
    (function draw(now) {
      requestAnimationFrame(draw); if (!vis) return;
      const t = now * .0006; ctx.clearRect(0, 0, w, h);
      for (let row = 0; row < 14; row++) {
        const z = row / 14; ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const x = i / 40;
          const n = Math.sin(x * 9 + t + row * .4) * .5 + Math.sin(x * 21 - t * 1.4 + row) * .25 + Math.cos(x * 4 + row * .3) * .4;
          const px = x * w, py = h * (.35 + z * .7) - Math.max(0, n) * h * .32 * (1 - z * .5);
          i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.strokeStyle = `rgba(${row % 3 ? '242,233,216' : '242,106,33'},${(.15 + z * .5).toFixed(2)})`;
        ctx.lineWidth = 1; ctx.stroke();
      }
    })(0);
  });

  /* ---------- Magnetic buttons ---------- */
  if (!mobile) $$('.magnetic').forEach(b => {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px,${(e.clientY - r.top - r.height / 2) * .35}px)`; });
    b.addEventListener('pointerleave', () => (b.style.transform = ''));
  });

  /* ---------- Footer dust ---------- */
  (function () {
    const cv = $('#dustCv'); if (!cv) return;
    const ctx = cv.getContext('2d'); let w, h, vis = false, P = [];
    const cols = ['242,106,33', '242,233,216', '91,143,240'];
    const size = () => { w = cv.parentElement.clientWidth; h = cv.parentElement.clientHeight; cv.width = w; cv.height = h;
      P = Array.from({ length: Math.round(w * h / 9000) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.8 + .4, v: Math.random() * .3 + .08, c: cols[(Math.random() * 3) | 0], p: Math.random() * 6 })); };
    size(); addEventListener('resize', size);
    new IntersectionObserver(es => (vis = es[0].isIntersecting)).observe(cv);
    (function draw(now) {
      requestAnimationFrame(draw); if (!vis) return; ctx.clearRect(0, 0, w, h);
      P.forEach(p => { p.y -= p.v; if (p.y < -5) p.y = h + 5; const a = .25 + Math.sin(now * .002 + p.p) * .25;
        ctx.fillStyle = `rgba(${p.c},${a.toFixed(2)})`; ctx.beginPath(); ctx.arc(p.x + Math.sin(now * .0005 + p.p) * 8, p.y, p.r, 0, 6.29); ctx.fill(); });
    })(0);
  })();

  /* ---------- Newsletter ---------- */
  $('#news').addEventListener('submit', e => {
    e.preventDefault();
    $('#news').hidden = true; $('#newsOk').hidden = false;
  });

  /* ---------- Chat ---------- */
  const panel = $('#chatPanel'), log = $('#chatLog');
  if (!chat || !panel || !log || !$('#chatForm')) return;
  chat.addEventListener('click', () => { panel.hidden = !panel.hidden; chat.querySelector('span').style.display = 'none'; if (!panel.hidden) $('#chatMsg').focus(); });
  $('#chatForm').addEventListener('submit', e => {
    e.preventDefault();
    const inp = $('#chatMsg'), txt = inp.value.trim(); if (!txt) return;
    const me = document.createElement('p'); me.className = 'bubble me'; me.textContent = txt; log.appendChild(me);
    inp.value = '';
    setTimeout(() => {
      const q = txt.toLowerCase();
      const reply = /sleep|relax|calm|night|indica/.test(q) ? 'For winding down, try Cadillac Rainbows or Triangle Kush — both indica.'
        : /focus|energy|day|sativa/.test(q) ? 'For daytime, Citral Glue or Soleil (sativa) are favourites.'
        : /hybrid|balance/.test(q) ? 'For a bit of both, try Purple OG or Blockberry — both hybrid.'
        : 'Thanks! A budtender will reply shortly. Meanwhile, browse our strains or find a store near you.';
      const b = document.createElement('p'); b.className = 'bubble'; b.textContent = reply; log.appendChild(b);
      log.scrollTop = log.scrollHeight;
    }, 700);
    log.scrollTop = log.scrollHeight;
  });
})();
