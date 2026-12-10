(() => {
  'use strict';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  if (!reducedMotion.matches) document.documentElement.classList.add('has-motion');

  const gate = document.getElementById('invitation-gate');
  const openButton = document.getElementById('open-invitation');
  if (gate && openButton && typeof gate.showModal === 'function') {
    gate.showModal();
    document.body.classList.add('invitation-entering');

    const revealInvitation = () => {
      window.scrollTo({ top: 0, behavior: 'instant' });
      requestAnimationFrame(() => {
        document.body.classList.remove('invitation-entering');
        document.querySelector('.site-header .wordmark')?.focus({ preventScroll: true });
      });
    };
    gate.addEventListener('close', revealInvitation);

    if (finePointer.matches && !reducedMotion.matches) {
      openButton.addEventListener('pointermove', event => {
        if (openButton.disabled) return;
        const rect = openButton.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        openButton.style.setProperty('--env-rx', `${((0.5 - y) * 9).toFixed(2)}deg`);
        openButton.style.setProperty('--env-ry', `${((x - 0.5) * 11).toFixed(2)}deg`);
        openButton.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
        openButton.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
      });
      openButton.addEventListener('pointerleave', () => {
        openButton.style.setProperty('--env-rx', '0deg');
        openButton.style.setProperty('--env-ry', '0deg');
      });
    }

    openButton.addEventListener('click', async () => {
      openButton.disabled = true;
      openButton.style.setProperty('--env-rx', '0deg');
      openButton.style.setProperty('--env-ry', '0deg');
      const finish = () => {
        if (gate.open) gate.close();
      };
      if (reducedMotion.matches) { finish(); return; }
      const easing = 'cubic-bezier(.65, 0, .35, 1)';
      const play = (element, frames, duration, delay = 0) => element.animate(frames, {
        duration, delay, easing, fill: 'forwards'
      });
      try {
        // Open the envelope first, then fade the opening scene into the live invitation.
        window.scrollTo({ top: 0, behavior: 'instant' });
        gate.classList.add('opening');
        await new Promise(resolve => window.setTimeout(resolve, 760));
        if (!gate.open) return;
        gate.classList.add('gate-fade-out');
        const content = gate.querySelector('.gate-content');
        await play(content, [
          { opacity: 1, transform: 'scale(1)' },
          { opacity: 0, transform: 'scale(.985)' }
        ], 520).finished;
        finish();
      } catch {
        finish();
      }
    });
  }

  const menu = document.querySelector('.menu-toggle');
  const navigation = document.getElementById('navigation');
  if (menu && navigation) {
    const closeMenu = () => { navigation.classList.remove('is-open'); menu.setAttribute('aria-expanded', 'false'); };
    menu.addEventListener('click', () => {
      const expanded = menu.getAttribute('aria-expanded') !== 'true';
      menu.setAttribute('aria-expanded', String(expanded));
      navigation.classList.toggle('is-open', expanded);
    });
    navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { closeMenu(); menu.focus(); }
    });
  }

  // Ambient golden dust motes in hero and thank-you sections.
  if (!reducedMotion.matches) {
    const addMotes = (selector, count) => {
      const host = document.querySelector(selector);
      if (!host) return;
      const layer = document.createElement('div');
      layer.className = 'ambient-motes';
      layer.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < count; i++) {
        const mote = document.createElement('span');
        mote.className = 'ambient-mote';
        mote.style.setProperty('--x', `${(6 + ((i * 89 / count) + (i % 3) * 4)) % 92}%`);
        mote.style.setProperty('--size', `${4 + (i % 4) * 2}px`);
        mote.style.setProperty('--dur', `${9 + (i % 5) * 2.2}s`);
        mote.style.setProperty('--delay', `${-(i * 1.4).toFixed(1)}s`);
        mote.style.setProperty('--drift', `${(i % 2 === 0 ? 1 : -1) * (16 + (i % 4) * 10)}px`);
        layer.appendChild(mote);
      }
      host.prepend(layer);
    };
    addMotes('.hero', 10);
    addMotes('.thank-you', 8);
  }

  // Lightweight GPU-friendly gold-foil & rose-petal particle layer (idles at 0% CPU when empty).
  let sparkleCanvas = null, sparkleCtx = null, sparkleRaf = 0;
  const particles = [];
  function ensureSparkleCanvas() {
    if (reducedMotion.matches) return null;
    if (!sparkleCanvas) {
      sparkleCanvas = document.createElement('canvas');
      sparkleCanvas.className = 'sparkle-canvas';
      sparkleCanvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(sparkleCanvas);
      sparkleCtx = sparkleCanvas.getContext('2d');
      if (!sparkleCtx) return null;
      const syncSize = () => {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        sparkleCanvas.width = Math.round(window.innerWidth * ratio);
        sparkleCanvas.height = Math.round(window.innerHeight * ratio);
        sparkleCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
      };
      syncSize();
      window.addEventListener('resize', syncSize);
    }
    return sparkleCtx;
  }
  function tickSparkles() {
    if (!sparkleCtx || !particles.length) {
      if (sparkleCtx) sparkleCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      sparkleRaf = 0;
      return;
    }
    sparkleCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += 1;
      p.vy += p.gravity;
      p.vx *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      const progress = p.age / p.life;
      if (progress >= 1) { particles.splice(i, 1); continue; }
      const alpha = progress < 0.15 ? progress / 0.15 : 1 - (progress - 0.15) / 0.85;
      sparkleCtx.save();
      sparkleCtx.globalAlpha = Math.max(0, alpha);
      sparkleCtx.translate(p.x, p.y);
      sparkleCtx.rotate(p.rot);
      sparkleCtx.fillStyle = p.color;
      if (p.shape === 'petal') {
        sparkleCtx.beginPath();
        sparkleCtx.ellipse(0, 0, p.size * 1.1, p.size * 0.65, 0, 0, Math.PI * 2);
        sparkleCtx.fill();
      } else {
        sparkleCtx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.72);
      }
      sparkleCtx.restore();
    }
    sparkleRaf = requestAnimationFrame(tickSparkles);
  }
  function emitFoilDust(clientX, clientY, count = 2) {
    if (!ensureSparkleCanvas()) return;
    const colors = ['#ffe7a3', '#e7a72e', '#d18a21', '#fff4d2'];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: clientX + (Math.random() - 0.5) * 18,
        y: clientY + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 2.2,
        vy: -0.6 - Math.random() * 1.4,
        gravity: 0.085,
        size: 2.5 + Math.random() * 3.5,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.22,
        age: 0,
        life: 32 + Math.random() * 20,
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: 'flake'
      });
    }
    if (!sparkleRaf) sparkleRaf = requestAnimationFrame(tickSparkles);
  }
  function emitRevealBurst(rect) {
    if (!ensureSparkleCanvas()) return;
    const colors = ['#ffe39b', '#d89b3c', '#f5c76b', '#e592ae', '#fff7e0', '#b82d5f'];
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    for (let i = 0; i < 38; i++) {
      const angle = (Math.PI * 2 * i) / 38 + (Math.random() - 0.5) * 0.35;
      const speed = 2.2 + Math.random() * 4.4;
      particles.push({
        x: cx + (Math.random() - 0.5) * rect.width * 0.55,
        y: cy + (Math.random() - 0.5) * rect.height * 0.3,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.4,
        gravity: 0.09,
        size: 4 + Math.random() * 4.5,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.16,
        age: 0,
        life: 58 + Math.random() * 28,
        color: colors[i % colors.length],
        shape: i % 3 === 0 ? 'petal' : 'flake'
      });
    }
    if (!sparkleRaf) sparkleRaf = requestAnimationFrame(tickSparkles);
  }

  // Smooth scroll-triggered reveals with subtle editorial staggering.
  if (!reducedMotion.matches && 'IntersectionObserver' in window) {
    const groups = [
      ['.story-intro', 0],
      ['.story-gallery figure', 110],
      ['.story-copy .story-lead', 0],
      ['.story-people article', 130],
      ['.story-copy > p:not(.story-lead)', 70],
      ['.date-section .section-heading', 0],
      ['.date-card', 80],
      ['.countdown', 110],
      ['.events .section-heading', 0],
      ['.gallery-section .section-heading', 0],
      ['.gallery-photo', 90],
      ['.thank-you > *:not(.ambient-motes)', 80]
    ];
    const revealEls = [];
    groups.forEach(([selector, stepDelay]) => {
      document.querySelectorAll(selector).forEach((el, index) => {
        el.classList.add('reveal-el');
        if (stepDelay) el.style.setProperty('--reveal-delay', `${Math.min(index * stepDelay, 360)}ms`);
        revealEls.push(el);
      });
    });
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-inview');
        revealObserver.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    revealEls.forEach(el => revealObserver.observe(el));
  }

  // Scroll progress hairline, header elevation, and subtle hero depth parallax.
  const header = document.querySelector('.site-header');
  const heroSection = document.querySelector('.hero');
  const heroArt = document.querySelector('.hero-art');
  let scrollTicking = false;
  const updateOnScroll = () => {
    scrollTicking = false;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    document.documentElement.style.setProperty('--scroll-progress', ratio.toFixed(4));
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 24);
    if (heroSection && heroArt && !reducedMotion.matches) {
      const rect = heroSection.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < window.innerHeight) {
        const offset = Math.max(-10, Math.min(20, -rect.top * 0.05));
        heroArt.style.setProperty('--parallax-y', `${offset.toFixed(1)}px`);
      }
    }
  };
  updateOnScroll();
  window.addEventListener('scroll', () => {
    if (!scrollTicking) { scrollTicking = true; requestAnimationFrame(updateOnScroll); }
  }, { passive: true });

  const eventCards = [...document.querySelectorAll('.event-card--flip')];
  const closeTimers = new WeakMap();
  const closeEventCard = (card, returnFocus = false) => {
    const toggle = card.querySelector('.event-card-toggle');
    const back = card.querySelector('.event-card-back');
    if (!toggle || !back) return;
    window.clearTimeout(closeTimers.get(card));
    card.classList.remove('is-flipped');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.tabIndex = 0;
    if (reducedMotion.matches) {
      back.hidden = true;
    } else {
      closeTimers.set(card, window.setTimeout(() => {
        if (!card.classList.contains('is-flipped')) back.hidden = true;
      }, 650));
    }
    if (returnFocus) toggle.focus();
  };
  eventCards.forEach(card => {
    const toggle = card.querySelector('.event-card-toggle');
    const back = card.querySelector('.event-card-back');
    const returnButton = card.querySelector('.event-card-return');
    if (!toggle || !back || !returnButton) return;
    if (finePointer.matches && !reducedMotion.matches) {
      card.addEventListener('pointermove', event => {
        if (card.classList.contains('is-flipped')) return;
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        card.style.setProperty('--card-rx', `${((0.5 - y) * 7).toFixed(2)}deg`);
        card.style.setProperty('--card-ry', `${((x - 0.5) * 8).toFixed(2)}deg`);
        card.style.setProperty('--cx', `${(x * 100).toFixed(1)}%`);
        card.style.setProperty('--cy', `${(y * 100).toFixed(1)}%`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--card-rx', '0deg');
        card.style.setProperty('--card-ry', '0deg');
      });
    }
    toggle.addEventListener('click', () => {
      window.clearTimeout(closeTimers.get(card));
      card.style.setProperty('--card-rx', '0deg');
      card.style.setProperty('--card-ry', '0deg');
      back.hidden = false;
      void back.offsetWidth;
      requestAnimationFrame(() => card.classList.add('is-flipped'));
      toggle.setAttribute('aria-expanded', 'true');
      toggle.tabIndex = -1;
      returnButton.focus({ preventScroll: true });
    });
    returnButton.addEventListener('click', () => closeEventCard(card, true));
  });
  if ('IntersectionObserver' in window) {
    const cardObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('card-is-visible');
        cardObserver.unobserve(entry.target);
      });
    }, { threshold: 0.35 });
    eventCards.forEach(card => cardObserver.observe(card));
  } else {
    eventCards.forEach(card => card.classList.add('card-is-visible'));
  }
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const openCard = document.querySelector('.event-card--flip.is-flipped');
    if (openCard) { event.preventDefault(); closeEventCard(openCard, true); }
  });

  const weddingDate = new Date(document.body.dataset.countdown || '2027-01-30T20:00:00+05:30').getTime();
  const prevCountdown = {};
  function updateCountdown() {
    const remaining = Math.max(0, weddingDate - Date.now());
    const values = [Math.floor(remaining / 86400000), Math.floor(remaining / 3600000) % 24, Math.floor(remaining / 60000) % 60, Math.floor(remaining / 1000) % 60];
    ['days', 'hours', 'minutes', 'seconds'].forEach((id, index) => {
      const el = document.getElementById(id);
      const nextText = String(values[index]).padStart(2, '0');
      if (prevCountdown[id] !== undefined && prevCountdown[id] !== nextText && !reducedMotion.matches) {
        el.classList.remove('tick');
        void el.offsetWidth;
        el.classList.add('tick');
      }
      prevCountdown[id] = nextText;
      el.textContent = nextText;
    });
    if (!remaining) document.getElementById('countdown-note').textContent = document.body.dataset.completeMessage || 'Our forever has begun. Thank you for celebrating with us!';
    return remaining;
  }
  if (updateCountdown()) { const timer = setInterval(() => { if (!updateCountdown()) clearInterval(timer); }, 1000); }

  const canvas = document.getElementById('scratch-card');
  const dateCard = canvas.parentElement;
  const revealButton = document.getElementById('reveal-date');
  const context = canvas.getContext('2d', { willReadFrequently: true });
  let revealed = false, drawing = false, pointerActive = false, pendingScroll = false, previous = null, strokes = 0, lastCanvasWidth = 0;
  function goToWeddingCard() {
    pendingScroll = false;
    const target = document.getElementById('wedding-card') || document.getElementById('events');
    if (!target) return;
    target.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'center' });
  }
  function scheduleScrollToWeddingCard() {
    window.setTimeout(() => {
      if (pointerActive) {
        pendingScroll = true;
      } else {
        goToWeddingCard();
      }
    }, reducedMotion.matches ? 500 : 1200);
  }
  function revealDate() {
    if (revealed) {
      goToWeddingCard();
      return;
    }
    revealed = true;
    drawing = false;
    previous = null;
    canvas.classList.add('revealed');
    if (dateCard) {
      dateCard.classList.add('is-revealed');
      emitRevealBurst(dateCard.getBoundingClientRect());
    }
    revealButton.textContent = 'View wedding details ↓';
    revealButton.setAttribute('aria-label', document.body.dataset.revealLabel || 'Wedding date revealed: Saturday, 30 January 2027 at 8:00 PM IST');
    scheduleScrollToWeddingCard();
  }
  function paintScratchCard(force = false) {
    if (!context || revealed) return;
    const { width, height } = dateCard.getBoundingClientRect();
    if (!force && lastCanvasWidth && Math.abs(width - lastCanvasWidth) < 2) return;
    lastCanvasWidth = width;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.globalCompositeOperation = 'source-over';
    const gold = context.createLinearGradient(0, 0, width, height);
    gold.addColorStop(0, '#e7a72e'); gold.addColorStop(.5, '#ffe19b'); gold.addColorStop(1, '#d88b24');
    context.fillStyle = gold; context.fillRect(0, 0, width, height);
    context.strokeStyle = '#73572d66'; context.lineWidth = 1; context.strokeRect(10, 10, width - 20, height - 20);
    context.fillStyle = '#624828'; context.textAlign = 'center';
    context.font = `italic ${Math.min(28, width / 12)}px Georgia`; context.fillText('A beautiful day awaits', width / 2, height / 2 - 5);
    context.font = '9px Arial'; context.fillText('S C R A T C H   T O   R E V E A L', width / 2, height / 2 + 27);
    previous = null;
  }
  function checkScratch() {
    const w = canvas.width, h = canvas.height;
    if (!w || !h) return;
    const pixels = context.getImageData(0, 0, w, h).data;
    let transparent = 0, total = 0, centerTransparent = 0, centerTotal = 0;
    const minX = Math.floor(w * 0.2), maxX = Math.ceil(w * 0.8);
    const minY = Math.floor(h * 0.25), maxY = Math.ceil(h * 0.75);
    const step = 8;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const alpha = pixels[(y * w + x) * 4 + 3];
        const cleared = alpha < 128;
        total++;
        if (cleared) transparent++;
        if (x >= minX && x <= maxX && y >= minY && y <= maxY) {
          centerTotal++;
          if (cleared) centerTransparent++;
        }
      }
    }
    if ((total && transparent / total > .16) || (centerTotal && centerTransparent / centerTotal > .24)) {
      revealDate();
    }
  }
  function scratch(event) {
    if (!drawing || revealed) return;
    const bounds = canvas.getBoundingClientRect();
    const point = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    context.globalCompositeOperation = 'destination-out';
    context.lineWidth = 46; context.lineCap = 'round'; context.lineJoin = 'round';
    context.beginPath(); context.moveTo(previous ? previous.x : point.x, previous ? previous.y : point.y);
    context.lineTo(point.x, point.y); context.stroke();
    context.beginPath(); context.arc(point.x, point.y, 23, 0, Math.PI * 2); context.fill();
    previous = point;
    if (strokes % 2 === 0) emitFoilDust(event.clientX, event.clientY, 2);
    if (++strokes % 6 === 0) checkScratch();
  }
  if (context) {
    canvas.classList.add('ready'); revealButton.hidden = false; paintScratchCard(true);
    revealButton.addEventListener('click', revealDate);
    canvas.addEventListener('pointerdown', event => {
      if (revealed) return;
      drawing = true; pointerActive = true; previous = null;
      try { canvas.setPointerCapture(event.pointerId); } catch {}
      scratch(event);
    });
    canvas.addEventListener('pointermove', scratch);
    const stopDrawing = () => {
      pointerActive = false;
      if (drawing && !revealed) checkScratch();
      drawing = false; previous = null;
      if (pendingScroll) goToWeddingCard();
    };
    canvas.addEventListener('pointerup', stopDrawing); canvas.addEventListener('pointercancel', stopDrawing);
    canvas.addEventListener('lostpointercapture', stopDrawing);
    window.addEventListener('pointerup', stopDrawing); window.addEventListener('pointercancel', stopDrawing);
    window.addEventListener('resize', () => paintScratchCard(false));
  }

  const gallery = [...document.querySelectorAll('.gallery-photo')];
  const lightbox = document.getElementById('lightbox');
  const photo = document.getElementById('lightbox-image');
  let photoIndex = 0;
  function showPhoto(index, animate = false) {
    photoIndex = (index + gallery.length) % gallery.length;
    const apply = () => {
      photo.src = gallery[photoIndex].href;
      photo.alt = gallery[photoIndex].querySelector('img').alt;
      document.getElementById('lightbox-caption').textContent = `${photo.alt} · ${photoIndex + 1} / ${gallery.length}`;
      photo.classList.remove('is-switching');
    };
    if (animate && !reducedMotion.matches) {
      photo.classList.add('is-switching');
      window.setTimeout(apply, 140);
    } else {
      apply();
    }
  }
  gallery.forEach((link, index) => link.addEventListener('click', event => {
    if (typeof lightbox.showModal !== 'function') return;
    event.preventDefault(); showPhoto(index, false); lightbox.showModal();
  }));
  lightbox.querySelector('.lightbox-close').addEventListener('click', () => lightbox.close());
  lightbox.querySelector('.lightbox-prev').addEventListener('click', () => showPhoto(photoIndex - 1, true));
  lightbox.querySelector('.lightbox-next').addEventListener('click', () => showPhoto(photoIndex + 1, true));
  lightbox.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); showPhoto(photoIndex + (event.key === 'ArrowLeft' ? -1 : 1), true); }
  });
  lightbox.addEventListener('click', event => { if (event.target === lightbox) lightbox.close(); });
})();
