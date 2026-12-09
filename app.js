(() => {
  const d = document, root = d.documentElement;
  root.classList.add('js');
  const flat = /[?&]flat\b/.test(location.search);
  const calm = flat || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = d) => c.querySelector(s), $$ = (s, c = d) => [...c.querySelectorAll(s)];

  /* reveal on scroll; siblings stagger a touch */
  const rv = $$('.rv');
  if (calm) rv.forEach(e => e.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const sib = $$('.rv', e.target.parentElement).filter(x => !x.classList.contains('in'));
      e.target.style.setProperty('--d', Math.min(sib.indexOf(e.target), 4) * 0.08 + 's');
      e.target.classList.add('in'); io.unobserve(e.target);
    }), { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(e => io.observe(e));
  }

  /* hero welcome: split the headline into masked words, then play once fonts are in */
  const heroEl = $('#hero');
  if (heroEl) {
    const splitHero = () => {
      let i = 0;
      $$('.hero__h > span', heroEl).forEach(line => {
        line.innerHTML = line.textContent.trim().split(/\s+/).map(w => `<span class="hero__w"><span class="hero__wi" style="--i:${i++}">${w}</span></span>`).join(' ');
      });
    };
    splitHero();
    d.addEventListener('hl:lang', splitHero);
    if (calm) heroEl.classList.add('is-calm', 'is-go');
    else {
      const go = () => requestAnimationFrame(() => requestAnimationFrame(() => heroEl.classList.add('is-go')));
      Promise.race([d.fonts ? d.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 900))]).then(go);
    }
  }

  /* Fostra photo reveal: a stone panel slides off to the right, the navy panel
     beneath follows half a second later, and the picture settles from 1.25x
     over 2.5s. Fires when the photo's top reaches 80% of the screen. */
  // only the large single photos, as on Fostra; never the practice cards or the pill photos
  const iaEls = $$('.how__ph, .reviews__ph, .contact__ph').filter(e => !e.closest('[hidden]'));
  const QUAD_IN = 'cubic-bezier(.55,.085,.68,.53)';
  const reveal = (el, delay = 0) => {
    if (calm || el.dataset.ia !== 'wait') return;
    el.dataset.ia = 'run';
    const dk = $('.ia__d', el), lt = $('.ia__l', el);
    const img = $(':scope > img', el) || $('img', el);
    const go = () => {
      dk.animate([{ width: '100%' }, { width: '0%' }], { duration: 700, delay, easing: QUAD_IN, fill: 'both' });
      lt.animate([{ width: '100%' }, { width: '0%' }], { duration: 700, delay: delay + 500, easing: QUAD_IN, fill: 'both' })
        .onfinish = () => { dk.remove(); lt.remove(); el.dataset.ia = 'done'; };
      if (img) img.animate([{ scale: 1.25 }, { scale: 1 }], { duration: 2500, delay, easing: 'linear', fill: 'backwards' });
    };
    if (img && !img.complete) { img.loading = 'eager'; img.addEventListener('load', go, { once: true }); img.addEventListener('error', go, { once: true }); }
    else go();
  };
  if (!calm) {
    iaEls.forEach(el => {
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      el.insertAdjacentHTML('beforeend', '<i class="ia__d" aria-hidden="true"></i><i class="ia__l" aria-hidden="true"></i>');
      el.dataset.ia = 'wait';
      el.classList.remove('rv');   // the panels are the entrance; no fade on top
    });
    const iio = new IntersectionObserver(es => {
      let n = 0;
      es.forEach(e => { if (e.isIntersecting) { iio.unobserve(e.target); reveal(e.target, n++ * 120); } });
    }, { rootMargin: '0px 0px -20% 0px' });
    iaEls.forEach(el => iio.observe(el));
  }

  /* testimonials: text rises in once the section is on screen */
  const reviewsEl = $('.reviews');
  if (reviewsEl) {
    if (calm) reviewsEl.classList.add('is-seen');
    else new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { reviewsEl.classList.add('is-seen'); o.disconnect(); } }), { rootMargin: '0px 0px -20% 0px' }).observe(reviewsEl);
  }

  /* numbers: odometer reels; each digit spins a full turn before landing */
  const counts = $$('.count');
  const reel = el => {
    const to = String(el.dataset.to);
    el.setAttribute('aria-label', to);
    el.innerHTML = [...to].map((c, k) => `<span class="odo" aria-hidden="true"><span class="odo__r" style="--k:${to.length - 1 - k}">${'01234567890123456789'.split('').map(n => `<span>${n}</span>`).join('')}</span></span>`).join('');
  };
  const land = el => {
    const to = String(el.dataset.to);
    $$('.odo__r', el).forEach((r, k) => r.style.transform = `translateY(${-(10 + +to[k]) * 5}%)`);
    // once settled, hand back plain text so the figures kern normally
    setTimeout(() => { el.textContent = to; el.removeAttribute('aria-label'); }, 2600 + to.length * 110);
  };
  if (!calm) {
    counts.forEach(reel);
    const cio = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; cio.unobserve(e.target);
      requestAnimationFrame(() => requestAnimationFrame(() => land(e.target)));
    }), { threshold: .6 });
    counts.forEach(c => cio.observe(c));
  }

  /* headings and chosen paragraphs: split into words for the reveal */
  const splitIn = (el, wrap) => {
    const parts = el.children.length && [...el.children].every(c => c.tagName === 'SPAN' && !c.classList.contains('hw')) ? [...el.children] : [el];
    let i = 0;
    parts.forEach(p => {
      const words = p.textContent.trim().split(/\s+/);
      p.innerHTML = words.map(w => wrap(w, i++)).join(' ');
    });
  };
  const heads = $$('.h1.rv, .h2.rv, .why__h.rv').filter(h => !h.closest('.hero') && !h.closest('[hidden]'));
  const paras = $$('.wfade');
  const splitAll = () => {
    heads.forEach(h => splitIn(h, (w, i) => `<span class="hw"><span class="hw__i" style="--i:${i}">${w}</span></span>`));
    paras.forEach(p => splitIn(p, (w, i) => `<span class="wf" style="--i:${i}">${w}</span>`));
  };
  heads.forEach(h => h.classList.add('hsplit'));
  splitAll();
  d.addEventListener('hl:lang', splitAll);
  // comparison rows count off in order
  $$('.cmp__row').forEach((r, i) => r.style.setProperty('--r', i));

  /* header */
  const hdr = $('.hdr'), burger = $('.burger'), drawer = $('.drawer');
  burger.addEventListener('click', () => {
    const open = burger.getAttribute('aria-expanded') !== 'true';
    burger.setAttribute('aria-expanded', open); drawer.hidden = !open; onScroll();
  });
  $$('a', drawer).forEach(a => a.addEventListener('click', () => { burger.setAttribute('aria-expanded', false); drawer.hidden = true; }));

  /* scroll-linked: team strip drifts sideways, collage photos float at their own pace */
  const hero = $('#hero');
  const track = $('.strip__track'), strip = $('.strip');
  const action = $('.action'), phs = $$('.action__ph');
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    hdr.classList.toggle('is-scrolled', scrollY > 8);
    hdr.classList.toggle('is-dark', !!hero && scrollY < hero.offsetHeight - hdr.offsetHeight && burger.getAttribute('aria-expanded') !== 'true');
    if (calm) return;
    const vh = innerHeight;
    const r = strip.getBoundingClientRect();
    const max = strip.offsetParent ? track.scrollWidth - strip.clientWidth : 0;
    if (max > 0) {
      const x = Math.min(scrollY * 0.45, max);
      track.style.transform = `translate3d(${-x}px,0,0)`;
    }
    const a = action.getBoundingClientRect();
    if (a.bottom > 0 && a.top < vh) {
      const c = (a.top + a.height / 2 - vh / 2);
      phs.forEach(p => p.style.transform = `translate3d(0,${c * +p.dataset.speed}px,0)`);
    }
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();


  /* services carousel: drag / swipe / arrows, eased snap, photo parallax */
  const svc = $('.svc');
  if (svc) {
    const view = $('.svc__view', svc), track = $('.svc__track', svc), cards = $$('.sc', track);
    const prev = $('.svc__arw[data-dir="-1"]', svc), next = $('.svc__arw[data-dir="1"]', svc);
    const EASE = 'transform .95s cubic-bezier(.16,1,.3,1)';
    let i = 0, x = 0, drag = null, moved = false;
    const step = () => cards[0].offsetWidth + parseFloat(getComputedStyle(track).columnGap || 32);
    const maxX = () => Math.max(0, track.scrollWidth - view.clientWidth);
    const maxI = () => { const st = step(); return Math.max(0, Math.ceil((maxX() - 2) / st)); };
    const setX = (v, ease) => { x = v; track.style.transition = ease ? EASE : 'none'; track.style.transform = `translate3d(${-v}px,0,0)`; };
    const go = n => {
      i = Math.max(0, Math.min(n, maxI()));
      setX(Math.min(i * step(), maxX()), true);
      prev.disabled = i === 0; next.disabled = i >= maxI();
    };
    $$('.svc__arw', svc).forEach(b => b.addEventListener('click', () => go(i + +b.dataset.dir)));
    view.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      drag = { x0: e.clientX, y0: e.clientY, base: x, t0: performance.now(), lock: null }; moved = false;
    });
    addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (drag.lock === null && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) drag.lock = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (drag.lock !== 'x') return;
      moved = true; view.classList.add('is-drag');
      let v = drag.base - dx; const m = maxX();
      if (v < 0) v = v * 0.32; else if (v > m) v = m + (v - m) * 0.32;   // soft edges
      setX(v, false);
    });
    const end = e => {
      if (!drag) return;
      const dx = (e.clientX ?? drag.x0) - drag.x0, dt = performance.now() - drag.t0;
      const fast = Math.abs(dx) / dt > 0.45, far = Math.abs(dx) > step() * 0.2;
      view.classList.remove('is-drag');
      if (drag.lock === 'x') go(i + ((far || fast) ? (dx < 0 ? 1 : -1) : 0));
      drag = null;
    };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
    view.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } }, true);
    view.addEventListener('dragstart', e => e.preventDefault());
    addEventListener('resize', () => go(i));
    go(0);

    // photos drift slightly against the motion while the track moves
    const imgs = cards.map(c => $('img', c));
    const px = () => {
      const vr = view.getBoundingClientRect();
      cards.forEach((c, k) => { const r = c.getBoundingClientRect(); const o = (r.left - vr.left) / vr.width; imgs[k].style.setProperty('--px', (o * -5).toFixed(2) + '%'); });
      requestAnimationFrame(px);
    };
    if (!calm) requestAnimationFrame(px);

    // entrance
    if (calm) svc.classList.add('is-in');
    else new IntersectionObserver((es, o) => es.forEach(en => { if (en.isIntersecting) { svc.classList.add('is-in'); o.disconnect(); } }), { threshold: .22 }).observe(svc);
  }

  /* practice rail arrows */
  const rail = $('.rail');
  $$('.arw').forEach(b => b.addEventListener('click', () => {
    const card = $('.pa', rail); const step = card.offsetWidth + 18;
    rail.scrollBy({ left: step * +b.dataset.dir, behavior: 'smooth' });
  }));

  /* attorneys: the hovered/tapped card opens */
  const cards = $$('.atty__c');
  const open = c => cards.forEach(x => x.classList.toggle('is-open', x === c));
  cards.forEach(c => {
    c.addEventListener('mouseenter', () => matchMedia('(hover:hover)').matches && open(c));
    c.addEventListener('click', () => open(c));
    c.addEventListener('focus', () => open(c));
  });

  /* reviews */
  const qs = $$('.quote'), dots = $$('.qdot'); let qi = 0, qt;
  const show = i => { qi = i; qs.forEach((q, k) => q.classList.toggle('is-on', k === i)); dots.forEach((q, k) => q.classList.toggle('is-on', k === i)); };
  const auto = () => { clearInterval(qt); if (!calm) qt = setInterval(() => show((qi + 1) % qs.length), 7000); };
  dots.forEach((b, i) => b.addEventListener('click', () => { show(i); auto(); }));
  auto();

  /* FAQ: one open at a time */
  const dets = $$('.acc details');
  dets.forEach(x => x.addEventListener('toggle', () => { if (x.open) dets.forEach(y => y !== x && (y.open = false)); }));

  /* intro: words (and the pictures set into them) ink in with scroll; card bars fill one after another */
  const ink = $('#ink'), stairs = $('#stairs');
  if (ink) {
    let words = [], inkTick = false;
    const bars = stairs ? $$('.stair__bar', stairs) : [];
    if (stairs) $$('.stair', stairs).forEach((s, i) => s.style.setProperty('--k', i));
    const split = () => {
      const es = root.lang === 'es';
      $$('p', ink).forEach(p => {
        p.hidden = (p.dataset.l === 'es') !== es;
        if (p.dataset.split) return;
        p.dataset.split = 1;
        const out = [];
        p.childNodes.forEach(n => {
          if (n.nodeType === 3) n.textContent.split(/(\s+)/).forEach(s => out.push(!s || /^\s+$/.test(s) ? document.createTextNode(s) : Object.assign(document.createElement('span'), { className: 'w', textContent: s })));
          else { n.classList.add('w'); out.push(n); }
        });
        p.replaceChildren(...out);
      });
      words = $$('p:not([hidden]) .w', ink);
    };
    const cl = v => Math.min(1, Math.max(0, v));
    const paint = () => {
      inkTick = false;
      const vh = innerHeight, r = ink.getBoundingClientRect();
      const p = calm ? 1 : cl((vh * .86 - r.top) / (r.height + vh * .55));
      const lit = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < lit));
      if (stairs) {
        const s = stairs.getBoundingClientRect(), st = vh * .92, en = vh * .2;
        const q = calm ? 1 : cl((st - s.top) / (st - en));
        bars.forEach((b, i) => b.style.setProperty('--fill', cl((q - i * .2) / .5).toFixed(4)));
      }
    };
    split(); paint();
    if (stairs) new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { stairs.classList.add('is-in'); o.disconnect(); } }), { rootMargin: '0px 0px -10% 0px' }).observe(stairs);
    addEventListener('scroll', () => { if (!inkTick) { inkTick = true; requestAnimationFrame(paint); } }, { passive: true });
    addEventListener('resize', paint);
    document.addEventListener('hl:lang', () => { split(); paint(); });
  }

  /* Why Hernandez on phone: pager follows the swipe */
  const wsRail = $('.ws__rail'), wsDots = $$('.ws__pager i');
  if (wsRail) wsRail.addEventListener('scroll', () => {
    const k = Math.round(wsRail.scrollLeft / (wsRail.firstElementChild.offsetWidth + 12));
    wsDots.forEach((dot, i) => dot.classList.toggle('on', i === k));
  }, { passive: true });

  /* English / Español */
  const tx = $$('[data-es]');
  tx.forEach(e => e.dataset.en = e.textContent);
  const setLang = l => {
    root.lang = l;
    tx.forEach(e => e.textContent = l === 'es' ? e.dataset.es : e.dataset.en);
    $$('.lang__b').forEach(b => { const on = b.dataset.lang === l; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
    try { localStorage.setItem('hl-lang', l); } catch (_) {}
    document.dispatchEvent(new Event('hl:lang'));
  };
  $$('.lang__b').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
  try { if (localStorage.getItem('hl-lang') === 'es') setLang('es'); } catch (_) {}
})();
