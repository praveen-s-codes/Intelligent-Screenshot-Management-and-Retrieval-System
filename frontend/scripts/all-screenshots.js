/* ==========================================================================
   ScreenshotIQ All Screenshots Library Controller
   Uses shared ScreenshotIQChrome & ScreenshotIQService (Zero Duplication).
   ========================================================================== */

(() => {
  const Service = window.ScreenshotIQService;
  const ChromeFactory = window.ScreenshotIQChrome;
  const UI = window.ScreenshotIQUI || { showToast: () => {}, prefersReducedMotion: () => false };
  const I18n = window.ScreenshotIQI18n;
  if (!Service || !ChromeFactory) return;

  const { escapeHtml, getCategoryObj, highlightMatches, renderThumbnailVisual } = Service;
  const t = (key, fallback) => (I18n ? I18n.t(key, fallback) : fallback);

  let workspace = Service.loadWorkspaceState();
  let viewMode = 'grid';
  let isLoading = !UI.prefersReducedMotion();
  let loadError = '';
  let selectedIds = new Set();
  let detailShotId = null;

  const filters = {
    query: '',
    category: 'all',
    dateRange: 'all',
    dateFrom: '',
    dateTo: '',
    favoritesOnly: false,
    recentlyUploadedOnly: false,
    hasTextOnly: false,
    hasRemindersOnly: false,
    sortBy: 'newest'
  };

  const countPill = document.getElementById('library-count-pill');
  const matchSummary = document.getElementById('library-match-summary');
  const galleryContainer = document.getElementById('library-gallery-container');
  const errorBanner = document.getElementById('library-error-banner');
  const errorText = document.getElementById('library-error-text');

  const searchInput = document.getElementById('library-search-input');
  const searchClearBtn = document.getElementById('library-search-clear');
  const recentRow = document.getElementById('library-recent-row');

  const filterToolbar = document.getElementById('filter-toolbar');
  const filterCatSelect = document.getElementById('filter-category');
  const filterDateSelect = document.getElementById('filter-date');
  const filterSortSelect = document.getElementById('filter-sort');
  const customDateRow = document.getElementById('custom-date-row');
  const filterDateFrom = document.getElementById('filter-date-from');
  const filterDateTo = document.getElementById('filter-date-to');
  const clearFiltersBtn = document.getElementById('clear-filters-btn');
  const mobileFilterToggle = document.getElementById('mobile-filter-toggle');

  const viewGridBtn = document.getElementById('view-grid-btn');
  const viewListBtn = document.getElementById('view-list-btn');
  const bulkBar = document.getElementById('bulk-actions-bar');
  const bulkCountBadge = document.getElementById('bulk-selected-count');

  const saveAndRefresh = (logMsg) => {
    try {
      if (logMsg) {
        workspace.activity.unshift({ id: `act-${Date.now()}`, text: logMsg, time: 'Just now' });
        workspace.activity = workspace.activity.slice(0, 30);
      }
      Service.saveWorkspaceState(workspace);
      loadError = '';
    } catch {
      loadError = 'Storage sync encountered a local browser limit.';
    }
    chrome.updateBadgesAndNotifs();
    renderGallery();
  };

  const chrome = ChromeFactory.initWorkspaceChrome({
    getWorkspace: () => workspace,
    onWorkspaceMutated: saveAndRefresh,
    onSearchTrigger: () => {
      searchInput?.focus();
      searchInput?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });

  const initFilterControls = () => {
    if (filterCatSelect) {
      const current = filterCatSelect.value || 'all';
      filterCatSelect.innerHTML = [
        '<option value="all">All Categories</option>',
        ...Service.CATEGORIES.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(getCategoryObj(c.id).displayName)}</option>`)
      ].join('');
      filterCatSelect.value = current;
    }
  };

  const getFilteredItems = () =>
    Service.filterAndSortScreenshots(workspace.screenshots, filters, workspace.reminders, workspace.dateCandidates);

  const hasActiveFilters = () =>
    Boolean(filters.query.trim()) ||
    filters.category !== 'all' ||
    filters.dateRange !== 'all' ||
    filters.favoritesOnly ||
    filters.recentlyUploadedOnly ||
    filters.hasTextOnly ||
    filters.hasRemindersOnly;

  const syncFilterToolbarUI = (visibleCount) => {
    const total = workspace.screenshots.length;
    if (countPill) countPill.textContent = `${total} ${total === 1 ? 'screenshot' : 'screenshots'}`;
    if (matchSummary) {
      matchSummary.textContent = visibleCount === total ? `Showing all ${total} screenshots` : `Showing ${visibleCount} of ${total} screenshots`;
    }
    clearFiltersBtn?.classList.toggle('is-visible', hasActiveFilters());
    searchClearBtn?.classList.toggle('is-visible', Boolean(filters.query.trim()));
    customDateRow?.classList.toggle('is-visible', filters.dateRange === 'custom');

    document.querySelectorAll('[data-attr-filter]').forEach((btn) => {
      btn.classList.toggle('is-active', Boolean(filters[btn.getAttribute('data-attr-filter')]));
    });

    const trimmedQuery = filters.query.trim().toLowerCase();
    document.querySelectorAll('[data-lib-query]').forEach((chip) => {
      const qVal = (chip.getAttribute('data-lib-query') || '').toLowerCase();
      chip.classList.toggle('is-active', Boolean(trimmedQuery) && trimmedQuery === qVal);
    });
  };

  const renderRecentSearches = () => {
    if (!recentRow) return;
    const recent = workspace.recentSearches || [];
    if (recent.length === 0) {
      recentRow.innerHTML = '';
      return;
    }
    recentRow.innerHTML = `
      <span class="chip-group-label">Recent:</span>
      ${recent.slice(0, 5).map((term) => `<button type="button" class="recent-search-chip" data-lib-query="${escapeHtml(term)}">${escapeHtml(term)}</button>`).join('')}
    `;
    recentRow.querySelectorAll('[data-lib-query]').forEach((btn) => {
      btn.addEventListener('click', () => applySearchQuery(btn.getAttribute('data-lib-query') || ''));
    });
  };

  const syncBulkBar = (visibleItems) => {
    const existingIds = new Set(workspace.screenshots.map((s) => s.id));
    for (const id of Array.from(selectedIds)) {
      if (!existingIds.has(id)) selectedIds.delete(id);
    }

    const count = selectedIds.size;
    bulkBar?.classList.toggle('is-visible', count > 0);
    if (bulkCountBadge) bulkCountBadge.textContent = `${count} selected`;
    galleryContainer?.classList.toggle('is-selection-mode', count > 0);

    const selectAllBtn = document.getElementById('bulk-select-all-btn');
    if (selectAllBtn) {
      const allVisibleSelected = visibleItems.length > 0 && visibleItems.every((s) => selectedIds.has(s.id));
      selectAllBtn.textContent = allVisibleSelected ? 'Deselect Visible' : 'Select All';
    }
  };

  const renderGridCard = (shot) => {
    const cat = getCategoryObj(shot.category);
    const isSelected = selectedIds.has(shot.id);
    return `
      <article class="shot-tile ${isSelected ? 'is-selected' : ''}" data-shot-id="${escapeHtml(shot.id)}">
        <div class="shot-media-box shot-media-box--preserve" data-open-shot="${escapeHtml(shot.id)}">
          <label class="shot-select-box" title="Select screenshot" onclick="event.stopPropagation()">
            <input type="checkbox" data-select-shot="${escapeHtml(shot.id)}" ${isSelected ? 'checked' : ''} aria-label="Select ${escapeHtml(shot.title)}" />
          </label>
          ${renderThumbnailVisual(shot)}
          <div class="shot-hover-overlay">
            <span class="overlay-open-pill">Preview</span>
            <div class="overlay-actions-row">
              <button type="button" class="tile-icon-btn ${shot.favorite ? 'is-favorited' : ''}" data-toggle-fav="${escapeHtml(shot.id)}" aria-label="Toggle favorite">
                <svg viewBox="0 0 24 24" fill="${shot.favorite ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
              </button>
            </div>
          </div>
        </div>
        <div class="shot-tile-body">
          <div class="shot-tile-title-row">
            <div class="shot-tile-title" data-open-shot="${escapeHtml(shot.id)}">${highlightMatches(shot.title, filters.query)}</div>
            <div class="shot-menu-wrap">
              <button type="button" class="tile-icon-btn" data-shot-menu-btn aria-label="More options"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/></svg></button>
              <div class="shot-context-menu">
                <button type="button" class="menu-action-btn" data-open-shot="${escapeHtml(shot.id)}">Quick preview</button>
                <a href="screenshot-details.html?id=${encodeURIComponent(shot.id)}" class="menu-action-btn" data-page-transition>Open details page</a>
                <button type="button" class="menu-action-btn" data-toggle-fav="${escapeHtml(shot.id)}">${shot.favorite ? 'Remove favorite' : 'Add to favorites'}</button>
                <button type="button" class="menu-action-btn" data-single-delete="${escapeHtml(shot.id)}" style="color:var(--status-error);">Delete</button>
              </div>
            </div>
          </div>
          <p class="shot-tile-ocr">${highlightMatches(shot.extractedText, filters.query)}</p>
          <div class="shot-tile-footer">
            <span class="cat-badge cat-badge--${escapeHtml(cat.id)}">${escapeHtml(cat.displayName)}</span>
            <span class="shot-tile-date">${escapeHtml(shot.uploadDate)}</span>
          </div>
        </div>
      </article>
    `;
  };

  const renderListRow = (shot) => {
    const cat = getCategoryObj(shot.category);
    const isSelected = selectedIds.has(shot.id);
    return `
      <article class="shot-list-row ${isSelected ? 'is-selected' : ''}" data-shot-id="${escapeHtml(shot.id)}">
        <input type="checkbox" class="checkbox-input" data-select-shot="${escapeHtml(shot.id)}" ${isSelected ? 'checked' : ''} aria-label="Select ${escapeHtml(shot.title)}" />
        <div class="list-thumb-box" data-open-shot="${escapeHtml(shot.id)}">${renderThumbnailVisual(shot)}</div>
        <div class="list-main-info" data-open-shot="${escapeHtml(shot.id)}">
          <div class="list-main-title">${highlightMatches(shot.title, filters.query)}</div>
          <div class="list-main-ocr">${highlightMatches(shot.extractedText, filters.query)}</div>
        </div>
        <div class="list-cat-col"><span class="cat-badge cat-badge--${escapeHtml(cat.id)}">${escapeHtml(cat.displayName)}</span></div>
        <div class="list-date-col mono-meta" style="color:var(--ink-muted);">${escapeHtml(shot.uploadDate)}</div>
        <div class="list-row-actions">
          <button type="button" class="tile-icon-btn ${shot.favorite ? 'is-favorited' : ''}" data-toggle-fav="${escapeHtml(shot.id)}" aria-label="Toggle favorite"><svg viewBox="0 0 24 24" fill="${shot.favorite ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg></button>
          <button type="button" class="btn btn-secondary btn-sm" style="min-height:30px;padding:0 10px;font-size:12px;" data-open-shot="${escapeHtml(shot.id)}">Preview</button>
          <button type="button" class="tile-icon-btn" data-single-delete="${escapeHtml(shot.id)}" aria-label="Delete screenshot" style="color:var(--status-error);"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/></svg></button>
        </div>
      </article>
    `;
  };

  const renderGallery = () => {
    if (!galleryContainer) return;

    if (errorBanner && errorText) {
      errorBanner.classList.toggle('is-visible', Boolean(loadError));
      errorText.textContent = loadError;
    }

    if (isLoading) {
      syncFilterToolbarUI(workspace.screenshots.length);
      galleryContainer.innerHTML = `<div class="skeleton-grid" aria-label="Loading screenshots">${'<div class="skeleton-card"></div>'.repeat(4)}</div>`;
      return;
    }

    const items = getFilteredItems();
    syncFilterToolbarUI(items.length);
    syncBulkBar(items);

    if (workspace.screenshots.length === 0) {
      galleryContainer.innerHTML = `
        <div class="empty-state-box">
          <h3>${escapeHtml(t('lib.emptyTitle', 'Your screenshot library is waiting.'))}</h3>
          <p>${escapeHtml(t('lib.emptySub', 'Upload your first screenshots and start organizing your digital memories.'))}</p>
          <div style="margin-top:18px;"><button type="button" class="btn btn-primary btn-lg" id="empty-upload-cta">${escapeHtml(t('tb.uploadMany', 'Upload Screenshots'))}</button></div>
        </div>
      `;
      document.getElementById('empty-upload-cta')?.addEventListener('click', () => chrome.openUploadModal());
      return;
    }

    if (items.length === 0) {
      const hasSearch = Boolean(filters.query.trim());
      galleryContainer.innerHTML = `
        <div class="empty-state-box">
          <h3>${hasSearch ? 'No matching search results' : 'No screenshots match these filters'}</h3>
          <p>${hasSearch ? `No captures matched "${escapeHtml(filters.query.trim())}" with the active filters.` : 'Try broadening your category, date range, or attribute toggles.'}</p>
          <div style="margin-top:16px;display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
            ${hasSearch ? '<button type="button" class="btn btn-secondary btn-sm" id="empty-clear-search">Clear Search</button>' : ''}
            <button type="button" class="btn btn-primary btn-sm" id="empty-clear-all">${escapeHtml(t('lib.clearAll', 'Clear All Filters'))}</button>
          </div>
        </div>
      `;
      document.getElementById('empty-clear-search')?.addEventListener('click', () => applySearchQuery(''));
      document.getElementById('empty-clear-all')?.addEventListener('click', resetAllFilters);
      return;
    }

    galleryContainer.innerHTML =
      viewMode === 'grid'
        ? `<div class="library-grid">${items.map(renderGridCard).join('')}</div>`
        : `<div class="library-list">${items.map(renderListRow).join('')}</div>`;

    bindGalleryEvents();
    window.ScreenshotIQUI?.staggerChildren?.(galleryContainer, '.shot-tile, .shot-list-row', 32, 14);
  };

  const bindGalleryEvents = () => {
    galleryContainer.querySelectorAll('[data-select-shot]').forEach((cb) => {
      cb.addEventListener('change', (e) => {
        e.stopPropagation();
        const id = cb.getAttribute('data-select-shot');
        if (!id) return;
        if (cb.checked) selectedIds.add(id);
        else selectedIds.delete(id);
        renderGallery();
      });
    });

    galleryContainer.querySelectorAll('[data-open-shot]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('.shot-select-box') || e.target.closest('[data-toggle-fav]') || e.target.closest('[data-shot-menu-btn]') || e.target.closest('[data-single-delete]')) return;
        openDetailDrawer(el.getAttribute('data-open-shot'));
      });
    });

    galleryContainer.querySelectorAll('[data-toggle-fav]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const shot = workspace.screenshots.find((s) => s.id === btn.getAttribute('data-toggle-fav'));
        if (!shot) return;
        shot.favorite = !shot.favorite;
        saveAndRefresh(`${shot.favorite ? 'Favorited' : 'Unfavorited'} "${shot.title}"`);
      });
    });

    galleryContainer.querySelectorAll('[data-shot-menu-btn]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const menu = btn.closest('.shot-menu-wrap')?.querySelector('.shot-context-menu');
        document.querySelectorAll('.shot-context-menu.is-open').forEach((m) => {
          if (m !== menu) m.classList.remove('is-open');
        });
        menu?.classList.toggle('is-open');
      });
    });

    galleryContainer.querySelectorAll('[data-single-delete]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const shot = workspace.screenshots.find((s) => s.id === btn.getAttribute('data-single-delete'));
        if (shot) confirmDeleteShots([shot.id], `Move "${shot.title}" to Trash?`);
      });
    });
  };

  const applySearchQuery = (val) => {
    filters.query = val;
    if (searchInput) searchInput.value = val;
    renderGallery();
  };

  const resetAllFilters = () => {
    filters.query = '';
    filters.category = 'all';
    filters.dateRange = 'all';
    filters.dateFrom = '';
    filters.dateTo = '';
    filters.favoritesOnly = false;
    filters.recentlyUploadedOnly = false;
    filters.hasTextOnly = false;
    filters.hasRemindersOnly = false;
    if (searchInput) searchInput.value = '';
    if (filterCatSelect) filterCatSelect.value = 'all';
    if (filterDateSelect) filterDateSelect.value = 'all';
    if (filterDateFrom) filterDateFrom.value = '';
    if (filterDateTo) filterDateTo.value = '';
    renderGallery();
  };

  searchInput?.addEventListener('input', () => {
    filters.query = searchInput.value;
    renderGallery();
  });

  searchInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && filters.query.trim()) {
      const term = filters.query.trim();
      if (!workspace.recentSearches.includes(term)) {
        workspace.recentSearches.unshift(term);
        workspace.recentSearches = workspace.recentSearches.slice(0, 6);
        Service.saveWorkspaceState(workspace);
        renderRecentSearches();
      }
    }
  });

  searchClearBtn?.addEventListener('click', () => {
    applySearchQuery('');
    searchInput?.focus();
  });

  document.querySelectorAll('#library-suggestions-row [data-lib-query]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const q = btn.getAttribute('data-lib-query') || '';
      applySearchQuery(q);
      if (q && !workspace.recentSearches.includes(q)) {
        workspace.recentSearches.unshift(q);
        workspace.recentSearches = workspace.recentSearches.slice(0, 6);
        Service.saveWorkspaceState(workspace);
        renderRecentSearches();
      }
    });
  });

  filterCatSelect?.addEventListener('change', () => {
    filters.category = filterCatSelect.value;
    renderGallery();
  });
  filterDateSelect?.addEventListener('change', () => {
    filters.dateRange = filterDateSelect.value;
    renderGallery();
  });
  filterDateFrom?.addEventListener('change', () => {
    filters.dateFrom = filterDateFrom.value;
    renderGallery();
  });
  filterDateTo?.addEventListener('change', () => {
    filters.dateTo = filterDateTo.value;
    renderGallery();
  });
  filterSortSelect?.addEventListener('change', () => {
    filters.sortBy = filterSortSelect.value;
    renderGallery();
  });
  document.querySelectorAll('[data-attr-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-attr-filter');
      filters[key] = !filters[key];
      renderGallery();
    });
  });
  clearFiltersBtn?.addEventListener('click', resetAllFilters);
  mobileFilterToggle?.addEventListener('click', () => {
    const expanded = filterToolbar?.classList.toggle('is-filters-expanded');
    mobileFilterToggle.setAttribute('aria-expanded', String(Boolean(expanded)));
  });

  const setViewMode = (mode) => {
    viewMode = mode;
    viewGridBtn?.classList.toggle('is-active', mode === 'grid');
    viewGridBtn?.setAttribute('aria-pressed', String(mode === 'grid'));
    viewListBtn?.classList.toggle('is-active', mode === 'list');
    viewListBtn?.setAttribute('aria-pressed', String(mode === 'list'));
    renderGallery();
  };
  viewGridBtn?.addEventListener('click', () => setViewMode('grid'));
  viewListBtn?.addEventListener('click', () => setViewMode('list'));

  document.getElementById('header-upload-btn')?.addEventListener('click', () => chrome.openUploadModal());

  // Bulk Action Modal
  const actionBackdrop = document.getElementById('action-modal-backdrop');
  const actionTitle = document.getElementById('action-modal-title');
  const actionBody = document.getElementById('action-modal-body');

  const closeActionModal = () => {
    if (UI.closeDialog) {
      UI.closeDialog(actionBackdrop, chrome.syncScrollLock);
    } else {
      actionBackdrop?.classList.remove('is-open');
      actionBackdrop?.setAttribute('hidden', '');
      chrome.syncScrollLock();
    }
  };

  const openActionModal = (title, html) => {
    if (!actionBackdrop || !actionTitle || !actionBody) return;
    actionTitle.textContent = title;
    actionBody.innerHTML = html;
    if (UI.openDialog) UI.openDialog(actionBackdrop);
    else {
      actionBackdrop.removeAttribute('hidden');
      actionBackdrop.classList.add('is-open');
    }
    chrome.syncScrollLock();
  };

  document.getElementById('action-modal-close')?.addEventListener('click', closeActionModal);
  actionBackdrop?.addEventListener('click', (e) => {
    if (e.target === actionBackdrop) closeActionModal();
  });

  const confirmDeleteShots = (ids, promptText) => {
    openActionModal(
      'Confirm Delete',
      `<p style="font-size:14px;color:var(--ink-secondary);line-height:1.55;">${escapeHtml(promptText)} They can still be restored later from Trash.</p>
       <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px;">
         <button type="button" class="btn btn-ghost btn-sm" id="action-cancel-btn">Cancel</button>
         <button type="button" class="btn btn-primary btn-sm" id="action-confirm-delete" style="background:var(--status-error);">Move to Trash</button>
       </div>`
    );
    document.getElementById('action-cancel-btn')?.addEventListener('click', closeActionModal);
    document.getElementById('action-confirm-delete')?.addEventListener('click', () => {
      const idSet = new Set(ids);
      const deletedDate = new Date().toISOString().slice(0, 10);
      const moved = workspace.screenshots.filter((s) => idSet.has(s.id)).map((s) => ({ ...s, deletedAt: deletedDate }));
      workspace.screenshots = workspace.screenshots.filter((s) => !idSet.has(s.id));
      workspace.trash.unshift(...moved);
      moved.forEach((s) => selectedIds.delete(s.id));
      if (detailShotId && idSet.has(detailShotId)) closeDetailDrawer();
      closeActionModal();
      saveAndRefresh(`Moved ${moved.length} ${moved.length === 1 ? 'screenshot' : 'screenshots'} to Trash`);
      UI.showToast(`Moved ${moved.length} ${moved.length === 1 ? 'item' : 'items'} to Trash.`);
    });
  };

  document.getElementById('bulk-select-all-btn')?.addEventListener('click', () => {
    const visible = getFilteredItems();
    const allSelected = visible.length > 0 && visible.every((s) => selectedIds.has(s.id));
    if (allSelected) visible.forEach((s) => selectedIds.delete(s.id));
    else visible.forEach((s) => selectedIds.add(s.id));
    renderGallery();
  });
  document.getElementById('bulk-clear-btn')?.addEventListener('click', () => {
    selectedIds.clear();
    renderGallery();
  });
  document.getElementById('bulk-favorite-btn')?.addEventListener('click', () => {
    let count = 0;
    workspace.screenshots.forEach((s) => {
      if (selectedIds.has(s.id)) {
        s.favorite = true;
        count += 1;
      }
    });
    selectedIds.clear();
    saveAndRefresh(`Added ${count} screenshots to Favorites`);
    UI.showToast(`${count} ${count === 1 ? 'screenshot' : 'screenshots'} added to Favorites.`);
  });
  document.getElementById('bulk-category-btn')?.addEventListener('click', () => {
    const catOptions = Service.CATEGORIES.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(getCategoryObj(c.id).displayName)}</option>`).join('');
    openActionModal(
      'Change Category',
      `<div class="detail-field"><label for="bulk-cat-select">Assign category to ${selectedIds.size} selected screenshots</label><select id="bulk-cat-select" class="detail-select">${catOptions}</select></div>
       <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" class="btn btn-ghost btn-sm" id="action-cancel-btn">Cancel</button><button type="button" class="btn btn-primary btn-sm" id="bulk-cat-apply">Apply Category</button></div>`
    );
    document.getElementById('action-cancel-btn')?.addEventListener('click', closeActionModal);
    document.getElementById('bulk-cat-apply')?.addEventListener('click', () => {
      const newCat = document.getElementById('bulk-cat-select')?.value || 'uncategorized';
      const count = selectedIds.size;
      workspace.screenshots.forEach((s) => {
        if (selectedIds.has(s.id)) s.category = newCat;
      });
      selectedIds.clear();
      closeActionModal();
      saveAndRefresh(`Changed category to ${getCategoryObj(newCat).displayName} for ${count} screenshots`);
      UI.showToast(`Updated category for ${count} screenshots.`);
    });
  });
  document.getElementById('bulk-collection-btn')?.addEventListener('click', () => {
    const colOptions = workspace.userCollections.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join('');
    openActionModal(
      'Add to Collection',
      `<div class="detail-field"><label for="bulk-col-select">Select existing collection</label><select id="bulk-col-select" class="detail-select">${colOptions}</select></div>
       <div class="detail-field"><label for="bulk-new-col-input">Or create a new collection</label><input id="bulk-new-col-input" type="text" class="detail-input" placeholder="e.g. Sprint References" /></div>
       <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" class="btn btn-ghost btn-sm" id="action-cancel-btn">Cancel</button><button type="button" class="btn btn-primary btn-sm" id="bulk-col-apply">Add Selected</button></div>`
    );
    document.getElementById('action-cancel-btn')?.addEventListener('click', closeActionModal);
    document.getElementById('bulk-col-apply')?.addEventListener('click', () => {
      const newName = (document.getElementById('bulk-new-col-input')?.value || '').trim();
      let colId = document.getElementById('bulk-col-select')?.value || '';
      if (newName) {
        colId = `col-${Date.now()}`;
        workspace.userCollections.push({ id: colId, name: newName });
      }
      if (!colId) return;
      const count = selectedIds.size;
      workspace.screenshots.forEach((s) => {
        if (selectedIds.has(s.id)) s.collections = Array.from(new Set([...(s.collections || []), colId]));
      });
      selectedIds.clear();
      closeActionModal();
      saveAndRefresh(`Added ${count} screenshots to collection`);
      UI.showToast(`Added ${count} screenshots to collection.`);
    });
  });
  document.getElementById('bulk-delete-btn')?.addEventListener('click', () => {
    const ids = Array.from(selectedIds);
    if (ids.length > 0) confirmDeleteShots(ids, `Move ${ids.length} selected ${ids.length === 1 ? 'screenshot' : 'screenshots'} to Trash?`);
  });

  // Page Drag & Drop Overlay
  const pageDropOverlay = document.getElementById('page-drop-overlay');
  const uploadBackdrop = document.getElementById('upload-modal-backdrop');
  let pageDragCounter = 0;

  document.addEventListener('dragenter', (e) => {
    if (uploadBackdrop?.classList.contains('is-open')) return;
    if (e.dataTransfer?.types?.includes('Files')) {
      pageDragCounter += 1;
      pageDropOverlay?.classList.add('is-active');
    }
  });
  document.addEventListener('dragleave', () => {
    if (pageDragCounter > 0) pageDragCounter -= 1;
    if (pageDragCounter === 0) pageDropOverlay?.classList.remove('is-active');
  });
  document.addEventListener('dragover', (e) => {
    if (e.dataTransfer?.types?.includes('Files')) e.preventDefault();
  });
  document.addEventListener('drop', (e) => {
    if (uploadBackdrop?.classList.contains('is-open')) return;
    if (e.dataTransfer?.files?.length) {
      e.preventDefault();
      pageDragCounter = 0;
      pageDropOverlay?.classList.remove('is-active');
      chrome.openUploadModal(e.dataTransfer.files);
    }
  });

  // Detail Drawer with Prev / Next Navigation
  const detailBackdrop = document.getElementById('detail-backdrop');
  const detailDrawer = document.getElementById('detail-drawer');

  const closeDetailDrawer = () => {
    detailShotId = null;
    if (UI.closeDialog) {
      UI.closeDialog(detailBackdrop, chrome.syncScrollLock);
    } else {
      detailBackdrop?.classList.remove('is-open');
      detailBackdrop?.setAttribute('hidden', '');
      chrome.syncScrollLock();
    }
  };

  const openDetailDrawer = (id) => {
    const list = getFilteredItems();
    const index = list.findIndex((s) => s.id === id);
    const shot = index !== -1 ? list[index] : workspace.screenshots.find((s) => s.id === id);
    if (!shot || !detailDrawer || !detailBackdrop) return;

    detailShotId = shot.id;
    shot.views = (shot.views || 0) + 1;
    Service.saveWorkspaceState(workspace);

    const prevShot = index > 0 ? list[index - 1] : null;
    const nextShot = index !== -1 && index < list.length - 1 ? list[index + 1] : null;
    const catOptions = Service.CATEGORIES.map((c) => `<option value="${escapeHtml(c.id)}" ${shot.category === c.id ? 'selected' : ''}>${escapeHtml(getCategoryObj(c.id).displayName)}</option>`).join('');
    const colOptions = ['<option value="">No custom collection</option>', ...workspace.userCollections.map((c) => `<option value="${escapeHtml(c.id)}" ${(shot.collections || []).includes(c.id) ? 'selected' : ''}>${escapeHtml(c.name)}</option>`)].join('');

    detailDrawer.innerHTML = `
      <div class="detail-nav-bar">
        <div class="detail-nav-group">
          <button type="button" class="btn btn-secondary btn-sm" id="detail-prev-btn" ${!prevShot ? 'disabled style="opacity:0.45;pointer-events:none;"' : ''}>&larr; Prev</button>
          <span class="detail-pos-label">${index !== -1 ? `${index + 1} / ${list.length}` : 'Preview'}</span>
          <button type="button" class="btn btn-secondary btn-sm" id="detail-next-btn" ${!nextShot ? 'disabled style="opacity:0.45;pointer-events:none;"' : ''}>Next &rarr;</button>
        </div>
        <button type="button" class="modal-close" id="detail-close-btn" aria-label="Close detail view"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
      </div>
      <h3 id="detail-drawer-title" style="font-size:1.1rem;font-weight:700;">${escapeHtml(shot.title)}</h3>
      <div class="detail-preview-frame">${shot.dataUrl ? `<img src="${escapeHtml(shot.dataUrl)}" alt="${escapeHtml(shot.title)}" />` : renderThumbnailVisual(shot)}</div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:12px;color:var(--ink-muted);">
        <span class="mono-meta">${escapeHtml(shot.uploadDate)} &middot; ${escapeHtml(shot.dimensions || 'Image')}</span>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary btn-sm" id="detail-fav-btn">${shot.favorite ? 'Favorited ★' : 'Add to Favorites'}</button>
          <a href="screenshot-details.html?id=${encodeURIComponent(shot.id)}" class="btn btn-secondary btn-sm" data-page-transition>Open Full Page &rarr;</a>
        </div>
      </div>
      <div class="detail-field"><label for="detail-title-input">Title</label><input id="detail-title-input" type="text" class="detail-input" value="${escapeHtml(shot.title)}" /></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
        <div class="detail-field"><label for="detail-cat-select">Category</label><select id="detail-cat-select" class="detail-select">${catOptions}</select></div>
        <div class="detail-field"><label for="detail-col-select">Add to Collection</label><select id="detail-col-select" class="detail-select">${colOptions}</select></div>
      </div>
      <section class="extracted-box" aria-label="Extracted Information">
        <div class="extracted-box-head"><span>Extracted Information (OCR)</span><span style="font-weight:500;font-size:11px;">${shot.isSample ? 'Sample OCR record' : 'Local editable note'}</span></div>
        <textarea id="detail-ocr-input" class="detail-textarea">${escapeHtml(shot.extractedText)}</textarea>
      </section>
      <div class="detail-field">
        <label>Tags</label>
        <div class="tags-editor">${(shot.tags || []).map((tag) => `<span class="tag-chip">${escapeHtml(tag)} <button type="button" class="tag-remove-btn" data-remove-tag="${escapeHtml(tag)}" aria-label="Remove tag">&times;</button></span>`).join('')}</div>
        <div style="display:flex;gap:8px;margin-top:6px;"><input id="detail-new-tag" type="text" class="detail-input" placeholder="Add tag..." /><button type="button" class="btn btn-secondary btn-sm" id="detail-add-tag-btn">Add</button></div>
      </div>
      <div class="detail-actions-bar">
        <button type="button" class="btn btn-ghost btn-sm" id="detail-delete-btn" style="color:var(--status-error);">Delete</button>
        <button type="button" class="btn btn-primary btn-sm" id="detail-save-btn">Save Changes</button>
      </div>
    `;

    if (UI.openDialog) UI.openDialog(detailBackdrop);
    else {
      detailBackdrop.removeAttribute('hidden');
      detailBackdrop.classList.add('is-open');
    }
    chrome.syncScrollLock();

    document.getElementById('detail-close-btn')?.addEventListener('click', closeDetailDrawer);
    if (prevShot) document.getElementById('detail-prev-btn')?.addEventListener('click', () => openDetailDrawer(prevShot.id));
    if (nextShot) document.getElementById('detail-next-btn')?.addEventListener('click', () => openDetailDrawer(nextShot.id));

    document.getElementById('detail-fav-btn')?.addEventListener('click', () => {
      shot.favorite = !shot.favorite;
      saveAndRefresh(`${shot.favorite ? 'Favorited' : 'Unfavorited'} "${shot.title}"`);
      openDetailDrawer(shot.id);
    });
    detailDrawer.querySelectorAll('[data-remove-tag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tagToRemove = btn.getAttribute('data-remove-tag');
        shot.tags = (shot.tags || []).filter((tName) => tName !== tagToRemove);
        Service.saveWorkspaceState(workspace);
        openDetailDrawer(shot.id);
      });
    });
    const addDrawerTag = () => {
      const inp = document.getElementById('detail-new-tag');
      const val = (inp?.value || '').trim().toLowerCase();
      if (!val) return;
      shot.tags = Array.from(new Set([...(shot.tags || []), val]));
      Service.saveWorkspaceState(workspace);
      openDetailDrawer(shot.id);
    };
    document.getElementById('detail-add-tag-btn')?.addEventListener('click', addDrawerTag);
    document.getElementById('detail-new-tag')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addDrawerTag();
      }
    });
    document.getElementById('detail-delete-btn')?.addEventListener('click', () => confirmDeleteShots([shot.id], `Move "${shot.title}" to Trash?`));
    document.getElementById('detail-save-btn')?.addEventListener('click', () => {
      const newTitle = (document.getElementById('detail-title-input')?.value || '').trim();
      if (newTitle) shot.title = newTitle;
      shot.category = document.getElementById('detail-cat-select')?.value || shot.category;
      const newCol = document.getElementById('detail-col-select')?.value || '';
      shot.collections = newCol ? Array.from(new Set([...(shot.collections || []), newCol])) : [];
      const nextText = (document.getElementById('detail-ocr-input')?.value || '').trim();
      if (nextText !== String(shot.ocrText || '').trim()) {
        shot.userEditedText = nextText;
      }
      shot.extractedText = nextText;
      shot.updatedAt = new Date().toISOString().slice(0, 10);
      closeDetailDrawer();
      saveAndRefresh(`Updated "${shot.title}"`);
      UI.showToast('Screenshot details saved.', 'success');
    });
  };

  detailBackdrop?.addEventListener('click', (e) => {
    if (e.target === detailBackdrop) closeDetailDrawer();
  });

  document.getElementById('library-retry-btn')?.addEventListener('click', () => {
    loadError = '';
    workspace = Service.loadWorkspaceState();
    renderGallery();
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      searchInput?.focus();
      searchInput?.select();
    } else if (e.key === 'Escape') {
      closeDetailDrawer();
      closeActionModal();
    } else if (detailShotId && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const list = getFilteredItems();
      const idx = list.findIndex((s) => s.id === detailShotId);
      if (e.key === 'ArrowLeft' && idx > 0) openDetailDrawer(list[idx - 1].id);
      if (e.key === 'ArrowRight' && idx !== -1 && idx < list.length - 1) openDetailDrawer(list[idx + 1].id);
    }
  });

  window.addEventListener('screenshotiq:langchange', () => {
    initFilterControls();
    renderGallery();
  });

  const initUrlParams = new URLSearchParams(window.location.search);
  const urlQuery = (initUrlParams.get('q') || '').trim();
  const urlCat = (initUrlParams.get('category') || '').trim();
  if (urlQuery) {
    filters.query = urlQuery;
    if (searchInput) searchInput.value = urlQuery;
  }
  initFilterControls();
  if (urlCat) {
    if (urlCat === 'favorites') {
      filters.favoritesOnly = true;
    } else if (urlCat === 'all' || Service.CATEGORIES.some((c) => c.id === urlCat)) {
      filters.category = urlCat;
      if (filterCatSelect) filterCatSelect.value = urlCat;
    }
  }
  renderRecentSearches();
  renderGallery();

  if (isLoading) {
    window.setTimeout(() => {
      isLoading = false;
      renderGallery();
    }, 200);
  }
})();
