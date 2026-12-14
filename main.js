/* ==========================================================================
   ANDY PERSONAL UNIVERSE — Edition 04 Runtime
   Vertical Continuous Magazine · Local 3D Horizontal Project Book Flip
   True-Transparent 2.5D Andy & Twin Tigers · Character-by-Character Flow
   Envelope Glide-Open Choreography · Daily English Pinboard · Stealth CMS
   ========================================================================== */

(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function renderRichText(raw) {
    const lines = String(raw || '').replace(/\r\n/g, '\n').split('\n');
    let html = '', inList = false;
    const inline = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) { if (inList) { html += '</ul>'; inList = false; } continue; }
      if (/^#{1,3}\s+/.test(trimmed)) {
        if (inList) { html += '</ul>'; inList = false; }
        html += `<h4>${inline(trimmed.replace(/^#{1,3}\s+/, ''))}</h4>`;
      } else if (/^[-*•]\s+/.test(trimmed)) {
        if (!inList) { html += '<ul>'; inList = true; }
        html += `<li>${inline(trimmed.replace(/^[-*•]\s+/, ''))}</li>`;
      } else {
        if (inList) { html += '</ul>'; inList = false; }
        html += `<p>${inline(line)}</p>`;
      }
    }
    if (inList) html += '</ul>';
    return html || '<p class="modal__hint">（无正文内容）</p>';
  }

  /* ========================================================================
     0. CUSTOM BLACK-DOT INK CURSOR + REAL-TIME LIQUID FLUID TRAIL
     ======================================================================== */
  (() => {
    if (!window.matchMedia || !matchMedia('(pointer: fine)').matches) return;
    const canvas = $('#fluidCursorCanvas');
    const dot = $('#inkCursor');
    if (!canvas || !dot) return;

    const ctx = canvas.getContext('2d');
    document.documentElement.classList.add('has-ink-cursor');

    let w = window.innerWidth, h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    function resize() {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    let mx = -100, my = -100, dx = -100, dy = -100;
    let visible = false;
    const points = [];
    const MAX_PTS = 22;

    window.addEventListener('mousemove', (e) => {
      mx = e.clientX; my = e.clientY;
      if (!visible) {
        visible = true; dx = mx; dy = my;
        dot.classList.add('is-visible');
      }
      // Detect hover target & dark surface for automatic monochrome inversion
      const el = document.elementFromPoint(mx, my);
      const isInteractive = el && el.closest('a, button, input, textarea, select, label, .envelope, .sticky-note, .proj-tab, [data-zoom]');
      const isDrag = el && el.closest('#heroFigure');
      const isDark = el && (el.closest('.sec--dark, .intro:not(.is-done), .mobile-menu.is-open, .admin-dock, .lightbox.is-open, .sticky-note--3') !== null);

      dot.classList.toggle('is-hover', Boolean(isInteractive && !isDrag));
      dot.classList.toggle('is-drag', Boolean(isDrag));
      dot.classList.toggle('is-light', Boolean(isDark));
    }, { passive: true });

    window.addEventListener('mousedown', () => dot.classList.add('is-down'), { passive: true });
    window.addEventListener('mouseup', () => dot.classList.remove('is-down'), { passive: true });
    document.addEventListener('mouseleave', () => { visible = false; dot.classList.remove('is-visible'); });

    function drawFluid() {
      // Smooth liquid follow for dot
      dx += (mx - dx) * 0.28;
      dy += (my - dy) * 0.28;
      if (visible) {
        dot.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
        points.push({ x: dx, y: dy, life: 1 });
        if (points.length > MAX_PTS) points.shift();
      }

      ctx.clearRect(0, 0, w, h);
      const isLight = dot.classList.contains('is-light');
      const rgb = isLight ? '243,242,236' : '12,12,12';

      // Decay points & draw silky tapering liquid-ink spline ribbon
      for (let i = points.length - 1; i >= 0; i--) {
        points[i].life -= 0.045;
        if (points[i].life <= 0) points.splice(i, 1);
      }

      if (points.length > 2) {
        for (let i = 1; i < points.length; i++) {
          const p0 = points[i - 1];
          const p1 = points[i];
          const progress = i / points.length;
          const speed = Math.hypot(p1.x - p0.x, p1.y - p0.y);
          const width = Math.min(11, Math.max(1.2, progress * 7.5 * (0.55 + Math.min(speed / 24, 0.85))));
          const alpha = progress * p1.life * 0.24;

          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = width;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();
        }
      }
      requestAnimationFrame(drawFluid);
    }
    requestAnimationFrame(drawFluid);
  })();

  /* ========================================================================
     1. OPENING CHOREOGRAPHY + GRADUAL CHARACTER & TIGERS + FLOWING WELCOME
     ======================================================================== */
  const Intro = (() => {
    const html = document.documentElement;
    const introEl = $('#intro');
    const fig = $('#heroFigure');
    const tigerLeft = $('#tigerLeft');
    const tigerRight = $('#tigerRight');
    const welcomeEl = $('#heroWelcome');
    const titleWords = $$('#heroTitle .t-word');
    const scrollWrap = $('#heroScrollWrap');
    const skipBtn = $('#skipBtn');
    const replayBtn = $('#replayIntroBtn');
    let timers = [];
    let currentLine = '欢迎来到我的小世界 ——';
    let welcomeRevealed = false;

    const MOON_SVG = '<span class="flow-char welcome-moon" aria-label="月"><svg viewBox="0 0 24 24"><path d="M16.8 14.9A7.6 7.6 0 0 1 9.1 7.2c0-1.3.32-2.52.9-3.6A8.4 8.4 0 1 0 20.4 14c-1.08.58-2.3.9-3.6.9Z" fill="#ffffff" stroke="#111110" stroke-width="1.6" stroke-linejoin="round"/></svg></span>';

    function clearTimers() { timers.forEach(clearTimeout); timers = []; }
    function wait(ms, fn) { timers.push(setTimeout(fn, ms)); }

    function buildFlowChars(text) {
      const clean = (text || '欢迎来到我的小世界 ——').replace(/andy\s*$/i, '').replace(/\s*——\s*$/, ' ——').trim() || '欢迎来到我的小世界 ——';
      currentLine = clean;
      if (!welcomeEl) return [];
      welcomeEl.setAttribute('aria-label', clean);
      welcomeEl.innerHTML = Array.from(clean)
        .map((ch) => `<span class="flow-char">${ch === ' ' ? '&nbsp;' : esc(ch)}</span>`)
        .join('') + MOON_SVG;
      return $$('.flow-char', welcomeEl);
    }

    function buildTitleLetters() {
      const letters = [];
      titleWords.forEach((wordEl) => {
        const raw = wordEl.dataset.raw || wordEl.textContent.trim();
        wordEl.dataset.raw = raw;
        wordEl.innerHTML = Array.from(raw)
          .map((ch) => `<span class="t-letter">${esc(ch)}</span>`)
          .join('');
        letters.push(...$$('.t-letter', wordEl));
      });
      return letters;
    }

    function showAllTextInstant() {
      $$('.flow-char', welcomeEl).forEach((c) => c.classList.add('is-shown'));
      $$('.t-letter', $('#heroTitle')).forEach((l) => l.classList.add('is-shown'));
      scrollWrap?.classList.add('is-shown');
    }

    function finishNow() {
      clearTimers();
      welcomeRevealed = true;
      introEl.classList.add('is-done');
      fig.classList.remove('is-blurred');
      fig.classList.add('is-clear');
      tigerLeft?.classList.add('is-shown');
      tigerRight?.classList.add('is-shown');
      showAllTextInstant();
      html.classList.remove('intro-playing');
    }

    function play() {
      clearTimers();
      welcomeRevealed = false;
      window.scrollTo({ top: 0, behavior: 'instant' });
      html.classList.add('intro-playing');

      introEl.classList.remove('is-done', 'is-seam', 'is-open');
      fig.classList.remove('is-clear');
      fig.classList.add('is-blurred');
      tigerLeft?.classList.remove('is-shown');
      tigerRight?.classList.remove('is-shown');
      buildFlowChars(currentLine);
      const letters = buildTitleLetters();
      scrollWrap?.classList.remove('is-shown');

      // 1. Pure black silence -> white horizontal hairline expands smoothly (Apple-grade silk pace)
      wait(260, () => introEl.classList.add('is-seam'));

      // 2. Book cover glides open upward & downward slowly (2.25s silk deceleration)
      wait(1550, () => {
        introEl.classList.add('is-open');

        // 3. Transparent 3D character rises effortlessly into view (2.35s pure GPU ease-out)
        wait(680, () => {
          fig.classList.remove('is-blurred');
          fig.classList.add('is-clear');
        });

        // 4. First: Left White Leopard glides in softly
        wait(1900, () => {
          tigerLeft?.classList.add('is-shown');
        });

        // 5. Second: Right Black Leopard glides in softly ~1.1s later
        wait(3000, () => {
          tigerRight?.classList.add('is-shown');
        });

        // 6. Unlock cover -> slowly glide English letters + musical-scale welcome chars
        wait(3350, () => {
          introEl.classList.add('is-done');
          welcomeRevealed = true;
          letters.forEach((l, i) => wait(i * 82, () => l.classList.add('is-shown')));
          const liveChars = $$('.flow-char', welcomeEl);
          liveChars.forEach((ch, idx) => {
            wait(420 + idx * 92, () => ch.classList.add('is-shown'));
          });

          const totalDone = Math.max(letters.length * 82, 420 + liveChars.length * 92) + 520;
          wait(totalDone, () => {
            scrollWrap?.classList.add('is-shown');
            html.classList.remove('intro-playing');
          });
        });
      });
    }

    function setLine(text) {
      const next = (text || '欢迎来到我的小世界 ——').replace(/andy\s*$/i, '').replace(/\s*——\s*$/, ' ——').trim() || '欢迎来到我的小世界 ——';
      if (next === currentLine && welcomeEl && welcomeEl.children.length > 0) return;
      const chars = buildFlowChars(next);
      if (welcomeRevealed || !html.classList.contains('intro-playing')) {
        chars.forEach((c) => c.classList.add('is-shown'));
      }
    }

    skipBtn?.addEventListener('click', finishNow);
    replayBtn?.addEventListener('click', play);
    return { play, finishNow, setLine };
  })();

  /* ========================================================================
     2. INTERACTIVE 3D ROTATABLE CHARACTER + TWIN TIGERS 3D LIQUID PARALLAX
     ======================================================================== */
  (() => {
    const left = $('#tigerLeft');
    const right = $('#tigerRight');
    const heroFig = $('#heroFigure');
    const rotor = $('#heroRotor');
    const heroShadow = $('#heroShadow');
    const sheen = $('#charSheen');
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let tx = 0, ty = 0, cx = 0, cy = 0;
    let curScroll = window.scrollY || 0, smoothScroll = curScroll;
    let darkBlend = 0;

    // 3D rotatable character state (drag to spin with liquid inertia!)
    let dragging = false, lastX = 0, lastY = 0;
    let rotY = 0, rotX = 0, velY = 0, velX = 0;

    if (heroFig && rotor) {
      const startDrag = (x, y) => {
        dragging = true;
        lastX = x; lastY = y;
        velY = 0; velX = 0;
        heroFig.classList.add('has-rotated');
      };
      const moveDrag = (x, y) => {
        if (!dragging) return;
        const ddx = x - lastX;
        const ddy = y - lastY;
        lastX = x; lastY = y;
        velY = ddx * 0.55;
        velX = -ddy * 0.35;
        rotY += velY;
        rotX = Math.max(-28, Math.min(28, rotX + velX));
      };
      const endDrag = () => { dragging = false; };

      heroFig.addEventListener('pointerdown', (e) => {
        heroFig.setPointerCapture?.(e.pointerId);
        startDrag(e.clientX, e.clientY);
      });
      window.addEventListener('pointermove', (e) => {
        tx = (e.clientX / (window.innerWidth || 1) - 0.5) * 2;
        ty = (e.clientY / (window.innerHeight || 1) - 0.5) * 2;
        moveDrag(e.clientX, e.clientY);
      }, { passive: true });
      window.addEventListener('pointerup', endDrag, { passive: true });
      window.addEventListener('pointercancel', endDrag, { passive: true });
    } else {
      window.addEventListener('mousemove', (e) => {
        tx = (e.clientX / (window.innerWidth || 1) - 0.5) * 2;
        ty = (e.clientY / (window.innerHeight || 1) - 0.5) * 2;
      }, { passive: true });
    }

    window.addEventListener('scroll', () => { curScroll = window.scrollY || 0; }, { passive: true });

    // Pre-decode both frames and run an atomic mutually-exclusive 2s blink (1.84s open / 0.16s closed)
    // so open & closed RGBA pixels NEVER composite on top of each other (zero darkening / flicker).
    if (rotor) {
      const openImg = $('.char-frame--open', rotor);
      const closedImg = $('.char-frame--closed', rotor);
      const ready = Promise.all([
        openImg?.decode ? openImg.decode().catch(() => {}) : Promise.resolve(),
        closedImg?.decode ? closedImg.decode().catch(() => {}) : Promise.resolve()
      ]);
      ready.then(() => {
        let blinkTimer = null;
        const scheduleBlink = () => {
          blinkTimer = setTimeout(() => {
            rotor.classList.add('is-blinking');
            blinkTimer = setTimeout(() => {
              rotor.classList.remove('is-blinking');
              scheduleBlink();
            }, 160);
          }, 1840);
        };
        scheduleBlink();
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) {
            clearTimeout(blinkTimer);
            rotor.classList.remove('is-blinking');
          } else {
            clearTimeout(blinkTimer);
            scheduleBlink();
          }
        });
      });
    }

    function tick() {
      cx += (tx - cx) * 0.06;
      cy += (ty - cy) * 0.06;
      smoothScroll += (curScroll - smoothScroll) * 0.14;
      const isDarkNow = document.body.classList.contains('on-dark-sec') ? 1 : 0;
      darkBlend += (isDarkNow - darkBlend) * 0.075;

      const isMobile = (window.innerWidth || 1200) <= 820;
      const scrollWave = Math.sin(smoothScroll * 0.0022) * (isMobile ? 14 : 20);
      // 白底与黑底切换时，两只豹子的垂直站位同步渐变互换，保持画面节奏协调
      const swapShift = isMobile ? (darkBlend * 220) : ((darkBlend - 0.5) * 44);
      const tiltMul = isMobile ? 0 : 1;

      if (left && right) {
        const leftY = (-scrollWave + swapShift + cy * 7 * tiltMul).toFixed(2);
        const rightY = (scrollWave * 0.85 - swapShift + cy * 7 * tiltMul).toFixed(2);
        const leftX = (cx * 9 * tiltMul).toFixed(2);
        const rightX = (-cx * 9 * tiltMul).toFixed(2);
        left.style.transform = `translate3d(${leftX}px, calc(-50% + ${leftY}px), 0)`;
        right.style.transform = `translate3d(${rightX}px, calc(-50% + ${rightY}px), 0)`;
      }

      // Restrained 3D parallax tilt + gentle breathing float for the new 3D character
      if (rotor) {
        if (!dragging) {
          rotY *= 0.9;
          rotX *= 0.9;
          velY *= 0.85;
          velX *= 0.85;
        }
        const finalY = Math.max(-16, Math.min(16, rotY + cx * 8.5));
        const finalX = Math.max(-12, Math.min(12, rotX - cy * 6.5));
        const floatY = Math.sin(performance.now() * 0.0019) * 5;
        rotor.style.transform = `translate3d(0, ${floatY.toFixed(2)}px, 0) rotateY(${finalY.toFixed(2)}deg) rotateX(${finalX.toFixed(2)}deg)`;

        if (heroShadow) {
          const sx = 1 - Math.abs(floatY) * 0.015;
          heroShadow.style.transform = `translateX(${(finalY * 0.55).toFixed(1)}px) scaleX(${sx.toFixed(3)})`;
        }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  })();

  /* ========================================================================
     3. UNIFIED VERTICAL SCROLL-REVEAL + LEFT-TO-RIGHT BOOK-WIPE NAV CLICK
     ======================================================================== */
  (() => {
    const navLinks = $$('.nav__links a');
    const menu = $('#mobileMenu');
    const menuBtn = $('#menuBtn');
    const bookWipe = $('#bookWipe');
    let wiping = false;

    function navigateWithBookWipe(hash) {
      const target = hash && hash.startsWith('#') ? $(hash) : null;
      if (!target || wiping) return;
      wiping = true;
      menu?.classList.remove('is-open');
      menu?.setAttribute('aria-hidden', 'true');
      menuBtn?.setAttribute('aria-expanded', 'false');

      if (!bookWipe) {
        target.scrollIntoView({ behavior: 'smooth' });
        wiping = false;
        return;
      }

      bookWipe.classList.remove('is-sweeping');
      bookWipe.classList.add('is-active');
      void bookWipe.offsetWidth;
      bookWipe.classList.add('is-sweeping');

      // At midpoint of gentle fade veil, land on target section & replay its natural fade-in
      setTimeout(() => {
        const y = target.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: y, behavior: 'instant' });
        const reveals = $$('[data-reveal]', target);
        const lines = $$('[data-line]', target);
        reveals.forEach((el) => el.classList.remove('is-in'));
        lines.forEach((el) => el.classList.remove('is-drawn'));
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            reveals.forEach((el) => el.classList.add('is-in'));
            lines.forEach((el) => el.classList.add('is-drawn'));
          });
        });
      }, 260);

      setTimeout(() => {
        bookWipe.classList.remove('is-active', 'is-sweeping');
        wiping = false;
      }, 640);
    }

    // Intercept top nav & mobile menu clicks for Left-to-Right Book-Page Wipe
    [...navLinks, ...$$('a', menu || document), $('.nav__logo')].filter(Boolean).forEach((a) => {
      a.addEventListener('click', (e) => {
        const href = a.getAttribute('href');
        if (href && href.startsWith('#')) {
          e.preventDefault();
          navigateWithBookWipe(href);
        }
      });
    });

    menuBtn?.addEventListener('click', () => {
      const open = !menu.classList.contains('is-open');
      menu.classList.toggle('is-open', open);
      menu.setAttribute('aria-hidden', String(!open));
      menuBtn.setAttribute('aria-expanded', String(open));
    });

    if ('IntersectionObserver' in window) {
      // Bidirectional reveal: re-triggers smoothly whether scrolling DOWN or UP!
      const revIO = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          e.target.classList.toggle('is-in', e.isIntersecting);
        });
      }, { threshold: 0.08 });
      $$('[data-reveal]').forEach((el) => revIO.observe(el));

      // Bidirectional flowing black snake: observe .sec__head (unclipped!) so it ALWAYS triggers on scroll down OR up!
      const lineIO = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          const snake = $('[data-line]', e.target);
          if (snake) snake.classList.toggle('is-drawn', e.isIntersecting);
        });
      }, { threshold: 0.05 });
      $$('.sec__head').forEach((el) => lineIO.observe(el));

      const secIO = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            const id = e.target.id;
            navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${id}`));
            document.body.classList.toggle('on-dark-sec', e.target.classList.contains('sec--dark'));
          }
        });
      }, { rootMargin: '-40% 0px -48% 0px' });
      $$('section.sec').forEach((s) => secIO.observe(s));
    } else {
      $$('[data-reveal]').forEach((el) => el.classList.add('is-in'));
      $$('[data-line]').forEach((el) => el.classList.add('is-drawn'));
    }
  })();

  /* ========================================================================
     4. MODAL, LIGHTBOX, API & IMAGE COMPRESSION (Preserves Exact Scroll Position!)
     ======================================================================== */
  let lockedScrollY = null;
  function lockPageScroll() {
    if (lockedScrollY === null) lockedScrollY = window.scrollY || 0;
    document.documentElement.classList.add('modal-open');
  }
  function unlockPageScroll() {
    if (!$('.modal.is-open') && !$('#lightbox.is-open')) {
      document.documentElement.classList.remove('modal-open');
      if (lockedScrollY !== null) {
        const y = lockedScrollY;
        lockedScrollY = null;
        if (Math.abs((window.scrollY || 0) - y) > 4) {
          window.scrollTo({ top: y, behavior: 'instant' });
        }
      }
    }
  }
  function openModal(sel) {
    const el = $(sel);
    if (!el) return;
    lockPageScroll();
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
  }
  function closeModal(el) {
    if (!el) return;
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
    unlockPageScroll();
  }
  $$('.modal').forEach((m) => $$('[data-close]', m).forEach((b) => b.addEventListener('click', () => closeModal(m))));

  const Lightbox = (() => {
    const lb = $('#lightbox'), img = $('#lbImg'), cap = $('#lbCap');
    function open(url, caption = '') {
      img.src = url; img.alt = caption || '大图预览'; cap.textContent = caption || '';
      lockPageScroll();
      lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false');
    }
    function close() {
      lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true');
      unlockPageScroll();
    }
    $('#lbClose')?.addEventListener('click', close);
    lb?.addEventListener('click', (e) => { if (e.target === lb) close(); });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') { close(); $$('.modal.is-open').forEach(closeModal); } });
    return { open, close };
  })();

  async function compressImage(file, maxDim = 1400, quality = 0.82) {
    if (!file || !file.type.startsWith('image/')) return file;
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const im = new Image();
      im.onload = () => {
        URL.revokeObjectURL(url);
        let { width, height } = im;
        if (width <= maxDim && height <= maxDim && file.size < 850 * 1024) { resolve(file); return; }
        const ratio = Math.min(maxDim / width, maxDim / height, 1);
        const c = document.createElement('canvas');
        c.width = Math.round(width * ratio); c.height = Math.round(height * ratio);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        c.toBlob((blob) => resolve(blob ? new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' }) : file), 'image/jpeg', quality);
      };
      im.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
      im.src = url;
    });
  }

  async function api(path, opts = {}) {
    const res = await fetch(path, { credentials: 'same-origin', ...opts });
    const ct = res.headers.get('content-type') || '';
    const data = ct.includes('application/json') ? await res.json().catch(() => ({})) : null;
    if (!res.ok) throw new Error((data && data.error) || `请求失败 (${res.status})`);
    return data;
  }

  async function uploadSiteImage(file, scope = 'site') {
    const fd = new FormData();
    fd.append('file', await compressImage(file));
    fd.append('scope', scope);
    return api('/api/media/upload', { method: 'POST', body: fd });
  }

  /* ========================================================================
     5. USER-OWNED DEFAULT CONTENT & APP STATE
     ======================================================================== */
  const DEFAULT_CONTENT = {
    hero: { signature: '欢迎来到我的小世界——andy' },
    about: {
      title: 'Andy',
      intro: '这里留给真实的自我介绍。进入管理者模式后，你可以随时亲手写下想说的话。',
      bio: '',
      photo_url: '',
      photo_caption: 'ANDY · MONOCHROME PORTRAIT',
      tags: ['Black & White', 'Personal Archive', 'Still Becoming'],
      extra: ''
    },
    journey: {
      stages: [
        { id: 'origin', title: 'Origin', zh: '起点', time: '', body: '在管理者模式中记录你的起点故事。', reflection: '', photo_url: '' },
        { id: 'exploration', title: 'Exploration', zh: '探索', time: '', body: '在管理者模式中记录你的求学与探索阶段。', reflection: '', photo_url: '' },
        { id: 'experience', title: 'Experience', zh: '积累', time: '', body: '在管理者模式中记录你的实践与独立积累。', reflection: '', photo_url: '' },
        { id: 'transition', title: 'Transition', zh: '转变', time: '', body: '在管理者模式中记录你的方向转变与思考。', reflection: '', photo_url: '' },
        { id: 'becoming', title: 'Becoming', zh: '正在成为', time: '', body: '在管理者模式中记录当下的状态与未来。', reflection: '', photo_url: '' }
      ]
    },
    contact: { email: 'andy0119bbw@gmail.com', xiaohongshu: '', douyin: '', github: '', wechat_qr_url: '' }
  };

  const DEFAULT_PROJECTS = [
    {
      id: 'builtin-universe',
      title: 'Andy Personal Universe',
      overview: '黑白艺术刊物风格的个人数字空间，包含竖版流动阅读、局部横向书页切换、私人信封日记墙与英语学习便签墙。',
      timeframe: '2026 — 进行中',
      status: 'In Progress',
      link_url: 'https://andy-personal-universe.andy-universe.workers.dev',
      cover_url: ''
    }
  ];

  const state = {
    isAdmin: false,
    content: structuredClone(DEFAULT_CONTENT),
    projects: [],
    activeProjIdx: 0,
    journals: [],
    journalDrafts: false,
    letterImages: [],
    englishNotes: [],
    englishDrafts: false,
    activeEngIdx: 0,
    engImageKey: '',
    engImageUrl: '',
    worldCat: 'All',
    worldItems: [],
    collections: []
  };

  /* ========================================================================
     6. STEALTH ADMIN AUTH (#admin / Shift+A / 3x Footer Tap)
     ======================================================================== */
  function syncAdminUI() {
    const show = state.isAdmin;
    $('#adminDock').hidden = !show;
    $('#editHeroBtn').hidden = !show;
    $('#editAboutBtn').hidden = !show;
    $('#editJourneyBtn').hidden = !show;
    $('#newProjectBtn').hidden = !show;
    $('#thinkingDesk').hidden = !show;
    $('#thinkingAdminOps').hidden = !show;
    $('#addWorldBtn').hidden = !show;
    $('#editContactBtn').hidden = !show;
    $('#englishDesk').hidden = !show;
    $('#engDraftToggle').hidden = !show;
    renderAll();
  }

  function openLoginModal() {
    $('#authHeading').textContent = '管理者验证';
    $('#loginForm').hidden = false; $('#passForm').hidden = true;
    $('#loginErr').textContent = ''; $('#loginForm').reset();
    openModal('#authModal');
  }
  function openPassModal() {
    $('#authHeading').textContent = '修改管理密码';
    $('#loginForm').hidden = true; $('#passForm').hidden = false;
    $('#passErr').textContent = ''; $('#passForm').reset();
    openModal('#authModal');
  }

  function checkAdminHash() {
    if (location.hash === '#admin') {
      history.replaceState(null, '', location.pathname);
      if (!state.isAdmin) openLoginModal();
    }
  }
  window.addEventListener('hashchange', checkAdminHash);
  window.addEventListener('keydown', (e) => {
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.shiftKey && (e.key === 'A' || e.key === 'a') && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      if (!state.isAdmin) openLoginModal();
    }
  });
  let tapCount = 0, tapTimer = null;
  $('#secretAdminTap')?.addEventListener('click', () => {
    tapCount++; clearTimeout(tapTimer);
    tapTimer = setTimeout(() => { tapCount = 0; }, 1500);
    if (tapCount >= 3) { tapCount = 0; if (!state.isAdmin) openLoginModal(); }
  });

  $('#loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = $('#loginErr'); errEl.textContent = '';
    try {
      await api('/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: new FormData(e.target).get('password') })
      });
      state.isAdmin = true;
      closeModal($('#authModal'));
      await reloadAllData();
      syncAdminUI();
    } catch (err) { errEl.textContent = err.message; }
  });
  $('#passForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = $('#passErr'); errEl.textContent = '';
    const fd = new FormData(e.target);
    try {
      await api('/api/auth/password', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: fd.get('currentPassword'), newPassword: fd.get('newPassword') })
      });
      closeModal($('#authModal')); alert('管理密码已更新。');
    } catch (err) { errEl.textContent = err.message; }
  });
  $('#dockExportBtn')?.addEventListener('click', () => { window.location.href = '/api/export'; });
  $('#dockPassBtn')?.addEventListener('click', openPassModal);
  $('#dockLogoutBtn')?.addEventListener('click', async () => {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    state.isAdmin = false; state.journalDrafts = false; state.englishDrafts = false;
    await reloadAllData(); syncAdminUI();
  });

  /* ========================================================================
     7. RENDERERS: HERO, ABOUT, JOURNEY, LOCAL HORIZONTAL BOOK PROJECTS
     ======================================================================== */
  function renderHero() {
    Intro.setLine(state.content.hero?.signature || DEFAULT_CONTENT.hero.signature);
  }

  function renderAbout() {
    const box = $('#aboutContent');
    if (!box) return;
    const a = { ...DEFAULT_CONTENT.about, ...(state.content.about || {}) };
    const tags = Array.isArray(a.tags) ? a.tags.filter(Boolean) : [];
    box.innerHTML = `
      <aside class="about-portrait">
        <div class="about-portrait__frame">
          ${a.photo_url
            ? `<img class="about-portrait__img" src="${esc(a.photo_url)}" alt="${esc(a.title)}" />`
            : `<img class="about-portrait__char" src="assets/andy-about.png" alt="Andy 形象" draggable="false" />`}
        </div>
        <p class="about-portrait__cap">${esc(a.photo_caption || 'ANDY')}</p>
      </aside>
      <div class="about-text">
        <h3>${esc(a.title || 'Andy')}</h3>
        ${a.intro ? `<p>${esc(a.intro)}</p>` : ''}
        ${a.bio ? `<p>${esc(a.bio)}</p>` : ''}
        ${a.extra ? `<p>${esc(a.extra)}</p>` : ''}
        ${tags.length ? `<div class="about-tags">${tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
      </div>
    `;
  }

  function renderJourney() {
    const list = $('#journeyTimeline');
    if (!list) return;
    const stages = (state.content.journey && Array.isArray(state.content.journey.stages) && state.content.journey.stages.length)
      ? state.content.journey.stages
      : DEFAULT_CONTENT.journey.stages;
    list.innerHTML = stages.map((st, idx) => `
      <li class="j-stage" data-stage-idx="${idx}">
        <button class="j-stage__trigger" type="button" aria-expanded="false">
          <div class="j-stage__lead">
            <span class="j-stage__num" aria-hidden="true">${String(idx + 1).padStart(2, '0')}</span>
            <div class="j-stage__head">
              ${st.time ? `<span class="j-stage__time">${esc(st.time)}</span>` : ''}
              <h3 class="j-stage__title">${esc(st.title)}</h3>
              ${st.zh ? `<span class="j-stage__zh">${esc(st.zh)}</span>` : ''}
              ${st.subtitle ? `<p class="j-stage__sub">${esc(st.subtitle)}</p>` : ''}
            </div>
          </div>
          <span class="j-stage__plus" aria-hidden="true">+</span>
        </button>
        <div class="j-stage__panel">
          <div class="j-stage__inner">
            <div class="j-stage__split">
              <p class="j-stage__body">${esc(st.body || '')}</p>
              ${st.reflection
                ? `<blockquote class="j-stage__refl">${esc(st.reflection)}</blockquote>`
                : `<blockquote class="j-stage__refl j-stage__refl--empty">REFLECTION · 感悟留白</blockquote>`}
            </div>
            <div class="j-stage__media">
              ${st.photo_url
                ? `<img src="${esc(st.photo_url)}" alt="${esc(st.title)}" data-zoom="${esc(st.photo_url)}" data-cap="${esc(st.title)}" loading="lazy" />`
                : `<div class="j-stage__slot">${esc(st.title.toUpperCase())} · 影像留白位</div>`}
            </div>
          </div>
        </div>
      </li>
    `).join('');

    $$('.j-stage__trigger', list).forEach((btn) => {
      btn.addEventListener('click', () => {
        const li = btn.closest('.j-stage');
        const open = !li.classList.contains('is-open');
        li.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', String(open));
      });
    });
    $$('[data-zoom]', list).forEach((im) => im.addEventListener('click', () => Lightbox.open(im.dataset.zoom, im.dataset.cap)));
  }

  /* Local Horizontal 3D Book-Page Flip for Projects */
  function renderProjects(flipDir = '') {
    const tabsEl = $('#projTabs');
    const cardEl = $('#projBookCard');
    const idxEl = $('#projBookIndex');
    if (!tabsEl || !cardEl) return;

    const list = state.projects.length ? state.projects : DEFAULT_PROJECTS;
    if (state.activeProjIdx >= list.length) state.activeProjIdx = 0;
    const p = list[state.activeProjIdx];

    tabsEl.innerHTML = list.map((item, i) => `
      <button type="button" class="proj-tab${i === state.activeProjIdx ? ' is-active' : ''}" data-pidx="${i}">
        ${esc(item.title)}
      </button>
    `).join('');

    $$('.proj-tab', tabsEl).forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = Number(btn.dataset.pidx);
        if (next === state.activeProjIdx) return;
        const dir = next > state.activeProjIdx ? 'next' : 'prev';
        state.activeProjIdx = next;
        renderProjects(dir);
      });
    });

    cardEl.classList.remove('flip-next', 'flip-prev');
    if (flipDir) {
      void cardEl.offsetWidth;
      cardEl.classList.add(flipDir === 'next' ? 'flip-next' : 'flip-prev');
    }

    const isBuiltin = String(p.id).startsWith('builtin-');
    cardEl.innerHTML = `
      <div class="proj-book-cover${p.cover_url ? ' is-zoomable' : ''}"${p.cover_url ? ` data-zoom="${esc(p.cover_url)}" data-cap="${esc(p.title)}" title="点击放大查看图片"` : ''}>
        ${p.cover_url ? `<img src="${esc(p.cover_url)}" alt="${esc(p.title)}" />` : ''}
        <span class="proj-book-status">${esc(p.status || 'In Progress')}</span>
        <span class="proj-book-num">${String(state.activeProjIdx + 1).padStart(2, '0')}</span>
      </div>
      <div class="proj-book-info">
        <span class="kicker">${esc(p.timeframe || '进行中')}</span>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.overview || p.subtitle || '暂无详细介绍，可在管理者模式中补充。')}</p>
        <div class="proj-book-actions">
          ${p.link_url ? `<a class="btn-ink" href="${esc(p.link_url)}" target="_blank" rel="noopener">访问项目 ↗</a>` : ''}
          ${state.isAdmin && !isBuiltin ? `
            <button class="glass-btn" id="projEditCurBtn" type="button">编辑</button>
            <button class="glass-btn" id="projDelCurBtn" type="button">删除</button>
          ` : ''}
        </div>
      </div>
    `;

    $$('[data-zoom]', cardEl).forEach((el) => el.addEventListener('click', () => Lightbox.open(el.dataset.zoom, el.dataset.cap)));

    if (idxEl) idxEl.textContent = `${String(state.activeProjIdx + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
    $('#projPrevBtn').disabled = list.length <= 1;
    $('#projNextBtn').disabled = list.length <= 1;

    $('#projEditCurBtn')?.addEventListener('click', () => openProjectCMS(p));
    $('#projDelCurBtn')?.addEventListener('click', async () => {
      if (!confirm('确定删除这个项目吗？')) return;
      await api(`/api/projects/${encodeURIComponent(p.id)}`, { method: 'DELETE' });
      await loadProjects();
    });
  }

  $('#projPrevBtn')?.addEventListener('click', () => {
    const list = state.projects.length ? state.projects : DEFAULT_PROJECTS;
    if (list.length <= 1) return;
    state.activeProjIdx = (state.activeProjIdx - 1 + list.length) % list.length;
    renderProjects('prev');
  });
  $('#projNextBtn')?.addEventListener('click', () => {
    const list = state.projects.length ? state.projects : DEFAULT_PROJECTS;
    if (list.length <= 1) return;
    state.activeProjIdx = (state.activeProjIdx + 1) % list.length;
    renderProjects('next');
  });

  /* ---------- MY WORLD UNIFIED PRIVATE COLLECTION GIFT BOXES ---------- */
  function renderWorld() {
    const shelf = $('#giftShelf');
    if (!shelf) return;
    if (!state.worldItems.length) {
      shelf.innerHTML = `<p class="quiet-empty" style="width:100%">${state.isAdmin ? '当前分类暂无收藏礼盒，点击右上角「+ 添加收藏礼盒」放入你的珍藏。' : '生活影像与私人收藏礼盒静候开启。'}</p>`;
      return;
    }
    shelf.innerHTML = state.worldItems.map((w, idx) => {
      const isDark = idx % 2 === 1;
      const tagText = `${w.category || 'COLLECTION'}${w.taken_date ? ` · ${w.taken_date}` : ''}`;
      const displayName = w.title || w.caption || w.category || '私人收藏';
      return `
        <article class="gift-box${isDark ? ' gift-box--dark' : ''}" data-world-id="${esc(w.id)}" data-box-dark="${isDark ? '1' : '0'}" tabindex="0" role="button" aria-label="打开收藏礼盒 ${esc(displayName)}">
          <div class="gift-box__lid"><span class="gift-box__ribbon-h"></span><span class="gift-box__seal"><svg class="seal-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M16.8 14.9A7.6 7.6 0 0 1 9.1 7.2c0-1.3.32-2.52.9-3.6A8.4 8.4 0 1 0 20.4 14c-1.08.58-2.3.9-3.6.9Z" fill="#ffffff" stroke="#0a0a0a" stroke-width="1.65" stroke-linejoin="round"/></svg></span></div>
          <div class="gift-box__body">
            <span class="gift-box__ribbon-v"></span>
            <span class="gift-box__tag">${esc(tagText)}</span>
            <strong class="gift-box__name">${esc(displayName)}</strong>
          </div>
        </article>
      `;
    }).join('');

    $$('.gift-box', shelf).forEach((el) => {
      let sx = 0, sy = 0, moved = false;
      el.addEventListener('pointerdown', (ev) => { sx = ev.clientX; sy = ev.clientY; moved = false; }, { passive: true });
      el.addEventListener('pointermove', (ev) => { if (Math.abs(ev.clientX - sx) > 10 || Math.abs(ev.clientY - sy) > 10) moved = true; }, { passive: true });
      const trigger = () => {
        if (moved) { moved = false; return; }
        const item = state.worldItems.find((x) => x.id === el.dataset.worldId);
        if (item) playGiftUnbox(item, el.dataset.boxDark === '1');
      };
      el.addEventListener('click', trigger);
      el.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); trigger(); } });
    });
  }

  function playGiftUnbox(item, isDark = false) {
    const ov = $('#giftStageOverlay');
    const box = $('#giftStageBox');
    if (!ov || !box) { openGiftDetail(item); return; }
    box.classList.toggle('gift-box--dark', isDark);
    $('#giftStageTag').textContent = `${item.category || 'COLLECTION'}${item.taken_date ? ` · ${item.taken_date}` : ''}`;
    $('#giftStageName').textContent = item.title || item.caption || item.category || '私人收藏';
    box.classList.remove('is-centered', 'is-unboxed');
    lockPageScroll();
    ov.classList.add('is-active');
    requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('is-centered')));
    setTimeout(() => box.classList.add('is-unboxed'), 380);
    setTimeout(() => {
      ov.classList.remove('is-active');
      box.classList.remove('is-centered', 'is-unboxed');
      openGiftDetail(item);
    }, 920);
  }

  function openGiftDetail(item) {
    $('#gmTag').textContent = `${item.category || 'COLLECTION'}${item.taken_date ? ` · ${item.taken_date}` : ''}`;
    $('#gmName').textContent = item.title || item.caption || item.category || '私人收藏';
    $('#gmEditBtn').hidden = !state.isAdmin;
    $('#gmDelBtn').hidden = !state.isAdmin;
    $('#gmEditBtn').onclick = () => { closeModal($('#giftModal')); openWorldCMS(item); };
    $('#gmDelBtn').onclick = async () => {
      if (!confirm('确定删除这件收藏礼盒吗？')) return;
      await api(`/api/world/${encodeURIComponent(item.id)}`, { method: 'DELETE' });
      closeModal($('#giftModal'));
      await loadWorld();
    };
    const text = item.note || item.caption || '暂无收藏说明。';
    const galleryImgs = (Array.isArray(item.images) && item.images.length)
      ? item.images.map((im) => im.url).filter(Boolean)
      : (item.url ? [item.url] : []);
    const galleryHtml = galleryImgs.length
      ? `<div class="gift-gallery${galleryImgs.length > 1 ? ' gift-gallery--multi' : ''}">${galleryImgs.map((u, i) => `<img src="${esc(u)}" alt="${esc(item.title || item.category)} ${i + 1}" data-zoom="${esc(u)}" loading="lazy" />`).join('')}</div>`
      : '';
    $('#gmBody').innerHTML = `
      ${galleryHtml}
      <div class="rich-text">${renderRichText(text)}</div>
    `;
    $$('[data-zoom]', $('#gmBody')).forEach((im) => im.addEventListener('click', () => Lightbox.open(im.dataset.zoom, item.title || item.category)));
    openModal('#giftModal');
  }

  $('#giftPrevBtn')?.addEventListener('click', () => $('#giftShelf')?.scrollBy({ left: -260, behavior: 'smooth' }));
  $('#giftNextBtn')?.addEventListener('click', () => $('#giftShelf')?.scrollBy({ left: 260, behavior: 'smooth' }));
  $('#envPrevBtn')?.addEventListener('click', () => $('#envelopeWall')?.scrollBy({ left: -240, behavior: 'smooth' }));
  $('#envNextBtn')?.addEventListener('click', () => $('#envelopeWall')?.scrollBy({ left: 240, behavior: 'smooth' }));

  function renderContact() {
    const box = $('#contactContent');
    if (!box) return;
    const c = { ...DEFAULT_CONTENT.contact, ...(state.content.contact || {}) };
    const linkOrMuted = (val) => val
      ? (/^https?:\/\//i.test(val) ? `<a class="contact-row__val" href="${esc(val)}" target="_blank" rel="noopener">${esc(val)} ↗</a>` : `<span class="contact-row__val">${esc(val)}</span>`)
      : `<span class="contact-row__val--muted">暂未公开</span>`;
    box.innerHTML = `
      <div class="contact-row"><span class="contact-row__lbl">Email</span><a class="contact-row__val" href="mailto:${esc(c.email)}">${esc(c.email)}</a></div>
      <div class="contact-row"><span class="contact-row__lbl">Xiaohongshu / 小红书</span>${linkOrMuted(c.xiaohongshu)}</div>
      <div class="contact-row"><span class="contact-row__lbl">Douyin / 抖音</span>${linkOrMuted(c.douyin)}</div>
      <div class="contact-row"><span class="contact-row__lbl">GitHub</span>${linkOrMuted(c.github)}</div>
      <div class="contact-row"><span class="contact-row__lbl">WeChat / 微信</span><button class="glass-btn" id="openWechatBtn" type="button">查看微信二维码</button></div>
    `;
    $('#openWechatBtn')?.addEventListener('click', () => {
      $('#wechatBody').innerHTML = c.wechat_qr_url
        ? `<div class="qr-box"><img src="${esc(c.wechat_qr_url)}" alt="微信二维码" /></div>`
        : `<div class="qr-box">尚未上传真实微信二维码，可在管理者模式「编辑联系方式」中上传。</div>`;
      openModal('#wechatModal');
    });
  }

  /* ========================================================================
     8. THINKING — ENVELOPE WALL + 2-STAGE GLIDE & AUTO-OPEN ANIMATION
     ======================================================================== */
  const TILTS = [-2.2, 1.4, -1.1, 2.0, -0.7, 1.6, -1.8, 0.9];

  function playEnvelopeGlideAndOpen(entry) {
    const ov = $('#envStageOverlay');
    const card = $('#envStageCard');
    const dEl = $('#envStageDate');
    const tEl = $('#envStageTitle');
    if (!ov || !card) { openLetterReader(entry); return; }

    dEl.textContent = entry.entry_date || '';
    tEl.textContent = entry.title || (entry.body || '').replace(/\s+/g, ' ').slice(0, 18) || '致今天的一封信';
    card.classList.remove('is-glided', 'is-opened');
    ov.classList.add('is-active');

    // Stage 1: Envelope smoothly glides into center
    requestAnimationFrame(() => {
      requestAnimationFrame(() => card.classList.add('is-glided'));
    });
    // Stage 2: Flap automatically flips open & letter sheet rises
    setTimeout(() => card.classList.add('is-opened'), 420);
    // Stage 3: Transition seamlessly into full letter reader modal
    setTimeout(() => {
      ov.classList.remove('is-active');
      card.classList.remove('is-glided', 'is-opened');
      openLetterReader(entry);
    }, 1020);
  }

  function renderEnvelopeWall() {
    const wall = $('#envelopeWall');
    const lbl = $('#envelopeCountLabel');
    if (!wall) return;
    if (lbl) lbl.textContent = state.journalDrafts ? `DRAFTS · ${state.journals.length} 封草稿` : `ENVELOPE COLLECTION · ${state.journals.length} 封信件`;
    if (!state.journals.length) {
      wall.innerHTML = `<p class="quiet-empty">${state.isAdmin ? '信封墙还是空的。在上方写下几句话并点击「封存为信封」，它会立刻变成你的第一封纸质信件。' : '这里是 Andy 的私人信件墙，未公开的日记受隐私权限保护。'}</p>`;
      return;
    }
    wall.innerHTML = state.journals.map((e, i) => {
      const tilt = TILTS[i % TILTS.length];
      const yoff = (i % 3) * 6;
      const shortTitle = e.title || (e.body || '').replace(/\s+/g, ' ').slice(0, 18) || '致今天的一封信';
      return `
        <article class="envelope" style="--tilt:${tilt}deg;--yoff:${yoff}px;z-index:${i + 1}" data-env-id="${esc(e.id)}" tabindex="0" role="button">
          <div class="env__flap"></div>
          <span class="env__seal"><svg class="seal-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M16.8 14.9A7.6 7.6 0 0 1 9.1 7.2c0-1.3.32-2.52.9-3.6A8.4 8.4 0 1 0 20.4 14c-1.08.58-2.3.9-3.6.9Z" fill="#ffffff" stroke="#0a0a0a" stroke-width="1.65" stroke-linejoin="round"/></svg></span>
          <div class="env__meta">
            <span class="env__date"><span>${esc(e.entry_date)}</span><span>${e.is_draft ? '草稿' : (e.is_public ? '公开' : '私密')}</span></span>
            <span class="env__title">${esc(shortTitle)}</span>
          </div>
        </article>
      `;
    }).join('');
    $$('.envelope', wall).forEach((el) => {
      let sx = 0, sy = 0, moved = false;
      el.addEventListener('pointerdown', (ev) => { sx = ev.clientX; sy = ev.clientY; moved = false; }, { passive: true });
      el.addEventListener('pointermove', (ev) => { if (Math.abs(ev.clientX - sx) > 10 || Math.abs(ev.clientY - sy) > 10) moved = true; }, { passive: true });
      const trigger = () => {
        if (moved) { moved = false; return; }
        const entry = state.journals.find((x) => x.id === el.dataset.envId);
        if (entry) playEnvelopeGlideAndOpen(entry);
      };
      el.addEventListener('click', trigger);
      el.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); trigger(); } });
    });
  }

  function openLetterReader(entry) {
    $('#lmDate').textContent = `${entry.entry_date} · ${entry.is_draft ? '草稿' : (entry.is_public ? '公开信件' : '私密信件')}`;
    $('#lmTitle').textContent = entry.title || '无题信件';
    $('#lmEditBtn').hidden = !state.isAdmin;
    $('#lmDelBtn').hidden = !state.isAdmin;
    $('#lmEditBtn').onclick = () => {
      closeModal($('#letterModal'));
      populateLetterForm(entry);
      $('#thinkingDesk').scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    $('#lmDelBtn').onclick = async () => {
      if (!confirm('确定永久删除这封信件吗？')) return;
      await api(`/api/journals/${encodeURIComponent(entry.id)}`, { method: 'DELETE' });
      closeModal($('#letterModal')); await loadJournals();
    };
    const photosHtml = (entry.images && entry.images.length)
      ? `<div class="letter-photos">${entry.images.map((im) => `<img src="${esc(im.url)}" alt="信件附图" data-zoom="${esc(im.url)}" loading="lazy" />`).join('')}</div>`
      : '';
    $('#lmBody').innerHTML = `<div class="rich-text">${renderRichText(entry.body)}</div>${photosHtml}`;
    $$('[data-zoom]', $('#lmBody')).forEach((im) => im.addEventListener('click', () => Lightbox.open(im.dataset.zoom, entry.entry_date)));
    openModal('#letterModal');
  }

  function renderLetterThumbs() {
    const box = $('#letterThumbs');
    if (!box) return;
    box.innerHTML = state.letterImages.map((im, i) => `
      <div class="desk-thumb"><img src="${esc(im.url)}" alt="附图" /><button type="button" data-rm-limg="${i}">×</button></div>
    `).join('');
    $$('[data-rm-limg]', box).forEach((b) => b.addEventListener('click', () => { state.letterImages.splice(Number(b.dataset.rmLimg), 1); renderLetterThumbs(); }));
  }

  function populateLetterForm(entry = null) {
    const f = $('#letterForm'); if (!f) return;
    const today = new Date().toISOString().slice(0, 10);
    f.id.value = entry ? entry.id : '';
    f.entry_date.value = entry ? (entry.entry_date || today) : today;
    f.title.value = entry ? (entry.title || '') : '';
    f.body.value = entry ? (entry.body || '') : '';
    f.is_public.checked = entry ? Boolean(entry.is_public) : false;
    f.is_draft.checked = entry ? Boolean(entry.is_draft) : false;
    state.letterImages = entry ? (entry.images || []).map((x) => ({ ...x })) : [];
    renderLetterThumbs();
    $('#letterCancelBtn').hidden = !entry;
    $('#letterSaveBtn').textContent = entry ? '保存信件修改' : '封存为信封';
  }

  $('#letterCancelBtn')?.addEventListener('click', () => populateLetterForm(null));
  $('#thinkingDraftToggle')?.addEventListener('click', (e) => { state.journalDrafts = !state.journalDrafts; e.currentTarget.dataset.active = state.journalDrafts ? '1' : '0'; loadJournals(); });
  $('#letterImgInput')?.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []); if (!files.length) return;
    const f = $('#letterForm');
    $('#letterStatus').textContent = `正在上传 ${files.length} 张图片...`;
    for (const raw of files) {
      try {
        const fd = new FormData();
        fd.append('file', await compressImage(raw));
        fd.append('scope', 'journal');
        fd.append('journal_id', f.id.value || 'pending');
        fd.append('entry_date', f.entry_date.value || new Date().toISOString().slice(0, 10));
        state.letterImages.push(await api('/api/media/upload', { method: 'POST', body: fd }));
        renderLetterThumbs();
      } catch (err) { alert(err.message); }
    }
    $('#letterStatus').textContent = '图片已附入信件，保存后永久留存'; e.target.value = '';
  });
  $('#letterForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target; const btn = $('#letterSaveBtn'); btn.disabled = true;
    try {
      const payload = {
        entry_date: f.entry_date.value || new Date().toISOString().slice(0, 10),
        title: f.title.value, body: f.body.value,
        is_public: f.is_public.checked, is_draft: f.is_draft.checked,
        images: state.letterImages.map((im, idx) => ({ id: im.id, caption: '', sort_order: idx }))
      };
      if (f.id.value) await api(`/api/journals/${encodeURIComponent(f.id.value)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      else await api('/api/journals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      populateLetterForm(null); await loadJournals();
    } catch (err) { alert(err.message); } finally { btn.disabled = false; }
  });

  /* ========================================================================
     9. DAILY ENGLISH — STUDIO STICKY NOTE PINBOARD + PREV/NEXT + TEAR-OFF
     ======================================================================== */
  function renderEngImgPreview() {
    const box = $('#engImgPreview');
    if (!box) return;
    box.innerHTML = state.engImageUrl
      ? `<div class="desk-thumb"><img src="${esc(state.engImageUrl)}" alt="附图" /><button type="button" id="rmEngImgBtn">×</button></div>`
      : '';
    $('#rmEngImgBtn')?.addEventListener('click', () => { state.engImageKey = ''; state.engImageUrl = ''; renderEngImgPreview(); });
  }

  function playNoteTearAndOpen(note, idx) {
    state.activeEngIdx = idx;
    const ov = $('#noteTearOverlay');
    const card = $('#noteTearCard');
    if (!ov || !card) { openNoteReader(note, idx); return; }
    const styleIdx = Number(note.paper_style || 0) % 4;
    card.className = `note-tear-card sticky-note--${styleIdx}`;
    $('#noteTearDate').textContent = note.note_date || '';
    $('#noteTearTitle').textContent = note.title || 'Daily English Note';
    $('#noteTearExcerpt').textContent = (note.content || '').replace(/[#*]/g, '').trim().slice(0, 140);
    lockPageScroll();
    ov.classList.add('is-active');
    requestAnimationFrame(() => requestAnimationFrame(() => card.classList.add('is-peeling')));
    setTimeout(() => card.classList.add('is-zooming'), 340);
    setTimeout(() => {
      ov.classList.remove('is-active');
      card.classList.remove('is-peeling', 'is-zooming');
      openNoteReader(note, idx);
    }, 780);
  }

  function renderEnglishWall() {
    const wall = $('#englishWall'); const lbl = $('#noteCountLabel'); const idxEl = $('#engPageIdx');
    if (!wall) return;
    const total = state.englishNotes.length;
    if (state.activeEngIdx >= total) state.activeEngIdx = Math.max(0, total - 1);
    if (lbl) lbl.textContent = state.englishDrafts ? `DRAFTS · ${total} 张草稿便签` : `STUDY PINBOARD · ${total} 张英语便签`;
    if (idxEl) idxEl.textContent = total ? `${String(state.activeEngIdx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}` : '00 / 00';
    if ($('#engPrevBtn')) $('#engPrevBtn').disabled = total <= 1;
    if ($('#engNextBtn')) $('#engNextBtn').disabled = total <= 1;

    if (!total) {
      wall.innerHTML = `<p class="quiet-empty">${state.isAdmin ? '便签墙还是空的。在上方粘贴今天的英文短文与学习笔记，保存后会自动贴到这面墙上。' : '这里是 Andy 的每日英语学习便签墙。'}</p>`;
      return;
    }
    wall.innerHTML = state.englishNotes.map((n, i) => {
      const tilt = TILTS[(i + 2) % TILTS.length];
      const tapeRot = (i % 2 === 0 ? -3 : 3) + 'deg';
      const styleIdx = Number(n.paper_style || 0) % 4;
      const title = n.title || (n.content || '').split('\n').find((x) => x.trim())?.slice(0, 32) || 'Daily English Note';
      const excerpt = (n.content || '').replace(/[#*]/g, '').trim();
      return `
        <article class="sticky-note sticky-note--${styleIdx}${i === state.activeEngIdx ? ' is-focused' : ''}" style="--tilt:${tilt}deg;--tape-rot:${tapeRot}" data-note-idx="${i}" data-note-id="${esc(n.id)}" tabindex="0" role="button">
          <div>
            <span class="note__date">${esc(n.note_date)} ${n.is_draft ? '· 草稿' : (n.is_public ? '' : '· 私密')}</span>
            <h4 class="note__title">${esc(title)}</h4>
          </div>
          <p class="note__excerpt">${esc(excerpt)}</p>
        </article>
      `;
    }).join('');
    $$('.sticky-note', wall).forEach((el) => {
      const idx = Number(el.dataset.noteIdx);
      const openIt = () => { const note = state.englishNotes[idx]; if (note) playNoteTearAndOpen(note, idx); };
      el.addEventListener('click', openIt);
      el.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openIt(); } });
    });
  }

  function stepEnglishNote(delta, openReader = false) {
    const total = state.englishNotes.length;
    if (total <= 1) return;
    state.activeEngIdx = (state.activeEngIdx + delta + total) % total;
    renderEnglishWall();
    if (openReader) {
      openNoteReader(state.englishNotes[state.activeEngIdx], state.activeEngIdx);
    } else {
      const el = $(`.sticky-note[data-note-idx="${state.activeEngIdx}"]`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }
  $('#engPrevBtn')?.addEventListener('click', () => stepEnglishNote(-1, false));
  $('#engNextBtn')?.addEventListener('click', () => stepEnglishNote(1, false));
  $('#nmPrevBtn')?.addEventListener('click', () => stepEnglishNote(-1, true));
  $('#nmNextBtn')?.addEventListener('click', () => stepEnglishNote(1, true));

  function openNoteReader(note, idx = state.activeEngIdx) {
    state.activeEngIdx = idx;
    $('#nmDate').textContent = `${note.note_date} · DAILY ENGLISH (${idx + 1}/${state.englishNotes.length})`;
    $('#nmTitle').textContent = note.title || '英语学习便签';
    $('#nmEditBtn').hidden = !state.isAdmin; $('#nmDelBtn').hidden = !state.isAdmin;
    $('#nmPrevBtn').hidden = state.englishNotes.length <= 1;
    $('#nmNextBtn').hidden = state.englishNotes.length <= 1;
    $('#nmEditBtn').onclick = () => { closeModal($('#noteModal')); populateEnglishForm(note); $('#englishDesk').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
    $('#nmDelBtn').onclick = async () => { if (!confirm('确定删除这张英语便签吗？')) return; await api(`/api/english/${encodeURIComponent(note.id)}`, { method: 'DELETE' }); closeModal($('#noteModal')); await loadEnglish(); };
    const imgHtml = note.image_url ? `<img src="${esc(note.image_url)}" alt="便签附图" style="width:100%;max-height:360px;object-fit:contain;border:1px solid var(--rule);margin-bottom:12px;cursor:zoom-in" data-zoom="${esc(note.image_url)}" />` : '';
    $('#nmBody').innerHTML = `${imgHtml}<div class="rich-text">${renderRichText(note.content)}</div>`;
    $$('[data-zoom]', $('#nmBody')).forEach((im) => im.addEventListener('click', () => Lightbox.open(im.dataset.zoom, note.title || note.note_date)));
    openModal('#noteModal');
  }

  function populateEnglishForm(note = null) {
    const f = $('#englishForm'); if (!f) return;
    const today = new Date().toISOString().slice(0, 10);
    f.id.value = note ? note.id : '';
    f.note_date.value = note ? (note.note_date || today) : today;
    f.title.value = note ? (note.title || '') : '';
    f.content.value = note ? (note.content || '') : '';
    if (f.sort_order) f.sort_order.value = note ? String(note.sort_order ?? 0) : '0';
    f.paper_style.value = note ? String(note.paper_style ?? 0) : String(Math.floor(Math.random() * 4));
    f.is_public.checked = note ? Boolean(note.is_public) : false;
    f.is_draft.checked = note ? Boolean(note.is_draft) : false;
    state.engImageKey = note ? (note.image_key || '') : '';
    state.engImageUrl = note ? (note.image_url || '') : '';
    renderEngImgPreview();
    $('#englishCancelBtn').hidden = !note;
    $('#englishSaveBtn').textContent = note ? '保存便签修改' : '贴到便签墙';
  }

  $('#engImgInput')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    $('#englishStatus').textContent = '正在上传图片...';
    try {
      const up = await uploadSiteImage(file, 'site');
      state.engImageKey = up.storage_key;
      state.engImageUrl = up.url;
      renderEngImgPreview();
      $('#englishStatus').textContent = '图片已附入便签，保存生效';
    } catch (err) { alert(err.message); }
    e.target.value = '';
  });

  function syncEngDateLabel() {
    const lbl = $('#engDateLabel');
    const inp = $('#engDateFilter');
    if (!lbl) return;
    const latest = state.englishNotes[0]?.note_date || new Date().toISOString().slice(0, 10);
    lbl.textContent = (inp && inp.value) ? inp.value : latest;
  }

  $('#englishCancelBtn')?.addEventListener('click', () => populateEnglishForm(null));
  $('#engDateBtn')?.addEventListener('click', () => {
    const inp = $('#engDateFilter');
    if (!inp) return;
    if (typeof inp.showPicker === 'function') {
      try { inp.showPicker(); return; } catch {}
    }
    inp.style.pointerEvents = 'auto';
    inp.focus();
    inp.click();
    setTimeout(() => { inp.style.pointerEvents = 'none'; }, 300);
  });
  $('#engDateFilter')?.addEventListener('change', () => { syncEngDateLabel(); loadEnglish(); });
  $('#engResetDate')?.addEventListener('click', () => { if ($('#engDateFilter')) $('#engDateFilter').value = ''; syncEngDateLabel(); loadEnglish(); });
  $('#engDraftToggle')?.addEventListener('click', (e) => { state.englishDrafts = !state.englishDrafts; e.currentTarget.dataset.active = state.englishDrafts ? '1' : '0'; loadEnglish(); });
  $('#englishForm')?.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target; const btn = $('#englishSaveBtn'); btn.disabled = true;
    try {
      const payload = {
        note_date: f.note_date.value || new Date().toISOString().slice(0, 10),
        title: f.title.value, content: f.content.value,
        paper_style: Number(f.paper_style.value || 0),
        image_key: state.engImageKey || '',
        sort_order: Number(f.sort_order?.value || 0),
        is_public: f.is_public.checked, is_draft: f.is_draft.checked
      };
      if (f.id.value) await api(`/api/english/${encodeURIComponent(f.id.value)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      else await api('/api/english', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      populateEnglishForm(null); await loadEnglish();
    } catch (err) { alert(err.message); } finally { btn.disabled = false; }
  });

  const CIRCLE_NUMS = ['①','②','③','④','⑤','⑥','⑦','⑧','⑨','⑩','⑪','⑫','⑬','⑭','⑮','⑯','⑰','⑱','⑲','⑳'];
  function formatSeqNum(idx, style) {
    if (style === 'pad') return `${String(idx).padStart(2, '0')}. `;
    if (style === 'circle') return `${CIRCLE_NUMS[idx - 1] || `${idx}.`} `;
    if (style === 'paren') return `(${idx}) `;
    return `${idx}. `;
  }
  $$('.tool-chip[data-fmt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ta = $('#' + btn.dataset.target); if (!ta) return;
      const s = ta.selectionStart || 0, e = ta.selectionEnd || 0, sel = ta.value.slice(s, e);
      let ins = sel;
      if (btn.dataset.fmt === 'bold') ins = `**${sel || '加粗文字'}**`;
      if (btn.dataset.fmt === 'h3') ins = `\n### ${sel || '小标题'}\n`;
      if (btn.dataset.fmt === 'list') ins = `\n- ${sel || '列表项'}`;
      if (btn.dataset.fmt === 'num') {
        const style = $('#engNumStyle')?.value || 'dot';
        if (sel && sel.trim()) {
          let n = 1;
          ins = sel.split('\n').map((line) => line.trim() ? `${formatSeqNum(n++, style)}${line.trim()}` : '').join('\n');
        } else {
          const before = ta.value.slice(0, s);
          const count = (before.match(/(?:^|\n)\s*(?:\d+\.|[①-⑳]|\(\d+\))\s+/g) || []).length;
          const prefix = s > 0 && !before.endsWith('\n') ? '\n' : '';
          ins = `${prefix}${formatSeqNum(count + 1, style)}`;
        }
      }
      ta.value = ta.value.slice(0, s) + ins + ta.value.slice(e);
      ta.focus();
      ta.setSelectionRange(s + ins.length, s + ins.length);
    });
  });

  /* ========================================================================
     10. FRONT-END ADMIN CMS EDITORS
     ======================================================================== */
  async function saveContentKey(key, valueObj) {
    await api(`/api/content/${encodeURIComponent(key)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(valueObj) });
    state.content[key] = valueObj; renderAll();
  }

  $('#editHeroBtn')?.addEventListener('click', () => {
    $('#cmsTitle').textContent = '编辑封面人物下方文案';
    const cur = state.content.hero?.signature || DEFAULT_CONTENT.hero.signature;
    $('#cmsBody').innerHTML = `
      <form id="cmsHeroForm" style="display:grid;gap:14px">
        <label class="field-lbl">人物下方流动文字<input name="signature" value="${esc(cur)}" /></label>
        <div class="form-actions"><button class="glass-btn" type="button" data-close>取消</button><button class="btn-ink" type="submit">保存</button></div>
      </form>`;
    $$('[data-close]', $('#cmsBody')).forEach((b) => b.addEventListener('click', () => closeModal($('#cmsModal'))));
    $('#cmsHeroForm').addEventListener('submit', async (e) => { e.preventDefault(); await saveContentKey('hero', { signature: e.target.signature.value }); closeModal($('#cmsModal')); });
    openModal('#cmsModal');
  });

  $('#editAboutBtn')?.addEventListener('click', () => {
    $('#cmsTitle').textContent = '编辑 About 页面';
    const a = { ...DEFAULT_CONTENT.about, ...(state.content.about || {}) };
    let photoUrl = a.photo_url || '';
    $('#cmsBody').innerHTML = `
      <form id="cmsAboutForm" class="form-grid-2">
        <label class="field-lbl">个人标题<input name="title" value="${esc(a.title)}" /></label>
        <label class="field-lbl">个人标签（逗号分隔）<input name="tags" value="${esc((a.tags || []).join(', '))}" /></label>
        <label class="field-lbl full">个人介绍<textarea name="intro" rows="3">${esc(a.intro)}</textarea></label>
        <label class="field-lbl full">个人简介<textarea name="bio" rows="3">${esc(a.bio)}</textarea></label>
        <label class="field-lbl full">其他展示文字<textarea name="extra" rows="2">${esc(a.extra)}</textarea></label>
        <label class="field-lbl">图片说明<input name="photo_caption" value="${esc(a.photo_caption)}" /></label>
        <label class="field-lbl">替换个人照片<input name="photo" type="file" accept="image/*" /></label>
        <div class="full form-actions">
          <button class="glass-btn" type="button" id="resetAboutPhotoBtn">恢复默认透明人物</button>
          <button class="glass-btn" type="button" data-close>取消</button>
          <button class="btn-ink" type="submit">保存 About</button>
        </div>
      </form>`;
    $$('[data-close]', $('#cmsBody')).forEach((b) => b.addEventListener('click', () => closeModal($('#cmsModal'))));
    $('#resetAboutPhotoBtn').addEventListener('click', () => { photoUrl = ''; alert('已切换为默认透明人物，点击保存生效。'); });
    $('#cmsAboutForm').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target;
      if (f.photo.files && f.photo.files[0]) photoUrl = (await uploadSiteImage(f.photo.files[0], 'site')).url;
      await saveContentKey('about', {
        title: f.title.value, intro: f.intro.value, bio: f.bio.value, extra: f.extra.value,
        photo_caption: f.photo_caption.value, photo_url: photoUrl,
        tags: f.tags.value.split(/[,，]/).map((s) => s.trim()).filter(Boolean)
      });
      closeModal($('#cmsModal'));
    });
    openModal('#cmsModal');
  });

  $('#editJourneyBtn')?.addEventListener('click', () => {
    $('#cmsTitle').textContent = '管理 My Journey 成长阶段';
    const stages = structuredClone((state.content.journey?.stages?.length) ? state.content.journey.stages : DEFAULT_CONTENT.journey.stages);
    function draw() {
      $('#cmsBody').innerHTML = `
        <div style="display:grid;gap:14px">
          ${stages.map((st, idx) => `
            <div class="cms-stage-box" data-sidx="${idx}">
              <div class="cms-stage-box__head">
                <strong>${String(idx + 1).padStart(2, '0')} · ${esc(st.title || '新阶段')}${st.zh ? ` — ${esc(st.zh)}` : ''}</strong>
                <div style="display:flex;gap:6px">
                  <button class="glass-btn" type="button" data-s-up="${idx}">↑</button>
                  <button class="glass-btn" type="button" data-s-dn="${idx}">↓</button>
                  ${stages.length > 1 ? `<button class="glass-btn" type="button" data-s-del="${idx}">删除</button>` : ''}
                </div>
              </div>
              <div class="form-grid-2">
                <label class="field-lbl">英文标题<input data-sf="title" value="${esc(st.title)}" /></label>
                <label class="field-lbl">中文副题<input data-sf="zh" value="${esc(st.zh)}" /></label>
                <label class="field-lbl full">小标题（显示在中文标题下方，选填）<input data-sf="subtitle" value="${esc(st.subtitle || '')}" placeholder="一句话概括这一阶段..." /></label>
                <label class="field-lbl">时间标注<input data-sf="time" value="${esc(st.time || '')}" /></label>
                <label class="field-lbl">上传阶段图片<input type="file" accept="image/*" data-s-file="${idx}" /></label>
                <label class="field-lbl full">正文内容<textarea rows="3" data-sf="body">${esc(st.body || '')}</textarea></label>
                <label class="field-lbl full">个人感悟<input data-sf="reflection" value="${esc(st.reflection || '')}" /></label>
              </div>
            </div>
          `).join('')}
          <div class="form-actions" style="justify-content:space-between;flex-wrap:wrap">
            <button class="glass-btn" id="addJourneyStageBtn" type="button">+ 新增成长阶段</button>
            <div style="display:flex;gap:10px">
              <button class="glass-btn" type="button" data-close>取消</button>
              <button class="btn-ink" id="saveJourneyAllBtn" type="button">保存全部阶段</button>
            </div>
          </div>
        </div>`;
      const sync = () => $$('.cms-stage-box', $('#cmsBody')).forEach((b) => { const i = Number(b.dataset.sidx); $$('[data-sf]', b).forEach((inp) => { stages[i][inp.dataset.sf] = inp.value; }); });
      $$('[data-close]', $('#cmsBody')).forEach((b) => b.addEventListener('click', () => closeModal($('#cmsModal'))));
      $$('[data-s-up]', $('#cmsBody')).forEach((b) => b.addEventListener('click', () => { sync(); const i = Number(b.dataset.sUp); if (i > 0) { [stages[i-1], stages[i]] = [stages[i], stages[i-1]]; draw(); } }));
      $$('[data-s-dn]', $('#cmsBody')).forEach((b) => b.addEventListener('click', () => { sync(); const i = Number(b.dataset.sDn); if (i < stages.length - 1) { [stages[i+1], stages[i]] = [stages[i], stages[i+1]]; draw(); } }));
      $$('[data-s-del]', $('#cmsBody')).forEach((b) => b.addEventListener('click', () => {
        if (!confirm('确定删除这个成长阶段吗？')) return;
        sync();
        stages.splice(Number(b.dataset.sDel), 1);
        draw();
      }));
      $('#addJourneyStageBtn')?.addEventListener('click', () => {
        sync();
        stages.push({ id: 'stage-' + Date.now(), title: 'New Chapter', zh: '新阶段', subtitle: '', time: '', body: '', reflection: '', photo_url: '' });
        draw();
        const boxes = $$('.cms-stage-box', $('#cmsBody'));
        boxes[boxes.length - 1]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      $$('[data-s-file]', $('#cmsBody')).forEach((inp) => inp.addEventListener('change', async () => {
        if (!inp.files?.[0]) return;
        const i = Number(inp.dataset.sFile);
        stages[i].photo_url = (await uploadSiteImage(inp.files[0], 'site')).url;
        alert(`阶段「${stages[i].title}」照片上传成功，点击保存生效。`);
      }));
      $('#saveJourneyAllBtn').addEventListener('click', async () => { sync(); await saveContentKey('journey', { stages }); closeModal($('#cmsModal')); });
    }
    draw(); openModal('#cmsModal');
  });

  function openProjectCMS(p = null) {
    $('#cmsTitle').textContent = p ? '编辑项目' : '新建项目';
    let coverKey = p ? (p.cover_key || '') : '';
    $('#cmsBody').innerHTML = `
      <form id="cmsProjForm" class="form-grid-2">
        <label class="field-lbl">项目名称 *<input name="title" required value="${esc(p?.title || '')}" /></label>
        <label class="field-lbl">项目状态<select name="status">
          <option value="In Progress"${(p?.status || 'In Progress') === 'In Progress' ? ' selected' : ''}>In Progress（进行中）</option>
          <option value="Completed"${p?.status === 'Completed' ? ' selected' : ''}>Completed（已完成）</option>
          <option value="Archived"${p?.status === 'Archived' ? ' selected' : ''}>Archived（已归档）</option>
        </select></label>
        <label class="field-lbl">时间<input name="timeframe" value="${esc(p?.timeframe || '')}" /></label>
        <label class="field-lbl">排序权重<input name="sort_order" type="number" value="${esc(p?.sort_order ?? 0)}" /></label>
        <label class="field-lbl full">项目链接<input name="link_url" value="${esc(p?.link_url || '')}" placeholder="https://..." /></label>
        <label class="field-lbl full">项目介绍<textarea name="overview" rows="4">${esc(p?.overview || p?.subtitle || '')}</textarea></label>
        <label class="field-lbl full">上传封面图<input name="cover" type="file" accept="image/*" /></label>
        <div class="full form-actions"><button class="glass-btn" type="button" data-close>取消</button><button class="btn-ink" type="submit">保存项目</button></div>
      </form>`;
    $$('[data-close]', $('#cmsBody')).forEach((b) => b.addEventListener('click', () => closeModal($('#cmsModal'))));
    $('#cmsProjForm').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target;
      if (f.cover.files?.[0]) coverKey = (await uploadSiteImage(f.cover.files[0], 'project')).storage_key;
      const payload = { title: f.title.value, subtitle: f.overview.value, overview: f.overview.value, status: f.status.value, timeframe: f.timeframe.value, link_url: f.link_url.value, sort_order: Number(f.sort_order.value || 0), cover_key: coverKey };
      if (p) await api(`/api/projects/${encodeURIComponent(p.id)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      else await api('/api/projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      closeModal($('#cmsModal')); await loadProjects();
    });
    openModal('#cmsModal');
  }
  $('#newProjectBtn')?.addEventListener('click', () => openProjectCMS(null));

  function openWorldCMS(item = null) {
    $('#cmsTitle').textContent = item ? '编辑收藏礼盒' : '添加收藏礼盒';
    let worldImgs = [];
    if (item) {
      if (Array.isArray(item.images) && item.images.length) worldImgs = item.images.map((x) => ({ key: x.key, url: x.url }));
      else if (item.storage_key) worldImgs = [{ key: item.storage_key, url: item.url }];
    }
    $('#cmsBody').innerHTML = `
      <form id="cmsWorldForm" class="form-grid-2">
        <label class="field-lbl">分类<select name="category">${['Move','Read','Wander','Listen','Everyday'].map((c) => `<option value="${c}"${(item?.category||'Everyday')===c?' selected':''}>${c}</option>`).join('')}</select></label>
        <label class="field-lbl">日期<input name="taken_date" type="date" value="${esc(item?.taken_date || new Date().toISOString().slice(0,10))}" /></label>
        <label class="field-lbl">标题<input name="title" value="${esc(item?.title || '')}" /></label>
        <label class="field-lbl">排序<input name="sort_order" type="number" value="${esc(item?.sort_order ?? 0)}" /></label>
        <label class="field-lbl full">简介 / 感受<textarea name="note" rows="3">${esc(item?.note || item?.caption || '')}</textarea></label>
        <label class="field-lbl full">上传图片（支持一次多选，可继续追加）<input id="worldMultiFiles" name="files" type="file" accept="image/*" multiple /></label>
        <div class="desk-thumbs full" id="worldImgThumbs"></div>
        <p class="modal__hint full" id="worldUploadStatus"></p>
        <div class="full form-actions"><button class="glass-btn" type="button" data-close>取消</button><button class="btn-ink" id="worldSaveBtn" type="submit">保存礼盒</button></div>
      </form>`;
    function renderWorldThumbs() {
      const box = $('#worldImgThumbs');
      if (!box) return;
      box.innerHTML = worldImgs.map((im, idx) => `
        <div class="desk-thumb"><img src="${esc(im.url)}" alt="收藏图 ${idx + 1}" /><button type="button" data-rm-wimg="${idx}">×</button></div>
      `).join('');
      $$('[data-rm-wimg]', box).forEach((b) => b.addEventListener('click', () => {
        worldImgs.splice(Number(b.dataset.rmWimg), 1);
        renderWorldThumbs();
      }));
    }
    renderWorldThumbs();
    $('#worldMultiFiles')?.addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      const st = $('#worldUploadStatus');
      const saveBtn = $('#worldSaveBtn');
      if (saveBtn) saveBtn.disabled = true;
      for (let i = 0; i < files.length; i++) {
        if (st) st.textContent = `正在上传第 ${i + 1} / ${files.length} 张图片...`;
        try {
          const up = await uploadSiteImage(files[i], 'site');
          worldImgs.push({ key: up.storage_key, url: up.url });
          renderWorldThumbs();
        } catch (err) { alert(err.message); }
      }
      if (st) st.textContent = `已添加 ${worldImgs.length} 张图片，点击保存生效`;
      if (saveBtn) saveBtn.disabled = false;
      e.target.value = '';
    });
    $$('[data-close]', $('#cmsBody')).forEach((b) => b.addEventListener('click', () => closeModal($('#cmsModal'))));
    $('#cmsWorldForm').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target;
      const keys = worldImgs.map((x) => x.key).filter(Boolean);
      const payload = {
        category: f.category.value, taken_date: f.taken_date.value, title: f.title.value,
        caption: f.note.value, note: f.note.value, sort_order: Number(f.sort_order.value || 0),
        storage_key: keys[0] || '', images: keys
      };
      if (item) await api(`/api/world/${encodeURIComponent(item.id)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      else await api('/api/world', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      closeModal($('#cmsModal')); await loadWorld();
    });
    openModal('#cmsModal');
  }
  $('#addWorldBtn')?.addEventListener('click', () => openWorldCMS(null));

  $('#editContactBtn')?.addEventListener('click', () => {
    $('#cmsTitle').textContent = '编辑联系方式';
    const c = { ...DEFAULT_CONTENT.contact, ...(state.content.contact || {}) };
    let qrUrl = c.wechat_qr_url || '';
    $('#cmsBody').innerHTML = `
      <form id="cmsContactForm" class="form-grid-2">
        <label class="field-lbl full">邮箱<input name="email" value="${esc(c.email)}" /></label>
        <label class="field-lbl">小红书<input name="xiaohongshu" value="${esc(c.xiaohongshu)}" /></label>
        <label class="field-lbl">抖音<input name="douyin" value="${esc(c.douyin || '')}" placeholder="抖音号或主页链接" /></label>
        <label class="field-lbl full">GitHub<input name="github" value="${esc(c.github)}" /></label>
        <label class="field-lbl full">上传真实微信二维码<input name="qr" type="file" accept="image/*" /></label>
        <div class="full form-actions"><button class="glass-btn" type="button" data-close>取消</button><button class="btn-ink" type="submit">保存</button></div>
      </form>`;
    $$('[data-close]', $('#cmsBody')).forEach((b) => b.addEventListener('click', () => closeModal($('#cmsModal'))));
    $('#cmsContactForm').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target;
      if (f.qr.files?.[0]) qrUrl = (await uploadSiteImage(f.qr.files[0], 'site')).url;
      await saveContentKey('contact', { email: f.email.value, xiaohongshu: f.xiaohongshu.value, douyin: f.douyin.value, github: f.github.value, wechat_qr_url: qrUrl });
      closeModal($('#cmsModal'));
    });
    openModal('#cmsModal');
  });

  $$('.pill', $('#worldFilters') || document).forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('.pill', $('#worldFilters')).forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      state.worldCat = btn.dataset.cat;
      loadWorld();
    });
  });

  /* ========================================================================
     11. DATA LOADERS & BOOTSTRAP
     ======================================================================== */
  async function loadContent() {
    try {
      const res = await api('/api/content');
      const remote = (res && res.content) || {};
      // Keep user's explicit requested opening line if remote hero had our old placeholder
      const remoteSig = remote.hero && remote.hero.signature && remote.hero.signature !== 'Andy Personal Universe — Andy'
        ? remote.hero.signature
        : DEFAULT_CONTENT.hero.signature;
      state.content = {
        hero: { signature: remoteSig },
        about: { ...DEFAULT_CONTENT.about, ...(remote.about || {}) },
        journey: remote.journey?.stages?.length ? remote.journey : structuredClone(DEFAULT_CONTENT.journey),
        contact: { ...DEFAULT_CONTENT.contact, ...(remote.contact || {}) }
      };
    } catch { state.content = structuredClone(DEFAULT_CONTENT); }
    renderHero(); renderAbout(); renderJourney(); renderContact();
  }
  async function loadProjects() {
    try { state.projects = (await api('/api/projects')).projects || []; } catch { state.projects = []; }
    renderProjects();
  }
  async function loadJournals() {
    const qs = state.isAdmin && state.journalDrafts ? '?drafts=1' : '';
    try { state.journals = (await api(`/api/journals${qs}`)).entries || []; } catch { state.journals = []; }
    renderEnvelopeWall();
  }
  async function loadEnglish() {
    const p = new URLSearchParams();
    if ($('#engDateFilter')?.value) p.set('date', $('#engDateFilter').value);
    if (state.isAdmin && state.englishDrafts) p.set('drafts', '1');
    try { state.englishNotes = (await api(`/api/english?${p.toString()}`)).notes || []; } catch { state.englishNotes = []; }
    syncEngDateLabel();
    renderEnglishWall();
  }
  async function loadWorld() {
    const qs = state.worldCat && state.worldCat !== 'All' ? `?category=${encodeURIComponent(state.worldCat)}` : '';
    try { state.worldItems = (await api(`/api/world${qs}`)).photos || []; } catch { state.worldItems = []; }
    renderWorld();
  }
  function renderAll() { renderHero(); renderAbout(); renderJourney(); renderProjects(); renderEnvelopeWall(); renderEnglishWall(); renderWorld(); renderContact(); }
  async function reloadAllData() { await Promise.all([loadContent(), loadProjects(), loadJournals(), loadEnglish(), loadWorld()]); }

  (async () => {
    populateLetterForm(null);
    populateEnglishForm(null);
    syncEngDateLabel();
    Intro.play();
    try { state.isAdmin = Boolean((await api('/api/auth/me')).authenticated); } catch { state.isAdmin = false; }
    await reloadAllData();
    syncAdminUI();
    checkAdminHash();
  })();
})();
