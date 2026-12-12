{
  const $ = id => document.getElementById(id), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, body = document.body;
  const motion = root.classList.contains('m');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const top = $('top'), menu = $('menu'), menuBtn = $('menu-btn'), hero = $('hero'), rtl = root.dir === 'rtl';

  /* The menu is a panel at the side. The page behind it is dimmed and does not scroll; Escape, a link, its Close button or a press on the page closes it. */
  const setMenu = open => {
    menu.classList.toggle('open', open); menu.inert = !open; root.classList.toggle('menu-on', open); menuBtn.setAttribute('aria-expanded', open);
    if (open) { $$('details.lang[open]').forEach(d => { d.open = false; }); $('menu-close').focus({ preventScroll: true }); }
  };
  menuBtn.onclick = () => setMenu(true);
  menu.addEventListener('click', e => { if (e.target === menu || e.target.closest('a, .menu-close')) { setMenu(false); if (!e.target.closest('a')) menuBtn.focus(); } });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (menu.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
      $$('details.lang[open]').forEach(d => { d.open = false; d.querySelector('summary')?.focus(); });
    }
  });
  addEventListener('pageshow', () => setMenu(false));

  /* Language. The choice made in the header menu is remembered, so the page never sends the visitor back to another language; the menu closes when the pointer goes elsewhere. */
  $$('.lang a[data-lang]').forEach(a => a.addEventListener('click', () => { try { localStorage.setItem('ausp-lang', a.dataset.lang); } catch (e) {} }));
  document.addEventListener('click', e => $$('details.lang[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; }));

  /* Words. Headlines rise word by word; the statement inks in as you read down. */
  const RTL = /[\u05d0-\u05ea\u0620-\u064a\u0671-\u06d3]/;   // a Hebrew or Arabic letter
  const split = (el, cls) => {
    let words = el.textContent.trim().split(/\s+/); el.textContent = '';
    /* Each word becomes a box, and boxes follow the page's direction. On a right-to-left page a run of Latin words (a name) is kept as one box, so the name still reads in its own order. */
    if (rtl) words = words.reduce((a, w) => { const n = a.length - 1; if (n >= 0 && !RTL.test(w) && !RTL.test(a[n])) a[n] += '\u00a0' + w; else a.push(w); return a; }, []);
    return words.map((w, i) => {
      const o = document.createElement('span'); o.className = cls;
      if (cls === 'w') { const inner = document.createElement('span'); inner.textContent = w; inner.style.transitionDelay = Math.min(i * 45, 540) + 'ms'; o.append(inner); } else o.textContent = w;
      el.append(o, ' '); return o;
    });
  };
  const revealables = new Set();
  if (motion) {
    $$('[data-rise]').forEach(el => split(el, 'w'));
    const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealables.delete(e.target); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -4% 0px', threshold: .01 });
    $$('.ph:not(.now), [data-rise]').forEach(el => { revealables.add(el); seen.observe(el); });
    /* Text settles into place as it is reached: a short rise, staggered among its neighbours. */
    const UP = '.sec-head, .stick > *, .lines > li, .vlist > li, .tri > div, .tiles > li, .logos > h2, .marq-row, .head > :not([data-rise]), .hero-in > :not([data-rise]), .prose > *, .story > *, .card-cap, figcaption, .foot-cta > .btn, .points > li, .recruit > .over, .recruit-in > *, .state > .s, .ig-row > li, .toc, .filters, .facts > div, details, .feat-in > *, .fig > *, .team-fact, .nextp-in > *, .h-manifesto-side, .h-att-title > p, .h-att-stat > *, .h-film-slot, .h-att-mini, .h-att-foot, .h-point-head, .h-pcard, .guide-split-copy';
    $$(UP).forEach(el => {
      if (el.closest('header, .hz, .grow, .scene, dialog, .marq, .menu, details details')) return;
      let i = 0, q = el; while ((q = q.previousElementSibling)) if (q.classList.contains('up')) i++;
      el.classList.add('up'); el.style.setProperty('--i', Math.min(i, 6)); revealables.add(el); seen.observe(el);
    });
  }

  /* One scroll loop: header, growing pictures, ink, the sideways series. */
  const grows = $$('[data-grow]');
  const inks = motion ? $$('[data-ink]').map(el => ({ el, words: split(el, 'k'), n: -1 })) : [];
  const grow = $('grow'), hz = $('hz'), track = $('hz-track'), fill = $('hz-fill'), wallEl = $('wall');
  const scenes = $$('[data-scene]').map(el => { el.classList.add('live'); return { el, steps: $$('.scene-steps > li', el), imgs: $$('.scene-img', el), n: 0 }; });
  let vh = innerHeight, vw = innerWidth, wide = vw >= 860, lastY = scrollY, ticking = false, hzDist = 0;
  const measure = () => {
    vh = innerHeight; vw = innerWidth; wide = vw >= 860;
    if (!hz) return;
    const on = motion && wide; hz.classList.toggle('on', on);
    if (on) { hzDist = Math.max(1, track.scrollWidth - vw); hz.style.setProperty('--hz-h', (vh + hzDist) + 'px'); } else track.style.transform = '';
  };
  const frame = () => {
    ticking = false; const y = scrollY, open = menu.classList.contains('open');
    top.classList.toggle('solid', !hero || hero.getBoundingClientRect().bottom < 68);
    if (!open) { if (y > lastY + 4 && y > 320) top.classList.add('away'); else if (y < lastY - 4 || y < 320) top.classList.remove('away'); }
    lastY = y; top.classList.toggle('scrolled', y > 8);
    /* The picture stays while the zones pass: the step nearest the reading line chooses the photograph. */
    for (const sc of scenes) {
      const box = sc.el.getBoundingClientRect(); if (box.bottom < 0 || box.top > vh) continue;
      let n = 0;
      sc.steps.forEach((li, i) => { const r = li.getBoundingClientRect(); if ((wide ? r.top + r.height / 2 : r.top) < vh * (wide ? .72 : .86)) n = i; });
      if (n !== sc.n) { sc.n = n; sc.steps.forEach((li, i) => li.classList.toggle('on', i === n)); sc.imgs.forEach((im, i) => im.classList.toggle('on', i === n)); }
    }
    if (!motion) return;
    /* Safety net for fast scrolls or direct anchor jumps: never leave already-reached elements invisible */
    for (const el of revealables) {
      if (el.offsetParent !== null && el.getBoundingClientRect().top < vh * 1.12) {
        el.classList.add('in');
        revealables.delete(el);
      }
    }
    if (hero && y < vh * 1.2) hero.style.setProperty('--hp', clamp(y / vh).toFixed(3));
    for (const g of grows) { const r = g.getBoundingClientRect(); if (r.bottom > 0 && r.top < vh) g.style.setProperty('--g', clamp((vh * .72 - r.top) / (vh * .56)).toFixed(3)); }
    if (grow) {
      const r = grow.getBoundingClientRect(), t = clamp(-r.top / (r.height - vh)), p = clamp(t / .6);
      grow.style.setProperty('--p', (1 - Math.pow(1 - p, 2.4)).toFixed(4)); grow.style.setProperty('--q', clamp((t - .58) / .2).toFixed(3));
    }
    for (const k of inks) {
      const r = k.el.getBoundingClientRect(), n = Math.round(clamp((vh * .84 - r.top) / (r.height + vh * .32)) * k.words.length * 1.04);
      if (n !== k.n) { k.words.forEach((w, i) => w.classList.toggle('on', i < n)); k.n = n; }
    }
    if (hz && hz.classList.contains('on')) {
      const p = clamp(-hz.getBoundingClientRect().top / hzDist);
      track.style.transform = `translate3d(${((rtl ? 1 : -1) * p * hzDist).toFixed(1)}px,0,0)`; fill.style.transform = `scaleX(${p.toFixed(4)})`;
    }
  };
  function tick() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', tick, { passive: true });
  addEventListener('resize', () => { measure(); tick(); });
  addEventListener('load', () => { measure(); tick(); });
  measure(); frame();

  /* The photograph you press is carried into the page it opens. */
  document.addEventListener('click', e => { const a = e.target.closest('a[data-carry]'), p = a && a.querySelector('.ph'); if (p) p.style.viewTransitionName = 'carry'; });
  addEventListener('pageshow', () => $$('a[data-carry] .ph').forEach(p => { p.style.viewTransitionName = ''; }));

  const film = $('film'), filmOpen = $('film-open'), filmClose = $('film-close');
  if (film && film.tagName === 'DIALOG' && filmOpen && filmClose) {
    const filmVideo = film.querySelector('video');
    filmOpen.onclick = () => { film.showModal(); filmVideo.play().catch(() => {}); };
    filmClose.onclick = () => film.close();
    film.addEventListener('click', e => {
      if (e.target !== film) return;
      const r = film.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) film.close();
    });
    film.addEventListener('close', () => filmVideo.pause());
  }

  /* Work page: one row of tabs shows one kind of place at a time. The choice is kept in the address, so a link can open the page already filtered. */
  const filters = $('filters');
  if (wallEl && filters) {
    const cards = $$('.card', wallEl), tabs = $$('button', filters);
    const revealVisible = () => {
      for (const c of cards) {
        if (c.hidden) continue;
        const r = c.getBoundingClientRect();
        if (r.top < innerHeight * 1.15 && r.bottom > 0) {
          c.querySelectorAll('.ph, .up').forEach(el => el.classList.add('in'));
        }
      }
    };
    const show = (v, write) => {
      if (!tabs.some(t => t.dataset.show === v)) v = 'all';
      tabs.forEach(t => t.setAttribute('aria-pressed', String(t.dataset.show === v)));
      cards.forEach(c => { c.hidden = v !== 'all' && !c.dataset.kind.split(' ').includes(v); });
      if (write) try { history.replaceState(null, '', v === 'all' ? location.pathname : '?show=' + v); } catch (e) {}
      revealVisible();
      tick();
    };
    filters.addEventListener('click', e => { const t = e.target.closest('button'); if (t) show(t.dataset.show, true); });
    show(new URLSearchParams(location.search).get('show') || 'all', false);
  }

  /* Contact page: the same brief can go by form, WhatsApp or email */
  const brief = $('brief');
  if (brief) {
    const q = new URLSearchParams(location.search), f = brief.elements, wa = $('send-wa'), mail = $('send-mail'), note = $('note');
    const msgReq = brief.dataset.msgReq || 'Please fill in your name and email or WhatsApp.';
    const msgPreview = brief.dataset.msgPreview || 'This is a preview, so nothing was sent. On the live site this goes straight to the AUSP inbox. The WhatsApp and email buttons already work.';
    const msgInterest = brief.dataset.msgInterest || 'Interested in:';
    const msgPartner = brief.dataset.msgPartner || 'Partner or agent enquiry.';
    if (q.get('project')) f.notes.value = msgInterest + ' ' + q.get('project');
    if (q.get('mode') === 'partner') f.notes.value = (msgPartner + ' ' + f.notes.value).trim();
    const text = () => [
      'Project brief for AUSP ART',
      'Name: ' + (f.name.value.trim() || '-') + (f.company.value.trim() ? ', ' + f.company.value.trim() : ''),
      'Contact: ' + (f.contact.value.trim() || '-'),
      'City and country: ' + (f.place.value.trim() || '-'),
      'Install date: ' + (f.date.value.trim() || '-'),
      'Budget: ' + (f.budget.value || 'not decided'),
      f.notes.value.trim() ? 'About the project: ' + f.notes.value.trim() : ''
    ].filter(Boolean).join('\n');
    const sync = () => {
      wa.href = 'https://wa.me/8615651586903?text=' + encodeURIComponent(text());
      mail.href = 'mailto:alec@auspiciousskyart.com?subject=' + encodeURIComponent('Project brief') + '&body=' + encodeURIComponent(text());
    };
    brief.addEventListener('input', e => {
      if (e.target.hasAttribute('aria-invalid') && e.target.value.trim()) {
        e.target.removeAttribute('aria-invalid');
        if (!brief.querySelector('[aria-invalid="true"]')) { note.classList.remove('err'); note.textContent = ''; }
      }
      sync();
    });
    sync();
    brief.addEventListener('submit', e => {
      e.preventDefault();
      const missing = [f.name, f.contact].filter(el => !el.value.trim());
      [f.name, f.contact].forEach(el => el.setAttribute('aria-invalid', String(!el.value.trim())));
      if (missing.length) {
        note.classList.add('err');
        note.textContent = msgReq;
        missing[0].focus();
        return;
      }
      note.classList.remove('err');
      note.textContent = msgPreview;
    });
  }

  /* Cookie consent. Analytics load only after "Accept", and only on the real domain, so previews never count as visits. */
  const ck = $('cookie');
  if (ck) {
    const KEY = 'ausp-consent', GA = ck.dataset.ga, live = /(^|\.)auspiciousskyart\.com$/.test(location.hostname);
    const read = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
    const save = v => { try { localStorage.setItem(KEY, v); } catch (e) {} };
    const loadGA = () => {
      if (!live || !GA || window.gtag) return;
      window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
      gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
      gtag('js', new Date()); gtag('config', GA);
      const sc = document.createElement('script'); sc.async = true; sc.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA; document.head.append(sc);
    };
    const syncCookieH = () => { if (!ck.hidden) body.style.setProperty('--cookie-h', ck.offsetHeight + 'px'); };
    const show = on => { ck.hidden = !on; body.classList.toggle('cookie-up', on); syncCookieH(); };
    addEventListener('resize', syncCookieH);
    ck.addEventListener('click', e => {
      const btn = e.target.closest('[data-consent]'); if (!btn) return;
      const v = btn.dataset.consent; save(v); show(false);
      if (v === 'accepted') loadGA(); else if (window.gtag) gtag('consent', 'update', { analytics_storage: 'denied' });
    });
    $$('[data-cookie-open]').forEach(btn => btn.addEventListener('click', () => show(true)));
    const choice = read();
    if (choice === 'accepted') loadGA(); else if (choice !== 'declined') show(true);
  }
}
