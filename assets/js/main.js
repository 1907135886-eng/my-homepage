/* =========================================================
   一梦 · 师徒纪 — interactions
   nav / reveal / petals / video / lightbox / sealed letter
   ========================================================= */
(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- Navigation ---------------- */
  const nav = $('#siteNav');
  const navToggle = $('#navToggle');
  const navLinks = $$('.nav-link[data-nav]');

  const closeMenu = () => {
    if (!nav) return;
    nav.classList.remove('menu-open');
    document.body.classList.remove('nav-open');
    if (navToggle) {
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.setAttribute('aria-label', '打开目录');
    }
  };

  if (nav && navToggle) {
    navToggle.addEventListener('click', () => {
      const open = nav.classList.toggle('menu-open');
      document.body.classList.toggle('nav-open', open);
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? '关闭目录' : '打开目录');
    });
    navLinks.forEach(link => link.addEventListener('click', closeMenu));
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' && nav.classList.contains('menu-open')) closeMenu();
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 960) closeMenu();
    });
  }

  /* ---------------- Scroll state / progress / hero drift ---------------- */
  const progress = $('#scrollProgress');
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY || window.pageYOffset || 0;
    if (nav) nav.classList.toggle('is-scrolled', y > 36);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) {
      const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progress.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }
    if (!reduceMotion) {
      const shift = Math.min(y, window.innerHeight) * 0.16;
      document.documentElement.style.setProperty('--hero-shift', `${shift.toFixed(1)}px`);
    }
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  onScroll();

  /* ---------------- Active chapter highlight ---------------- */
  const sections = ['prologue', 'suimeng', 'baishi', 'he', 'gallery', 'letter']
    .map(id => document.getElementById(id))
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        navLinks.forEach(link => {
          const active = link.getAttribute('href') === `#${id}`;
          link.classList.toggle('is-active', active);
          if (active) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });
    sections.forEach(section => sectionObserver.observe(section));
  }

  /* ---------------- Reveal on scroll ---------------- */
  const revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    revealEls.forEach(el => revealObserver.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('is-visible'));
  }

  /* ---------------- Petals & motes canvas ---------------- */
  const initPetals = () => {
    if (reduceMotion) return;
    const canvas = $('#petalCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = ['#f1a7c1', '#e58caf', '#f6c4d6', '#e9b4cb', '#f5dfb0', '#c7d4ff'];
    const petals = [];
    let w = 0, h = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const makePetal = (initial) => {
      const mote = Math.random() < 0.24;
      return {
        mote,
        x: Math.random() * w,
        y: initial ? Math.random() * h : -24 - Math.random() * 90,
        size: mote ? 1.6 + Math.random() * 2.6 : 5 + Math.random() * 6.5,
        vx: (Math.random() - 0.5) * 0.26,
        vy: mote ? 0.16 + Math.random() * 0.22 : 0.32 + Math.random() * 0.5,
        sway: 0.35 + Math.random() * 1.0,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.024,
        alpha: mote ? 0.26 + Math.random() * 0.38 : 0.28 + Math.random() * 0.32,
        color: palette[Math.floor(Math.random() * palette.length)]
      };
    };

    const rebuild = () => {
      resize();
      petals.length = 0;
      const count = Math.max(9, Math.min(22, Math.floor(w / 72)));
      for (let i = 0; i < count; i++) petals.push(makePetal(true));
    };

    const drawOne = (p) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      if (p.mote) {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.bezierCurveTo(p.size * 1.12, -p.size * 0.52, p.size * 0.88, p.size * 0.58, 0, p.size);
        ctx.bezierCurveTo(-p.size * 0.78, p.size * 0.55, -p.size * 0.95, -p.size * 0.46, 0, -p.size);
        ctx.fill();
      }
      ctx.restore();
    };

    let lastTime = 0;
    const tick = (now) => {
      const dt = lastTime ? Math.min(42, now - lastTime) / 16.667 : 1;
      lastTime = now;
      ctx.clearRect(0, 0, w, h);
      for (const p of petals) {
        p.phase += 0.011 * dt;
        p.x += (p.vx + Math.sin(p.phase) * p.sway * 0.34) * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        if (p.y > h + 30 || p.x < -40 || p.x > w + 40) Object.assign(p, makePetal(false));
        drawOne(p);
      }
      window.requestAnimationFrame(tick);
    };

    rebuild();
    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(rebuild, 220);
    }, { passive: true });
    window.requestAnimationFrame(tick);
  };
  initPetals();

  /* ---------------- Ceremony film ---------------- */
  const video = $('#ceremonyVideo');
  const filmCover = $('#filmCover');
  if (video && filmCover) {
    // Keep native controls out of sight until the cover is clicked, so the
    // poster overlay stays clean on touch devices. Without JS the HTML
    // controls remain available (see <noscript> in index.html).
    video.controls = false;
    filmCover.addEventListener('click', () => {
      video.controls = true;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') playPromise.catch(() => {});
    });
    video.addEventListener('play', () => filmCover.classList.add('is-hidden'));
    video.addEventListener('ended', () => {
      video.controls = false;
      filmCover.classList.remove('is-hidden');
      try { video.currentTime = 0; } catch (err) { /* noop */ }
    });
  }

  // When a video source is available, also expose a save/download link as a
  // fallback for browsers or previews that cannot play inline media.
  const filmDownload = $('#filmDownload');
  if (filmDownload && video) {
    const sourceEl = video.querySelector('source');
    const mediaUrl = sourceEl ? sourceEl.src : (video.currentSrc || video.getAttribute('src') || '');
    if (mediaUrl) {
      filmDownload.href = mediaUrl;
      filmDownload.hidden = false;
    }
  }

  /* ---------------- Background music: 原创古风纯音乐《月下逢君》 ---------------- */
  const bgm = $('#bgmAudio');
  const bgmToggle = $('#bgmToggle');
  const bgmHint = $('#bgmHint');
  if (bgm && bgmToggle) {
    const BGM_TARGET_VOLUME = 0.5;
    let fadeFrame = 0;
    let fadeOutTimer = 0;
    let stopping = false;

    const cancelFade = () => {
      if (fadeFrame) cancelAnimationFrame(fadeFrame);
      fadeFrame = 0;
      clearTimeout(fadeOutTimer);
    };

    const syncBgmUi = () => {
      const playing = !bgm.paused && !bgm.ended;
      bgmToggle.classList.toggle('is-playing', playing);
      bgmToggle.setAttribute('aria-pressed', String(playing));
      bgmToggle.setAttribute('aria-label', playing ? '暂停背景音乐《月下逢君》' : '播放背景音乐《月下逢君》');
      if (bgmHint) bgmHint.textContent = playing ? '琴音 · 播放中' : '点击听琴';
    };

    const fadeVolume = (target, duration, done) => {
      cancelFade();
      const from = bgm.volume;
      const start = performance.now();
      const step = now => {
        const k = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - k, 3);
        bgm.volume = Math.max(0, Math.min(1, from + (target - from) * eased));
        if (k < 1) fadeFrame = requestAnimationFrame(step);
        else { fadeFrame = 0; if (done) done(); }
      };
      fadeFrame = requestAnimationFrame(step);
    };

    bgm.volume = 0;
    bgmToggle.addEventListener('click', () => {
      if (stopping || bgm.paused) {
        cancelFade();
        stopping = false;
        bgm.volume = 0;
        const playPromise = bgm.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => { stopping = false; bgm.volume = 0; syncBgmUi(); });
        }
        fadeVolume(BGM_TARGET_VOLUME, 1800);
      } else {
        stopping = true;
        fadeVolume(0, 420, () => {
          stopping = false;
          bgm.pause();
        });
        // Safety net in case rAF is throttled by the browser.
        fadeOutTimer = setTimeout(() => {
          if (stopping) { bgm.pause(); stopping = false; bgm.volume = 0; syncBgmUi(); }
        }, 560);
      }
    });
    bgm.addEventListener('play', () => { stopping = false; syncBgmUi(); });
    bgm.addEventListener('pause', syncBgmUi);
    bgm.addEventListener('ended', syncBgmUi);

    // Do not let BGM fight with the ceremony film's own sound.
    if (video) {
      video.addEventListener('play', () => {
        if (!bgm.paused || stopping) {
          stopping = false;
          cancelFade();
          bgm.pause();
          bgm.volume = 0;
        }
      });
    }
  }

  /* ---------------- Sealed letter ---------------- */
  const letterWrap = $('#letterWrap');
  const letterCard = $('#letterCard');
  const letterToggle = $('#letterToggle');
  if (letterWrap && letterCard && letterToggle) {
    letterToggle.addEventListener('click', () => {
      const open = !letterWrap.classList.contains('is-open');
      letterWrap.classList.toggle('is-open', open);
      letterCard.classList.toggle('is-open', open);
      letterToggle.setAttribute('aria-expanded', String(open));
    });
  }

  /* ---------------- Lightbox ---------------- */
  const PHOTOS = [
    { key: 'he', selector: '#he .photo-button img', caption: '白衣并肩，抬手便是一颗心', alt: '古建筑前，少女与少年抬起手臂，在头顶拼成一颗心' },
    { key: 'prologue', selector: '.prologue__media img', caption: '月华作幕，照见师徒并肩', alt: '月色下，两道身影相对而立，一人身后背着兔兔玩偶' },
    { key: 'suimeng', selector: '.suimeng__media img', caption: '金缕覆眼，长刀映着暮色', alt: '金缕覆眼的少年横持长刀，身后是暮色中的庭院' },
    { key: 'bianjing', selector: '.g-item [data-photo="bianjing"] img', caption: '我在前，师父在后，同框正好', alt: '镜头前是横刀少年，身后是一袭粉白衣裙的师父' },
    { key: 'baishi', selector: '.scroll-card__paper img', caption: '一句师父，万千灯火为证', alt: '灯火河畔，徒儿与师父并肩而立，弹出对话「师父，请带我闯荡江湖！」' },
    { key: 'hero', selector: '.hero__bg img', caption: '月下相对，兔兔在侧', alt: '弯月下，少年与师父相对而立，师父身后背着兔兔玩偶' },
    { key: 'rabbit', selector: '.g-item [data-photo="rabbit"] img', caption: '粉衣白兔，是师父的温柔', alt: '一袭粉白衣裙的师父与大白兔，站在月夜水畔' }
  ];

  const lightbox = $('#lightbox');
  const lbImg = $('#lightboxImg');
  const lbCaption = $('#lightboxCaption');
  const lbCount = $('#lightboxCount');
  let lbIndex = 0;

  const renderPhoto = (index) => {
    lbIndex = (index + PHOTOS.length) % PHOTOS.length;
    const photo = PHOTOS[lbIndex];
    if (lbImg) {
      // Reuse the full image already loaded on the page instead of embedding
      // another copy (works both for the multi-file source and the single-file build).
      const sourceEl = photo.selector ? document.querySelector(photo.selector) : null;
      const src = sourceEl ? (sourceEl.currentSrc || sourceEl.src) : (photo.src || '');
      if (src) lbImg.src = src;
      lbImg.alt = photo.alt;
    }
    if (lbCaption) lbCaption.textContent = photo.caption;
    if (lbCount) lbCount.textContent = `${String(lbIndex + 1).padStart(2, '0')} / ${String(PHOTOS.length).padStart(2, '0')}`;
    if (lightbox) lightbox.setAttribute('aria-label', `照片查看器：${photo.caption}`);
  };

  const openLightbox = (index) => {
    if (!lightbox) return;
    renderPhoto(index);
    document.body.classList.add('lightbox-open');
    if (typeof lightbox.showModal === 'function') {
      if (!lightbox.open) lightbox.showModal();
    } else {
      lightbox.setAttribute('open', '');
    }
    const closeBtn = $('#lightboxClose');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  };

  const closeLightbox = () => {
    if (!lightbox) return;
    if (typeof lightbox.close === 'function' && lightbox.open) lightbox.close();
    else lightbox.removeAttribute('open');
    document.body.classList.remove('lightbox-open');
  };

  if (lightbox) {
    $$('[data-photo]').forEach(trigger => {
      trigger.addEventListener('click', () => {
        const key = trigger.getAttribute('data-photo');
        const index = PHOTOS.findIndex(photo => photo.key === key);
        if (index >= 0) openLightbox(index);
      });
    });
    const closeBtn = $('#lightboxClose');
    const prevBtn = $('#lightboxPrev');
    const nextBtn = $('#lightboxNext');
    if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
    if (prevBtn) prevBtn.addEventListener('click', () => renderPhoto(lbIndex - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => renderPhoto(lbIndex + 1));
    lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });
    lightbox.addEventListener('cancel', () => document.body.classList.remove('lightbox-open'));
    lightbox.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); renderPhoto(lbIndex - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); renderPhoto(lbIndex + 1); }
    });
  }
})();
