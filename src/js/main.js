import { createScrollSyncEngine } from './scrollSync.js';

const ALLOWED_EXTERNAL_HOSTS = new Set(['wa.me', 'www.instagram.com', 'instagram.com']);

/**
 * Validates external URLs against an explicit allowlist of HTTPS origins.
 */
function sanitizeExternalUrl(rawUrl, fallback = 'https://www.instagram.com/axisstudiocomunicacao') {
  try {
    const parsed = new URL(String(rawUrl || ''), window.location.origin);
    if (parsed.protocol === 'https:' && ALLOWED_EXTERNAL_HOSTS.has(parsed.hostname)) {
      return parsed.href;
    }
  } catch {
    // Fall through to safe default
  }
  return fallback;
}

/**
 * Validates relative image asset paths and blocks protocol/quote injection.
 */
function sanitizeAssetPath(rawPath, fallback = './images/axis-logo.jpg') {
  const value = String(rawPath || '').trim();
  if (/^(\.\/|\/)?images\/[a-zA-Z0-9._-]+$/.test(value)) {
    return value.startsWith('./') ? value : `./${value.replace(/^\/+/, '')}`;
  }
  return fallback;
}

/**
 * Smooth eased programmatic scroll (never hijacks native wheel/touch scrolling).
 */
function smoothScrollToY(targetY, duration = 760) {
  const startY = window.scrollY;
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const clampedTarget = Math.max(0, Math.min(maxScroll, targetY));
  const diff = clampedTarget - startY;
  if (Math.abs(diff) < 2) return;

  const startTime = performance.now();
  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function step(now) {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / duration);
    window.scrollTo(0, startY + diff * easeInOutCubic(progress));
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function setupSmoothAnchors() {
  document.querySelectorAll('[data-smooth-scroll]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (!href || !href.startsWith('#')) return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      const topbarOffset = href === '#hero' ? 0 : 72;
      const targetY = target.getBoundingClientRect().top + window.scrollY - topbarOffset;
      smoothScrollToY(targetY);
    });
  });
}

const panelRegistry = {
  closeDockPopovers: null,
  closeInspector: null,
};

function setupChapterNavigationAndScrollSpy() {
  const sections = Array.from(document.querySelectorAll('[data-chapter-label]'));
  const navLinks = document.querySelectorAll('[data-nav-section]');
  const currentLabelEl = document.getElementById('dock-current-label');
  const progressBar = document.getElementById('dock-progress');
  const chapterToggle = document.getElementById('chapter-toggle');
  const chapterMenu = document.getElementById('chapter-menu');
  const settingsBtn = document.getElementById('settings__button');
  const settingsDrawer = document.getElementById('settings__drawer');

  function closePopovers() {
    chapterMenu?.classList.remove('is-open');
    chapterToggle?.classList.remove('is-active');
    chapterToggle?.setAttribute('aria-expanded', 'false');
    chapterMenu?.setAttribute('aria-hidden', 'true');

    settingsDrawer?.classList.remove('is-open');
    settingsBtn?.classList.remove('is-active');
    settingsBtn?.setAttribute('aria-expanded', 'false');
    settingsDrawer?.setAttribute('aria-hidden', 'true');
  }
  panelRegistry.closeDockPopovers = closePopovers;

  chapterToggle?.addEventListener('click', (e) => {
    e.stopPropagation();
    const next = !chapterMenu.classList.contains('is-open');
    closePopovers();
    panelRegistry.closeInspector?.();
    if (next) {
      chapterMenu.classList.add('is-open');
      chapterToggle.classList.add('is-active');
      chapterToggle.setAttribute('aria-expanded', 'true');
      chapterMenu.setAttribute('aria-hidden', 'false');
    }
  });

  settingsBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const next = !settingsDrawer.classList.contains('is-open');
    closePopovers();
    panelRegistry.closeInspector?.();
    if (next) {
      settingsDrawer.classList.add('is-open');
      settingsBtn.classList.add('is-active');
      settingsBtn.setAttribute('aria-expanded', 'true');
      settingsDrawer.setAttribute('aria-hidden', 'false');
    }
  });

  document.querySelectorAll('.dock-link').forEach((link) => {
    link.addEventListener('click', () => closePopovers());
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('#chapter-dock')) {
      closePopovers();
    }
  });

  function updateSpy() {
    const scrollY = window.scrollY;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (progressBar) {
      progressBar.style.width = `${Math.min(100, Math.max(0, (scrollY / maxScroll) * 100))}%`;
    }

    const probe = scrollY + window.innerHeight * 0.36;
    let activeSection = sections[0];
    for (const sec of sections) {
      if (sec.offsetTop <= probe) {
        activeSection = sec;
      }
    }

    if (activeSection) {
      const id = activeSection.id;
      const label = activeSection.dataset.chapterLabel;
      if (currentLabelEl && label) {
        currentLabelEl.textContent = label;
      }
      navLinks.forEach((link) => {
        link.classList.toggle('is-active', link.dataset.navSection === id);
      });
    }

    // Auto-close 3D Inspector if user scrolls away from Hero
    if (scrollY > window.innerHeight * 0.92) {
      panelRegistry.closeInspector?.();
    }
  }

  window.addEventListener('scroll', updateSpy, { passive: true });
  updateSpy();
}

function setupRigInspector(engine) {
  const edgeTab = document.getElementById('rig-edge-tab');
  const panel = document.getElementById('rig-inspector');
  const closeBtn = document.getElementById('rig-inspector-close');
  const dock3dBtn = document.getElementById('dock-3d-btn');
  const camButtons = document.querySelectorAll('[data-cam-preset]');
  const lightButtons = document.querySelectorAll('[data-light-preset]');

  let isOpen = false;
  function setInspector(open) {
    isOpen = Boolean(open);
    if (isOpen) {
      panelRegistry.closeDockPopovers?.();
    }
    document.documentElement.classList.toggle('is-inspecting-3d', isOpen);
    panel?.classList.toggle('is-open', isOpen);
    panel?.setAttribute('aria-hidden', String(!isOpen));
    edgeTab?.setAttribute('aria-expanded', String(isOpen));
    dock3dBtn?.classList.toggle('is-active', isOpen);
    engine?.setInspectMode(isOpen);
    if (isOpen && window.scrollY > window.innerHeight * 0.45) {
      smoothScrollToY(0, 620);
    }
  }
  panelRegistry.closeInspector = () => {
    if (isOpen) setInspector(false);
  };

  edgeTab?.addEventListener('click', () => setInspector(!isOpen));
  dock3dBtn?.addEventListener('click', () => setInspector(!isOpen));
  closeBtn?.addEventListener('click', () => setInspector(false));

  camButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      camButtons.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      engine?.setViewPreset(btn.dataset.camPreset);
      if (window.scrollY > window.innerHeight * 0.45) {
        smoothScrollToY(0, 520);
      }
    });
  });

  lightButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      lightButtons.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      engine?.setLightingPreset(btn.dataset.lightPreset);
    });
  });
}

function setupOverlay() {
  const openBtn = document.getElementById('overlay-open');
  const closeBtn = document.getElementById('overlay-close');
  const overlay = document.getElementById('overlay');
  const jumpLinks = document.querySelectorAll('.overlay-jump');

  let isOpen = false;
  function setOpen(next) {
    isOpen = next;
    if (isOpen) {
      panelRegistry.closeDockPopovers?.();
      panelRegistry.closeInspector?.();
    }
    document.documentElement.classList.toggle('is-overlay-active', isOpen);
    openBtn?.setAttribute('aria-expanded', String(isOpen));
    overlay?.setAttribute('aria-hidden', String(!isOpen));
  }

  openBtn?.addEventListener('click', () => setOpen(!isOpen));
  closeBtn?.addEventListener('click', () => setOpen(false));
  jumpLinks.forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) setOpen(false);
  });
}

function setupWebGLControls(engine) {
  const shaderButtons = document.querySelectorAll('[data-shader-mode]');
  const syncButtons = document.querySelectorAll('[data-no-fix]');

  shaderButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      shaderButtons.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      engine?.setShaderMode(Number(btn.dataset.shaderMode || 0));
    });
  });

  syncButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      syncButtons.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      engine?.setSyncMode({
        noFix: btn.dataset.noFix === '1',
        fixedWithPadding: btn.dataset.fixedWithPadding === '1',
      });
    });
  });
}

function setupPortfolioFilters(engine) {
  const filterBtns = document.querySelectorAll('[data-filter]');
  const blocks = document.querySelectorAll('.filter-block');
  const cards = document.querySelectorAll('.work-card');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('is-filter-active'));
      btn.classList.add('is-filter-active');
      const filter = btn.dataset.filter;

      cards.forEach((card) => {
        const categories = (card.dataset.workCat || '').split(' ');
        const match = filter === 'all' || categories.includes(filter);
        card.classList.toggle('is-hidden', !match);
      });

      blocks.forEach((block) => {
        const visibleCards = block.querySelectorAll('.work-card:not(.is-hidden)');
        block.classList.toggle('is-hidden', visibleCards.length === 0);
        const grid = block.querySelector('.sync-triptych__grid, .sync-duo__grid');
        if (grid) {
          grid.classList.toggle('is-filtered', filter !== 'all');
        }
      });

      requestAnimationFrame(() => {
        engine?.refreshLayout();
      });
    });
  });
}

function setupLoupeExplorer() {
  const stage = document.getElementById('loupe-stage');
  const baseImg = document.getElementById('loupe-base-img');
  const lens = document.getElementById('loupe-lens');
  const coordsEl = document.getElementById('loupe-coords');
  const exifEl = document.getElementById('loupe-exif');
  const presets = document.querySelectorAll('.preset-btn');

  if (!stage || !baseImg || !lens) return;

  let currentFilter = 'none';
  let touchDraggingLens = false;
  let lastPct = { x: 50, y: 44 };

  function updateLensBackground() {
    const safeSrc = sanitizeAssetPath(baseImg.getAttribute('src'), './images/work-casa-comfort-2.jpg');
    lens.style.backgroundImage = `url("${safeSrc}")`;
    lens.style.filter = currentFilter;
  }

  function moveLoupe(clientX, clientY, yOffset = 0) {
    const rect = stage.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, clientY + yOffset - rect.top));
    const pctX = (x / Math.max(rect.width, 1)) * 100;
    const pctY = (y / Math.max(rect.height, 1)) * 100;

    lastPct = { x: pctX, y: pctY };
    lens.style.left = `${x}px`;
    lens.style.top = `${y}px`;
    lens.style.backgroundSize = `${rect.width * 2.2}px ${rect.height * 2.2}px`;
    lens.style.backgroundPosition = `${pctX}% ${pctY}%`;

    if (coordsEl) {
      coordsEl.textContent = `X: ${Math.round(pctX)}% • Y: ${Math.round(pctY)}%`;
    }
  }

  function focusLoupeAtPct(pctX, pctY) {
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    moveLoupe(rect.left + (pctX / 100) * rect.width, rect.top + (pctY / 100) * rect.height, 0);
  }

  lens.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') {
      e.stopPropagation();
      touchDraggingLens = true;
      stage.classList.add('is-inspecting');
      updateLensBackground();
      moveLoupe(e.clientX, e.clientY, -28);
    }
  });

  stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') {
      // Tap places pinned 2.2x loupe cleanly without blocking page vertical scroll
      stage.classList.add('is-inspecting');
      updateLensBackground();
      moveLoupe(e.clientX, e.clientY, 0);
      return;
    }
    stage.classList.add('is-inspecting');
    updateLensBackground();
    moveLoupe(e.clientX, e.clientY);
  });

  stage.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'touch') return;
    stage.classList.add('is-inspecting');
    updateLensBackground();
    moveLoupe(e.clientX, e.clientY);
  });

  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') {
      if (!touchDraggingLens) return;
      moveLoupe(e.clientX, e.clientY, -28);
      return;
    }
    if (!stage.classList.contains('is-inspecting')) {
      stage.classList.add('is-inspecting');
    }
    moveLoupe(e.clientX, e.clientY);
  });

  window.addEventListener('pointerup', () => {
    touchDraggingLens = false;
  }, { passive: true });

  stage.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'touch') return;
    stage.classList.remove('is-inspecting');
  });

  stage.addEventListener('pointercancel', () => {
    touchDraggingLens = false;
  });

  presets.forEach((btn) => {
    btn.addEventListener('click', () => {
      presets.forEach((p) => p.classList.remove('is-active'));
      btn.classList.add('is-active');
      const src = sanitizeAssetPath(btn.dataset.presetImg, './images/work-casa-comfort-2.jpg');
      currentFilter = btn.dataset.presetFilter || 'none';
      baseImg.setAttribute('src', src);
      baseImg.style.filter = currentFilter;
      if (exifEl && btn.dataset.presetExif) {
        exifEl.textContent = btn.dataset.presetExif;
      }
      updateLensBackground();

      // Ensure the preview stage is never offscreen above the fold when switching presets on mobile
      const rect = stage.getBoundingClientRect();
      if (rect.top < 64 || rect.bottom > window.innerHeight - 60) {
        smoothScrollToY(rect.top + window.scrollY - 76, 480);
      }
      if (window.matchMedia('(pointer: coarse)').matches) {
        stage.classList.add('is-inspecting');
        focusLoupeAtPct(lastPct.x, lastPct.y);
      }
    });
  });

  updateLensBackground();
  if (window.matchMedia('(pointer: coarse)').matches) {
    stage.classList.add('is-inspecting');
    requestAnimationFrame(() => focusLoupeAtPct(50, 44));
  }
}

function setupLightbox() {
  const lightbox = document.getElementById('lightbox');
  const img = document.getElementById('lightbox__img');
  const title = document.getElementById('lightbox__title');
  const desc = document.getElementById('lightbox__desc');
  const cat = document.getElementById('lightbox__cat');
  const directorEl = document.getElementById('lightbox__director');
  const crewEl = document.getElementById('lightbox__crew');
  const counter = document.getElementById('lightbox__counter');
  const wa = document.getElementById('lightbox__wa');
  const ig = document.getElementById('lightbox__ig');
  const prevBtn = document.getElementById('lightbox__prev');
  const nextBtn = document.getElementById('lightbox__next');
  const galleryItems = Array.from(document.querySelectorAll('.webgl-image[data-lightbox-src]')).sort(
    (a, b) => Number(a.dataset.lightboxIndex || 0) - Number(b.dataset.lightboxIndex || 0)
  );
  const triggers = document.querySelectorAll('[data-lightbox-index]');
  const closers = document.querySelectorAll('[data-close-lightbox]');

  if (!lightbox || galleryItems.length === 0) return;

  let currentIndex = 0;

  function renderSlide(idx) {
    currentIndex = (idx + galleryItems.length) % galleryItems.length;
    const item = galleryItems[currentIndex];
    const src = sanitizeAssetPath(item.dataset.lightboxSrc, './images/post-01-ceo-diretor.jpg');
    const itemTitle = item.dataset.lightboxTitle || 'Projeto Axis Studio';
    const itemDesc = item.dataset.lightboxDesc || '';
    const itemCat = item.dataset.lightboxCat || 'Estúdio';
    const itemDirector = item.dataset.lightboxDirector || 'Félix Limonge';
    const itemCrew = item.dataset.lightboxCrew || 'Equipe Axis Studio';
    const itemIg = sanitizeExternalUrl(item.dataset.lightboxIg);

    img.setAttribute('src', src);
    img.setAttribute('alt', itemTitle);
    title.textContent = itemTitle;
    desc.textContent = itemDesc;
    cat.textContent = itemCat;
    if (directorEl) directorEl.textContent = itemDirector;
    if (crewEl) crewEl.textContent = itemCrew;
    if (ig) ig.setAttribute('href', itemIg);
    if (counter) {
      counter.textContent = `${String(currentIndex + 1).padStart(2, '0')} / ${String(galleryItems.length).padStart(2, '0')}`;
    }
    wa.setAttribute(
      'href',
      sanitizeExternalUrl(
        `https://wa.me/5587996394052?text=${encodeURIComponent(`Olá Axis Studio! Vi "${itemTitle}" no site e quero saber mais sobre este formato.`)}`
      )
    );
  }

  function openAt(idx) {
    panelRegistry.closeDockPopovers?.();
    panelRegistry.closeInspector?.();
    renderSlide(idx);
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.documentElement.style.overflow = '';
  }

  // Touch swipe navigation inside Lightbox
  let touchStartX = 0;
  lightbox.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 1) touchStartX = e.touches[0].clientX;
    },
    { passive: true }
  );
  lightbox.addEventListener(
    'touchend',
    (e) => {
      if (!lightbox.classList.contains('is-open') || e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 48) {
        renderSlide(dx > 0 ? currentIndex - 1 : currentIndex + 1);
      }
    },
    { passive: true }
  );

  triggers.forEach((el) => {
    const idx = Number(el.dataset.lightboxIndex || 0);
    el.addEventListener('click', () => openAt(idx));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openAt(idx);
      }
    });
  });

  prevBtn?.addEventListener('click', () => renderSlide(currentIndex - 1));
  nextBtn?.addEventListener('click', () => renderSlide(currentIndex + 1));
  closers.forEach((el) => el.addEventListener('click', closeLightbox));

  window.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') renderSlide(currentIndex - 1);
    if (e.key === 'ArrowRight') renderSlide(currentIndex + 1);
  });
}

function setupMagneticCursor() {
  const cursor = document.getElementById('studio-cursor');
  const labelEl = document.getElementById('studio-cursor-label');
  if (!cursor || !labelEl || window.matchMedia('(pointer: coarse)').matches) return;

  let cx = -100;
  let cy = -100;
  let tx = -100;
  let ty = -100;

  window.addEventListener(
    'pointermove',
    (e) => {
      tx = e.clientX;
      ty = e.clientY;
      cursor.classList.add('is-visible');

      const target = e.target.closest('[data-cursor]');
      if (target && target.dataset.cursor) {
        labelEl.textContent = target.dataset.cursor;
        cursor.classList.add('has-label');
      } else {
        labelEl.textContent = '';
        cursor.classList.remove('has-label');
      }
    },
    { passive: true }
  );

  document.addEventListener('mouseleave', () => {
    cursor.classList.remove('is-visible');
  });

  function loop() {
    cx += (tx - cx) * 0.22;
    cy += (ty - cy) * 0.22;
    cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%)`;
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

function setupScrollReveals() {
  const items = document.querySelectorAll('.reveal-item');
  if (!items.length || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-revealed'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.02, rootMargin: '60px 0px -10px 0px' }
  );

  items.forEach((el) => observer.observe(el));
}

function setupArchiveIndexPreview() {
  const table = document.getElementById('archive-index-table');
  const preview = document.getElementById('index-floating-preview');
  const previewImg = document.getElementById('index-floating-img');
  if (!table || !preview || !previewImg || window.matchMedia('(pointer: coarse)').matches) return;

  const rows = table.querySelectorAll('[data-preview-img]');
  rows.forEach((row) => {
    row.addEventListener('pointerenter', () => {
      const src = sanitizeAssetPath(row.dataset.previewImg, '');
      if (src) {
        previewImg.setAttribute('src', src);
        preview.classList.add('is-visible');
      }
    });
    row.addEventListener('pointermove', (e) => {
      const x = Math.min(window.innerWidth - 220, e.clientX + 24);
      const y = Math.max(20, Math.min(window.innerHeight - 260, e.clientY - 120));
      preview.style.transform = `translate3d(${x}px, ${y}px, 0) scale(1)`;
    });
    row.addEventListener('pointerleave', () => {
      preview.classList.remove('is-visible');
    });
  });
}

function setupStudioAudio() {
  const btn = document.getElementById('sound-toggle');
  const label = document.getElementById('sound-label');
  if (!btn || !label) return;

  let enabled = false;
  let audioCtx = null;

  function playShutterClick(pitch = 620) {
    if (!enabled) return;
    try {
      if (!audioCtx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        audioCtx = new AudioCtx();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.045);

      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    } catch {
      // Ignore audio errors gracefully
    }
  }

  btn.addEventListener('click', () => {
    enabled = !enabled;
    btn.classList.toggle('is-active', enabled);
    btn.setAttribute('aria-pressed', String(enabled));
    label.textContent = enabled ? 'Som: On' : 'Som: Off';
    if (enabled) playShutterClick(780);
  });

  document.querySelectorAll('.webgl-image, .preset-btn, [data-filter], [data-cam-preset], [data-light-preset]').forEach((el) => {
    el.addEventListener('click', () => playShutterClick(560));
  });
}

function setupGovernanceModal() {
  const modal = document.getElementById('governance-modal');
  const openBtns = document.querySelectorAll('[data-open-governance]');
  const closeBtns = document.querySelectorAll('[data-close-governance]');
  if (!modal || !openBtns.length) return;

  function setOpen(next) {
    if (next) {
      panelRegistry.closeDockPopovers?.();
      panelRegistry.closeInspector?.();
    }
    modal.classList.toggle('is-open', next);
    modal.setAttribute('aria-hidden', String(!next));
    document.documentElement.style.overflow = next ? 'hidden' : '';
  }

  openBtns.forEach((btn) => btn.addEventListener('click', () => setOpen(true)));
  closeBtns.forEach((btn) => btn.addEventListener('click', () => setOpen(false)));
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) setOpen(false);
  });
}

requestAnimationFrame(() => {
  let engine = null;
  try {
    engine = createScrollSyncEngine();
  } catch (err) {
    console.warn('WebGL engine disabled gracefully; using native DOM fallback.', err);
  }
  setupSmoothAnchors();
  setupChapterNavigationAndScrollSpy();
  setupRigInspector(engine);
  setupOverlay();
  setupWebGLControls(engine);
  setupPortfolioFilters(engine);
  setupLoupeExplorer();
  setupLightbox();
  setupMagneticCursor();
  setupScrollReveals();
  setupArchiveIndexPreview();
  setupStudioAudio();
  setupGovernanceModal();
});
