/* ==========================================================================
   ScreenshotIQ Public Content Pages Script
   ========================================================================== */

(() => {
  const { showToast, prefersReducedMotion, observeReveals } = window.ScreenshotIQUI || {
    showToast: () => {},
    prefersReducedMotion: () => false,
    observeReveals: () => {}
  };

  observeReveals(document);

  const shotsGrid = document.getElementById('shots-grid');
  if (shotsGrid) {
    const sidebarButtons = document.querySelectorAll('.sidebar-item-btn[data-filter]');
    const searchInput = document.getElementById('preview-search');
    const searchClearBtn = document.getElementById('search-clear-btn');
    const queryChips = document.querySelectorAll('.query-chip[data-query]');
    const shotCards = Array.from(shotsGrid.querySelectorAll('.shot-card'));
    const resultsMeta = document.getElementById('preview-results-meta');
    const inspectorText = document.getElementById('inspector-text');
    const inspectorDate = document.getElementById('inspector-date');
    const uploadBtn = document.getElementById('preview-upload-btn');

    let activeFilter = 'all';
    let activeQuery = '';

    const updateInspectorFromCard = (card) => {
      if (!card || !inspectorText || !inspectorDate) return;
      shotCards.forEach((item) => item.classList.remove('is-selected'));
      card.classList.add('is-selected');
      inspectorText.textContent = card.getAttribute('data-ocr') || '';
      inspectorDate.textContent = card.getAttribute('data-date') || '';
    };

    const renderEmptyState = (show) => {
      let emptyEl = shotsGrid.querySelector('.shots-empty');
      if (show) {
        if (!emptyEl) {
          emptyEl = document.createElement('div');
          emptyEl.className = 'shots-empty';
          emptyEl.innerHTML =
            '<p>No screenshots match that query in this preview collection.</p>' +
            '<button type="button" class="btn btn-secondary btn-sm" id="reset-preview-btn">Reset Filters</button>';
          shotsGrid.appendChild(emptyEl);

          emptyEl.querySelector('#reset-preview-btn')?.addEventListener('click', () => {
            activeFilter = 'all';
            activeQuery = '';
            if (searchInput) searchInput.value = '';
            syncFilterUI();
            applyPreviewFilters();
          });
        }
      } else if (emptyEl) {
        emptyEl.remove();
      }
    };

    const syncFilterUI = () => {
      sidebarButtons.forEach((btn) => {
        btn.classList.toggle('is-active', btn.getAttribute('data-filter') === activeFilter);
      });
      const normalized = activeQuery.trim().toLowerCase();
      queryChips.forEach((chip) => {
        const chipVal = (chip.getAttribute('data-query') || '').toLowerCase();
        chip.classList.toggle('is-active', normalized !== '' && normalized === chipVal);
      });
      if (searchClearBtn) {
        searchClearBtn.classList.toggle('is-visible', activeQuery.trim().length > 0);
      }
    };

    const applyPreviewFilters = () => {
      const query = activeQuery.trim().toLowerCase();
      let visibleCount = 0;
      let firstVisible = null;
      let selectedStillVisible = false;

      shotCards.forEach((card) => {
        const category = card.getAttribute('data-category') || '';
        const hasReminder = card.getAttribute('data-reminder') === 'true';
        const title = (card.getAttribute('data-title') || '').toLowerCase();
        const ocr = (card.getAttribute('data-ocr') || '').toLowerCase();

        const matchesFilter =
          activeFilter === 'all' ||
          (activeFilter === 'reminders' && hasReminder) ||
          category === activeFilter;

        const matchesQuery =
          query === '' || title.includes(query) || ocr.includes(query) || category.includes(query);

        const isVisible = matchesFilter && matchesQuery;
        card.style.display = isVisible ? '' : 'none';

        if (isVisible) {
          visibleCount += 1;
          if (!prefersReducedMotion()) {
            card.style.setProperty('--enter-delay', `${Math.min(visibleCount - 1, 6) * 35}ms`);
            card.classList.remove('is-filter-enter');
            void card.offsetWidth;
            card.classList.add('is-filter-enter');
          }
          if (!firstVisible) firstVisible = card;
          if (card.classList.contains('is-selected')) selectedStillVisible = true;
        } else {
          card.classList.remove('is-filter-enter');
        }
      });

      if (resultsMeta) {
        resultsMeta.textContent = `Showing ${visibleCount} of ${shotCards.length} captures`;
      }

      renderEmptyState(visibleCount === 0);

      if (visibleCount === 0) {
        if (inspectorText) inspectorText.textContent = 'No capture selected — try clearing your search filter.';
        if (inspectorDate) inspectorDate.textContent = '';
      } else if (!selectedStillVisible && firstVisible) {
        updateInspectorFromCard(firstVisible);
      }
    };

    sidebarButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.getAttribute('data-filter') || 'all';
        syncFilterUI();
        applyPreviewFilters();
      });
    });

    searchInput?.addEventListener('input', () => {
      activeQuery = searchInput.value;
      syncFilterUI();
      applyPreviewFilters();
    });

    searchClearBtn?.addEventListener('click', () => {
      activeQuery = '';
      if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
      }
      syncFilterUI();
      applyPreviewFilters();
    });

    queryChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const val = chip.getAttribute('data-query') || '';
        if (activeQuery.trim().toLowerCase() === val.toLowerCase()) {
          activeQuery = '';
        } else {
          activeQuery = val;
          activeFilter = 'all';
        }
        if (searchInput) searchInput.value = activeQuery;
        syncFilterUI();
        applyPreviewFilters();
      });
    });

    shotCards.forEach((card) => {
      card.addEventListener('click', () => updateInspectorFromCard(card));
    });

    uploadBtn?.addEventListener('click', () => {
      showToast('Sign in or create an account to upload and index your own screenshots.');
    });

    document.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        if (!searchInput) return;
        event.preventDefault();
        searchInput.focus();
        searchInput.select();
      }
    });
  }

  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    const contactStatus = document.getElementById('contact-status');
    const contactName = document.getElementById('contact-name');
    const contactEmail = document.getElementById('contact-email');
    const contactMessage = document.getElementById('contact-message');
    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    contactForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!contactStatus) return;

      const nameVal = (contactName?.value || '').trim();
      const emailVal = (contactEmail?.value || '').trim();
      const messageVal = (contactMessage?.value || '').trim();

      contactStatus.className = 'contact-status';

      if (nameVal.length < 2 || !EMAIL_REGEX.test(emailVal) || messageVal.length < 5) {
        contactStatus.classList.add('is-visible', 'contact-status--error');
        contactStatus.textContent = 'Please provide your name, a valid email address, and a brief message.';
        return;
      }

      contactStatus.classList.add('is-visible', 'contact-status--success');
      contactStatus.textContent = `Thanks, ${nameVal}. Your message has been prepared for hello@screenshotiq.app.`;
      contactForm.reset();
    });
  }
})();
