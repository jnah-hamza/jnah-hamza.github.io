/* =========================================================
   Page d'accueil : construit les sections à partir de
   data/site.json (liens, images) et lang/*.json (textes)
   ========================================================= */
(function () {
  'use strict';

  var SITE = null;
  var t = function (k, v) { return I18N.t(k, v); };
  var h = function (s) { return I18N.html(s); };
  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* Photo de parcours (événements, projets) en polaroïd */
  function pola(p, caption, tilt, size, i) {
    return HJ.polaroid({
      thumb: 'assets/img/' + p.folder + '/thumbs/' + p.file + '.webp', alt: caption,
      caption: caption, tilt: tilt, size: size, w: p.w, h: p.h, button: true, index: i
    });
  }
  /* Clic sur un polaroïd : plein écran avec toutes les photos du même groupe */
  function bindGallery(root, photos, captionOf) {
    root.querySelectorAll('.polaroid[data-index]').forEach(function (b) {
      b.addEventListener('click', function () {
        HJ.lightbox.open(photos.map(function (p) {
          var c = captionOf(p);
          return { src: 'assets/img/' + p.folder + '/' + p.file + '.webp', alt: c, caption: I18N.esc(c) };
        }), parseInt(b.getAttribute('data-index'), 10));
      });
    });
  }
  function logo(src, alt, cls) {
    return src ? '<span class="logo-chip ' + (cls || '') + '"><img src="' + src + '" alt="' + I18N.esc(alt || '') + '" loading="lazy"></span>' : '';
  }

  /* ---------- Projets : cartes entièrement cliquables ---------- */
  var GLOW = { 'porsche-hermes': '#d8b76a', sephora: '#ff7ab6', aballa: '#ff4a3d' };
  function projectCard(p, i) {
    var k = 'projects.items.' + p.id;
    var year = t(k + '.year');
    var cover = p.cover ? '<img src="' + p.cover + '" alt="" loading="lazy" decoding="async">' : '<span class="pcard__pattern" aria-hidden="true"></span>';
    return '<article class="pcard holo pcard--' + p.id + '" style="--i:' + i + ';--glow:' + (GLOW[p.id] || '#ff4a3d') + '" data-card="' + p.id + '">' +
      '<div class="pcard__media">' + cover + '<span class="pcard__num">0' + (i + 1) + '</span></div>' +
      '<div class="pcard__body">' +
        '<p class="pcard__meta"><span class="chip chip--red">' + h(t('projects.categories.' + p.category)) + '</span>' + (I18N.clean(year) ? '<span class="chip">' + h(year) + '</span>' : '') + '</p>' +
        '<h3 class="pcard__title">' + h(t(k + '.title')) + '</h3>' +
        '<p class="pcard__tagline">' + h(t(k + '.tagline')) + '</p>' +
        '<a class="pcard__more" href="projet.html?id=' + p.id + '" data-project="' + p.id + '">' + h(t('projects.open')) + ' <span aria-hidden="true">→</span></a>' +
      '</div>' +
      '<span class="holo__shine" aria-hidden="true"></span></article>';
  }
  /* Cartes « premium » : reflet qui suit la souris (transform), contour lumineux (opacity), inclinaison 3D */
  var holoBound = false;
  function setupHolo() {
    if (holoBound) return; holoBound = true;
    var track = $('#projects-track'), cur = null, rect = null, px = 0, py = 0, queued = false;
    function apply() {
      queued = false;
      if (!cur || !rect) return;
      var x = (px - rect.left) / rect.width, y = (py - rect.top) / rect.height;
      cur.style.setProperty('--sx', ((x - 0.5) * rect.width).toFixed(1) + 'px');
      cur.style.setProperty('--sy', ((y - 0.5) * rect.height).toFixed(1) + 'px');
      var ax = 0.5 - y, ay = x - 0.5;
      cur.style.setProperty('--tilt3d', ax.toFixed(3) + ' ' + ay.toFixed(3) + ' 0 ' + (Math.hypot(ax, ay) * 12).toFixed(2) + 'deg');
    }
    function leave() { if (cur) { cur.classList.remove('is-hover'); cur.style.setProperty('--tilt3d', '0 1 0 0deg'); cur = null; } }
    track.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || HJ.reduce) return;
      var c = e.target.closest('.holo');
      if (c !== cur) { leave(); cur = c; if (c) { c.classList.add('is-hover'); rect = c.getBoundingClientRect(); } }
      if (!c) return;
      px = e.clientX; py = e.clientY;
      if (!queued) { queued = true; requestAnimationFrame(apply); }
    });
    track.addEventListener('pointerleave', leave);
    window.addEventListener('scroll', function () { if (cur) rect = cur.getBoundingClientRect(); }, { passive: true });
  }
  function renderProjects() {
    var track = $('#projects-track');
    setupHolo();
    track.innerHTML = SITE.projects.map(projectCard).join('');
    setupEnvelope();
  }

  /* Fenêtre pop-up d'un projet : s'ouvre depuis la carte, garde la position de défilement,
     se ferme avec la croix, un clic à l'extérieur, Échap ou le bouton « retour ». */
  var modal = { open: null, last: null, y: 0, timer: 0 };
  function setupModal() {
    var box = $('#pmodal'), content = $('#pmodal-content'), inner = $('#pmodal-box');
    function lock() {
      modal.y = window.scrollY;
      document.body.style.top = -modal.y + 'px';
      document.documentElement.classList.add('modal-open');
    }
    function unlock() {
      var y = modal.y;
      document.documentElement.classList.remove('modal-open');
      document.body.style.top = '';
      window.scrollTo({ top: y, behavior: 'instant' });
      requestAnimationFrame(function () { if (Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, behavior: 'instant' }); });
      setTimeout(function () { if (!modal.open && Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, behavior: 'instant' }); }, 160);
    }
    function flipFrom(card) {
      if (!card || HJ.reduce) return;
      var r = card.getBoundingClientRect(), f = inner.getBoundingClientRect();
      if (!r.width || !f.width) return;
      inner.style.transition = 'none';
      inner.style.transformOrigin = 'top left';
      inner.style.transform = 'translate(' + (r.left - f.left) + 'px,' + (r.top - f.top) + 'px) scale(' + (r.width / f.width) + ',' + (r.height / f.height) + ')';
      inner.style.opacity = '0.5';
      void inner.offsetWidth;
      inner.style.transition = '';
      inner.classList.add('is-flip');
      inner.style.transform = 'none';
      inner.style.opacity = '1';
    }
    function fill(id) {
      var P = SITE.projects.filter(function (p) { return p.id === id; })[0];
      if (!P) return false;
      modal.open = id;
      content.innerHTML = HJ.projectHTML(P, SITE.projects, '');
      HJ.bindProject(content);
      inner.scrollTop = 0;
      return true;
    }
    function show(id, card) {
      var first = !modal.open;
      clearTimeout(modal.timer);          // une fermeture en cours ne doit pas vider la nouvelle pop-up
      if (!fill(id)) return;
      if (first) {
        HJ.layerOpen(close);
        lock();
        box.hidden = false;
        void box.offsetWidth;
        box.classList.add('is-open');
        flipFrom(card);
      }
      inner.focus({ preventScroll: true });
    }
    function close(fromBack) {
      if (!modal.open) return;
      modal.open = null;
      box.classList.remove('is-open');
      inner.classList.remove('is-flip');
      inner.style.transform = ''; inner.style.opacity = ''; inner.style.transformOrigin = '';
      clearTimeout(modal.timer);
      modal.timer = setTimeout(function () { if (!modal.open) { box.hidden = true; content.innerHTML = ''; } }, HJ.T.micro + 60);
      unlock();
      if (modal.last && modal.last.focus) modal.last.focus({ preventScroll: true });
      if (fromBack !== true) HJ.layerClosed(close);
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest('[data-project]');
      var card = e.target.closest('[data-card]');
      if (!a && !card) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;   // nouvel onglet : on laisse faire
      var id = a ? a.getAttribute('data-project') : card.getAttribute('data-card');
      e.preventDefault();
      if (!modal.open) modal.last = (card && card.querySelector('[data-project]')) || a;
      show(id, card);
    });
    box.querySelector('.pmodal__close').addEventListener('click', function () { close(); });
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', function (e) {
      if (!modal.open || !document.getElementById('lightbox').hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'Tab') {
        var f = Array.from(box.querySelectorAll('a[href], button:not([disabled]), iframe, [tabindex="0"]')).filter(function (x) { return x.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === inner)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    I18N.onChange(function () { if (modal.open) fill(modal.open); });
  }

  /* ---------- Projets : l'enveloppe ----------
     Ordinateur : section épinglée. Au défilement, le cachet se brise, le rabat s'ouvre en 3D,
     les cartes sortent une par une en éventail, puis se posent en grand, côte à côte.
     Tout est réversible et n'anime que transform et opacity (les tailles sont calculées
     une seule fois, au redimensionnement).
     Téléphone : l'enveloppe s'ouvre toute seule, les cartes s'empilent en colonne.
     Animations réduites : enveloppe ouverte, cartes visibles.                              */
  var env = { bound: false, pin: null };
  function clamp01(x) { return Math.min(1, Math.max(0, x)); }
  function ease(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
  function setupEnvelope() {
    var wrap = $('#env-scrolly'), stage = $('#env-stage'), box = $('#env'), track = $('#projects-track');
    if (!wrap) return;
    var front = box.querySelector('.env__front'), flap = box.querySelector('.env__flap'), seal = box.querySelector('.env__seal');
    var cards = Array.from(track.querySelectorAll('.pcard'));
    var state = { vis: null, done: null, start: null, open: null };

    env.layout = function () {
      var pin = window.innerWidth >= 900 && window.innerHeight >= 560 && !HJ.reduce;
      env.pin = pin;
      wrap.classList.toggle('is-pinned', pin);
      wrap.classList.toggle('is-list', !pin);
      cards.forEach(function (c) { c.style.transform = ''; c.style.zIndex = ''; c.style.visibility = ''; });
      box.style.transform = ''; flap.style.transform = ''; seal.style.removeProperty('--k'); box.style.removeProperty('--fade');
      state.vis = state.done = state.start = state.open = null;
      if (pin) {
        if (track.parentNode !== box) box.insertBefore(track, front);
        var vw = window.innerWidth, vh = window.innerHeight, n = cards.length, HDR = 64, GAP = 28;
        var EW = Math.min(620, vw * 0.46, (vh - 140) * 1.2), EH = EW * 0.62;
        var FW = Math.min(420, (vw - 96 - GAP * (n - 1)) / n), FH = Math.min(vh - HDR - 96, FW * 1.42);
        var top0 = (vh - EH) / 2 + 20;
        env.g = { vw: vw, vh: vh, n: n, EW: EW, EH: EH, FW: FW, FH: FH, s0: (EW * 0.4) / FW, top0: top0, drop: (vh - EH - 24) - top0,
          rowX: (vw - (FW * n + GAP * (n - 1))) / 2 + FW / 2, rowY: HDR + (vh - HDR - FH) / 2 + FH / 2 - 6, step: FW + GAP };
        box.style.width = EW + 'px'; box.style.height = EH + 'px'; box.style.top = top0 + 'px';
        cards.forEach(function (c) { c.style.width = FW + 'px'; c.style.height = FH + 'px'; c.style.left = ((EW - FW) / 2) + 'px'; c.style.top = ((EH - FH) / 2) + 'px'; });
      } else {
        if (track.parentNode !== stage) stage.appendChild(track);
        box.style.width = ''; box.style.height = ''; box.style.top = '';
        cards.forEach(function (c) { c.style.width = ''; c.style.height = ''; c.style.left = ''; c.style.top = ''; });
        if (HJ.reduce) wrap.classList.add('is-open');
      }
      env.metrics = null;
    };

    env.update = function (y, vh) {
      if (env.pin === null) return;
      var docH = document.documentElement.scrollHeight;
      if (!env.metrics || env.metrics.docH !== docH) env.metrics = { top: wrap.getBoundingClientRect().top + y, h: wrap.offsetHeight, docH: docH };
      var m = env.metrics;
      if (!env.pin) {
        // Téléphone : s'ouvre dès que l'enveloppe arrive à l'écran (ou si on est déjà plus bas)
        if (!state.open && m.top - y < vh * 0.72) { state.open = true; wrap.classList.add('is-open'); }
        return;
      }
      if (m.top - y > vh * 1.5 || m.top + m.h - y < -vh * 0.5) return;   // loin de l'écran : rien à faire
      var g = env.g, p = clamp01((y - m.top) / Math.max(1, m.h - vh));
      var ks = ease(clamp01((p - 0.03) / 0.10));            // 1) le cachet se brise
      var kf = ease(clamp01((p - 0.12) / 0.16));            // 2) le rabat s'ouvre en 3D
      var kd = ease(clamp01((p - 0.26) / 0.18));            // 3) l'enveloppe descend
      var k3 = ease(clamp01((p - 0.74) / 0.18));            // 5) les cartes se posent en grand
      var boxY = g.drop * kd;
      // lectures terminées : écritures (transform et opacity uniquement)
      seal.style.setProperty('--k', ks.toFixed(3));
      flap.style.transform = 'rotateX(' + (kf * 178).toFixed(1) + 'deg)';
      box.style.transform = 'translate3d(-50%,' + boxY.toFixed(1) + 'px,0)';
      box.style.setProperty('--fade', (1 - k3).toFixed(3));
      var cy = g.top0 + boxY + g.EH / 2;                    // centre de l'enveloppe à l'écran
      for (var i = 0; i < cards.length; i++) {
        var start = 0.32 + i * 0.09;
        var k1 = ease(clamp01((p - start) / 0.13));         // 4a) la carte sort
        var k2 = ease(clamp01((p - start - 0.10) / 0.15));  // 4b) l'éventail
        var mid = i - (g.n - 1) / 2, small = g.FH * g.s0;
        var tx = k2 * mid * g.FW * g.s0 * 1.12;
        var ty = g.EH * 0.04 - k1 * small * 0.98 - k2 * g.EH * 0.16;
        var rot = k2 * mid * 6, sc = g.s0 * (1 + k2 * 0.1);
        tx += ((g.rowX + i * g.step - g.vw / 2) - tx) * k3;
        ty += ((g.rowY - cy) - ty) * k3;
        rot *= 1 - k3; sc += (1 - sc) * k3;
        cards[i].style.transform = 'translate3d(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(4) + ')';
        var z = k1 > 0.8 ? String(10 + i) : '';
        if (cards[i].__z !== z) { cards[i].__z = z; cards[i].style.zIndex = z; }
      }
      var vis = kf > 0.55, done = p > 0.93, st = p < 0.02, fo = kf > 0.5;
      if (vis !== state.vis) { state.vis = vis; cards.forEach(function (c) { c.style.visibility = vis ? '' : 'hidden'; }); }
      if (fo !== state.open) { state.open = fo; box.classList.toggle('flap-open', fo); }
      if (done !== state.done) { state.done = done; stage.classList.toggle('is-done', done); }
      if (st !== state.start) { state.start = st; stage.classList.toggle('is-away', !st); }
    };

    if (!env.bound) {
      env.bound = true;
      HJ.onFrame(function (y, vh) { env.update(y, vh); });
      var rt = 0;
      window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { env.layout(); HJ.requestFrame(); }, 120); });
      window.addEventListener('load', function () { env.metrics = null; HJ.requestFrame(); });
      // « Ouvrir l'enveloppe » : va directement aux cartes (souris, doigt, clavier)
      $('#env-open').addEventListener('click', function () {
        var top = wrap.getBoundingClientRect().top + window.scrollY;
        var to = env.pin ? top + (wrap.offsetHeight - window.innerHeight) * 0.97 : top + box.offsetHeight * 0.6;
        window.scrollTo({ top: to, behavior: HJ.reduce ? 'auto' : 'smooth' });
        var first = track.querySelector('.pcard__more');
        if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, HJ.reduce ? 0 : 900);
      });
    }
    env.layout();
    HJ.requestFrame();
  }

  /* ---------- Expériences ---------- */
  function renderExperience() {
    var items = t('experience.items') || [];
    $('#timeline').innerHTML = items.map(function (e, i) {
      var d = (SITE.experience || [])[i] || {};
      return '<li class="timeline__item" style="--d:' + (i * 120) + 'ms">' +
        '<span class="timeline__dot" aria-hidden="true"></span>' +
        '<div class="timeline__card">' +
          '<div class="timeline__logo">' + logo(d.logo, d.logo_alt, 'logo-chip--xxl') + '</div>' +
          '<p class="timeline__date">' + h(e.date) + '</p>' +
          '<h3 class="timeline__role">' + h(e.role) + '</h3>' +
          '<p class="timeline__org"><strong>' + h(e.org) + '</strong> · ' + h(e.place) + '</p>' +
          '<ul class="timeline__points">' + e.points.map(function (p) { return '<li>' + h(p) + '</li>'; }).join('') + '</ul>' +
          '<p class="timeline__tags">' + (e.tags || []).map(function (x) { return '<span class="chip">' + h(x) + '</span>'; }).join('') + '</p>' +
        '</div></li>';
    }).join('');
    var dd = SITE.double_degree || [];
    $('#edu-double').innerHTML = dd.length === 2 ? '<span class="edu-double__lbl">' + h(t('experience.double')) + '</span>' +
      '<span class="edu-double__pair">' + logo(dd[0][0], dd[0][1], 'logo-chip--xl') + '<span class="edu-double__x" aria-hidden="true">×</span>' + logo(dd[1][0], dd[1][1], 'logo-chip--xl') + '</span>' +
      '<span class="edu-double__names">' + I18N.esc(dd[0][1]) + ' × ' + I18N.esc(dd[1][1]) + '</span>' : '';
    $('#education').innerHTML = (t('experience.education') || []).map(function (j, i) {
      var d = (SITE.education || [])[i] || {};
      return '<li class="edu-step rv" style="--d:' + (i * 140) + 'ms">' +
        '<span class="edu-step__dot" aria-hidden="true"></span>' +
        '<div class="edu-step__logo">' + logo(d.logo, d.logo_alt, 'logo-chip--xl') + '</div>' +
        '<div class="edu-step__body"><p class="edu-step__date">' + h(j.date) + '</p><h4 class="edu-step__deg">' + h(j.degree) + '</h4><p class="edu-step__school">' + h(j.school) + '</p>' +
        (j.note ? '<p class="edu-step__note">' + h(j.note) + '</p>' : '') + '</div></li>';
    }).join('');
    HJ.observe($('#experiences'));
    timelineProgress();
  }
  var tlBound = false;
  function timelineProgress() {
    if (tlBound) return; tlBound = true;
    var tl = $('#timeline'), last = -1;
    HJ.onFrame(function (y, vh) {
      var r = tl.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) return;
      var p = Math.min(1, Math.max(0, (vh * 0.7 - r.top) / r.height));
      if (Math.abs(p - last) > 0.002) { last = p; tl.style.setProperty('--tp', p.toFixed(3)); }
    });
  }

  /* ---------- Jobs étudiants ---------- */
  function renderJobs() {
    $('#jobs-skills').innerHTML = (t('jobs.skills') || []).map(function (x, i) {
      return '<li class="rv" style="--d:' + (i * 90) + 'ms"><span>0' + (i + 1) + '</span>' + h(x) + '</li>';
    }).join('');
    $('#jobs-list').innerHTML = (t('jobs.items') || []).map(function (j, i) {
      var d = (SITE.jobs || [])[i] || {};
      return '<li class="job rv" style="--d:' + (i * 110) + 'ms">' +
        '<div class="job__head">' + logo(d.logo, d.logo_alt, 'logo-chip--lg') + '<p class="job__date hand">' + h(j.date) + '</p></div>' +
        '<h3 class="job__role">' + h(j.role) + '</h3>' +
        (j.org ? '<p class="job__org">' + h(j.org) + '</p>' : '') +
        (j.desc ? '<p class="job__desc">' + h(j.desc) + '</p>' : '') +
        '<span class="job__num" aria-hidden="true">0' + (i + 1) + '</span></li>';
    }).join('');
    HJ.observe($('#jobs'));
  }

  /* ---------- Vidéos ---------- */
  function renderVideos() {
    var items = t('video.items') || [];
    $('#videos').innerHTML = SITE.videos.filter(function (v) { return v.youtube; }).map(function (v, i) {
      var it = items[i] || {};
      var media = '<button class="yt" type="button" data-yt="' + I18N.esc(v.youtube) + '" aria-label="' + I18N.esc(t('video.play') + ' : ' + I18N.clean(it.title || '')) + '">' +
            '<img src="https://i.ytimg.com/vi/' + encodeURIComponent(v.youtube) + '/hqdefault.jpg" alt="" loading="lazy" width="480" height="360">' +
            '<span class="yt__play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span>' +
            (v.badge ? '<span class="yt__badge">' + h(t('video.' + v.badge)) + '</span>' : '') + '</button>';
      return '<article class="vcard vcard--' + (i + 1) + ' rv" style="--d:' + (i * 100) + 'ms">' +
        '<div class="vcard__media">' + media + '<span class="vcard__rec" aria-hidden="true">● REC</span></div>' +
        '<div class="vcard__body">' +
          '<p class="vcard__num">0' + (i + 1) + '</p>' +
          '<h3 class="vcard__title">' + h(it.title) + '</h3>' +
          '<p class="vcard__poem hand">' + h(it.poem) + '</p>' +
          '<p class="vcard__credit">' + h(t('video.' + v.credit)) + '</p>' +
        '</div></article>';
    }).join('');
    HJ.observe($('#videos'));
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.yt[data-yt]');
    if (!b) return;
    var id = b.getAttribute('data-yt');
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0';
    f.title = b.getAttribute('aria-label') || 'YouTube';
    f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    f.allowFullscreen = true;
    f.className = 'yt__frame';
    b.replaceWith(f);
    f.focus();
  });

  /* ---------- Parascolaire ---------- */
  function capOf(p) { return t('extra.captions.' + p.file); }
  /* Mosaïque : colonnes qui se remplissent sans trou, sans recadrer les photos */
  function mosaic(photos) {
    return '<div class="mosaic mosaic--' + Math.min(photos.length, 5) + '">' + photos.map(function (p, i) {
      var c = capOf(p);
      return '<button type="button" class="mosaic__item rv" style="--d:' + (i * 80) + 'ms" data-index="' + i + '">' +
        '<img src="assets/img/' + p.folder + '/thumbs/' + p.file + '.webp" alt="' + I18N.esc(c) + '" loading="lazy" width="' + p.w + '" height="' + p.h + '">' +
        (c ? '<span class="mosaic__cap">' + I18N.esc(c) + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function bindMosaic(root, photos) {
    root.querySelectorAll('.mosaic__item[data-index]').forEach(function (b) {
      b.addEventListener('click', function () {
        HJ.lightbox.open(photos.map(function (p) { var c = capOf(p); return { src: 'assets/img/' + p.folder + '/' + p.file + '.webp', alt: c, caption: I18N.esc(c) }; }), parseInt(b.getAttribute('data-index'), 10));
      });
    });
  }
  function ext(url, label, cls) {
    return url ? '<a class="btn ' + (cls || 'btn--red') + '" href="' + url + '" target="_blank" rel="noopener">' + h(label) + ' ↗<span class="sr-only"> ' + h(t('common.new_tab')) + '</span></a>' : '';
  }
  function renderClubLogos() {
    var list = SITE.club_logos || [];
    $('#club-logos').innerHTML = '<p class="club-logos__lbl">' + h(t('extra.logos_label')) + '</p><ul>' +
      list.map(function (l, i) {
        var inner = logo(l.logo, l.name, 'logo-chip--xl') + '<span class="club-logos__name">' + I18N.esc(l.name) + '</span>';
        return '<li class="rv" style="--d:' + (i * 70) + 'ms">' + (l.photo ? '<button type="button" class="club-logos__btn" data-photo="' + i + '">' + inner + '<span class="club-logos__eye" aria-hidden="true">📷</span></button>' : '<span class="club-logos__btn">' + inner + '</span>') + '</li>';
      }).join('') + '</ul>';
    $('#club-logos').querySelectorAll('[data-photo]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = list[+b.getAttribute('data-photo')].photo, c = capOf(p);
        HJ.lightbox.open([{ src: 'assets/img/' + p.folder + '/' + p.file + '.webp', alt: c, caption: I18N.esc(c) }], 0);
      });
    });
    HJ.observe($('#club-logos'));
  }


  /* Bande de photos façon pellicule : 2 rangées qui défilent en sens opposés
     (1 rangée sur téléphone), boucle infinie, pause au survol, glisser au doigt.
     Animations réduites : la bande ne bouge pas, on la fait défiler à la main. */
  function honey(photos) {
    function row(list, dir) {
      var items = list.map(function (p) {
        var c = capOf(p), i = photos.indexOf(p);
        return '<button type="button" class="reel__p" data-index="' + i + '" style="--ar:' + (p.w / p.h).toFixed(3) + '" aria-label="' + I18N.esc(c) + '">' +
          '<img src="assets/img/' + p.folder + '/thumbs/' + p.file + '.webp" alt="" loading="lazy" draggable="false"></button>';
      }).join('');
      return '<div class="reel__row" data-dir="' + dir + '"><div class="reel__track">' + items + '</div></div>';
    }
    // Toutes les photos dans chaque rangée (ordre décalé en bas) : pas de répétition de 2 photos seulement
    var top = photos.slice();
    var shift = Math.ceil(photos.length / 2);
    var bottom = photos.slice(shift).concat(photos.slice(0, shift)).reverse();
    return '<div class="reel" data-reel>' + row(top, -1) + row(bottom, 1) + '<div class="reel__row reel__row--one" data-dir="-1"><div class="reel__track">' +
      photos.map(function (p, i) { return '<button type="button" class="reel__p" data-index="' + i + '" style="--ar:' + (p.w / p.h).toFixed(3) + '" aria-label="' + I18N.esc(capOf(p)) + '"><img src="assets/img/' + p.folder + '/thumbs/' + p.file + '.webp" alt="" loading="lazy" draggable="false"></button>'; }).join('') +
      '</div></div></div>';
  }
  /* Une seule boucle pour toutes les bandes ; en pause hors écran et quand l'onglet est caché */
  var reels = [], reelLoop = false, reelGen = 0;
  function reelTick(now) {
    var active = false, mobile = window.innerWidth < 700;
    for (var i = 0; i < reels.length; i++) {
      var st = reels[i];
      if (!st.visible || !st.w || !st.row.offsetParent) continue;
      active = true;
      var dt = Math.min(50, now - (st.last || now)); st.last = now;
      st.target = (HJ.reduce || st.hover || st.drag) ? 0 : st.dir * (mobile ? 22 : 34);
      st.speed += (st.target - st.speed) * Math.min(1, dt / 350);   // ralentit en douceur au survol
      if (st.target === 0 && Math.abs(st.speed) < 0.4) st.speed = 0;
      if (!st.drag) st.x += st.speed * dt / 1000;
      if (st.x <= -st.w) st.x += st.w; else if (st.x > 0) st.x -= st.w;   // boucle infinie
      if (st.x !== st.px) { st.px = st.x; st.track.style.transform = 'translate3d(' + st.x.toFixed(2) + 'px,0,0)'; }
    }
    if (active && !document.hidden) requestAnimationFrame(reelTick); else reelLoop = false;
  }
  function reelWake() { if (!reelLoop) { reelLoop = true; reels.forEach(function (st) { st.last = 0; }); requestAnimationFrame(reelTick); } }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) reelWake(); });
  var reelIO = 'IntersectionObserver' in window ? new IntersectionObserver(function (en) {
    en.forEach(function (e) { if (e.target.__st) e.target.__st.visible = e.isIntersecting; });
    reelWake();
  }, { rootMargin: '100px 0px' }) : null;
  var reelDragBound = false;
  function bindHoney(root, photos) {
    var el = root.querySelector('[data-reel]');
    if (!el) return;
    var gen = reelGen;
    Array.from(el.querySelectorAll('.reel__row')).forEach(function (r) {
      var track = r.querySelector('.reel__track');
      var base = track.innerHTML;
      var st = { row: r, track: track, dir: parseFloat(r.dataset.dir), x: 0, speed: 0, target: 0, w: 0, drag: null, moved: 0, hover: false, visible: !reelIO, gen: gen };
      r.__st = st; reels.push(st);
      // Duplique les photos jusqu'à couvrir 2 fois la largeur : boucle sans saut.
      // Les copies sont retirées de la tabulation et masquées aux lecteurs d'écran.
      st.fill = function () {
        track.innerHTML = base;
        var unitW = track.scrollWidth, n = 1, html = base;
        while (unitW * n < r.clientWidth * 2 && n < 12) { html += base; n++; }
        track.innerHTML = html + html;
        var count = track.children.length / (n * 2);
        var keep = r.dataset.dir === '1' ? 0 : count;   // la 2e rangée reprend les mêmes photos : hors tabulation
        Array.prototype.forEach.call(track.children, function (c, i) { if (i >= keep) { c.tabIndex = -1; c.setAttribute('aria-hidden', 'true'); } });
        st.w = track.scrollWidth / 2;
      };
      st.fill();
      if (reelIO) reelIO.observe(r);
      r.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') st.hover = true; });
      r.addEventListener('pointerleave', function () { st.hover = false; });
      r.addEventListener('pointerdown', function (e) { st.drag = { x: e.clientX, x0: st.x }; st.moved = 0; });
      r.addEventListener('wheel', function (e) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); st.x -= e.deltaX; } }, { passive: false });
      r.addEventListener('focusin', function (e) {   // au clavier : la photo ciblée est amenée à l'écran
        var b = e.target.closest('.reel__p'); if (!b) return;
        st.hover = true; st.x = Math.min(0, -(b.offsetLeft - 24)); r.scrollLeft = 0;
      });
      r.addEventListener('focusout', function () { st.hover = false; });
      r.addEventListener('click', function (e) {
        var b = e.target.closest('.reel__p');
        if (!b || st.moved > 6) return;
        HJ.lightbox.open(photos.map(function (p) { var c = capOf(p); return { src: 'assets/img/' + p.folder + '/' + p.file + '.webp', alt: c, caption: I18N.esc(c) }; }), parseInt(b.dataset.index, 10));
      });
      track.querySelectorAll('img').forEach(function (im) { if (!im.complete) im.addEventListener('load', function () { clearTimeout(st.ft); st.ft = setTimeout(st.fill, 150); }, { once: true }); });
    });
    if (!reelDragBound) {
      reelDragBound = true;
      window.addEventListener('pointermove', function (e) {
        for (var i = 0; i < reels.length; i++) {
          var st = reels[i]; if (!st.drag) continue;
          var d = e.clientX - st.drag.x;
          st.moved = Math.max(st.moved, Math.abs(d));
          if (st.moved > 6) st.row.classList.add('is-drag');
          st.x = st.drag.x0 + d;
        }
      }, { passive: true });
      var up = function () { reels.forEach(function (st) { if (st.drag) { st.drag = null; st.row.classList.remove('is-drag'); } }); };
      window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
      var rt = 0;
      window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { reels.forEach(function (st) { if (st.row.offsetParent) st.fill(); }); }, 200); });
    }
    reelWake();
  }
  var HONEY = { genie: true, green: true };

  function roles(list) {
    return '<ol class="club__roles">' + (list || []).map(function (r, i) {
      return '<li class="rv" style="--d:' + (i * 90) + 'ms"><h4>' + h(r.title) + '</h4>' + (I18N.clean(r.text) ? '<p>' + h(r.text) + '</p>' : '') + '</li>';
    }).join('') + '</ol>';
  }
  function renderExtra() {
    reels.forEach(function (st) { if (reelIO) reelIO.unobserve(st.row); });
    reels = []; reelGen++;
    var C = 'extra.clubs.';
    var html = (SITE.clubs || []).map(function (c) {
      var k = C + c.id + '.';
      var photos = c.photos || [];
      var inner = '';
      if (c.id === 'epik') {
        var steps = t(k + 'steps') || [];
        var sp = c.steps_photos || [];
        inner = '<ol class="club__steps club__steps--' + steps.length + '">' + steps.map(function (st, i) {
          var ph = sp[i];
          return '<li class="rv" style="--d:' + (i * 160) + 'ms">' +
            (ph ? '<button type="button" class="club__step-photo" data-step-photo="' + i + '"><img src="assets/img/' + ph.folder + '/thumbs/' + ph.file + '.webp" alt="' + I18N.esc(capOf(ph)) + '" loading="lazy" width="' + ph.w + '" height="' + ph.h + '"></button>' : '') +
            '<span class="club__step-n">0' + (i + 1) + '</span>' + (I18N.clean(st.date) ? '<p class="club__step-date">' + h(st.date) + '</p>' : '') + '<h4>' + h(st.title) + '</h4>' + (I18N.clean(st.text) ? '<p>' + h(st.text) + '</p>' : '') + '</li>';
        }).join('') + '</ol>';
      } else {
        inner = roles(t(k + 'roles'));
        var stats = t(k + 'stats') || [];
        if (stats.length) inner += '<ul class="club__stats">' + stats.map(function (x) { return '<li class="rv"><strong>' + h(x.v) + '</strong><span>' + h(x.l) + '</span></li>'; }).join('') + '</ul>';
        var sk = t(k + 'skills') || [];
        if (sk.length) inner += '<p class="club__skills">' + sk.map(function (x) { return '<span class="chip">' + h(x) + '</span>'; }).join('') + '</p>';
        if (c.id === 'aiesec') inner += '<p class="club__network"><span aria-hidden="true">🌍</span> ' + h(t(k + 'network')) + '</p>';
      }
      var extraBlocks = '';
      if (c.id === 'genie') {
        var tt = c.take_taste || {}, rb = c.rebirth || {};
        extraBlocks =
          '<div class="subcard ttcard rv" data-g="tt"><div class="subcard__text">' +
            '<p class="xcard__date">' + h(t('extra.tt.label')) + ' · ' + h(t('extra.tt.date')) + '</p>' +
            '<h4 class="subcard__title">' + h(t('extra.tt.title')) + '</h4>' +
            '<p class="award"><span class="award__icon" aria-hidden="true">★</span>' + h(t('extra.tt.badge')) + '</p>' +
            '<p>' + h(t('extra.tt.text')) + '</p><p class="ttcard__role">' + h(t('extra.tt.role')) + '</p>' +
            ext(tt.prototype, t('extra.tt.cta')) +
          '</div>' + ((tt.photos || []).length ? mosaic(tt.photos) : '') + '</div>' +
          '<div class="lux rv">' +
            '<p class="lux__proud">' + h(t('extra.rebirth.proud')) + '</p>' +
            '<div class="lux__grid">' +
              '<button type="button" class="lux__poster" data-rb="0"><span class="lux__spot" aria-hidden="true"></span><img src="' + rb.poster_thumb + '" alt="' + I18N.esc(capOf({ file: 'parascolaire-rebirth-affiche' })) + '" loading="lazy" width="466" height="700"><span class="lux__shine" aria-hidden="true"></span></button>' +
              '<div class="lux__body">' +
                '<p class="lux__lbl">' + h(t('extra.rebirth.label')) + '</p>' +
                '<h4 class="lux__title">Rebirth</h4>' +
                '<p class="lux__text">' + h(t('extra.rebirth.text')) + '</p>' +
                '<button type="button" class="lux__team" data-rb="1"><img src="' + rb.team_thumb + '" alt="' + I18N.esc(capOf({ file: 'parascolaire-rebirth-equipe' })) + '" loading="lazy" width="700" height="525"><span>' + h(capOf({ file: 'parascolaire-rebirth-equipe' })) + '</span></button>' +
                ext(rb.plan, t('extra.rebirth.cta'), 'btn--gold') +
              '</div>' +
            '</div>' +
          '</div>';
      }
      return '<article class="club club--' + c.id + ' rv" data-club="' + c.id + '">' +
        '<header class="club__head">' + logo(c.logo, c.logo_alt, 'logo-chip--xl') +
          '<div><p class="club__theme"><span>' + h(t('extra.theme')) + '</span> ' + h(t(k + 'theme')) + '</p>' +
          '<h3 class="club__name">' + h(t(k + 'name')) + '</h3>' +
          '<p class="club__meta">' + [t(k + 'org'), t(k + 'date')].filter(function (x) { return I18N.clean(x); }).map(h).join(' · ') + '</p></div>' +
        '</header>' +
        '<div class="club__body' + (photos.length ? (HONEY[c.id] ? ' has-honey' : ' has-gal') : '') + '"><div class="club__text">' + inner + '</div>' + (photos.length ? (HONEY[c.id] ? honey(photos) : mosaic(photos)) : '') + '</div>' +
        extraBlocks +
      '</article>';
    }).join('');
    $('#extra-list').innerHTML = html;
    (SITE.clubs || []).forEach(function (c) {
      var el = $('#extra-list').querySelector('[data-club="' + c.id + '"]');
      if ((c.photos || []).length) { if (HONEY[c.id]) bindHoney(el.querySelector('.club__body'), c.photos); else bindMosaic(el.querySelector('.club__body'), c.photos); }
      if (c.steps_photos) el.querySelectorAll('[data-step-photo]').forEach(function (b) {
        b.addEventListener('click', function () {
          HJ.lightbox.open(c.steps_photos.map(function (p) { var cc = capOf(p); return { src: 'assets/img/' + p.folder + '/' + p.file + '.webp', alt: cc, caption: I18N.esc(cc) }; }), parseInt(b.getAttribute('data-step-photo'), 10));
        });
      });
      if (c.id === 'genie') {
        var tt = el.querySelector('[data-g="tt"]');
        if (tt && c.take_taste) bindMosaic(tt, c.take_taste.photos);
        var rb = c.rebirth;
        var items = [{ src: rb.poster, alt: capOf({ file: 'parascolaire-rebirth-affiche' }) }, { src: rb.team_photo, alt: capOf({ file: 'parascolaire-rebirth-equipe' }) }]
          .map(function (x) { return { src: x.src, alt: x.alt, caption: I18N.esc(x.alt) }; });
        el.querySelectorAll('[data-rb]').forEach(function (b) {
          b.addEventListener('click', function () { HJ.lightbox.open(items, parseInt(b.getAttribute('data-rb'), 10)); });
        });
      }
    });
    HJ.observe($('#extra-list'));
  }

  /* ---------- Compétences ---------- */
  function renderSkills() {
    var groups = t('skills.groups') || [];
    $('#skill-groups').innerHTML = groups.map(function (g, i) {
      return '<div class="sgroup rv' + (i === 0 ? ' sgroup--red' : '') + '" style="--d:' + (i * 80) + 'ms">' +
        '<p class="sgroup__num">0' + (i + 1) + '</p>' +
        (i === 0 ? '<div class="outbox" aria-hidden="false"><svg class="outbox__svg" viewBox="0 0 120 80" aria-hidden="true"><path class="outbox__body" d="M30 34 h60 v40 h-60 Z"/><path class="outbox__lid outbox__lid--l" d="M30 34 l-20 -16"/><path class="outbox__lid outbox__lid--r" d="M90 34 l20 -16"/><path class="outbox__spark" d="M60 24 v-10 M46 26 l-6 -8 M74 26 l6 -8"/></svg><p class="outbox__text">' + h(t('skills.box_hook')) + '</p></div>' : '') +
        '<h3 class="sgroup__name">' + h(g.name) + '</h3>' +
        '<ul>' + g.items.map(function (x, j) { return '<li style="--j:' + j + '">' + h(x) + '</li>'; }).join('') + '</ul></div>';
    }).join('');
    $('#tool-grid').innerHTML = ['analysis', 'creation', 'creativity', 'communication'].map(function (g) {
      var list = SITE.tools.filter(function (x) { return x.group === g; });
      return '<section class="tgroup tgroup--' + g + '"><h4 class="tgroup__name">' + h(t('skills.tool_groups.' + g)) + '</h4><ul class="tgroup__grid">' +
        list.map(function (x, i) {
          var name = (I18N.lang === 'en' && x.name_en) ? x.name_en : x.name;
          return '<li class="tool rv' + (x.svg ? '' : ' tool--noicon') + '" style="--d:' + (i * 50) + 'ms">' + (x.svg ? '<span class="tool__logo" aria-hidden="true">' + x.svg + '</span>' : '') + '<span class="tool__name">' + h(name) + '</span></li>';
        }).join('') + '</ul></section>';
    }).join('');
    $('#langs').innerHTML = (t('skills.lang_story') || []).map(function (l, i) {
      return '<li class="lang rv" style="--d:' + (i * 220) + 'ms"><span class="lang__n">0' + (i + 1) + '</span>' +
        '<p class="lang__lvl">' + h(l.level) + '</p><h4 class="lang__name">' + h(l.name) + '</h4><p class="lang__text">' + h(l.text) + '</p></li>';
    }).join('');
    HJ.observe($('#competences'));
  }

  /* ---------- Contact ---------- */
  function setupContact() {
    var btn = $('#copy-email');
    btn.addEventListener('click', function () {
      var v = btn.getAttribute('data-copy');
      var done = function () {
        btn.textContent = t('contact.copied');
        btn.classList.add('is-ok');
        setTimeout(function () { btn.textContent = t('contact.copy'); btn.classList.remove('is-ok'); }, 2000);
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(v).then(done, fallback);
      else fallback();
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = v; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (e) {}
        ta.remove();
      }
    });

    var form = $('#contact-form');
    var status = form.querySelector('.form__status');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      status.className = 'form__status';
      if (!form.checkValidity()) {
        form.classList.add('was-validated');
        var bad = form.querySelector(':invalid');
        if (bad) bad.focus();
        return;
      }
      var id = SITE.formspree;
      if (!id || /VOTRE_ID/.test(id)) {
        // Pas de service d'envoi configuré : on ouvre la messagerie du visiteur avec le message déjà rédigé
        var f = new FormData(form);
        var body = f.get('message') + '\n\n' + f.get('name') + (f.get('company') ? ' · ' + f.get('company') : '') + '\n' + f.get('email');
        window.location.href = 'mailto:' + SITE.email + '?subject=' + encodeURIComponent(t('contact.mail_subject')) + '&body=' + encodeURIComponent(body);
        status.textContent = t('contact.mail_opening');
        status.classList.add('is-ok');
        return;
      }
      var send = form.querySelector('[type="submit"]');
      send.disabled = true; send.textContent = t('contact.sending');
      fetch('https://formspree.io/f/' + encodeURIComponent(id), {
        method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' }
      }).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        form.reset();
        form.classList.remove('was-validated');
        status.textContent = t('contact.success');
        status.classList.add('is-ok');
      }).catch(function () {
        status.textContent = t('contact.error');
        status.classList.add('is-error');
      }).then(function () {
        send.disabled = false; send.textContent = t('contact.send');
      });
    });
  }

  function renderAll() {
    renderProjects();
    renderExperience();
    renderJobs();
    renderVideos();
    renderClubLogos();
    renderExtra();
    renderSkills();
  }

  HJ.site.then(function (site) {
    SITE = site;
    HJ.boot(function () {
      renderAll();
      setupContact();
      setupModal();
      I18N.onChange(renderAll);
    });
  });
})();
