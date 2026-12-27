import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { LandoHeroGL } from './heroReveal.js';
import { ChainHub3D, HUB_CHAPTERS } from './chainHub3D.js';
import { SURVEY_CONFIG } from './surveyConfig.js';

gsap.registerPlugin(ScrollTrigger);
// Prevent GSAP ScrollTrigger from recalculating page height & jumping when mobile browser address bars collapse/expand!
ScrollTrigger.config({ ignoreMobileResize: true });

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
  const isTouchMobile =
    window.matchMedia('(max-width: 767px)').matches ||
    ('ontouchstart' in window && window.innerWidth < 860);

  // Mobile App-Mode Lock: block iOS/Android pinch-to-zoom without breaking single taps or vertical scroll
  if (isTouchMobile) {
    const blockGesture = (e) => e.preventDefault();
    document.addEventListener('gesturestart', blockGesture, { passive: false });
    document.addEventListener('gesturechange', blockGesture, { passive: false });
    document.addEventListener('gestureend', blockGesture, { passive: false });
    document.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches && e.touches.length > 1 && e.cancelable) {
          e.preventDefault();
        }
      },
      { passive: false }
    );
  }

  // Desktop PC: Lenis smooth inertial scrolling (100% untouched!).
  // Mobile Phone: native 120Hz hardware touch momentum (zero Lenis touch-jitter!).
  const rawLenis = isTouchMobile
    ? null
    : new Lenis({
        duration: prefersReduced ? 0.01 : 1.18,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: !prefersReduced,
        touchMultiplier: 1.15,
      });

  const lenis = {
    stop() {
      if (rawLenis) rawLenis.stop();
      else document.documentElement.classList.add('is-scroll-locked');
    },
    start() {
      if (rawLenis) rawLenis.start();
      else document.documentElement.classList.remove('is-scroll-locked');
    },
    scrollTo(target, opts = {}) {
      if (rawLenis) {
        rawLenis.scrollTo(target, opts);
        return;
      }
      let y = 0;
      if (typeof target === 'number') {
        y = target;
      } else if (typeof target === 'string') {
        const el = document.querySelector(target);
        if (el) y = el.getBoundingClientRect().top + window.scrollY;
      } else if (target && typeof target.getBoundingClientRect === 'function') {
        y = target.getBoundingClientRect().top + window.scrollY;
      }
      window.scrollTo({ top: y, behavior: opts.immediate ? 'auto' : 'smooth' });
    },
  };

  lenis.scrollTo(0, { immediate: true });

  if (rawLenis) {
    rawLenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => {
      rawLenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
  } else {
    window.addEventListener('scroll', () => ScrollTrigger.update(), { passive: true });
  }

  // =========================================================================
  // 0. MINIMAL PRELOADER — UNIFORM MARKENATOR FILL -> CLEAN FADE OUT
  // =========================================================================
  const preloaderEl = document.getElementById('site-preloader');
  const preloaderBrand = document.getElementById('preloader-brand');

  const preloaderStart = performance.now();
  let heroTexturesPct = 0;
  let heroPainted = false;
  let fontsReady = false;
  let videoReady = false;
  let preloaderDismissed = false;
  let displayPct = 0;

  if (preloaderEl) {
    lenis.stop();
  }

  const updatePreloaderUI = (pct) => {
    const clamped = Math.max(0, Math.min(100, pct));
    if (preloaderBrand) preloaderBrand.style.setProperty('--load-pct', `${clamped.toFixed(1)}%`);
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
    // Load dedicated vertical 43s video on mobile (keeps horizontal video untouched on PC!)
    const isMobileScreen = window.matchMedia('(max-width: 767px)').matches;
    bgVideo.muted = true;
    bgVideo.defaultMuted = true;
    bgVideo.playsInline = true;
    bgVideo.setAttribute('muted', '');
    bgVideo.setAttribute('playsinline', '');
    bgVideo.setAttribute('webkit-playsinline', '');
    bgVideo.removeAttribute('controls');

    if (isMobileScreen) {
      bgVideo.poster = './images/hero-mobile-poster.jpg';
      bgVideo.src = './video/hero-bg-mobile.mp4';
    } else {
      bgVideo.src = './video/hero-bg-1223.mp4';
    }
    bgVideo.load();

    const tryPlayVideo = () => {
      bgVideo.muted = true;
      const p = bgVideo.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    };

    if (bgVideo.readyState >= 2) {
      videoReady = true;
      tryPlayVideo();
    } else {
      const markVid = () => {
        videoReady = true;
        tryPlayVideo();
      };
      bgVideo.addEventListener('loadeddata', markVid, { once: true });
      bgVideo.addEventListener('canplay', markVid, { once: true });
      bgVideo.addEventListener('error', () => {
        videoReady = true;
      }, { once: true });
    }

    // iOS Low Power Mode / Telegram / Instagram WebView autoplay unlock on very first user touch or scroll
    const unlockVideo = () => {
      if (bgVideo.paused) tryPlayVideo();
      if (!bgVideo.paused) {
        window.removeEventListener('touchstart', unlockVideo);
        window.removeEventListener('pointerdown', unlockVideo);
        window.removeEventListener('scroll', unlockVideo);
      }
    };
    window.addEventListener('touchstart', unlockVideo, { passive: true });
    window.addEventListener('pointerdown', unlockVideo, { passive: true });
    window.addEventListener('scroll', unlockVideo, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && bgVideo.paused) tryPlayVideo();
    });
    tryPlayVideo();
  } else {
    videoReady = true;
  }

  // Uniform smooth MARKENATOR fill -> clean fade-out once Hero & fonts are painted (zero video flash!)
  if (preloaderEl) {
    const uniformDuration = prefersReduced ? 150 : 1450;
    const videoMaxWait = 2200;
    const hardTimeout = 6000;
    let lastFrameTime = performance.now();

    const dismissPreloader = () => {
      if (preloaderDismissed) return;
      preloaderDismissed = true;
      updatePreloaderUI(100);
      heroGL._renderWallTextTextures();

      setTimeout(() => {
        window.scrollTo(0, 0);
        lenis.scrollTo(0, { immediate: true, force: true });
        document.documentElement.classList.remove('is-loading');
        preloaderEl.classList.add('is-done');
        lenis.start();
        ScrollTrigger.refresh();
        heroGL.setIdlePaused(false);
        heroGL.resetIdleTimer();

        setTimeout(() => {
          preloaderEl.classList.add('is-hidden');
        }, 680);
      }, prefersReduced ? 40 : 160);
    };

    const tickLoader = (now) => {
      if (preloaderDismissed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;
      const elapsed = now - preloaderStart;

      const videoGate = videoReady || elapsed >= videoMaxWait;
      const allReady = (heroPainted && fontsReady && videoGate) || elapsed >= hardTimeout;

      const baseSpeed = 100 / (uniformDuration / 1000);
      const assetCap = allReady
        ? 100
        : Math.min(94, 18 + heroTexturesPct * 54 + (fontsReady ? 12 : 0) + (heroPainted ? 10 : 0));

      if (displayPct < assetCap) {
        const remaining = assetCap - displayPct;
        const speed = allReady ? baseSpeed : Math.min(baseSpeed, Math.max(6, remaining * 1.4));
        displayPct = Math.min(assetCap, displayPct + speed * dt);
      }

      updatePreloaderUI(displayPct);

      if (allReady && displayPct >= 99.9) {
        dismissPreloader();
        return;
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

  let heroLastP = 0;
  let heroScrollDir = 1;
  let heroTouchActive = false;
  let heroAutoSnapping = false;
  let heroSnapTimer = null;

  const heroST = ScrollTrigger.create({
    trigger: '#hero',
    start: 'top top',
    end: 'bottom bottom',
    scrub: isTouchMobile ? 0.15 : 0.35,
    onUpdate: (self) => {
      const p = self.progress;
      if (Math.abs(p - heroLastP) > 0.002) {
        heroScrollDir = p > heroLastP ? 1 : -1;
        heroLastP = p;
      }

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

  // Mobile-ONLY smooth auto-transition on Hero:
  // Once you start swiping down from Page 1, smoothly glides all the way into the Autograph + vertical video
  // and writes the signature out cleanly (no stuck half-faded brick-wall frame!).
  if (isTouchMobile) {
    const animateWindowScrollTo = (targetY, duration = 0.85) => {
      heroAutoSnapping = true;
      const proxy = { y: window.scrollY };
      gsap.killTweensOf(proxy);
      gsap.to(proxy, {
        y: targetY,
        duration,
        ease: 'power2.inOut',
        onUpdate: () => {
          window.scrollTo(0, proxy.y);
          ScrollTrigger.update();
        },
        onComplete: () => {
          heroAutoSnapping = false;
        },
      });
    };

    const scheduleHeroAutoSnap = () => {
      if (heroAutoSnapping || modal.classList.contains('is-open')) return;
      clearTimeout(heroSnapTimer);
      heroSnapTimer = setTimeout(() => {
        if (heroTouchActive || heroAutoSnapping || modal.classList.contains('is-open')) return;
        const p = heroST.progress;
        // Only snap inside the awkward in-between zone (0.06 .. 0.84) of #hero
        if (p > 0.06 && p < 0.84) {
          const heroSpan = Math.max(1, heroST.end - heroST.start);
          if (heroScrollDir > 0) {
            // Going down -> glide smoothly into full Autograph + vertical sailing video showcase!
            animateWindowScrollTo(heroST.start + heroSpan * 0.92, 0.88);
          } else {
            // Going back up -> return cleanly to Page 1 Hero!
            animateWindowScrollTo(0, 0.65);
          }
        }
      }, 140);
    };

    window.addEventListener(
      'touchstart',
      () => {
        heroTouchActive = true;
        clearTimeout(heroSnapTimer);
      },
      { passive: true }
    );
    window.addEventListener(
      'touchend',
      () => {
        heroTouchActive = false;
        scheduleHeroAutoSnap();
      },
      { passive: true }
    );
    window.addEventListener('scroll', () => {
      if (!heroTouchActive && !heroAutoSnapping) {
        scheduleHeroAutoSnap();
      }
    }, { passive: true });
  }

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
    document.documentElement.classList.add('is-modal-open');
    lenis.stop();
    hub3D.setPaused(true);
    heroGL.setPaused(true);
    trackEvent('Открыл раздел', ch.title, `ch:${ch.id}`);
  };

  const closeChapter = () => {
    if (!modal.classList.contains('is-open')) return;
    const exitId = currentChapterId;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('is-modal-open');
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
    syncWebGLVisibility();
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

  // Expandable "Подробнее" drawers inside About, Sailing and Collaboration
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
        if (targetId === 'sailing-more') {
          window.dispatchEvent(new CustomEvent('sailing-glide-refresh'));
        }
        // Scroll STRICTLY inside #chapter-modal-scroll (NEVER scrollIntoView, which pushes iOS header offscreen!)
        setTimeout(() => {
          const targetTop = Math.max(0, drawer.offsetTop - 20);
          modalScroll.scrollTo({ top: targetTop, behavior: 'smooth' });
        }, 60);
      }
    });
  });

  // =========================================================================
  // 4B. INTERACTIVE MOUSE-GLIDE & DRAG HORIZONTAL GALLERY IN SAILING -> ПОДРОБНЕЕ
  // =========================================================================
  const glideViewport = document.getElementById('sailing-glide-viewport');
  const glideTrack = document.getElementById('sailing-glide-track');
  const glideBar = document.getElementById('sailing-glide-bar');

  if (glideViewport && glideTrack) {
    let maxOffset = 0;
    let currentX = 0;
    let targetX = 0;
    let currentSkew = 0;
    let rafId = null;
    let dragging = false;
    let dragStartX = 0;
    let dragStartTarget = 0;

    const recalcGlide = () => {
      maxOffset = Math.max(0, glideTrack.scrollWidth - glideViewport.clientWidth);
      targetX = Math.max(0, Math.min(maxOffset, targetX));
      currentX = Math.max(0, Math.min(maxOffset, currentX));
      updateProgressBar(isTouchMobile ? glideViewport.scrollLeft : currentX);
    };

    const updateProgressBar = (pos) => {
      if (!glideBar) return;
      const maxVal = isTouchMobile
        ? Math.max(1, glideViewport.scrollWidth - glideViewport.clientWidth)
        : Math.max(1, maxOffset);
      const frac = Math.max(0, Math.min(1, pos / maxVal));
      // Bar width is 18%, so translate 0% -> 455% spans the full track cleanly
      glideBar.style.transform = `translateX(${(frac * 455).toFixed(1)}%)`;
    };

    const tickGlide = () => {
      const diff = targetX - currentX;
      currentX += diff * 0.085;
      const velSkew = Math.max(-3.2, Math.min(3.2, -diff * 0.012));
      currentSkew += (velSkew - currentSkew) * 0.14;

      glideTrack.style.transform = `translate3d(${-currentX.toFixed(2)}px, 0, 0) skewX(${currentSkew.toFixed(2)}deg)`;
      updateProgressBar(currentX);

      if (Math.abs(diff) > 0.25 || Math.abs(currentSkew) > 0.04) {
        rafId = requestAnimationFrame(tickGlide);
      } else {
        currentX = targetX;
        currentSkew = 0;
        glideTrack.style.transform = `translate3d(${-currentX.toFixed(2)}px, 0, 0)`;
        rafId = null;
      }
    };

    const kickGlide = () => {
      if (!isTouchMobile && !rafId) {
        rafId = requestAnimationFrame(tickGlide);
      }
    };

    // Desktop: smooth Awwwards mouse-glide across the full 8-photo strip!
    glideViewport.addEventListener('pointermove', (e) => {
      if (isTouchMobile || e.pointerType === 'touch') return;
      if (maxOffset <= 0) recalcGlide();
      if (maxOffset <= 0) return;

      if (dragging) {
        const dx = e.clientX - dragStartX;
        targetX = Math.max(0, Math.min(maxOffset, dragStartTarget - dx * 1.35));
        kickGlide();
        return;
      }

      const rect = glideViewport.getBoundingClientRect();
      if (!rect.width) return;
      // 10% comfortable margin on both left & right edges so you effortlessly reach photo #1 and photo #8
      const norm = (e.clientX - rect.left) / rect.width;
      const clamped = Math.max(0, Math.min(1, (norm - 0.1) / 0.8));
      targetX = clamped * maxOffset;
      kickGlide();
    });

    glideViewport.addEventListener('pointerdown', (e) => {
      if (isTouchMobile || e.pointerType === 'touch') return;
      dragging = true;
      dragStartX = e.clientX;
      dragStartTarget = targetX;
      glideViewport.classList.add('is-dragging');
    });

    window.addEventListener('pointerup', () => {
      if (!dragging) return;
      dragging = false;
      glideViewport.classList.remove('is-dragging');
    });

    // Mobile: native 120Hz swipe synced with progress bar
    glideViewport.addEventListener(
      'scroll',
      () => {
        if (isTouchMobile) updateProgressBar(glideViewport.scrollLeft);
      },
      { passive: true }
    );

    // Arrow buttons (work smoothly on both Desktop & Mobile!)
    document.querySelectorAll('[data-glide-dir]').forEach((btn) => {
      btn.addEventListener('click', () => {
        recalcGlide();
        const dir = Number(btn.dataset.glideDir) || 1;
        const step = Math.max(320, glideViewport.clientWidth * 0.58);
        if (isTouchMobile) {
          glideViewport.scrollBy({ left: dir * step, behavior: 'smooth' });
        } else {
          targetX = Math.max(0, Math.min(maxOffset, targetX + dir * step));
          kickGlide();
        }
      });
    });

    glideTrack.querySelectorAll('img').forEach((img) => {
      img.addEventListener('load', recalcGlide);
    });
    window.addEventListener('resize', recalcGlide);
    window.addEventListener('sailing-glide-refresh', () => {
      setTimeout(recalcGlide, 40);
      setTimeout(recalcGlide, 260);
    });
  }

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

  // TOUCH SWIPE DOWN AT TOP OF CHAPTER (mobile equivalent of scrolling up to exit back to 3D!)
  let modalTouchStartY = 0;
  let modalTouchPulling = false;
  modalScroll.addEventListener(
    'touchstart',
    (e) => {
      if (!modal.classList.contains('is-open') || !e.touches.length) return;
      modalTouchStartY = e.touches[0].clientY;
      modalTouchPulling = modalScroll.scrollTop <= 2;
    },
    { passive: true }
  );
  modalScroll.addEventListener(
    'touchmove',
    (e) => {
      if (!modalTouchPulling || !modal.classList.contains('is-open') || !e.touches.length) return;
      if (performance.now() - modalOpenedAt < 350) return;
      if (modalScroll.scrollTop > 2) {
        modalTouchPulling = false;
        return;
      }
      const dy = e.touches[0].clientY - modalTouchStartY;
      if (dy > 78) {
        modalTouchPulling = false;
        closeChapter();
      }
    },
    { passive: true }
  );
  modalScroll.addEventListener(
    'touchend',
    () => {
      modalTouchPulling = false;
    },
    { passive: true }
  );

  // Subtle interactive 3D tilt on chapter photos (Desktop pointer only, skipped on touch!)
  modalScroll.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || !modal.classList.contains('is-open')) return;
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

  // Pause whichever WebGL canvas is offscreen so Hero + 3D Hub NEVER compete for mobile GPU!
  const heroSectionEl = document.getElementById('hero');
  const syncWebGLVisibility = () => {
    if (modal.classList.contains('is-open')) {
      heroGL.setPaused(true);
      hub3D.setInView(false);
      return;
    }
    const vh = window.innerHeight || 800;
    const heroRect = heroSectionEl?.getBoundingClientRect();
    const hubRect = hubStage?.getBoundingClientRect();
    const heroVisible = !heroRect || (heroRect.bottom > -80 && heroRect.top < vh + 80);
    const hubVisible = !hubRect || (hubRect.bottom > -80 && hubRect.top < vh + 120);
    heroGL.setPaused(!heroVisible);
    hub3D.setInView(hubVisible);
    if (bgVideo) {
      if (heroVisible && bgVideo.paused) {
        bgVideo.play().catch(() => {});
      } else if (!heroVisible && !bgVideo.paused) {
        bgVideo.pause();
      }
    }
  };
  window.addEventListener('scroll', syncWebGLVisibility, { passive: true });
  syncWebGLVisibility();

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
          surveyStatus.textContent = 'Спасибо! Ответ отправлен ✓';
        } catch {
          surveyStatus.textContent = 'Не удалось отправить — попробуй ещё раз.';
        }
      } else {
        surveyStatus.textContent = 'Спасибо! Ответ засчитан ✓';
      }

      surveySubmitBtn.textContent = 'ОТПРАВЛЕНО ✓';
      setTimeout(() => {
        surveySubmitBtn.disabled = false;
        surveySubmitBtn.textContent = 'ОТПРАВИТЬ ЕЩЁ ↗';
      }, 2600);
    });
  }

  // =========================================================================
  // 6. LIGHTWEIGHT ANONYMOUS VISIT & CLICK ANALYTICS -> GOOGLE SHEETS ("Посещения")
  //    (Zero cookies, zero IP/PII, skipped on localhost so dev never pollutes stats!)
  // =========================================================================
  const sentKeys = new Set();
  const getSessionId = () => {
    try {
      let sid = sessionStorage.getItem('mk_sid');
      if (!sid) {
        sid = Math.random().toString(36).slice(2, 8).toUpperCase();
        sessionStorage.setItem('mk_sid', sid);
      }
      return sid;
    } catch {
      return 'ANON';
    }
  };

  const classifyReferrer = () => {
    const raw = (document.referrer || '').toLowerCase();
    const utm = new URLSearchParams(window.location.search).get('from') || '';
    if (utm) return utm;
    if (!raw) return 'Прямой заход';
    if (raw.includes('instagram.com') || raw.includes('l.instagram.com')) return 'Instagram';
    if (raw.includes('vk.com') || raw.includes('vk.ru')) return 'VK';
    if (raw.includes('youtube.com') || raw.includes('youtu.be')) return 'YouTube';
    if (raw.includes('threads.net') || raw.includes('threads.com')) return 'Threads';
    if (raw.includes('t.me') || raw.includes('telegram')) return 'Telegram';
    try {
      return new URL(document.referrer).hostname;
    } catch {
      return 'Другое';
    }
  };

  function trackEvent(eventName, detail = '/', dedupeKey = null) {
    const url = SURVEY_CONFIG.googleSheetsWebAppUrl;
    const host = window.location.hostname;
    if (!url || host === 'localhost' || host === '127.0.0.1' || host.startsWith('192.168.')) return;
    if (dedupeKey && sentKeys.has(dedupeKey)) return;
    if (dedupeKey) sentKeys.add(dedupeKey);

    const payload = JSON.stringify({
      type: 'visit',
      event: eventName,
      detail,
      referrer: classifyReferrer(),
      device: window.innerWidth < 768 ? 'Mobile' : 'Desktop',
      screen: `${window.innerWidth}x${window.innerHeight}`,
      session: getSessionId(),
    });

    try {
      if (navigator.sendBeacon) {
        const blob = new Blob([payload], { type: 'text/plain;charset=utf-8' });
        navigator.sendBeacon(url, blob);
      } else {
        fetch(url, {
          method: 'POST',
          mode: 'no-cors',
          keepalive: true,
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: payload,
        }).catch(() => {});
      }
    } catch {}
  }

  // Record 1 visit per browser tab session (deferred 1.8s so initial render stays 100% instant!)
  setTimeout(() => {
    try {
      if (!sessionStorage.getItem('mk_visit_sent')) {
        sessionStorage.setItem('mk_visit_sent', '1');
        trackEvent('Открытие сайта', window.location.pathname || '/', 'pageview');
      }
    } catch {
      trackEvent('Открытие сайта', window.location.pathname || '/', 'pageview');
    }
  }, 1800);

  // Track clicks on external social links (VK, YouTube, Instagram*, Threads*)
  document.querySelectorAll('a[href^="https://"]').forEach((link) => {
    link.addEventListener('click', () => {
      const href = link.href.toLowerCase();
      let label = link.href;
      if (href.includes('vk.ru') || href.includes('vk.com')) label = 'VK';
      else if (href.includes('youtube.com')) label = 'YouTube';
      else if (href.includes('instagram.com')) label = 'Instagram*';
      else if (href.includes('threads.com')) label = 'Threads*';
      trackEvent('Клик по соцсети', label, `soc:${label}`);
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
