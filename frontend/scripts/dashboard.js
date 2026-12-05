/* ==========================================================================
   ScreenshotIQ Dashboard Views Controller
   Uses shared ScreenshotIQChrome & ScreenshotIQService (Zero Duplication).
   ========================================================================== */

(() => {
  const Service = window.ScreenshotIQService;
  const ChromeFactory = window.ScreenshotIQChrome;
  const UI = window.ScreenshotIQUI || { showToast: () => {} };
  const Prefs = window.ScreenshotIQPrefs;
  const I18n = window.ScreenshotIQI18n;
  if (!Service || !ChromeFactory) return;

  const { escapeHtml, getCategoryObj, renderThumbnailVisual } = Service;
  const t = (key, fallback) => (I18n ? I18n.t(key, fallback) : fallback);

  const CATEGORY_ICONS = {
    education: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
    shopping: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
    work: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
    travel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>',
    finance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>',
    technology: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="4" width="16" height="12" rx="2"/><path d="M2 20h20"/></svg>',
    personal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    uncategorized: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>'
  };

  let workspace = Service.loadWorkspaceState();
  let activeView = 'dashboard';
  let activeCategoryFilter = 'all';
  let activeCollectionId = null;
  let duplicatesOnly = false;
  let sortMode = 'newest';
  let searchQuery = '';
  let detailShotId = null;

  const viewRoot = document.getElementById('dash-view-root');
  const topbarTitle = document.getElementById('topbar-page-title');

  const persistAndRefresh = (logMessage) => {
    if (logMessage) {
      workspace.activity.unshift({ id: `act-${Date.now()}`, text: logMessage, time: 'Just now' });
      workspace.activity = workspace.activity.slice(0, 30);
    }
    Service.saveWorkspaceState(workspace);
    chrome.updateBadgesAndNotifs();
    renderCurrentView();
  };

  const navigateToView = (view) => {
    activeView = view;
    if (view !== 'all') duplicatesOnly = false;
    if (view !== 'collections') activeCollectionId = null;
    if (view === 'all') activeCategoryFilter = 'all';
    renderCurrentView();
  };

  const chrome = ChromeFactory.initWorkspaceChrome({
    getWorkspace: () => workspace,
    onWorkspaceMutated: persistAndRefresh,
    onNavigateView: navigateToView,
    onSearchTrigger: () => {
      if (activeView !== 'dashboard' && activeView !== 'all') {
        activeView = 'dashboard';
        renderCurrentView();
      }
      const inp = document.getElementById('dash-smart-search');
      inp?.focus();
      inp?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });

  const renderShotCard = (shot, isTrash = false) => {
    const cat = getCategoryObj(shot.category);
    return `
      <article class="shot-tile" data-shot-id="${escapeHtml(shot.id)}">
        <div class="shot-media-box" data-open-shot="${escapeHtml(shot.id)}">
          ${renderThumbnailVisual(shot)}
          <div class="shot-hover-overlay">
            <span class="overlay-open-pill">Inspect</span>
            ${
              !isTrash
                ? `<div class="overlay-actions-row">
                    <button type="button" class="tile-icon-btn ${shot.favorite ? 'is-favorited' : ''}" data-toggle-fav="${escapeHtml(shot.id)}" aria-label="Toggle favorite">
                      <svg viewBox="0 0 24 24" fill="${shot.favorite ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
                    </button>
                  </div>`
                : ''
            }
          </div>
        </div>

        <div class="shot-tile-body">
          <div class="shot-tile-title-row">
            <div class="shot-tile-title" data-open-shot="${escapeHtml(shot.id)}">${escapeHtml(shot.title)}</div>
            ${
              !isTrash
                ? `<div class="shot-menu-wrap">
                    <button type="button" class="tile-icon-btn" data-shot-menu-btn aria-label="More options">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/></svg>
                    </button>
                    <div class="shot-context-menu">
                      <button type="button" class="menu-action-btn" data-open-shot="${escapeHtml(shot.id)}">Quick preview</button>
                      <a href="screenshot-details.html?id=${encodeURIComponent(shot.id)}" class="menu-action-btn" data-page-transition>Open details page</a>
                      <button type="button" class="menu-action-btn" data-toggle-fav="${escapeHtml(shot.id)}">${shot.favorite ? 'Remove favorite' : 'Add to favorites'}</button>
                      <button type="button" class="menu-action-btn" data-delete-shot="${escapeHtml(shot.id)}" style="color:var(--status-error);">Move to Trash</button>
                    </div>
                  </div>`
                : ''
            }
          </div>

          <p class="shot-tile-ocr">${escapeHtml(shot.extractedText)}</p>

          <div class="shot-tile-footer">
            <span class="cat-badge cat-badge--${escapeHtml(cat.id)}">${escapeHtml(cat.displayName)}</span>
            ${
              isTrash
                ? `<div style="display:flex;gap:6px;">
                    <button type="button" class="section-link-btn" data-restore-shot="${escapeHtml(shot.id)}">Restore</button>
                    <button type="button" class="section-link-btn" style="color:var(--status-error);" data-purge-shot="${escapeHtml(shot.id)}">Delete</button>
                  </div>`
                : `<span class="shot-tile-date">${escapeHtml(shot.uploadDate)}</span>`
            }
          </div>
        </div>
      </article>
    `;
  };

  const renderSmartSearchSection = () => {
    const suggestions = ['Find my exam revision notes.', 'Show receipts saved last month.', 'Find screenshots containing an address.', 'Show my project references.'];
    const searchResult = searchQuery.trim() ? Service.searchNaturalLanguage(workspace.screenshots, searchQuery) : { results: [], explanation: '' };

    return `
      <section class="smart-search-card" aria-label="Smart natural language search">
        <div class="smart-search-header">
          <div class="smart-search-title">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
            <span>${escapeHtml(t('dash.smartSearch', 'Smart Natural Search'))}</span>
          </div>
          <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
            <span class="search-honest-note">Searches local sample OCR text, tags &amp; metadata</span>
            <a href="smart-search.html${searchQuery.trim() ? `?q=${encodeURIComponent(searchQuery.trim())}` : ''}" class="section-link-btn" data-page-transition>Open Smart Search &rarr;</a>
          </div>
        </div>

        <div class="search-input-shell">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
          <input id="dash-smart-search" class="dash-search-input" type="text" placeholder="${escapeHtml(t('dash.searchPlaceholder', 'Search your screenshots naturally...'))}" value="${escapeHtml(searchQuery)}" autocomplete="off" />
          <button type="button" class="search-clear-pill ${searchQuery.trim() ? 'is-visible' : ''}" id="dash-search-clear">Clear</button>
        </div>

        <div class="search-meta-rows">
          <div class="search-chip-group">
            <span class="chip-group-label">Try asking:</span>
            ${suggestions.map((q) => `<button type="button" class="nl-chip ${searchQuery.trim().toLowerCase() === q.toLowerCase() ? 'is-active' : ''}" data-nl-suggestion="${escapeHtml(q)}">${escapeHtml(q)}</button>`).join('')}
          </div>
          ${
            workspace.recentSearches.length > 0
              ? `<div class="search-chip-group"><span class="chip-group-label">Recent:</span>${workspace.recentSearches.slice(0, 5).map((term) => `<button type="button" class="recent-search-chip" data-nl-suggestion="${escapeHtml(term)}">${escapeHtml(term)}</button>`).join('')}</div>`
              : ''
          }
        </div>

        <div class="search-results-panel ${searchQuery.trim() ? 'is-visible' : ''}" id="search-results-panel">
          <div class="search-results-bar"><span class="search-results-summary">${escapeHtml(searchResult.explanation)}</span></div>
          ${
            searchResult.results.length > 0
              ? `<div class="shots-gallery-grid">${searchResult.results.map((s) => renderShotCard(s)).join('')}</div>`
              : `<div class="empty-state-box"><h3>No matching screenshots found</h3><p>Try another keyword, date, or category name.</p></div>`
          }
        </div>
      </section>
    `;
  };

  const renderStatsOverview = () => {
    const total = workspace.screenshots.length;
    const activeCats = new Set(workspace.screenshots.map((s) => s.category)).size;
    const favs = workspace.screenshots.filter((s) => s.favorite).length;
    const recent = workspace.screenshots.filter((s) => s.uploadDate >= '2026-11-28').length;

    return `
      <section class="stats-grid" aria-label="Collection statistics">
        <a href="all-screenshots.html" class="stat-card" data-page-transition>
          <div class="stat-top"><span class="stat-label">${escapeHtml(t('dash.totalShots', 'Total Screenshots'))}</span><span class="stat-icon" style="background:var(--accent-primary-soft);color:var(--accent-primary);"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3-3-6 6"/></svg></span></div>
          <div class="stat-value" data-count-target="${total}">${total}</div>
          <div class="stat-foot">Active in archive</div>
        </a>
        <button type="button" class="stat-card" data-jump-view="categories">
          <div class="stat-top"><span class="stat-label">${escapeHtml(t('dash.categories', 'Categories'))}</span><span class="stat-icon" style="background:var(--cat-education-soft);color:var(--cat-education);"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></svg></span></div>
          <div class="stat-value" data-count-target="${activeCats}" data-count-suffix=" &lt;span style=&quot;font-size:0.95rem;font-weight:500;color:var(--ink-muted);&quot;&gt;/ 8&lt;/span&gt;">${activeCats} <span style="font-size:0.95rem;font-weight:500;color:var(--ink-muted);">/ 8</span></div>
          <div class="stat-foot">Populated groups</div>
        </button>
        <button type="button" class="stat-card" data-jump-view="favorites">
          <div class="stat-top"><span class="stat-label">${escapeHtml(t('dash.favorites', 'Favorites'))}</span><span class="stat-icon" style="background:var(--cat-shopping-soft);color:var(--cat-shopping);"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg></span></div>
          <div class="stat-value" data-count-target="${favs}">${favs}</div>
          <div class="stat-foot">Pinned captures</div>
        </button>
        <button type="button" class="stat-card" data-jump-view="activity">
          <div class="stat-top"><span class="stat-label">${escapeHtml(t('dash.recentlyAdded', 'Recently Added'))}</span><span class="stat-icon" style="background:var(--cat-travel-soft);color:var(--cat-travel);"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></span></div>
          <div class="stat-value" data-count-target="${recent}">${recent}</div>
          <div class="stat-foot">Added past 7 days</div>
        </button>
      </section>
    `;
  };

  const renderSmartCategoriesSection = () => {
    const cardsHtml = Service.CATEGORIES.map((c) => {
      const cat = getCategoryObj(c.id);
      const items = workspace.screenshots.filter((s) => s.category === c.id);
      const minis = [0, 1, 2]
        .map((idx) => {
          const item = items[idx];
          if (!item) return `<div class="category-mini-thumb">&mdash;</div>`;
          if (item.dataUrl) return `<div class="category-mini-thumb"><img src="${escapeHtml(item.dataUrl)}" alt="" /></div>`;
          return `<div class="category-mini-thumb" style="background:${c.softVar};color:${c.colorVar};">${escapeHtml(item.title.slice(0, 5))}</div>`;
        })
        .join('');

      return `
        <button type="button" class="category-card" data-filter-category="${escapeHtml(c.id)}">
          <div class="category-card-top">
            <span class="category-icon" style="background:${c.softVar};color:${c.colorVar};">${CATEGORY_ICONS[c.id] || CATEGORY_ICONS.uncategorized}</span>
            <span class="category-count">${items.length}</span>
          </div>
          <div class="category-name">${escapeHtml(cat.displayName)}</div>
          <div class="category-thumbs-row">${minis}</div>
        </button>
      `;
    }).join('');

    return `
      <section class="dash-section">
        <div class="dash-section-head">
          <div><h2>${escapeHtml(t('dash.smartCats', 'Smart Categories'))}</h2><p class="dash-section-sub">Organized by topic with distinct visual roles</p></div>
          <button type="button" class="section-link-btn" data-jump-view="categories">View all</button>
        </div>
        <div class="categories-grid">${cardsHtml}</div>
      </section>
    `;
  };

  const renderCollectionsAndReminders = () => {
    const autoCols = Service.getAutoCollections(workspace.screenshots);
    const autoHtml = autoCols
      .map(
        (col) => `
        <button type="button" class="collection-row-btn" data-open-collection="${escapeHtml(col.id)}">
          <div class="collection-row-left">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z"/><path d="m3 12 9 4.5 9-4.5"/></svg>
            <div><div class="collection-row-title">${escapeHtml(col.name)}</div><div style="font-size:12px;color:var(--ink-muted);">${escapeHtml(col.description)}</div></div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;"><span class="collection-type-badge">Auto</span><span class="sidebar-count">${col.items.length}</span></div>
        </button>
      `
      )
      .join('');

    const userColsHtml = workspace.userCollections
      .map((col) => {
        const count = workspace.screenshots.filter((s) => (s.collections || []).includes(col.id)).length;
        return `
          <button type="button" class="collection-row-btn" data-open-collection="${escapeHtml(col.id)}">
            <div class="collection-row-left"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></svg><div class="collection-row-title">${escapeHtml(col.name)}</div></div>
            <div style="display:flex;align-items:center;gap:8px;"><span class="collection-type-badge collection-type-badge--user">Custom</span><span class="sidebar-count">${count}</span></div>
          </button>
        `;
      })
      .join('');

    const remindersHtml = workspace.reminders
      .map((rem) => {
        const shot = workspace.screenshots.find((s) => s.id === rem.shotId);
        return `
          <div class="reminder-item ${rem.completed ? 'is-completed' : ''}">
            <div class="reminder-left">
              <input type="checkbox" class="reminder-check" data-toggle-reminder="${escapeHtml(rem.id)}" ${rem.completed ? 'checked' : ''} aria-label="Mark reminder complete" />
              <div>
                <div class="reminder-title">${escapeHtml(rem.title)}</div>
                <div class="reminder-meta">${shot ? `<button type="button" class="reminder-shot-link" data-open-shot="${escapeHtml(shot.id)}">${escapeHtml(shot.title)}</button>` : '<span>Archived capture</span>'}</div>
              </div>
            </div>
            <span class="reminder-due-pill">${escapeHtml(rem.dueDate)}</span>
          </div>
        `;
      })
      .join('');

    const candidatesHtml = workspace.dateCandidates
      .map(
        (cand) => `
        <div class="candidate-card">
          <div style="font-size:12.5px;font-weight:600;color:var(--ink-primary);">${escapeHtml(cand.title)}</div>
          <div style="font-size:12px;color:var(--ink-secondary);">${escapeHtml(cand.sourceText)}</div>
          <div class="candidate-actions">
            <button type="button" class="btn btn-primary btn-sm" style="min-height:32px;padding:0 12px;font-size:12px;" data-confirm-candidate="${escapeHtml(cand.id)}">Confirm Reminder (${escapeHtml(cand.dueDate)})</button>
            <button type="button" class="btn btn-ghost btn-sm" style="min-height:32px;padding:0 10px;font-size:12px;" data-dismiss-candidate="${escapeHtml(cand.id)}">Dismiss</button>
          </div>
        </div>
      `
      )
      .join('');

    return `
      <section class="split-workspace-row">
        <div class="collections-panel">
          <div class="dash-section-head">
            <div><h2>${escapeHtml(t('dash.smartCols', 'Smart Collections'))}</h2><p class="dash-section-sub">Auto-generated views separated from custom collections</p></div>
            <button type="button" class="section-link-btn" id="inline-create-col-btn">+ New Collection</button>
          </div>
          <div class="auto-collections-list">${autoHtml}${userColsHtml}</div>
        </div>

        <div class="reminders-panel">
          <div class="dash-section-head">
            <div><h2>${escapeHtml(t('dash.remindersTitle', 'Reminders & Important Dates'))}</h2><p class="dash-section-sub">Dates require confirmation before becoming reminders</p></div>
            <button type="button" class="section-link-btn" data-jump-view="reminders">Manage</button>
          </div>
          <div class="reminders-stack">${remindersHtml || '<p class="dash-section-sub">No confirmed reminders yet.</p>'}${candidatesHtml}</div>
        </div>
      </section>
    `;
  };

  const renderQuickActions = () => `
    <section class="dash-section" aria-label="Quick actions">
      <div class="dash-section-head"><h2>${escapeHtml(t('dash.quickActions', 'Quick Actions'))}</h2></div>
      <div class="quick-actions-grid">
        <button type="button" class="quick-action-btn" data-qa="upload"><span class="quick-action-icon" style="background:var(--accent-primary-soft);color:var(--accent-primary);"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14"/><path d="M5 12h14"/></svg></span><span>${escapeHtml(t('tb.uploadMany', 'Upload Screenshots'))}</span></button>
        <button type="button" class="quick-action-btn" data-qa="collection"><span class="quick-action-icon" style="background:var(--cat-education-soft);color:var(--cat-education);"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></svg></span><span>Create Collection</span></button>
        <button type="button" class="quick-action-btn" data-qa="favorites"><span class="quick-action-icon" style="background:var(--cat-shopping-soft);color:var(--cat-shopping);"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg></span><span>View Favorites</span></button>
        <button type="button" class="quick-action-btn" data-qa="duplicates"><span class="quick-action-icon" style="background:var(--cat-travel-soft);color:var(--cat-travel);"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/></svg></span><span>Find Duplicates</span></button>
        <button type="button" class="quick-action-btn" data-qa="uncategorized"><span class="quick-action-icon" style="background:var(--cat-uncategorized-soft);color:var(--cat-uncategorized);"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg></span><span>Review Uncategorized</span></button>
      </div>
    </section>
  `;

  const getFilteredGalleryShots = () => {
    let items = [...workspace.screenshots];
    if (activeView === 'favorites') items = items.filter((s) => s.favorite);
    else if (activeView === 'collections' && activeCollectionId) {
      const autoCol = Service.getAutoCollections(workspace.screenshots).find((c) => c.id === activeCollectionId);
      items = autoCol ? autoCol.items : items.filter((s) => (s.collections || []).includes(activeCollectionId));
    }
    if (duplicatesOnly) items = Service.findDuplicates(items);
    if (activeCategoryFilter !== 'all') items = items.filter((s) => s.category === activeCategoryFilter);

    if (sortMode === 'newest') items.sort((a, b) => b.uploadDate.localeCompare(a.uploadDate));
    else if (sortMode === 'oldest') items.sort((a, b) => a.uploadDate.localeCompare(b.uploadDate));
    else if (sortMode === 'title') items.sort((a, b) => a.title.localeCompare(b.title));
    else if (sortMode === 'viewed') items.sort((a, b) => (b.views || 0) - (a.views || 0));
    return items;
  };

  const VIEW_TITLE_KEYS = {
    dashboard: 'sb.dashboard',
    all: 'sb.allScreenshots',
    collections: 'sb.collections',
    categories: 'sb.categories',
    favorites: 'sb.favorites',
    activity: 'sb.activity',
    reminders: 'sb.reminders',
    trash: 'sb.trash',
    settings: 'sb.settings'
  };

  const renderCurrentView = () => {
    if (!viewRoot) return;
    if (topbarTitle) topbarTitle.textContent = t(VIEW_TITLE_KEYS[activeView] || 'sb.dashboard', 'Dashboard');

    document.querySelectorAll('#sidebar-nav .sidebar-nav-item[data-view]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-view') === activeView);
    });

    if (activeView === 'dashboard') {
      const recentShots = [...workspace.screenshots].sort((a, b) => b.uploadDate.localeCompare(a.uploadDate)).slice(0, 4);

      viewRoot.innerHTML = `
        <section class="welcome-bar">
          <div class="welcome-copy">
            <h1>${escapeHtml(t('dash.welcomePrefix', 'Welcome back'))}, ${escapeHtml(chrome.user.name.split(' ')[0])}</h1>
            <p>${escapeHtml(t('dash.welcomeSub', 'Your screenshots, organized and ready whenever you need them.'))}</p>
          </div>
          <button type="button" class="btn btn-primary" id="welcome-upload-btn">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
            <span>${escapeHtml(t('tb.uploadMany', 'Upload Screenshots'))}</span>
          </button>
        </section>

        ${renderSmartSearchSection()}
        ${renderStatsOverview()}
        ${renderQuickActions()}

        <section class="dash-section">
          <div class="dash-section-head">
            <div><h2>${escapeHtml(t('dash.recentShots', 'Recent Screenshots'))}</h2><p class="dash-section-sub">Click any capture to inspect extracted information</p></div>
            <a href="all-screenshots.html" class="section-link-btn" data-page-transition>Open full library &rarr;</a>
          </div>
          <div class="shots-gallery-grid">${recentShots.map((s) => renderShotCard(s)).join('')}</div>
        </section>

        ${renderSmartCategoriesSection()}
        ${renderCollectionsAndReminders()}
      `;
    } else if (activeView === 'all' || activeView === 'favorites' || activeView === 'collections') {
      const filtered = getFilteredGalleryShots();
      const autoCols = Service.getAutoCollections(workspace.screenshots);
      const activeColObj = autoCols.find((c) => c.id === activeCollectionId) || workspace.userCollections.find((c) => c.id === activeCollectionId);
      const heading = activeView === 'favorites' ? t('sb.favorites', 'Favorites') : activeView === 'collections' && activeColObj ? activeColObj.name : duplicatesOnly ? 'Potential Duplicate Screenshots' : t('sb.allScreenshots', 'All Screenshots');

      viewRoot.innerHTML = `
        ${renderSmartSearchSection()}
        ${
          activeView === 'collections'
            ? (() => {
                const activeCustomCol = workspace.userCollections.find((c) => c.id === activeCollectionId);
                return `<section class="dash-section">
                <div class="dash-section-head">
                  <div><h2>${escapeHtml(t('sb.collections', 'Smart Collections'))}</h2><p class="dash-section-sub">Switch between automatic and custom collections</p></div>
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    ${activeCustomCol ? `<button type="button" class="btn btn-secondary btn-sm" id="rename-active-col-btn">Rename</button><button type="button" class="btn btn-ghost btn-sm" id="delete-active-col-btn" style="color:var(--status-error);">Delete</button>` : ''}
                    <button type="button" class="btn btn-secondary btn-sm" id="inline-create-col-btn">+ Create Collection</button>
                  </div>
                </div>
                <div class="filter-pills">
                  <button type="button" class="filter-pill ${!activeCollectionId ? 'is-active' : ''}" data-open-collection="">All Items</button>
                  ${autoCols.map((c) => `<button type="button" class="filter-pill ${activeCollectionId === c.id ? 'is-active' : ''}" data-open-collection="${escapeHtml(c.id)}">${escapeHtml(c.name)} (${c.items.length})</button>`).join('')}
                  ${workspace.userCollections.map((c) => `<button type="button" class="filter-pill ${activeCollectionId === c.id ? 'is-active' : ''}" data-open-collection="${escapeHtml(c.id)}">${escapeHtml(c.name)}</button>`).join('')}
                </div>
              </section>`;
              })()
            : ''
        }
        <section class="dash-section">
          <div class="dash-section-head">
            <div><h2>${escapeHtml(heading)}</h2><p class="dash-section-sub">${filtered.length} ${filtered.length === 1 ? 'capture' : 'captures'} shown</p></div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <button type="button" class="filter-pill ${duplicatesOnly ? 'is-active' : ''}" id="toggle-duplicates-btn">${duplicatesOnly ? 'Showing Duplicates ✓' : 'Find Duplicates'}</button>
              <select class="sort-select" id="gallery-sort-select" aria-label="Sort screenshots">
                <option value="newest" ${sortMode === 'newest' ? 'selected' : ''}>Newest first</option>
                <option value="oldest" ${sortMode === 'oldest' ? 'selected' : ''}>Oldest first</option>
                <option value="viewed" ${sortMode === 'viewed' ? 'selected' : ''}>Most viewed</option>
                <option value="title" ${sortMode === 'title' ? 'selected' : ''}>Title A–Z</option>
              </select>
            </div>
          </div>

          <div class="filter-pills">
            <button type="button" class="filter-pill ${activeCategoryFilter === 'all' ? 'is-active' : ''}" data-filter-category="all">All Categories</button>
            ${Service.CATEGORIES.map((c) => `<button type="button" class="filter-pill ${activeCategoryFilter === c.id ? 'is-active' : ''}" data-filter-category="${escapeHtml(c.id)}">${escapeHtml(getCategoryObj(c.id).displayName)}</button>`).join('')}
          </div>

          ${filtered.length > 0 ? `<div class="shots-gallery-grid">${filtered.map((s) => renderShotCard(s)).join('')}</div>` : `<div class="empty-state-box"><h3>No screenshots in this view</h3><p>Try resetting filters or uploading a new screenshot.</p></div>`}
        </section>
      `;
    } else if (activeView === 'categories') {
      viewRoot.innerHTML = `
        <section class="welcome-bar">
          <div class="welcome-copy"><h1>${escapeHtml(t('sb.categories', 'Categories'))}</h1><p>Browse your screenshot collection across 8 distinct categories.</p></div>
          <button type="button" class="btn btn-primary btn-sm" id="welcome-upload-btn">+ ${escapeHtml(t('tb.uploadMany', 'Upload Screenshots'))}</button>
        </section>
        ${renderSmartCategoriesSection()}
      `;
    } else if (activeView === 'activity') {
      viewRoot.innerHTML = `
        <section class="dash-section">
          <div class="dash-section-head"><div><h2>${escapeHtml(t('sb.activity', 'Recent Activity'))}</h2><p class="dash-section-sub">Local workspace actions and archive changes</p></div></div>
          <div class="activity-list">${workspace.activity.map((item) => `<div class="activity-row"><span style="font-size:14px;color:var(--ink-primary);">${escapeHtml(item.text)}</span><span class="mono-meta" style="color:var(--ink-muted);">${escapeHtml(item.time)}</span></div>`).join('')}</div>
        </section>
      `;
    } else if (activeView === 'reminders') {
      viewRoot.innerHTML = `
        <section class="welcome-bar"><div class="welcome-copy"><h1>${escapeHtml(t('dash.remindersTitle', 'Reminders & Important Dates'))}</h1><p>Confirm detected dates from screenshots before adding them as reminders.</p></div></section>
        ${renderCollectionsAndReminders()}
      `;
    } else if (activeView === 'trash') {
      viewRoot.innerHTML = `
        <section class="dash-section">
          <div class="dash-section-head">
            <div><h2>${escapeHtml(t('sb.trash', 'Trash'))}</h2><p class="dash-section-sub">Restore deleted screenshots or remove them permanently</p></div>
            ${workspace.trash.length > 0 ? `<button type="button" class="btn btn-secondary btn-sm" id="empty-trash-btn">Empty Trash</button>` : ''}
          </div>
          ${workspace.trash.length > 0 ? `<div class="shots-gallery-grid">${workspace.trash.map((s) => renderShotCard(s, true)).join('')}</div>` : `<div class="empty-state-box"><h3>Trash is empty</h3><p>Screenshots you delete appear here until permanently removed.</p></div>`}
        </section>
      `;
    } else if (activeView === 'settings') {
      const currentTheme = Prefs ? Prefs.getTheme() : 'light';
      const currentLang = Prefs ? Prefs.getLanguage() : 'en';

      viewRoot.innerHTML = `
        <section class="welcome-bar">
          <div class="welcome-copy">
            <h1>${escapeHtml(t('set.title', 'Workspace Settings'))}</h1>
            <p>${escapeHtml(t('set.sub', 'Manage appearance, language, default upload behavior, and account details.'))}</p>
          </div>
        </section>

        <div class="settings-grid">
          <!-- Theme Option (Dark / Light strictly in Settings!) -->
          <div class="settings-card">
            <div>
              <h2 style="font-size:1.05rem;">${escapeHtml(t('set.appearance', 'Appearance (Theme)'))}</h2>
              <p class="dash-section-sub" style="margin-top:4px;">${escapeHtml(t('set.appearanceHint', 'Choose Light or Dark mode across the entire ScreenshotIQ interface.'))}</p>
            </div>
            <div class="settings-segmented" role="group" aria-label="Theme selection">
              <button type="button" class="settings-choice-btn ${currentTheme === 'light' ? 'is-active' : ''}" id="theme-light-btn" data-theme-choice="light">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
                <span>${escapeHtml(t('set.lightTheme', 'Light Theme'))}</span>
              </button>
              <button type="button" class="settings-choice-btn ${currentTheme === 'dark' ? 'is-active' : ''}" id="theme-dark-btn" data-theme-choice="dark">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
                <span>${escapeHtml(t('set.darkTheme', 'Dark Theme'))}</span>
              </button>
            </div>
          </div>

          <!-- Language Option (English / Tamil) -->
          <div class="settings-card">
            <div>
              <h2 style="font-size:1.05rem;">${escapeHtml(t('set.language', 'Language'))}</h2>
              <p class="dash-section-sub" style="margin-top:4px;">${escapeHtml(t('set.languageHint', 'Switch interface text between English and Tamil.'))}</p>
            </div>
            <div class="settings-segmented" role="group" aria-label="Language selection">
              <button type="button" class="settings-choice-btn ${currentLang === 'en' ? 'is-active' : ''}" id="lang-en-btn" data-lang-choice="en">
                <span>English</span>
              </button>
              <button type="button" class="settings-choice-btn ${currentLang === 'ta' ? 'is-active' : ''}" id="lang-ta-btn" data-lang-choice="ta">
                <span>தமிழ் (Tamil)</span>
              </button>
            </div>
          </div>

          <div class="settings-card">
            <h2 style="font-size:1.05rem;">${escapeHtml(t('set.profile', 'Account Profile'))}</h2>
            <div class="detail-field"><label>Signed-in Name</label><input type="text" class="detail-input" value="${escapeHtml(chrome.user.name)}" readonly /></div>
            <div class="detail-field"><label>Email Address</label><input type="text" class="detail-input" value="${escapeHtml(chrome.user.email)}" readonly /></div>
            <div><button type="button" class="btn btn-secondary btn-sm" id="settings-logout-btn">${escapeHtml(t('set.signOut', 'Sign Out to Login Page'))}</button></div>
          </div>

          <div class="settings-card">
            <h2 style="font-size:1.05rem;">${escapeHtml(t('set.prefs', 'Archive Preferences'))}</h2>
            <div class="detail-field">
              <label for="settings-default-cat">${escapeHtml(t('set.defaultCat', 'Default upload category'))}</label>
              <select id="settings-default-cat" class="detail-select">
                ${Service.CATEGORIES.map((c) => `<option value="${escapeHtml(c.id)}" ${workspace.settings.defaultCategory === c.id ? 'selected' : ''}>${escapeHtml(getCategoryObj(c.id).displayName)}</option>`).join('')}
              </select>
            </div>
            <p class="dash-section-sub">Local browser storage and sample OCR records are active. Connect backend OCR/search APIs for server persistence.</p>
            <div><button type="button" class="btn btn-secondary btn-sm" id="reset-demo-btn">${escapeHtml(t('set.resetDemo', 'Reset Sample Workspace Data'))}</button></div>
          </div>
        </div>
      `;
    }

    bindViewEvents();
    if (UI.staggerChildren) {
      UI.staggerChildren(
        viewRoot,
        '.stat-card, .quick-action-btn, .category-card, .collection-row-btn, .shot-tile, .reminder-item, .candidate-card, .activity-row, .settings-card',
        28,
        8
      );
    }
    if (UI.animateCountUp) {
      viewRoot.querySelectorAll('[data-count-target]').forEach((el) => {
        const val = el.getAttribute('data-count-target');
        const suffix = el.getAttribute('data-count-suffix') || '';
        UI.animateCountUp(el, val, suffix);
      });
    }
  };

  const bindShotCardEvents = (container) => {
    if (!container) return;

    container.querySelectorAll('[data-open-shot]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-toggle-fav]') || e.target.closest('[data-shot-menu-btn]')) return;
        openDetailDrawer(el.getAttribute('data-open-shot'));
      });
    });

    container.querySelectorAll('[data-toggle-fav]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const shot = workspace.screenshots.find((s) => s.id === btn.getAttribute('data-toggle-fav'));
        if (!shot) return;
        shot.favorite = !shot.favorite;
        persistAndRefresh(`${shot.favorite ? 'Favorited' : 'Unfavorited'} "${shot.title}"`);
      });
    });

    container.querySelectorAll('[data-shot-menu-btn]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const menu = btn.closest('.shot-menu-wrap')?.querySelector('.shot-context-menu');
        document.querySelectorAll('.shot-context-menu.is-open').forEach((m) => {
          if (m !== menu) m.classList.remove('is-open');
        });
        menu?.classList.toggle('is-open');
      });
    });

    container.querySelectorAll('[data-delete-shot]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        moveShotToTrash(btn.getAttribute('data-delete-shot'));
      });
    });
  };

  const bindViewEvents = () => {
    document.getElementById('welcome-upload-btn')?.addEventListener('click', () => chrome.openUploadModal());

    const searchInput = document.getElementById('dash-smart-search');
    const clearBtn = document.getElementById('dash-search-clear');

    const updateSearchInPlace = () => {
      const panel = document.getElementById('search-results-panel');
      if (!panel) return;
      const trimmed = searchQuery.trim();
      clearBtn?.classList.toggle('is-visible', Boolean(trimmed));

      viewRoot.querySelectorAll('.nl-chip[data-nl-suggestion]').forEach((chip) => {
        const val = (chip.getAttribute('data-nl-suggestion') || '').toLowerCase();
        chip.classList.toggle('is-active', Boolean(trimmed) && trimmed.toLowerCase() === val);
      });

      if (!trimmed) {
        panel.classList.remove('is-visible');
        panel.innerHTML = '';
        return;
      }

      const res = Service.searchNaturalLanguage(workspace.screenshots, searchQuery);
      panel.classList.add('is-visible');
      panel.innerHTML = `
        <div class="search-results-bar"><span class="search-results-summary">${escapeHtml(res.explanation)}</span></div>
        ${res.results.length > 0 ? `<div class="shots-gallery-grid">${res.results.map((s) => renderShotCard(s)).join('')}</div>` : `<div class="empty-state-box"><h3>No matching screenshots found</h3><p>Try another keyword, date, or category name.</p></div>`}
      `;
      bindShotCardEvents(panel);
      UI.staggerChildren?.(panel, '.shot-tile', 34, 8);
    };

    searchInput?.addEventListener('input', () => {
      searchQuery = searchInput.value;
      updateSearchInPlace();
    });

    searchInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && searchQuery.trim()) {
        const term = searchQuery.trim();
        if (!workspace.recentSearches.includes(term)) {
          workspace.recentSearches.unshift(term);
          workspace.recentSearches = workspace.recentSearches.slice(0, 6);
          Service.saveWorkspaceState(workspace);
        }
      }
    });

    clearBtn?.addEventListener('click', () => {
      searchQuery = '';
      if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
      }
      updateSearchInPlace();
    });

    viewRoot.querySelectorAll('[data-nl-suggestion]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = btn.getAttribute('data-nl-suggestion') || '';
        searchQuery = q;
        if (q && !workspace.recentSearches.includes(q)) {
          workspace.recentSearches.unshift(q);
          workspace.recentSearches = workspace.recentSearches.slice(0, 6);
          Service.saveWorkspaceState(workspace);
        }
        renderCurrentView();
      });
    });

    viewRoot.querySelectorAll('[data-jump-view]').forEach((btn) => {
      btn.addEventListener('click', () => navigateToView(btn.getAttribute('data-jump-view')));
    });

    viewRoot.querySelectorAll('[data-filter-category]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategoryFilter = btn.getAttribute('data-filter-category') || 'all';
        activeView = 'all';
        duplicatesOnly = false;
        renderCurrentView();
      });
    });

    viewRoot.querySelectorAll('[data-open-collection]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const colId = btn.getAttribute('data-open-collection') || '';
        activeCollectionId = colId || null;
        activeCategoryFilter = 'all';
        duplicatesOnly = false;
        activeView = 'collections';
        renderCurrentView();
      });
    });

    viewRoot.querySelectorAll('[data-qa]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-qa');
        if (action === 'upload') chrome.openUploadModal();
        else if (action === 'collection') openCollectionModal();
        else if (action === 'favorites') navigateToView('favorites');
        else if (action === 'duplicates') {
          activeView = 'all';
          activeCategoryFilter = 'all';
          duplicatesOnly = true;
          renderCurrentView();
        } else if (action === 'uncategorized') {
          activeView = 'all';
          duplicatesOnly = false;
          activeCategoryFilter = 'uncategorized';
          renderCurrentView();
        }
      });
    });

    document.getElementById('toggle-duplicates-btn')?.addEventListener('click', () => {
      duplicatesOnly = !duplicatesOnly;
      renderCurrentView();
    });

    document.getElementById('gallery-sort-select')?.addEventListener('change', (e) => {
      sortMode = e.target.value;
      renderCurrentView();
    });

    document.getElementById('inline-create-col-btn')?.addEventListener('click', () => openCollectionModal());
    document.getElementById('rename-active-col-btn')?.addEventListener('click', () => {
      if (activeCollectionId) openCollectionModal(activeCollectionId);
    });
    document.getElementById('delete-active-col-btn')?.addEventListener('click', () => {
      const targetCol = workspace.userCollections.find((c) => c.id === activeCollectionId);
      if (!targetCol) return;
      workspace.userCollections = workspace.userCollections.filter((c) => c.id !== targetCol.id);
      workspace.screenshots.forEach((s) => {
        if (Array.isArray(s.collections)) {
          s.collections = s.collections.filter((cid) => cid !== targetCol.id);
        }
      });
      workspace.trash.forEach((s) => {
        if (Array.isArray(s.collections)) {
          s.collections = s.collections.filter((cid) => cid !== targetCol.id);
        }
      });
      activeCollectionId = null;
      persistAndRefresh(`Deleted collection "${targetCol.name}"`);
      UI.showToast(`Collection "${targetCol.name}" deleted.`);
    });

    document.getElementById('empty-trash-btn')?.addEventListener('click', () => {
      workspace.trash = [];
      persistAndRefresh('Emptied Trash permanently');
      UI.showToast('Trash emptied.');
    });

    // Settings Theme & Language Controls (Strictly in Settings!)
    viewRoot.querySelectorAll('[data-theme-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const theme = btn.getAttribute('data-theme-choice');
        Prefs?.setTheme(theme);
        renderCurrentView();
        UI.showToast(theme === 'dark' ? 'Dark theme enabled.' : 'Light theme enabled.');
      });
    });

    viewRoot.querySelectorAll('[data-lang-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lang = btn.getAttribute('data-lang-choice');
        Prefs?.setLanguage(lang);
        renderCurrentView();
        UI.showToast(lang === 'ta' ? 'மொழி தமிழாக மாற்றப்பட்டது.' : 'Language switched to English.');
      });
    });

    document.getElementById('settings-default-cat')?.addEventListener('change', (e) => {
      workspace.settings.defaultCategory = e.target.value;
      Service.saveWorkspaceState(workspace);
      UI.showToast('Default upload category updated.');
    });

    document.getElementById('reset-demo-btn')?.addEventListener('click', () => {
      workspace = Service.createDefaultWorkspace();
      searchQuery = '';
      activeCategoryFilter = 'all';
      activeCollectionId = null;
      duplicatesOnly = false;
      persistAndRefresh('Reset workspace to default sample data');
      UI.showToast('Sample workspace restored.');
    });

    document.getElementById('settings-logout-btn')?.addEventListener('click', chrome.handleLogout);

    bindShotCardEvents(viewRoot);

    viewRoot.querySelectorAll('[data-restore-shot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = workspace.trash.findIndex((s) => s.id === btn.getAttribute('data-restore-shot'));
        if (idx === -1) return;
        const [restored] = workspace.trash.splice(idx, 1);
        workspace.screenshots.unshift(restored);
        persistAndRefresh(`Restored "${restored.title}" from Trash`);
        UI.showToast('Screenshot restored.');
      });
    });

    viewRoot.querySelectorAll('[data-purge-shot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        workspace.trash = workspace.trash.filter((s) => s.id !== btn.getAttribute('data-purge-shot'));
        persistAndRefresh('Permanently deleted screenshot from Trash');
        UI.showToast('Permanently deleted.');
      });
    });

    viewRoot.querySelectorAll('[data-toggle-reminder]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const rem = workspace.reminders.find((r) => r.id === cb.getAttribute('data-toggle-reminder'));
        if (!rem) return;
        rem.completed = cb.checked;
        persistAndRefresh(`${rem.completed ? 'Completed' : 'Reopened'} reminder: ${rem.title}`);
      });
    });

    viewRoot.querySelectorAll('[data-confirm-candidate]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = workspace.dateCandidates.findIndex((c) => c.id === btn.getAttribute('data-confirm-candidate'));
        if (idx === -1) return;
        const [cand] = workspace.dateCandidates.splice(idx, 1);
        workspace.reminders.unshift({ id: `rem-${Date.now()}`, title: cand.title, shotId: cand.shotId, dueDate: cand.dueDate, completed: false });
        persistAndRefresh(`Confirmed reminder: ${cand.title}`);
        UI.showToast('Reminder added.');
      });
    });

    viewRoot.querySelectorAll('[data-dismiss-candidate]').forEach((btn) => {
      btn.addEventListener('click', () => {
        workspace.dateCandidates = workspace.dateCandidates.filter((c) => c.id !== btn.getAttribute('data-dismiss-candidate'));
        persistAndRefresh('Dismissed detected date suggestion');
      });
    });
  };

  const moveShotToTrash = (id) => {
    const idx = workspace.screenshots.findIndex((s) => s.id === id);
    if (idx === -1) return;
    const [removed] = workspace.screenshots.splice(idx, 1);
    workspace.trash.unshift({ ...removed, deletedAt: new Date().toISOString().slice(0, 10) });
    if (detailShotId === id) closeDetailDrawer();
    persistAndRefresh(`Moved "${removed.title}" to Trash`);
    UI.showToast('Moved to Trash.');
  };

  // Create / Rename Collection Modal
  const colBackdrop = document.getElementById('collection-modal-backdrop');
  const colForm = document.getElementById('collection-create-form');
  const colInput = document.getElementById('new-collection-name');
  const colTitleEl = document.getElementById('collection-modal-title');
  const colSubmitBtn = colForm?.querySelector('button[type="submit"]');
  let editingCollectionId = null;

  const openCollectionModal = (renameColId = null) => {
    const targetId = typeof renameColId === 'string' && renameColId ? renameColId : null;
    const existing = targetId ? workspace.userCollections.find((c) => c.id === targetId) : null;
    editingCollectionId = existing ? existing.id : null;
    if (colTitleEl) colTitleEl.textContent = existing ? 'Rename Collection' : 'Create Collection';
    if (colSubmitBtn) colSubmitBtn.textContent = existing ? 'Save Collection' : 'Create Collection';
    if (colInput) colInput.value = existing ? existing.name : '';
    if (UI.openDialog) UI.openDialog(colBackdrop);
    else {
      colBackdrop?.removeAttribute('hidden');
      colBackdrop?.classList.add('is-open');
    }
    chrome.syncScrollLock();
    window.setTimeout(() => colInput?.focus(), 40);
  };

  const closeCollectionModal = () => {
    editingCollectionId = null;
    colForm?.reset();
    if (colTitleEl) colTitleEl.textContent = 'Create Collection';
    if (colSubmitBtn) colSubmitBtn.textContent = 'Create Collection';
    if (UI.closeDialog) {
      UI.closeDialog(colBackdrop, chrome.syncScrollLock);
    } else {
      colBackdrop?.classList.remove('is-open');
      colBackdrop?.setAttribute('hidden', '');
      chrome.syncScrollLock();
    }
  };

  document.getElementById('collection-modal-close')?.addEventListener('click', closeCollectionModal);
  document.getElementById('collection-cancel-btn')?.addEventListener('click', closeCollectionModal);
  colBackdrop?.addEventListener('click', (e) => {
    if (e.target === colBackdrop) closeCollectionModal();
  });

  colForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = (colInput?.value || '').trim();
    if (!name) return;
    if (editingCollectionId) {
      const target = workspace.userCollections.find((c) => c.id === editingCollectionId);
      if (target) {
        const oldName = target.name;
        target.name = name;
        closeCollectionModal();
        persistAndRefresh(`Renamed collection "${oldName}" to "${name}"`);
        UI.showToast(`Collection renamed to "${name}".`);
        return;
      }
    }
    workspace.userCollections.push({ id: `col-${Date.now()}`, name });
    closeCollectionModal();
    persistAndRefresh(`Created collection "${name}"`);
    UI.showToast(`Collection "${name}" created.`);
  });

  // Detail Drawer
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
    const shot = workspace.screenshots.find((s) => s.id === id);
    if (!shot || !detailDrawer || !detailBackdrop) return;
    detailShotId = id;
    shot.views = (shot.views || 0) + 1;
    Service.saveWorkspaceState(workspace);

    const catOptions = Service.CATEGORIES.map((c) => `<option value="${escapeHtml(c.id)}" ${shot.category === c.id ? 'selected' : ''}>${escapeHtml(getCategoryObj(c.id).displayName)}</option>`).join('');
    const colOptions = ['<option value="">No custom collection</option>', ...workspace.userCollections.map((c) => `<option value="${escapeHtml(c.id)}" ${(shot.collections || []).includes(c.id) ? 'selected' : ''}>${escapeHtml(c.name)}</option>`)].join('');

    detailDrawer.innerHTML = `
      <div class="modal-header" style="margin-bottom:0;">
        <h3 id="detail-drawer-title">Screenshot Details</h3>
        <button type="button" class="modal-close" id="detail-close-btn" aria-label="Close detail view"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
      </div>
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
        <div class="detail-field"><label for="detail-cat-select">Assigned Category</label><select id="detail-cat-select" class="detail-select">${catOptions}</select></div>
        <div class="detail-field"><label for="detail-col-select">Move to Collection</label><select id="detail-col-select" class="detail-select">${colOptions}</select></div>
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
        <button type="button" class="btn btn-ghost btn-sm" id="detail-delete-btn" style="color:var(--status-error);">Delete to Trash</button>
        <div style="display:flex;gap:8px;"><button type="button" class="btn btn-secondary btn-sm" id="detail-reminder-btn">Create Reminder</button><button type="button" class="btn btn-primary btn-sm" id="detail-save-btn">Save Changes</button></div>
      </div>
    `;

    if (UI.openDialog) UI.openDialog(detailBackdrop);
    else {
      detailBackdrop.removeAttribute('hidden');
      detailBackdrop.classList.add('is-open');
    }
    chrome.syncScrollLock();

    document.getElementById('detail-close-btn')?.addEventListener('click', closeDetailDrawer);
    document.getElementById('detail-fav-btn')?.addEventListener('click', () => {
      shot.favorite = !shot.favorite;
      persistAndRefresh(`${shot.favorite ? 'Favorited' : 'Unfavorited'} "${shot.title}"`);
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
    document.getElementById('detail-reminder-btn')?.addEventListener('click', () => {
      const due = shot.detectedDate || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
      workspace.reminders.unshift({ id: `rem-${Date.now()}`, title: `Review: ${shot.title}`, shotId: shot.id, dueDate: due, completed: false });
      persistAndRefresh(`Confirmed reminder for "${shot.title}"`);
      UI.showToast(`Reminder created for ${due}.`);
    });
    document.getElementById('detail-delete-btn')?.addEventListener('click', () => moveShotToTrash(shot.id));
    document.getElementById('detail-save-btn')?.addEventListener('click', () => {
      const newTitle = (document.getElementById('detail-title-input')?.value || '').trim();
      if (newTitle) shot.title = newTitle;
      shot.category = document.getElementById('detail-cat-select')?.value || shot.category;
      const newCol = document.getElementById('detail-col-select')?.value || '';
      shot.collections = newCol ? [newCol] : [];
      const nextText = (document.getElementById('detail-ocr-input')?.value || '').trim();
      if (nextText !== String(shot.ocrText || '').trim()) {
        shot.userEditedText = nextText;
      }
      shot.extractedText = nextText;
      shot.updatedAt = new Date().toISOString().slice(0, 10);
      closeDetailDrawer();
      persistAndRefresh(`Updated details for "${shot.title}"`);
      UI.showToast('Screenshot details saved.', 'success');
    });
  };

  detailBackdrop?.addEventListener('click', (e) => {
    if (e.target === detailBackdrop) closeDetailDrawer();
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (activeView !== 'dashboard' && activeView !== 'all') {
        activeView = 'dashboard';
        renderCurrentView();
      }
      document.getElementById('dash-smart-search')?.focus();
    } else if (e.key === 'Escape') {
      closeDetailDrawer();
      closeCollectionModal();
    }
  });

  window.addEventListener('screenshotiq:langchange', renderCurrentView);

  const urlParams = new URLSearchParams(window.location.search);
  const urlView = urlParams.get('view');
  const urlCol = urlParams.get('col');
  if (urlView && VIEW_TITLE_KEYS[urlView]) activeView = urlView;
  if (urlCol) {
    const validCols = new Set([
      ...Service.getAutoCollections(workspace.screenshots).map((c) => c.id),
      ...workspace.userCollections.map((c) => c.id)
    ]);
    if (validCols.has(urlCol)) {
      activeView = 'collections';
      activeCollectionId = urlCol;
    }
  }
  renderCurrentView();
})();
