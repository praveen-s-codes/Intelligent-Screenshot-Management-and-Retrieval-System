/* ==========================================================================
   ScreenshotIQ Shared UI Interactions
   Navigation, Page Transitions, Footer Modals, Language Switcher & Toast
   ========================================================================== */

(() => {
  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const clearEnteringState = () => {
    document.body.classList.remove('page-entering', 'page-leaving');
  };

  const observeReveals = (root = document) => {
    const items = Array.from(root.querySelectorAll('[data-reveal]:not(.is-revealed)'));
    if (items.length === 0) return;

    const revealVisibleNow = () => {
      const vh = window.innerHeight || document.documentElement.clientHeight;
      items.forEach((el) => {
        if (el.classList.contains('is-revealed')) return;
        const rect = el.getBoundingClientRect();
        if (rect.top < vh * 0.96) {
          el.classList.add('is-revealed');
        }
      });
    };

    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-revealed'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-revealed');
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -20px 0px' }
    );
    items.forEach((el) => observer.observe(el));

    let revealRaf = 0;
    const scheduleRevealCheck = () => {
      if (revealRaf) return;
      revealRaf = requestAnimationFrame(() => {
        revealRaf = 0;
        revealVisibleNow();
      });
    };

    window.addEventListener('scroll', scheduleRevealCheck, { passive: true });
    window.addEventListener('resize', scheduleRevealCheck, { passive: true });
    requestAnimationFrame(revealVisibleNow);
  };

  const staggerChildren = (root, selector, stepMs = 30, maxItems = 8) => {
    if (!root || prefersReducedMotion()) return;
    const nodes = root.querySelectorAll(selector);
    nodes.forEach((el, idx) => {
      if (idx >= maxItems) return;
      el.style.setProperty('--enter-delay', `${idx * stepMs}ms`);
      el.classList.remove('ui-stagger-item');
      void el.offsetWidth;
      el.classList.add('ui-stagger-item');
    });
  };

  const animateCountUp = (el, targetVal, suffixHtml = '') => {
    if (!el) return;
    const num = Number(targetVal);
    if (!Number.isFinite(num) || prefersReducedMotion() || num <= 0) {
      el.innerHTML = `${escapeHtmlText(String(targetVal))}${suffixHtml}`;
      return;
    }
    const duration = 420;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = Math.round(eased * num);
      el.innerHTML = `${current}${suffixHtml}`;
      if (t < 1) requestAnimationFrame(tick);
      else el.innerHTML = `${num}${suffixHtml}`;
    };
    requestAnimationFrame(tick);
  };

  const escapeHtmlText = (v) =>
    String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const initScrollProgressBar = () => {
    if (document.body.classList.contains('dash-body') || prefersReducedMotion()) return;
    let track = document.querySelector('.scroll-progress-track');
    if (!track) {
      track = document.createElement('div');
      track.className = 'scroll-progress-track';
      track.setAttribute('aria-hidden', 'true');
      track.innerHTML = '<div class="scroll-progress-fill"></div>';
      document.body.appendChild(track);
    }
    const fill = track.querySelector('.scroll-progress-fill');
    let rafPending = false;
    const updateProgress = () => {
      rafPending = false;
      const doc = document.documentElement;
      const scrollable = Math.max(1, doc.scrollHeight - window.innerHeight);
      const ratio = doc.scrollHeight <= window.innerHeight + 20 ? 0 : Math.min(1, Math.max(0, window.scrollY / scrollable));
      if (fill) fill.style.setProperty('--scroll-progress', ratio.toFixed(4));
    };
    window.addEventListener(
      'scroll',
      () => {
        if (rafPending) return;
        rafPending = true;
        requestAnimationFrame(updateProgress);
      },
      { passive: true }
    );
    updateProgress();
  };

  const dialogExitTimers = new WeakMap();

  const openDialog = (backdropEl) => {
    if (!backdropEl) return;
    const pendingTimer = dialogExitTimers.get(backdropEl);
    if (pendingTimer) {
      window.clearTimeout(pendingTimer);
      dialogExitTimers.delete(backdropEl);
    }
    backdropEl.removeAttribute('hidden');
    backdropEl.classList.remove('is-closing');
    void backdropEl.offsetWidth;
    backdropEl.classList.add('is-open');
  };

  const closeDialog = (backdropEl, afterClose) => {
    if (!backdropEl) return;
    backdropEl.classList.remove('is-open');
    if (prefersReducedMotion()) {
      backdropEl.classList.remove('is-closing');
      backdropEl.setAttribute('hidden', '');
      afterClose?.();
      return;
    }
    backdropEl.classList.add('is-closing');
    const prevTimer = dialogExitTimers.get(backdropEl);
    if (prevTimer) window.clearTimeout(prevTimer);
    const timer = window.setTimeout(() => {
      backdropEl.classList.remove('is-closing');
      backdropEl.setAttribute('hidden', '');
      dialogExitTimers.delete(backdropEl);
      afterClose?.();
    }, 185);
    dialogExitTimers.set(backdropEl, timer);
  };

  window.addEventListener('DOMContentLoaded', () => {
    requestAnimationFrame(clearEnteringState);
    if (window.ScreenshotIQI18n) {
      window.ScreenshotIQI18n.applyTranslations();
    }
    observeReveals(document);
    initScrollProgressBar();
  });
  window.addEventListener('pageshow', () => {
    clearEnteringState();
    observeReveals(document);
  });

  // Language switcher buttons (in footer on public pages & Settings in workspace)
  document.addEventListener('click', (event) => {
    const langBtn = event.target.closest('[data-set-lang]');
    if (!langBtn || !window.ScreenshotIQPrefs) return;
    const lang = langBtn.getAttribute('data-set-lang');
    window.ScreenshotIQPrefs.setLanguage(lang);
  });

  // Smooth cross-page transitions for internal links
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-page-transition]');
    if (!link) return;

    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0 ||
      link.target === '_blank'
    ) {
      return;
    }

    const href = link.getAttribute('href');
    if (!href || href.startsWith('#')) return;

    const targetUrl = new URL(link.href, window.location.href);
    const currentUrl = new URL(window.location.href);
    if (
      targetUrl.pathname === currentUrl.pathname &&
      targetUrl.search === currentUrl.search &&
      targetUrl.hash
    ) {
      return;
    }

    if (prefersReducedMotion()) return;

    event.preventDefault();
    document.body.classList.add('page-leaving');
    window.setTimeout(() => {
      window.location.href = link.href;
    }, 170);
  });

  // Sticky glass header scroll elevation
  const siteHeader = document.getElementById('site-header');
  const updateHeaderScroll = () => {
    if (!siteHeader) return;
    siteHeader.classList.toggle('is-scrolled', window.scrollY > 12);
  };
  window.addEventListener('scroll', updateHeaderScroll, { passive: true });
  updateHeaderScroll();

  // Mobile navigation drawer
  const navToggle = document.getElementById('nav-toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');

  let drawerCloseTimer = null;

  const closeMobileDrawer = () => {
    if (!navToggle || !mobileDrawer) return;
    if (drawerCloseTimer) window.clearTimeout(drawerCloseTimer);
    mobileDrawer.classList.remove('is-open');
    mobileDrawer.setAttribute('aria-hidden', 'true');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open navigation menu');
    if (prefersReducedMotion()) {
      mobileDrawer.classList.remove('is-closing');
      return;
    }
    mobileDrawer.classList.add('is-closing');
    drawerCloseTimer = window.setTimeout(() => {
      mobileDrawer.classList.remove('is-closing');
      drawerCloseTimer = null;
    }, 220);
  };

  if (navToggle && mobileDrawer) {
    navToggle.addEventListener('click', () => {
      const currentlyOpen = mobileDrawer.classList.contains('is-open');
      if (currentlyOpen) {
        closeMobileDrawer();
      } else {
        if (drawerCloseTimer) window.clearTimeout(drawerCloseTimer);
        mobileDrawer.classList.remove('is-closing');
        void mobileDrawer.offsetWidth;
        mobileDrawer.classList.add('is-open');
        mobileDrawer.setAttribute('aria-hidden', 'false');
        navToggle.setAttribute('aria-expanded', 'true');
        navToggle.setAttribute('aria-label', 'Close navigation menu');
      }
    });

    mobileDrawer.querySelectorAll('a').forEach((anchor) => {
      anchor.addEventListener('click', closeMobileDrawer);
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 960) closeMobileDrawer();
    });
  }

  // Toast helper
  const toastEl = document.getElementById('toast-banner');
  let toastTimer = null;

  const showToast = (message, kind = 'default') => {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.remove('toast-banner--success', 'toast-banner--error');
    if (kind === 'success') toastEl.classList.add('toast-banner--success');
    else if (kind === 'error') toastEl.classList.add('toast-banner--error');
    toastEl.classList.add('is-visible');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 3400);
  };

  // Footer Info Modal
  const modalBackdrop = document.getElementById('info-modal');
  const modalTitle = document.getElementById('info-modal-title');
  const modalBody = document.getElementById('info-modal-body');
  const modalClose = document.getElementById('info-modal-close');
  let lastTriggerEl = null;

  const MODAL_CONTENT = {
    privacy: {
      title: 'Privacy Commitment',
      paragraphs: [
        'Your screenshots often contain personal receipts, travel confirmations, and internal work notes. ScreenshotIQ keeps every upload private to your account.',
        'We do not sell personal data, show third-party advertising trackers, or use your uploaded images to train public models.'
      ]
    },
    security: {
      title: 'Storage & Encryption',
      paragraphs: [
        'All screenshot transfers are encrypted in transit with TLS, and stored archives remain isolated behind authenticated workspace access controls.',
        'Extracted text indexes live alongside your encrypted archive so smart search remains fast without exposing raw files.'
      ]
    },
    terms: {
      title: 'Data Portability',
      paragraphs: [
        'Your visual archive always belongs to you. Export organized folders, original image assets, and extracted text metadata in standard formats at any time.',
        'Deleting a collection or closing an account permanently removes the stored screenshots and search index.'
      ]
    }
  };

  const closeModal = () => {
    if (!modalBackdrop) return;
    closeDialog(modalBackdrop, () => {
      if (lastTriggerEl) lastTriggerEl.focus();
    });
  };

  const openModal = (key, trigger) => {
    if (!modalBackdrop || !modalTitle || !modalBody) return;
    const entry = MODAL_CONTENT[key];
    if (!entry) return;

    lastTriggerEl = trigger || null;
    modalTitle.textContent = entry.title;
    modalBody.innerHTML = '';
    entry.paragraphs.forEach((text) => {
      const p = document.createElement('p');
      p.textContent = text;
      modalBody.appendChild(p);
    });

    openDialog(modalBackdrop);
    if (modalClose) modalClose.focus();
  };

  document.querySelectorAll('[data-modal-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openModal(btn.getAttribute('data-modal-target'), btn);
    });
  });

  modalClose?.addEventListener('click', closeModal);
  modalBackdrop?.addEventListener('click', (event) => {
    if (event.target === modalBackdrop) closeModal();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeMobileDrawer();
      if (modalBackdrop && modalBackdrop.classList.contains('is-open')) {
        closeModal();
      }
    }
  });

  window.ScreenshotIQUI = {
    showToast,
    prefersReducedMotion,
    observeReveals,
    staggerChildren,
    animateCountUp,
    openDialog,
    closeDialog
  };
})();
