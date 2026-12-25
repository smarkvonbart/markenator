import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { LandoHeroGL } from './heroReveal.js';
import { ChainHub3D, HUB_CHAPTERS } from './chainHub3D.js';
import { PreloaderWaterGL } from './preloaderWater.js';
import { SURVEY_CONFIG } from './surveyConfig.js';

gsap.registerPlugin(ScrollTrigger);

function boot() {
  // Always start right at the very top (Mark's Hero portrait!) on every page load/reload
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  if (window.location.hash) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
  window.scrollTo(0, 0);

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Smooth inertial scrolling (Lenis + GSAP ScrollTrigger)
  const lenis = new Lenis({
    duration: prefersReduced ? 0.01 : 1.18,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: !prefersReduced,
    touchMultiplier: 1.15,
  });
  lenis.scrollTo(0, { immediate: true });

  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);

  // =========================================================================
  // 0. PRELOADER CONTROLLER — UNIFORM LOAD + CAMERA ZOOM + WATER SURFACE DIVE!
  // =========================================================================
  const preloaderEl = document.getElementById('site-preloader');
  const preloaderCore = document.getElementById('preloader-core');
  const preloaderBg = document.getElementById('preloader-bg');
  const preloaderBrand = document.getElementById('preloader-brand');
  const preloaderBar = document.getElementById('preloader-bar');
  const preloaderSpark = document.getElementById('preloader-spark');
  const preloaderPct = document.getElementById('preloader-pct');
  const preloaderStatus = document.getElementById('preloader-status');
  const heroStickyEl = document.querySelector('.hero-sticky');
  const waterCanvas = document.getElementById('preloader-water-canvas');
  const waterGL = preloaderEl && waterCanvas ? new PreloaderWaterGL(waterCanvas) : null;

  const preloaderStart = performance.now();
  let heroTexturesPct = 0;
  let heroPainted = false;
  let fontsReady = false;
  let videoReady = false;
  let preloaderDismissed = false;
  let displayPct = 0;
  let diving = false;
  let diveStart = 0;
  let waterLiveSet = false;

  if (preloaderEl) {
    lenis.stop();
    if (waterGL) waterGL.render(0, 0);
  }

  const updatePreloaderUI = (pct) => {
    const clamped = Math.max(0, Math.min(100, pct));
    const rounded = Math.round(clamped);
    if (preloaderBrand) preloaderBrand.style.setProperty('--load-pct', `${clamped.toFixed(1)}%`);
    if (preloaderBar) preloaderBar.style.width = `${clamped.toFixed(1)}%`;
    if (preloaderSpark) preloaderSpark.style.left = `${clamped.toFixed(1)}%`;
    if (preloaderPct) preloaderPct.textContent = `${String(rounded).padStart(2, '0')}%`;
    if (preloaderStatus) {
      if (rounded < 34) preloaderStatus.textContent = 'LOADING HERO';
      else if (rounded < 68) preloaderStatus.textContent = 'CALIBRATING 3D';
      else if (rounded < 100) preloaderStatus.textContent = 'APPROACHING SURFACE';
      else preloaderStatus.textContent = 'DIVING IN';
    }
  };

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      fontsReady = true;
    });
  } else {
    fontsReady = true;
  }

  // =========================================================================
  // 1. HERO WEBGL ENGINE + SCROLL-SCRUBBED AUTOGRAPH (100% INTACT)
  // =========================================================================
  const heroGL = new LandoHeroGL(document.getElementById('hero-canvas'), {
    ironSrc: './images/hero-iron.png?v=6',
    sailSrc: './images/hero-sail.png?v=6',
    wireSrc: './images/gear-wireframe.png?v=6',
    startIdlePaused: Boolean(preloaderEl),
    onProgress: (p) => {
      heroTexturesPct = p;
    },
    onReady: () => {
      // Wait 2 animation frames after texture upload + wall typography render so GPU buffer is 100% painted
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          heroPainted = true;
        });
      });
    },
  });

  const strokes = Array.from(document.querySelectorAll('.sig-stroke'));
  const strokeLengths = strokes.map((path) => {
    const len = path.getTotalLength();
    path.style.strokeDasharray = `${len}`;
    path.style.strokeDashoffset = `${len}`;
    return len;
  });
  const sigFullLock = document.getElementById('sig-full-lock');

  const cornerCard = document.getElementById('lando-corner-card');
  const marquee = document.getElementById('hero-marquee');
  const signMeta = document.getElementById('hero-sign-meta');
  const autograph = document.getElementById('hero-autograph');
  const bgVideo = document.getElementById('hero-bg-video');
  const progressBar = document.getElementById('scroll-progress-bar');

  if (bgVideo) {
    if (bgVideo.readyState >= 2) {
      videoReady = true;
    } else {
      const markVid = () => {
        videoReady = true;
      };
      bgVideo.addEventListener('loadeddata', markVid, { once: true });
      bgVideo.addEventListener('canplay', markVid, { once: true });
      bgVideo.addEventListener('error', markVid, { once: true });
    }
    bgVideo.play().catch(() => {});
  } else {
    videoReady = true;
  }

  // Uniform linear loading + STRONG camera zoom-in on vertical waterfall + physical pass-through into Hero!
  if (preloaderEl) {
    const uniformDuration = prefersReduced ? 180 : 2250; // steady uniform 0 -> 100% cruise!
    const diveDuration = prefersReduced ? 160 : 1750; // camera gets inches from waterfall & visibly passes through!
    const videoMaxWait = 2400;
    const hardTimeout = 6800;
    let lastFrameTime = performance.now();

    const finishPreloader = () => {
      if (preloaderDismissed) return;
      preloaderDismissed = true;
      window.scrollTo(0, 0);
      lenis.scrollTo(0, { immediate: true, force: true });
      if (heroStickyEl) heroStickyEl.style.transform = '';
      document.documentElement.classList.remove('is-loading');
      preloaderEl.classList.add('is-done', 'is-hidden');
      if (waterGL) waterGL.destroy();
      lenis.start();
      ScrollTrigger.refresh();
      heroGL.setIdlePaused(false);
      heroGL.resetIdleTimer();
    };

    const tickLoader = (now) => {
      if (preloaderDismissed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;
      const elapsed = now - preloaderStart;

      // Once Hero WebGL canvas underneath is 100% painted, switch preloader CSS bg to transparent
      // so the translucent vertical waterfall curtain reveals Mark's Hero shimmering right behind it!
      if (heroPainted && !waterLiveSet) {
        waterLiveSet = true;
        heroGL._renderWallTextTextures();
        if (waterGL) {
          waterGL.render(displayPct / 100, 0);
          preloaderEl.classList.add('is-water-live');
        }
      }

      if (!diving) {
        const videoGate = videoReady || elapsed >= videoMaxWait;
        const allReady = (heroPainted && fontsReady && videoGate) || elapsed >= hardTimeout;

        // Strictly uniform cruise velocity (~44.4%/sec) so progress NEVER jumps or stutters!
        const baseSpeed = 100 / (uniformDuration / 1000);
        const assetCap = allReady
          ? 100
          : Math.min(94, 18 + heroTexturesPct * 54 + (fontsReady ? 12 : 0) + (heroPainted ? 10 : 0));

        if (displayPct < assetCap) {
          const remaining = assetCap - displayPct;
          const speed = allReady ? baseSpeed : Math.min(baseSpeed, Math.max(6, remaining * 1.4));
          displayPct = Math.min(assetCap, displayPct + speed * dt);
        }

        const loadNorm = displayPct / 100;
        updatePreloaderUI(displayPct);

        // STRONG dramatic camera push-in: MARKENATOR on the waterfall grows 3x larger (0.54 -> 1.62)!
        if (preloaderCore) {
          const zoomCurve = Math.pow(loadNorm, 1.18);
          const coreScale = 0.54 + zoomCurve * 1.08; // 0.54 -> 1.62 strong push-in!
          preloaderCore.style.transform = `scale(${coreScale.toFixed(4)})`;
        }
        if (preloaderBg) {
          // Fade out dark grid as the falling waterfall takes full visual stage
          const bgOp = 1 - Math.max(0, (loadNorm - 0.35) / 0.45);
          preloaderBg.style.opacity = bgOp.toFixed(3);
        }
        if (heroStickyEl && heroPainted) {
          // Hero behind the waterfall subtly zooms closer too (0.94 -> 1.02 -> 1.12 -> settles 1.00)
          const heroScale = 0.92 + loadNorm * 0.14;
          heroStickyEl.style.transform = `scale(${heroScale.toFixed(4)})`;
        }
        if (waterGL) {
          // Only let waterfall become translucent after heroPainted === true so video NEVER flashes!
          const safeLoad = heroPainted ? loadNorm : Math.min(loadNorm, 0.48);
          waterGL.render(safeLoad, 0);
        }

        if (allReady && displayPct >= 99.9) {
          diving = true;
          diveStart = now;
          updatePreloaderUI(100);
          preloaderEl.classList.add('is-complete');
          if (preloaderBg) preloaderBg.style.opacity = '0';
          heroGL._renderWallTextTextures();
        }
      } else {
        // CAMERA GETS RIGHT UP AGAINST THE FALLING WATERFALL & PHYSICALLY PASSES THROUGH IT!
        const rawDive = Math.min(1, (now - diveStart) / diveDuration);
        const diveEase =
          rawDive < 0.5
            ? 2 * rawDive * rawDive
            : 1 - Math.pow(-2 * rawDive + 2, 2) / 2;

        if (preloaderCore) {
          // MARKENATOR rockets right past the lens (1.62 -> 4.6!) as the camera flies straight through the waterfall!
          const zoomPast = 1.62 + Math.pow(diveEase, 1.25) * 3.05;
          const coreOp = Math.max(0, 1 - Math.max(0, rawDive - 0.06) * 2.15);
          const coreBlur = Math.pow(rawDive, 1.2) * 14;
          preloaderCore.style.transform = `scale(${zoomPast.toFixed(4)})`;
          preloaderCore.style.opacity = coreOp.toFixed(3);
          preloaderCore.style.filter = coreBlur > 0.2 ? `blur(${coreBlur.toFixed(1)}px)` : '';
        }

        if (heroStickyEl) {
          // Hero glides smoothly from slightly zoomed-in (1.06 -> 1.14 during water pierce -> settles cleanly to 1.00!)
          const heroScale =
            rawDive < 0.35
              ? 1.06 + (rawDive / 0.35) * 0.06
              : 1.12 - ((rawDive - 0.35) / 0.65) * 0.12;
          heroStickyEl.style.transform = Math.abs(heroScale - 1) > 0.0005 ? `scale(${heroScale.toFixed(4)})` : '';
        }

        if (waterGL) {
          waterGL.render(1.0, diveEase);
        }

        if (rawDive >= 1) {
          finishPreloader();
          return;
        }
      }

      requestAnimationFrame(tickLoader);
    };
    requestAnimationFrame(tickLoader);
  }

  if (progressBar) {
    ScrollTrigger.create({
      trigger: document.documentElement,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        progressBar.style.transform = `scaleX(${self.progress})`;
      },
    });
  }

  ScrollTrigger.create({
    trigger: '#hero',
    start: 'top top',
    end: 'bottom bottom',
    scrub: 0.35,
    onUpdate: (self) => {
      const p = self.progress;

      const shrinkP = Math.min(1, p / 0.8);
      heroGL.setScrollProgress(shrinkP);

      const cardOpacity = Math.max(0, 1 - p / 0.16);
      cornerCard.style.opacity = `${cardOpacity}`;

      const marqueeOpacity = Math.max(0, Math.min(1, (p - 0.18) / 0.28));
      marquee.style.opacity = `${marqueeOpacity}`;

      const metaOpacity = Math.max(0, Math.min(1, (p - 0.5) / 0.25));
      signMeta.style.opacity = `${metaOpacity}`;
      signMeta.style.transform = `translate(-50%, ${(1 - metaOpacity) * 14}px)`;

      const sigP = Math.max(0, Math.min(1, (p - 0.36) / 0.54));
      autograph.style.opacity = sigP > 0.005 ? '1' : '0';

      const windows = [
        [0.0, 0.28],
        [0.2, 0.46],
        [0.4, 0.68],
        [0.62, 0.82],
        [0.74, 0.98],
      ];

      strokes.forEach((path, i) => {
        const [start, end] = windows[i];
        const local = Math.max(0, Math.min(1, (sigP - start) / (end - start)));
        const eased = 1 - Math.pow(1 - local, 2.2);
        path.style.strokeDashoffset = `${strokeLengths[i] * (1 - eased)}`;
      });

      const lockAlpha = Math.max(0, Math.min(1, (sigP - 0.92) / 0.08));
      sigFullLock.setAttribute('opacity', `${lockAlpha}`);
    },
  });

  // =========================================================================
  // 2. CHAPTER PORTAL CONTROLLER (SMOOTH SCROLL INSIDE + SCROLL UP TO EXIT!)
  // =========================================================================
  const modal = document.getElementById('chapter-modal');
  const modalScroll = document.getElementById('chapter-modal-scroll');
  const modalIdx = document.getElementById('modal-idx');
  const modalName = document.getElementById('modal-name');
  const modalExitHint = document.getElementById('modal-exit-hint');
  const panels = Array.from(document.querySelectorAll('.chapter-panel'));
  const leftNavBtns = Array.from(document.querySelectorAll('.at-nav-link'));
  const liveLabel = document.getElementById('hub-live-label');
  const scrollThumb = document.getElementById('at-scroll-thumb');
  const hubStage = document.getElementById('hub-stage');

  let currentChapterId = null;
  let upwardExitAccum = 0;
  let modalOpenedAt = 0;

  const openChapter = (chapterId) => {
    const ch = HUB_CHAPTERS.find((c) => c.id === chapterId);
    if (!ch) return;
    currentChapterId = ch.id;
    upwardExitAccum = 0;
    modalOpenedAt = performance.now();

    panels.forEach((p) => p.classList.toggle('is-active', p.dataset.panel === ch.id));
    modalIdx.textContent = ch.index;
    modalIdx.classList.toggle('is-red', ch.accent === '#e10600');
    modalName.textContent = ch.title;

    modalScroll.scrollTop = 0;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    lenis.stop();
    hub3D.setPaused(true);
  };

  const closeChapter = () => {
    if (!modal.classList.contains('is-open')) return;
    const exitId = currentChapterId;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (modalExitHint) modalExitHint.classList.remove('is-exiting');
    lenis.start();
    if (exitId) {
      const frac = hub3D.getScrollFractionForChapter(exitId);
      const targetY = hubST.start + frac * (hubST.end - hubST.start);
      window.scrollTo(0, targetY);
      lenis.scrollTo(targetY, { immediate: true, force: true });
      ScrollTrigger.update();
    }
    hub3D.setPaused(false);
    hub3D.releaseCardPullIn();
    currentChapterId = null;
    upwardExitAccum = 0;
  };

  const stepChapter = (dir) => {
    const idx = HUB_CHAPTERS.findIndex((c) => c.id === currentChapterId);
    const nextIdx = (idx + dir + HUB_CHAPTERS.length) % HUB_CHAPTERS.length;
    const nextId = HUB_CHAPTERS[nextIdx].id;

    // Immediately sync the underlying page scroll & 3D camera to the newly selected chapter
    // so exiting via scroll-up or CLOSE ALWAYS lands right at the chapter you exited from!
    const frac = hub3D.getScrollFractionForChapter(nextId);
    const targetY = hubST.start + frac * (hubST.end - hubST.start);
    window.scrollTo(0, targetY);
    lenis.scrollTo(targetY, { immediate: true, force: true });
    ScrollTrigger.update();
    hub3D.snapToChapter(nextId);
    setActiveLeftNav(nextId);

    openChapter(nextId);
  };

  // Expandable "Подробнее" drawers inside About and Sailing
  document.querySelectorAll('[data-toggle-more]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.toggleMore;
      const drawer = document.getElementById(targetId);
      if (!drawer) return;
      const isOpen = !drawer.hidden;
      drawer.hidden = isOpen;
      btn.setAttribute('aria-expanded', String(!isOpen));
      btn.querySelector('span').textContent = isOpen ? 'Подробнее' : 'Свернуть';
      if (!isOpen) {
        setTimeout(() => {
          drawer.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      }
    });
  });

  document.querySelectorAll('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', closeChapter);
  });
  document.getElementById('modal-prev')?.addEventListener('click', () => stepChapter(-1));
  document.getElementById('modal-next')?.addEventListener('click', () => stepChapter(1));

  // SCROLL UP AT TOP OF CHAPTER -> SMOOTHLY EXIT BACK TO 3D UNDERWATER SCENE!
  modalScroll.addEventListener(
    'wheel',
    (e) => {
      if (!modal.classList.contains('is-open')) return;
      // Ignore tiny momentum right after opening
      if (performance.now() - modalOpenedAt < 350) return;

      if (e.deltaY < 0 && modalScroll.scrollTop <= 2) {
        upwardExitAccum += Math.abs(e.deltaY);
        if (modalExitHint) modalExitHint.classList.add('is-exiting');
        if (upwardExitAccum > 130) {
          e.preventDefault();
          closeChapter();
        }
      } else {
        upwardExitAccum = Math.max(0, upwardExitAccum - 45);
        if (upwardExitAccum === 0 && modalExitHint) {
          modalExitHint.classList.remove('is-exiting');
        }
      }
    },
    { passive: false }
  );

  // Subtle interactive 3D tilt on chapter photos when moving mouse inside an open chapter!
  modalScroll.addEventListener('pointermove', (e) => {
    if (!modal.classList.contains('is-open')) return;
    const activePanel = modalScroll.querySelector('.chapter-panel.is-active');
    if (!activePanel) return;
    const rect = modalScroll.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    activePanel.querySelectorAll('.tilt-card').forEach((card) => {
      card.style.transform = `rotateY(${nx * 4.5}deg) rotateX(${-ny * 3.5}deg)`;
    });
  });

  // =========================================================================
  // 3. UNDERWATER 3D CHAIN-SPINE HUB (ACTIVE THEORY ENGINE)
  // =========================================================================
  let activeNavId = HUB_CHAPTERS[0].id;

  const setActiveLeftNav = (id) => {
    activeNavId = id;
    leftNavBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.navChapter === id);
    });
  };

  let currentDepthMeters = 4;

  const hub3D = new ChainHub3D(document.getElementById('hub-canvas'), {
    onSelectChapter: (id) => openChapter(id),
    onHoverChange: (id) => {
      leftNavBtns.forEach((btn) => {
        btn.classList.toggle('is-hovered', btn.dataset.navChapter === id);
      });
      if (!liveLabel) return;
      const ch = HUB_CHAPTERS.find((c) => c.id === id);
      liveLabel.textContent = ch
        ? `${ch.index} // ${ch.title} — КЛИКНИ ДЛЯ ВХОДА`
        : currentDepthMeters >= 38
          ? `ГЛУБИНА -${currentDepthMeters}M // ДНО`
          : `ГЛУБИНА -${currentDepthMeters}M · SCROLL ↓`;
    },
    onActiveChange: (id) => setActiveLeftNav(id),
  });

  // Map scroll progress strictly through the pinned hub stage:
  // Scrolling DOWN moves camera down along fixed cards -> cards rise cleanly UPWARD!
  const hubST = ScrollTrigger.create({
    trigger: '#hub-stage',
    start: 'top top',
    end: 'bottom bottom',
    scrub: 0.4,
    onUpdate: (self) => {
      hub3D.setScrollProgress(self.progress);
      currentDepthMeters = Math.round(4 + self.progress * 38);
      if (liveLabel && !hub3D.hoveredId) {
        liveLabel.textContent =
          currentDepthMeters >= 38
            ? `ГЛУБИНА -${currentDepthMeters}M // ДНО`
            : `ГЛУБИНА -${currentDepthMeters}M · SCROLL ↓`;
      }
      if (scrollThumb) {
        const rail = scrollThumb.parentElement;
        const maxTravel = Math.max(0, (rail?.clientHeight || 300) - scrollThumb.clientHeight);
        scrollThumb.style.transform = `translateY(${self.progress * maxTravel}px)`;
      }
    },
  });

  // Left-side Active Theory nav: clicking flies the 3D camera smoothly straight to that card
  // (and clicking the already-active card slowly pulls in & opens it!)
  leftNavBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.navChapter;
      if (id === activeNavId) {
        hub3D.triggerSlowCardPullIn(id);
        return;
      }
      const frac = hub3D.getScrollFractionForChapter(id);
      const startY = hubST.start;
      const endY = hubST.end;
      const targetY = startY + frac * (endY - startY);
      lenis.scrollTo(targetY, { duration: 1.15 });
    });
  });

  // =========================================================================
  // 4. NAV DRAWER + KEYBOARD SHORTCUTS
  // =========================================================================
  const menuBtn = document.getElementById('menu-btn');
  const navDrawer = document.getElementById('nav-drawer');

  const setMenuOpen = (open) => {
    menuBtn.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    navDrawer.classList.toggle('is-open', open);
    navDrawer.setAttribute('aria-hidden', String(!open));
    if (open) {
      lenis.stop();
      hub3D.setPaused(true);
    } else if (!modal.classList.contains('is-open')) {
      lenis.start();
      hub3D.setPaused(false);
    }
  };

  menuBtn.addEventListener('click', () => {
    setMenuOpen(!navDrawer.classList.contains('is-open'));
  });

  document.querySelectorAll('[data-open-chapter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (navDrawer.classList.contains('is-open')) setMenuOpen(false);
      openChapter(btn.dataset.openChapter);
    });
  });

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        if (navDrawer.classList.contains('is-open')) setMenuOpen(false);
        if (modal.classList.contains('is-open')) closeChapter();
        lenis.scrollTo(target, { duration: 1.05 });
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (modal.classList.contains('is-open')) closeChapter();
      else if (navDrawer.classList.contains('is-open')) setMenuOpen(false);
    } else if (modal.classList.contains('is-open')) {
      if (e.key === 'ArrowRight') stepChapter(1);
      if (e.key === 'ArrowLeft') stepChapter(-1);
    }
  });

  // Copy handle button
  const copyBtn = document.getElementById('copy-handle-btn');
  const copyTitle = document.getElementById('copy-handle-title');
  const copySub = document.getElementById('copy-handle-sub');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText('@bartosh_mark');
        copyTitle.textContent = 'СКОПИРОВАНО ✓';
        copySub.textContent = '@bartosh_mark в буфере обмена';
        setTimeout(() => {
          copyTitle.textContent = 'СКОПИРОВАТЬ @BARTOSH_MARK';
          copySub.textContent = 'Нажми, чтобы скопировать ник';
        }, 2200);
      } catch {
        copySub.textContent = '@bartosh_mark';
      }
    });
  }

  // =========================================================================
  // 5. INTERACTIVE BLOG SURVEY -> GOOGLE SHEETS WEBHOOK
  // =========================================================================
  const surveyState = {
    source: '',
    reelsTopic: '',
    format: '',
    missing: '',
    rating: '10',
  };

  document.querySelectorAll('.survey-pills').forEach((group) => {
    const field = group.dataset.field;
    group.querySelectorAll('.survey-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        group.querySelectorAll('.survey-pill').forEach((b) => b.classList.remove('is-selected'));
        pill.classList.add('is-selected');
        surveyState[field] = pill.dataset.val;
      });
    });
  });

  document.querySelectorAll('#survey-rating .rating-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#survey-rating .rating-btn').forEach((b) => b.classList.remove('is-selected'));
      btn.classList.add('is-selected');
      surveyState.rating = btn.dataset.rate;
    });
  });

  const surveyForm = document.getElementById('survey-form');
  const surveyStatus = document.getElementById('survey-status');
  const surveySubmitBtn = document.getElementById('survey-submit-btn');

  if (surveyForm) {
    surveyForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!surveyState.source && !surveyState.reelsTopic && !surveyState.format && !surveyState.missing) {
        surveyStatus.textContent = 'Выбери хотя бы один вариант выше.';
        return;
      }

      const payload = {
        source: surveyState.source || 'Не выбрано',
        reelsTopic: surveyState.reelsTopic || 'Не выбрано',
        format: surveyState.format || 'Не выбрано',
        missing: surveyState.missing || 'Не выбрано',
        rating: surveyState.rating,
        comment: document.getElementById('survey-comment')?.value.trim() || '',
        device: window.innerWidth < 768 ? 'Mobile' : 'Desktop',
        timestamp: new Date().toISOString(),
      };

      surveySubmitBtn.disabled = true;
      surveySubmitBtn.textContent = 'ОТПРАВЛЯЕМ...';

      try {
        const saved = JSON.parse(localStorage.getItem('markenator_survey_log') || '[]');
        saved.push(payload);
        localStorage.setItem('markenator_survey_log', JSON.stringify(saved));
      } catch {}

      if (SURVEY_CONFIG.googleSheetsWebAppUrl) {
        try {
          await fetch(SURVEY_CONFIG.googleSheetsWebAppUrl, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(payload),
          });
          surveyStatus.textContent = 'Спасибо! Ответ улетел в Google Таблицу Марка ✓';
        } catch {
          surveyStatus.textContent = 'Ответ сохранён локально — проверь подключение таблицы.';
        }
      } else {
        surveyStatus.textContent = 'Спасибо! Ответ засчитан ✓ (подключи URL таблицы в surveyConfig.js для автосбора)';
      }

      surveySubmitBtn.textContent = 'ОТПРАВЛЕНО ✓';
      setTimeout(() => {
        surveySubmitBtn.disabled = false;
        surveySubmitBtn.textContent = 'ОТПРАВИТЬ ЕЩЁ ↗';
      }, 2600);
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
