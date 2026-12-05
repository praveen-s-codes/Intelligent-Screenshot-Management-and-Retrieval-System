/* ==========================================================================
   ScreenshotIQ Smart Search Page Controller
   Natural-language query normalization, honest keyword + OCR fallback,
   scoped per-user history, multi-filter ranking, and detail preview drawer.
   ========================================================================== */

(() => {
  const Service = window.ScreenshotIQService;
  const ChromeFactory = window.ScreenshotIQChrome;
  const UI = window.ScreenshotIQUI || { showToast: () => {}, prefersReducedMotion: () => false };
  const I18n = window.ScreenshotIQI18n;
  if (!Service || !ChromeFactory) return;

  const { escapeHtml, getCategoryObj, getShotFileType, highlightMatches, renderThumbnailVisual } = Service;
  const t = (key, fallback) => (I18n ? I18n.t(key, fallback) : fallback);

  let workspace = Service.loadWorkspaceState();
  let activeQuery = '';
  let hasSearched = false;
  let lastSearchResults = [];
  let searchSeq = 0;
  let detailShotId = null;

  const filters = {
    category: 'all',
    dateRange: 'all',
    dateFrom: '',
    dateTo: '',
    fileType: 'all',
    favoritesOnly: false,
    hasTextOnly: false,
    hasRemindersOnly: false,
    sortBy: 'relevant'
  };

  // DOM References
  const searchForm = document.getElementById('smart-search-form');
  const searchInput = document.getElementById('smart-search-input');
  const searchClearBtn = document.getElementById('smart-search-clear');
  const headerClearBtn = document.getElementById('ss-header-clear-btn');
  const scopeUserEl = document.getElementById('ss-scope-user');
  const capabilityPill = document.getElementById('ss-capability-pill');
  const capabilityText = document.getElementById('ss-capability-text');
  const indexCountEl = document.getElementById('ss-index-count');
  const inlineRecentGroup = document.getElementById('ss-inline-recent-group');

  const filterToolbar = document.getElementById('ss-filter-toolbar');
  const filterCat = document.getElementById('ss-filter-category');
  const filterDate = document.getElementById('ss-filter-date');
  const filterType = document.getElementById('ss-filter-filetype');
  const filterSort = document.getElementById('ss-filter-sort');
  const customDateRow = document.getElementById('ss-custom-date-row');
  const dateFromEl = document.getElementById('ss-date-from');
  const dateToEl = document.getElementById('ss-date-to');
  const clearFiltersBtn = document.getElementById('ss-clear-filters-btn');
  const mobileFilterToggle = document.getElementById('ss-mobile-filter-toggle');

  const processingBar = document.getElementById('ss-processing-bar');
  const processingText = document.getElementById('ss-processing-text');
  const errorBanner = document.getElementById('ss-error-banner');
  const errorDetail = document.getElementById('ss-error-detail');
  const retryBtn = document.getElementById('ss-retry-btn');

  const resultsCountPill = document.getElementById('ss-results-count');
  const activeQueryBadge = document.getElementById('ss-active-query-badge');
  const activeFiltersSummary = document.getElementById('ss-active-filters-summary');
  const resultsContainer = document.getElementById('ss-results-container');

  const historyCountEl = document.getElementById('ss-history-count');
  const historyListEl = document.getElementById('ss-history-list');
  const clearHistoryBtn = document.getElementById('ss-clear-history-btn');

  const confirmModalBackdrop = document.getElementById('ss-confirm-modal-backdrop');
  const confirmModalClose = document.getElementById('ss-confirm-modal-close');
  const confirmCancelBtn = document.getElementById('ss-confirm-cancel-btn');
  const confirmProceedBtn = document.getElementById('ss-confirm-proceed-btn');

  const detailBackdrop = document.getElementById('detail-backdrop');
  const detailDrawer = document.getElementById('detail-drawer');

  const nextFrame = () =>
    new Promise((resolve) => {
      window.requestAnimationFrame(() => resolve());
    });

  const saveWorkspaceAndRefresh = (logMsg) => {
    if (logMsg) {
      workspace.activity.unshift({ id: `act-${Date.now()}`, text: logMsg, time: 'Just now' });
      workspace.activity = workspace.activity.slice(0, 30);
    }
    Service.saveWorkspaceState(workspace);
    chrome.updateBadgesAndNotifs();
    updateHeaderAndIndexMeta();
    renderHistory();
    if (hasSearched || hasNonDefaultFilters()) {
      executeSearch(activeQuery, { saveToHistory: false });
    } else {
      renderResultsState([]);
    }
  };

  const chrome = ChromeFactory.initWorkspaceChrome({
    getWorkspace: () => workspace,
    onWorkspaceMutated: saveWorkspaceAndRefresh,
    onSearchTrigger: () => {
      searchInput?.focus();
      searchInput?.scrollIntoView({ behavior: UI.prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
    }
  });

  const hasNonDefaultFilters = () =>
    filters.category !== 'all' ||
    filters.dateRange !== 'all' ||
    filters.fileType !== 'all' ||
    filters.favoritesOnly ||
    filters.hasTextOnly ||
    filters.hasRemindersOnly;

  const initCategoryOptions = () => {
    if (!filterCat) return;
    const prev = filterCat.value || 'all';
    filterCat.innerHTML = [
      '<option value="all">All Categories</option>',
      ...Service.CATEGORIES.map((cat) => `<option value="${escapeHtml(cat.id)}">${escapeHtml(getCategoryObj(cat.id).displayName)}</option>`)
    ].join('');
    filterCat.value = prev;
  };

  const updateHeaderAndIndexMeta = () => {
    const caps = Service.getSearchCapabilities();
    if (scopeUserEl) scopeUserEl.textContent = chrome.user.name;
    if (indexCountEl) {
      const count = workspace.screenshots.length;
      indexCountEl.textContent = `${count} ${count === 1 ? 'capture indexed' : 'captures indexed'}`;
    }
    if (capabilityPill && capabilityText) {
      capabilityPill.classList.toggle('is-hybrid', caps.semanticConnected);
      capabilityText.textContent = caps.semanticConnected
        ? 'Hybrid search: Keyword matching + semantic embeddings active'
        : 'Local keyword & OCR fallback · Semantic backend not connected';
    }
  };

  const formatTimestamp = (iso) => {
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return 'Recent';
      return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    } catch {
      return 'Recent';
    }
  };

  const renderInlineRecentChips = () => {
    if (!inlineRecentGroup) return;
    const history = Service.getPrivateSearchHistory(workspace, chrome.user.email);
    const items = history.length > 0 ? history.slice(0, 4).map((h) => h.query) : ['Exam notes', 'CloudHost receipt', 'Seattle address', 'Gate B14'];

    inlineRecentGroup.innerHTML = `
      <span class="chip-group-label">${history.length > 0 ? 'Your recent:' : 'Quick tries:'}</span>
      ${items.map((term) => `<button type="button" class="nl-chip ${activeQuery.trim().toLowerCase() === term.toLowerCase() ? 'is-active' : ''}" data-ss-quick="${escapeHtml(term)}">${escapeHtml(term)}</button>`).join('')}
    `;

    inlineRecentGroup.querySelectorAll('[data-ss-quick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = btn.getAttribute('data-ss-quick') || '';
        if (searchInput) searchInput.value = q;
        executeSearch(q, { saveToHistory: true });
      });
    });
  };

  const renderHistory = () => {
    const history = Service.getPrivateSearchHistory(workspace, chrome.user.email);
    if (historyCountEl) historyCountEl.textContent = String(history.length);
    if (clearHistoryBtn) clearHistoryBtn.disabled = history.length === 0;

    renderInlineRecentChips();

    if (!historyListEl) return;
    if (history.length === 0) {
      historyListEl.innerHTML = '<div style="font-size:13.5px;color:var(--ink-muted);padding:4px 0;">No private searches recorded for this account yet.</div>';
      return;
    }

    historyListEl.innerHTML = `<div class="ss-history-list">${history
      .map(
        (item) => `
        <div class="ss-history-row">
          <button type="button" class="ss-history-main" data-rerun-history="${escapeHtml(item.query)}" title="Re-run search">
            <div class="ss-history-query">${escapeHtml(item.query)}</div>
            <div class="ss-history-meta">${escapeHtml(formatTimestamp(item.timestamp))} &middot; ${item.resultCount} ${item.resultCount === 1 ? 'result' : 'results'}</div>
          </button>
          <div class="ss-history-actions">
            <button type="button" class="btn btn-secondary btn-sm" style="min-height:30px;padding:0 10px;font-size:12px;" data-rerun-history="${escapeHtml(item.query)}">Re-run</button>
            <button type="button" class="tile-icon-btn" data-remove-history="${escapeHtml(item.id)}" aria-label="Remove search history entry">&times;</button>
          </div>
        </div>`
      )
      .join('')}</div>`;

    historyListEl.querySelectorAll('[data-rerun-history]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = btn.getAttribute('data-rerun-history') || '';
        if (searchInput) searchInput.value = q;
        executeSearch(q, { saveToHistory: true });
        searchInput?.scrollIntoView({ behavior: UI.prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
      });
    });

    historyListEl.querySelectorAll('[data-remove-history]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Service.removePrivateSearchHistoryItem(workspace, chrome.user.email, btn.getAttribute('data-remove-history'));
        Service.saveWorkspaceState(workspace);
        renderHistory();
      });
    });
  };

  const syncControlVisibility = () => {
    const hasQuery = Boolean((searchInput?.value || activeQuery).trim());
    searchClearBtn?.classList.toggle('is-visible', hasQuery);
    if (headerClearBtn) headerClearBtn.hidden = !hasQuery && !hasSearched;
    clearFiltersBtn?.classList.toggle('is-visible', hasNonDefaultFilters());
    customDateRow?.classList.toggle('is-visible', filters.dateRange === 'custom');

    document.querySelectorAll('[data-ss-toggle]').forEach((btn) => {
      btn.classList.toggle('is-active', Boolean(filters[btn.getAttribute('data-ss-toggle')]));
    });

    document.querySelectorAll('[data-ss-suggestion]').forEach((card) => {
      const val = (card.getAttribute('data-ss-suggestion') || '').toLowerCase();
      card.classList.toggle('is-active', Boolean(activeQuery.trim()) && activeQuery.trim().toLowerCase() === val);
    });

    if (activeFiltersSummary) {
      const parts = [];
      if (filters.category !== 'all') parts.push(getCategoryObj(filters.category).displayName);
      if (filters.dateRange !== 'all') parts.push(`Date: ${filters.dateRange}`);
      if (filters.fileType !== 'all') parts.push(`Format: ${filters.fileType}`);
      if (filters.favoritesOnly) parts.push('Favorites');
      if (filters.hasTextOnly) parts.push('Has text');
      if (filters.hasRemindersOnly) parts.push('Has reminders');
      activeFiltersSummary.textContent = parts.length > 0 ? `Filters: ${parts.join(' · ')}` : 'No active filters';
    }
  };

  const getAvailableAlternatives = () => {
    const tagPool = new Set();
    workspace.screenshots.forEach((shot) => {
      (shot.tags || []).forEach((tag) => {
        if (tag && tag !== 'uploaded' && tag !== 'needs-review' && tag !== 'duplicate') {
          tagPool.add(tag);
        }
      });
    });
    const candidates = ['Exam notes', 'CloudHost receipt', 'Seattle address', 'Flight Gate B14'];
    const dynamicTags = Array.from(tagPool).slice(0, 3);
    return Array.from(new Set([...candidates, ...dynamicTags])).slice(0, 5);
  };

  const renderResultCard = (entry, idx) => {
    const { shot, tier, matchedKeywords, explanation } = entry;
    const cat = getCategoryObj(shot.category);
    const fileType = getShotFileType(shot);
    const queryText = activeQuery.trim();
    const delayMs = Math.min(idx * 35, 220);

    return `
      <article class="ss-result-card ss-result-card--${tier}" style="animation-delay:${delayMs}ms;" data-open-shot="${escapeHtml(shot.id)}">
        <div class="ss-result-thumb">
          ${renderThumbnailVisual(shot)}
          ${
            queryText
              ? `<span class="ss-tier-badge ss-tier-badge--${tier}">${tier === 'strong' ? 'Strong match' : 'Related match'}</span>`
              : ''
          }
        </div>

        <div class="ss-result-body">
          <div class="ss-result-title-row">
            <h3 class="ss-result-title">${queryText ? highlightMatches(shot.title, queryText) : escapeHtml(shot.title)}</h3>
            <button type="button" class="tile-icon-btn ${shot.favorite ? 'is-favorited' : ''}" data-toggle-fav="${escapeHtml(shot.id)}" aria-label="${shot.favorite ? 'Remove favorite' : 'Add to favorites'}" aria-pressed="${shot.favorite ? 'true' : 'false'}">
              <svg viewBox="0 0 24 24" fill="${shot.favorite ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
            </button>
          </div>

          <p class="ss-result-ocr">${queryText ? highlightMatches(shot.extractedText, queryText) : escapeHtml(shot.extractedText)}</p>

          ${
            explanation
              ? `<div class="ss-match-reason">${escapeHtml(explanation)}</div>`
              : matchedKeywords.length > 0
                ? `<div class="ss-match-reason">Keywords: ${escapeHtml(matchedKeywords.join(', '))}</div>`
                : ''
          }

          <div class="ss-result-footer">
            <span class="cat-badge cat-badge--${escapeHtml(cat.id)}">${escapeHtml(cat.displayName)}</span>
            <div class="ss-result-meta-right">
              <span>${escapeHtml(shot.uploadDate)} &middot; ${escapeHtml(fileType)}</span>
              <button type="button" class="section-link-btn" data-open-shot="${escapeHtml(shot.id)}">Quick preview</button>
              <a href="screenshot-details.html?id=${encodeURIComponent(shot.id)}" class="section-link-btn" data-page-transition>Full details &rarr;</a>
            </div>
          </div>
        </div>
      </article>
    `;
  };

  const renderResultsState = (entries) => {
    lastSearchResults = entries;
    syncControlVisibility();

    const queryTrimmed = activeQuery.trim();
    if (activeQueryBadge) {
      activeQueryBadge.hidden = !queryTrimmed;
      activeQueryBadge.textContent = queryTrimmed ? `Query: "${queryTrimmed}"` : '';
    }

    if (!hasSearched && !hasNonDefaultFilters()) {
      if (resultsCountPill) resultsCountPill.textContent = 'Ready';
      if (!resultsContainer) return;

      const alts = getAvailableAlternatives();
      resultsContainer.innerHTML = `
        <div class="empty-state-box">
          <h3>${escapeHtml(t('ss.beforeTitle', 'Your screenshots are ready to be found.'))}</h3>
          <p>Describe text inside an image, a category, a receipt reference, or a saved deadline above.</p>
          <div class="ss-alt-suggestions">
            ${alts.map((term) => `<button type="button" class="nl-chip" data-ss-alt-query="${escapeHtml(term)}">${escapeHtml(term)}</button>`).join('')}
          </div>
        </div>
      `;

      resultsContainer.querySelectorAll('[data-ss-alt-query]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const q = btn.getAttribute('data-ss-alt-query') || '';
          if (searchInput) searchInput.value = q;
          executeSearch(q, { saveToHistory: true });
        });
      });
      return;
    }

    if (resultsCountPill) {
      resultsCountPill.textContent = `${entries.length} ${entries.length === 1 ? 'match' : 'matches'}`;
    }

    if (!resultsContainer) return;
    if (entries.length === 0) {
      const alts = getAvailableAlternatives();
      resultsContainer.innerHTML = `
        <div class="empty-state-box">
          <h3>${escapeHtml(t('ss.noResultsTitle', 'No matching screenshots found.'))}</h3>
          <p>${escapeHtml(t('ss.noResultsSub', 'Try different keywords or describe the screenshot another way.'))}</p>
          <div class="ss-alt-suggestions">
            ${alts.map((term) => `<button type="button" class="nl-chip" data-ss-alt-query="${escapeHtml(term)}">Try "${escapeHtml(term)}"</button>`).join('')}
            <button type="button" class="btn btn-secondary btn-sm" id="ss-empty-reset-btn">Reset Search &amp; Filters</button>
          </div>
        </div>
      `;

      resultsContainer.querySelectorAll('[data-ss-alt-query]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const q = btn.getAttribute('data-ss-alt-query') || '';
          if (searchInput) searchInput.value = q;
          executeSearch(q, { saveToHistory: true });
        });
      });
      document.getElementById('ss-empty-reset-btn')?.addEventListener('click', resetAllSearchAndFilters);
      return;
    }

    resultsContainer.innerHTML = `<div class="ss-results-grid">${entries.map((entry, idx) => renderResultCard(entry, idx)).join('')}</div>`;
    UI.staggerChildren?.(resultsContainer, '.ss-result-card', 40, 12);

    resultsContainer.querySelectorAll('[data-toggle-fav]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const shot = workspace.screenshots.find((s) => s.id === btn.getAttribute('data-toggle-fav'));
        if (!shot) return;
        shot.favorite = !shot.favorite;
        saveWorkspaceAndRefresh(`${shot.favorite ? 'Favorited' : 'Unfavorited'} "${shot.title}"`);
      });
    });

    resultsContainer.querySelectorAll('[data-open-shot]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-toggle-fav]')) return;
        const shotId = el.getAttribute('data-open-shot');
        if (shotId) openDetailDrawer(shotId);
      });
    });
  };

  const applyFiltersAndSortEntries = (rankedEntries) => {
    const allowedShotIds = new Set(
      Service.filterAndSortScreenshots(
        rankedEntries.map((r) => r.shot),
        { ...filters, query: '' },
        workspace.reminders,
        workspace.dateCandidates
      ).map((s) => s.id)
    );

    const filtered = rankedEntries.filter((entry) => allowedShotIds.has(entry.shot.id));
    if (filters.sortBy === 'newest') {
      filtered.sort((a, b) => String(b.shot.uploadDate).localeCompare(String(a.shot.uploadDate)));
    } else if (filters.sortBy === 'oldest') {
      filtered.sort((a, b) => String(a.shot.uploadDate).localeCompare(String(b.shot.uploadDate)));
    } else {
      filtered.sort((a, b) => b.relevanceScore - a.relevanceScore || String(b.shot.uploadDate).localeCompare(String(a.shot.uploadDate)));
    }
    return filtered;
  };

  const setProcessingState = (visible, message = '') => {
    if (!processingBar) return;
    processingBar.hidden = !visible;
    if (processingText && message) processingText.textContent = message;
  };

  const executeSearch = async (rawQuery, options = { saveToHistory: true }) => {
    const currentSeq = ++searchSeq;
    activeQuery = String(rawQuery ?? '');
    const trimmed = activeQuery.trim();
    hasSearched = Boolean(trimmed) || hasNonDefaultFilters();
    errorBanner?.classList.remove('is-visible');

    if (!trimmed && !hasNonDefaultFilters()) {
      setProcessingState(false);
      renderResultsState([]);
      return;
    }

    try {
      setProcessingState(true, t('ss.statusUnderstanding', 'Understanding your search.'));
      if (resultsContainer && !UI.prefersReducedMotion()) {
        resultsContainer.innerHTML = `<div class="skeleton-grid" aria-label="Searching screenshots">${'<div class="skeleton-card"></div>'.repeat(4)}</div>`;
      }
      await nextFrame();
      if (currentSeq !== searchSeq) return;

      const capabilities = Service.getSearchCapabilities();
      let semanticScores = {};

      if (capabilities.semanticConnected && trimmed) {
        const resp = await fetch(capabilities.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: trimmed })
        });
        if (!resp.ok) throw new Error(`Search endpoint returned HTTP ${resp.status}.`);
        const payload = await resp.json();
        semanticScores = payload?.scores || {};
      }

      if (currentSeq !== searchSeq) return;
      setProcessingState(true, t('ss.statusFinding', 'Finding matching screenshot information.'));
      await nextFrame();
      if (currentSeq !== searchSeq) return;

      const rawOutput = Service.runHybridSearch(workspace.screenshots, trimmed, { semanticScores });

      setProcessingState(true, t('ss.statusRanking', 'Ranking relevant results.'));
      await nextFrame();
      if (currentSeq !== searchSeq) return;

      const rankedAndFiltered = applyFiltersAndSortEntries(rawOutput.results);

      if (options.saveToHistory && trimmed) {
        Service.recordPrivateSearchHistory(workspace, chrome.user.email, trimmed, rankedAndFiltered.length);
        Service.saveWorkspaceState(workspace);
        renderHistory();
      }

      setProcessingState(false);
      renderResultsState(rankedAndFiltered);
    } catch (err) {
      if (currentSeq !== searchSeq) return;
      setProcessingState(false);
      errorBanner?.classList.add('is-visible');
      if (errorDetail) errorDetail.textContent = err instanceof Error ? err.message : '';
      renderResultsState([]);
    }
  };

  const resetAllSearchAndFilters = () => {
    activeQuery = '';
    hasSearched = false;
    if (searchInput) searchInput.value = '';
    filters.category = 'all';
    filters.dateRange = 'all';
    filters.dateFrom = '';
    filters.dateTo = '';
    filters.fileType = 'all';
    filters.favoritesOnly = false;
    filters.hasTextOnly = false;
    filters.hasRemindersOnly = false;
    filters.sortBy = 'relevant';
    if (filterCat) filterCat.value = 'all';
    if (filterDate) filterDate.value = 'all';
    if (filterType) filterType.value = 'all';
    if (filterSort) filterSort.value = 'relevant';
    if (dateFromEl) dateFromEl.value = '';
    if (dateToEl) dateToEl.value = '';
    renderResultsState([]);
  };

  const closeDetailDrawer = () => {
    if (!detailBackdrop) return;
    detailShotId = null;
    if (UI.closeDialog) {
      UI.closeDialog(detailBackdrop, chrome.syncScrollLock);
    } else {
      detailBackdrop.classList.remove('is-open');
      detailBackdrop.setAttribute('hidden', '');
      chrome.syncScrollLock();
    }
  };

  const openDetailDrawer = (shotId) => {
    const entryIndex = lastSearchResults.findIndex((r) => r.shot.id === shotId);
    const entry = entryIndex !== -1 ? lastSearchResults[entryIndex] : { shot: workspace.screenshots.find((s) => s.id === shotId), matchedKeywords: [] };
    const shot = entry?.shot;
    if (!shot || !detailDrawer || !detailBackdrop) return;

    detailShotId = shot.id;
    const prevEntry = entryIndex > 0 ? lastSearchResults[entryIndex - 1] : null;
    const nextEntry = entryIndex !== -1 && entryIndex < lastSearchResults.length - 1 ? lastSearchResults[entryIndex + 1] : null;
    const matchedKeywords = entry.matchedKeywords || [];
    const primaryCol = (shot.collections || [])[0] || '';
    const collectionHref = primaryCol
      ? `dashboard.html?view=collections&col=${encodeURIComponent(primaryCol)}`
      : `all-screenshots.html?q=${encodeURIComponent(shot.title)}`;

    const catOptions = Service.CATEGORIES.map(
      (c) => `<option value="${escapeHtml(c.id)}" ${shot.category === c.id ? 'selected' : ''}>${escapeHtml(getCategoryObj(c.id).displayName)}</option>`
    ).join('');
    const colOptions = ['<option value="">None</option>', ...workspace.userCollections.map((col) => `<option value="${escapeHtml(col.id)}" ${shot.collections?.includes(col.id) ? 'selected' : ''}>${escapeHtml(col.name)}</option>`)].join('');

    detailDrawer.innerHTML = `
      <div class="detail-nav-bar">
        <div class="detail-nav-group">
          <button type="button" class="btn btn-secondary btn-sm" id="ss-detail-prev" ${!prevEntry ? 'disabled style="opacity:0.45;pointer-events:none;"' : ''}>&larr; Prev</button>
          <span class="detail-pos-label">${entryIndex !== -1 ? `${entryIndex + 1} / ${lastSearchResults.length}` : 'Preview'}</span>
          <button type="button" class="btn btn-secondary btn-sm" id="ss-detail-next" ${!nextEntry ? 'disabled style="opacity:0.45;pointer-events:none;"' : ''}>Next &rarr;</button>
        </div>
        <button type="button" class="modal-close" id="ss-detail-close" aria-label="Close detail preview">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        </button>
      </div>

      <h3 id="detail-drawer-title" style="font-size:1.1rem;font-weight:700;">${escapeHtml(shot.title)}</h3>
      <div class="detail-preview-frame">${shot.dataUrl ? `<img src="${escapeHtml(shot.dataUrl)}" alt="${escapeHtml(shot.title)}" />` : renderThumbnailVisual(shot)}</div>

      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:12px;color:var(--ink-muted);">
        <span class="mono-meta">${escapeHtml(shot.uploadDate)} &middot; ${escapeHtml(getShotFileType(shot))} &middot; ${escapeHtml(shot.dimensions || 'Image')}</span>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary btn-sm" id="ss-detail-fav">${shot.favorite ? 'Favorited ★' : 'Add to Favorites'}</button>
          <a href="screenshot-details.html?id=${encodeURIComponent(shot.id)}" class="btn btn-secondary btn-sm" data-page-transition>Open Full Page &rarr;</a>
          <a href="${collectionHref}" class="btn btn-secondary btn-sm" data-page-transition>Collection &rarr;</a>
        </div>
      </div>

      ${
        matchedKeywords.length > 0
          ? `<div class="detail-field"><label>Matching Keywords</label><div class="ss-matched-kw-row">${matchedKeywords.map((kw) => `<span class="ss-matched-kw-chip">${escapeHtml(kw)}</span>`).join('')}</div></div>`
          : ''
      }

      <section class="extracted-box" aria-label="Extracted OCR Text">
        <div class="extracted-box-head"><span>Extracted OCR Text</span><span style="font-weight:500;font-size:11px;">Highlighted from your search</span></div>
        <div style="font-size:13px;line-height:1.55;color:var(--ink-primary);padding-bottom:8px;border-bottom:1px solid var(--border-hairline);">
          ${activeQuery.trim() ? highlightMatches(shot.extractedText, activeQuery) : escapeHtml(shot.extractedText)}
        </div>
        <textarea id="ss-detail-ocr" class="detail-textarea" aria-label="Edit extracted OCR text">${escapeHtml(shot.extractedText)}</textarea>
      </section>

      <div class="detail-field"><label for="ss-detail-title">Title</label><input id="ss-detail-title" type="text" class="detail-input" value="${escapeHtml(shot.title)}" /></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
        <div class="detail-field"><label for="ss-detail-cat">Category</label><select id="ss-detail-cat" class="detail-select">${catOptions}</select></div>
        <div class="detail-field"><label for="ss-detail-col">Collection</label><select id="ss-detail-col" class="detail-select">${colOptions}</select></div>
      </div>

      <div class="detail-field">
        <label>Tags</label>
        <div class="tags-editor">${(shot.tags || []).map((tag) => `<span class="tag-chip">${escapeHtml(tag)} <button type="button" class="tag-remove-btn" data-ss-remove-tag="${escapeHtml(tag)}" aria-label="Remove tag">&times;</button></span>`).join('')}</div>
        <div style="display:flex;gap:8px;margin-top:6px;">
          <input id="ss-detail-new-tag" type="text" class="detail-input" placeholder="Add tag..." />
          <button type="button" class="btn btn-secondary btn-sm" id="ss-detail-add-tag">Add</button>
        </div>
      </div>

      <div class="detail-actions-bar">
        <button type="button" class="btn btn-ghost btn-sm" id="ss-detail-delete" style="color:var(--status-error);">Move to Trash</button>
        <button type="button" class="btn btn-primary btn-sm" id="ss-detail-save">Save Changes</button>
      </div>
    `;

    if (UI.openDialog) UI.openDialog(detailBackdrop);
    else {
      detailBackdrop.removeAttribute('hidden');
      detailBackdrop.classList.add('is-open');
    }
    chrome.syncScrollLock();

    document.getElementById('ss-detail-close')?.addEventListener('click', closeDetailDrawer);
    if (prevEntry) document.getElementById('ss-detail-prev')?.addEventListener('click', () => openDetailDrawer(prevEntry.shot.id));
    if (nextEntry) document.getElementById('ss-detail-next')?.addEventListener('click', () => openDetailDrawer(nextEntry.shot.id));

    document.getElementById('ss-detail-fav')?.addEventListener('click', () => {
      shot.favorite = !shot.favorite;
      saveWorkspaceAndRefresh(`${shot.favorite ? 'Favorited' : 'Unfavorited'} "${shot.title}"`);
      openDetailDrawer(shot.id);
    });

    detailDrawer.querySelectorAll('[data-ss-remove-tag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tagToRemove = btn.getAttribute('data-ss-remove-tag');
        shot.tags = (shot.tags || []).filter((tg) => tg !== tagToRemove);
        Service.saveWorkspaceState(workspace);
        openDetailDrawer(shot.id);
      });
    });

    const addSearchTag = () => {
      const inp = document.getElementById('ss-detail-new-tag');
      const val = (inp?.value || '').trim().toLowerCase();
      if (!val) return;
      shot.tags = Array.from(new Set([...(shot.tags || []), val]));
      Service.saveWorkspaceState(workspace);
      openDetailDrawer(shot.id);
    };

    document.getElementById('ss-detail-add-tag')?.addEventListener('click', addSearchTag);
    document.getElementById('ss-detail-new-tag')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addSearchTag();
      }
    });

    document.getElementById('ss-detail-delete')?.addEventListener('click', () => {
      workspace.screenshots = workspace.screenshots.filter((s) => s.id !== shot.id);
      workspace.trash.unshift({ ...shot, deletedAt: new Date().toISOString().slice(0, 10) });
      closeDetailDrawer();
      saveWorkspaceAndRefresh(`Moved "${shot.title}" to Trash`);
      UI.showToast('Screenshot moved to Trash.');
    });

    document.getElementById('ss-detail-save')?.addEventListener('click', () => {
      const nextTitle = (document.getElementById('ss-detail-title')?.value || '').trim();
      if (nextTitle) shot.title = nextTitle;
      shot.category = document.getElementById('ss-detail-cat')?.value || shot.category;
      const colVal = document.getElementById('ss-detail-col')?.value || '';
      shot.collections = colVal ? Array.from(new Set([...(shot.collections || []), colVal])) : [];
      const nextText = (document.getElementById('ss-detail-ocr')?.value || '').trim();
      if (nextText !== String(shot.ocrText || '').trim()) {
        shot.userEditedText = nextText;
      }
      shot.extractedText = nextText;
      shot.updatedAt = new Date().toISOString().slice(0, 10);
      closeDetailDrawer();
      saveWorkspaceAndRefresh(`Updated "${shot.title}"`);
      UI.showToast('Screenshot details updated.', 'success');
    });
  };

  // Confirmation Modal Helpers for Clear History
  const openConfirmModal = () => {
    if (!confirmModalBackdrop) return;
    if (UI.openDialog) UI.openDialog(confirmModalBackdrop);
    else {
      confirmModalBackdrop.removeAttribute('hidden');
      confirmModalBackdrop.classList.add('is-open');
    }
    chrome.syncScrollLock();
    confirmCancelBtn?.focus();
  };

  const closeConfirmModal = () => {
    if (!confirmModalBackdrop) return;
    if (UI.closeDialog) {
      UI.closeDialog(confirmModalBackdrop, chrome.syncScrollLock);
    } else {
      confirmModalBackdrop.classList.remove('is-open');
      confirmModalBackdrop.setAttribute('hidden', '');
      chrome.syncScrollLock();
    }
  };

  // Event Bindings
  searchForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    executeSearch(searchInput?.value || '', { saveToHistory: true });
  });

  searchInput?.addEventListener('input', () => {
    activeQuery = searchInput.value;
    syncControlVisibility();
  });

  searchClearBtn?.addEventListener('click', () => {
    activeQuery = '';
    if (searchInput) {
      searchInput.value = '';
      searchInput.focus();
    }
    if (!hasNonDefaultFilters()) {
      hasSearched = false;
      renderResultsState([]);
    } else {
      executeSearch('', { saveToHistory: false });
    }
  });

  headerClearBtn?.addEventListener('click', () => {
    resetAllSearchAndFilters();
    searchInput?.focus();
  });

  document.querySelectorAll('[data-ss-suggestion]').forEach((card) => {
    card.addEventListener('click', () => {
      const q = card.getAttribute('data-ss-suggestion') || '';
      if (searchInput) searchInput.value = q;
      executeSearch(q, { saveToHistory: true });
    });
  });

  filterCat?.addEventListener('change', () => {
    filters.category = filterCat.value;
    executeSearch(activeQuery, { saveToHistory: false });
  });
  filterDate?.addEventListener('change', () => {
    filters.dateRange = filterDate.value;
    executeSearch(activeQuery, { saveToHistory: false });
  });
  dateFromEl?.addEventListener('change', () => {
    filters.dateFrom = dateFromEl.value;
    executeSearch(activeQuery, { saveToHistory: false });
  });
  dateToEl?.addEventListener('change', () => {
    filters.dateTo = dateToEl.value;
    executeSearch(activeQuery, { saveToHistory: false });
  });
  filterType?.addEventListener('change', () => {
    filters.fileType = filterType.value;
    executeSearch(activeQuery, { saveToHistory: false });
  });
  filterSort?.addEventListener('change', () => {
    filters.sortBy = filterSort.value;
    if (hasSearched || hasNonDefaultFilters()) {
      executeSearch(activeQuery, { saveToHistory: false });
    }
  });

  document.querySelectorAll('[data-ss-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-ss-toggle');
      filters[key] = !filters[key];
      executeSearch(activeQuery, { saveToHistory: false });
    });
  });

  clearFiltersBtn?.addEventListener('click', () => {
    filters.category = 'all';
    filters.dateRange = 'all';
    filters.dateFrom = '';
    filters.dateTo = '';
    filters.fileType = 'all';
    filters.favoritesOnly = false;
    filters.hasTextOnly = false;
    filters.hasRemindersOnly = false;
    if (filterCat) filterCat.value = 'all';
    if (filterDate) filterDate.value = 'all';
    if (filterType) filterType.value = 'all';
    if (dateFromEl) dateFromEl.value = '';
    if (dateToEl) dateToEl.value = '';
    if (activeQuery.trim()) {
      executeSearch(activeQuery, { saveToHistory: false });
    } else {
      hasSearched = false;
      renderResultsState([]);
    }
  });

  mobileFilterToggle?.addEventListener('click', () => {
    const expanded = filterToolbar?.classList.toggle('is-filters-expanded');
    mobileFilterToggle.setAttribute('aria-expanded', String(Boolean(expanded)));
  });

  clearHistoryBtn?.addEventListener('click', openConfirmModal);
  confirmModalClose?.addEventListener('click', closeConfirmModal);
  confirmCancelBtn?.addEventListener('click', closeConfirmModal);
  confirmModalBackdrop?.addEventListener('click', (e) => {
    if (e.target === confirmModalBackdrop) closeConfirmModal();
  });
  confirmProceedBtn?.addEventListener('click', () => {
    Service.clearPrivateSearchHistory(workspace, chrome.user.email);
    Service.saveWorkspaceState(workspace);
    closeConfirmModal();
    renderHistory();
    UI.showToast('Private search history cleared.');
  });

  retryBtn?.addEventListener('click', () => {
    executeSearch(activeQuery, { saveToHistory: false });
  });

  detailBackdrop?.addEventListener('click', (e) => {
    if (e.target === detailBackdrop) closeDetailDrawer();
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      searchInput?.focus();
      searchInput?.select();
    } else if (e.key === 'Escape') {
      closeDetailDrawer();
      closeConfirmModal();
    } else if (detailShotId && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const idx = lastSearchResults.findIndex((r) => r.shot.id === detailShotId);
      if (e.key === 'ArrowLeft' && idx > 0) openDetailDrawer(lastSearchResults[idx - 1].shot.id);
      if (e.key === 'ArrowRight' && idx !== -1 && idx < lastSearchResults.length - 1) openDetailDrawer(lastSearchResults[idx + 1].shot.id);
    }
  });

  window.addEventListener('screenshotiq:langchange', () => {
    initCategoryOptions();
    updateHeaderAndIndexMeta();
    renderResultsState(lastSearchResults);
  });

  // Initialize Page
  initCategoryOptions();
  updateHeaderAndIndexMeta();
  renderHistory();

  const initialUrlQuery = new URLSearchParams(window.location.search).get('q');
  if (initialUrlQuery && initialUrlQuery.trim()) {
    if (searchInput) searchInput.value = initialUrlQuery.trim();
    executeSearch(initialUrlQuery.trim(), { saveToHistory: true });
  } else {
    renderResultsState([]);
  }
})();
