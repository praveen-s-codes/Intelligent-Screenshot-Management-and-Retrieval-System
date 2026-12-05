/* ==========================================================================
   ScreenshotIQ — Screenshot Details & OCR Information Page Controller
   Dedicated viewer, metadata editor, honest OCR workflow, entity review,
   collection organization, genuine related matches, and audit trail.
   ========================================================================== */

(() => {
  const Service = window.ScreenshotIQService;
  const UI = window.ScreenshotIQUI || { showToast: () => {} };
  const Chrome = window.ScreenshotIQChrome;
  if (!Service || !Chrome) return;

  const { escapeHtml, getCategoryObj, getShotFileType, renderThumbnailVisual } = Service;
  const t = (key, fallback) => (window.ScreenshotIQI18n ? window.ScreenshotIQI18n.t(key, fallback) : fallback);

  let workspace = Service.loadWorkspaceState();
  let currentShotId = new URLSearchParams(window.location.search).get('id') || '';
  let viewerZoom = 1;
  let fsZoom = 1;
  let isOcrExtracting = false;
  let ocrTransientError = '';
  let pendingReminderDraft = null;
  const collapsedCards = new Set(['meta']);

  const mainEl = document.getElementById('sd-main-content');
  const fsBackdrop = document.getElementById('sd-fullscreen-backdrop');
  const fsCanvas = document.getElementById('sd-fullscreen-canvas');
  const fsTitle = document.getElementById('sd-fullscreen-title');
  const fsSub = document.getElementById('sd-fullscreen-sub');
  const fsZoomLabel = document.getElementById('sd-fs-zoom-label');

  const remModalBackdrop = document.getElementById('sd-reminder-modal-backdrop');
  const remTitleInput = document.getElementById('sd-rem-title-input');
  const remDateInput = document.getElementById('sd-rem-date-input');

  const delModalBackdrop = document.getElementById('sd-delete-modal-backdrop');
  const delModalDesc = document.getElementById('sd-delete-modal-desc');

  const chrome = Chrome.initWorkspaceChrome({
    getWorkspace: () => workspace,
    onWorkspaceMutated: (nextWs, actionMsg) => {
      workspace = nextWs;
      if (actionMsg) logActivity(actionMsg);
      renderPage();
    },
    onNavigateView: (view) => {
      window.location.href = view === 'all' ? 'all-screenshots.html' : view === 'smart-search' ? 'smart-search.html' : `dashboard.html?view=${encodeURIComponent(view)}`;
    },
    onSearchTrigger: () => {
      window.location.href = 'smart-search.html';
    }
  });

  const todayIso = () => new Date().toISOString().slice(0, 10);

  const logActivity = (text) => {
    if (!text) return;
    workspace.activity.unshift({
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
    workspace.activity = workspace.activity.slice(0, 25);
  };

  const persistWorkspace = (activityText = '') => {
    if (activityText) logActivity(activityText);
    Service.saveWorkspaceState(workspace);
    chrome.updateBadgesAndNotifs();
  };

  const getActiveShotIndex = () => {
    if (!currentShotId) return workspace.screenshots.length > 0 ? -1 : -1;
    return workspace.screenshots.findIndex((s) => s.id === currentShotId);
  };

  const getCurrentShot = () => {
    const idx = getActiveShotIndex();
    if (idx !== -1) {
      return { shot: workspace.screenshots[idx], index: idx, inTrash: false };
    }
    const trashShot = workspace.trash.find((s) => s.id === currentShotId);
    if (trashShot) {
      return { shot: trashShot, index: -1, inTrash: true };
    }
    return { shot: null, index: -1, inTrash: false };
  };

  const navigateToShot = (shotId) => {
    if (!shotId) return;
    currentShotId = shotId;
    viewerZoom = 1;
    fsZoom = 1;
    isOcrExtracting = false;
    ocrTransientError = '';
    const url = new URL(window.location.href);
    url.searchParams.set('id', shotId);
    window.history.replaceState({}, '', url.toString());
    const match = workspace.screenshots.find((s) => s.id === shotId);
    if (match) {
      match.views = (match.views || 0) + 1;
      Service.saveWorkspaceState(workspace);
    }
    renderPage();
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  const getAspectStyles = (shot) => {
    const dims = String(shot?.dimensions || '').match(/(\d+)\s*[×x]\s*(\d+)/i);
    if (dims) {
      const w = Number(dims[1]);
      const h = Number(dims[2]);
      if (w > 0 && h > 0) {
        return { ratioCss: `${w} / ${h}`, isPortrait: h > w };
      }
    }
    const aspect = String(shot?.aspectLabel || '').match(/(\d+):(\d+)/);
    if (aspect) {
      const w = Number(aspect[1]);
      const h = Number(aspect[2]);
      if (w > 0 && h > 0) {
        return { ratioCss: `${w} / ${h}`, isPortrait: h > w };
      }
    }
    return { ratioCss: '16 / 10', isPortrait: false };
  };

  const renderPreviewMedia = (shot) => {
    if (shot.dataUrl) {
      return `<img src="${escapeHtml(shot.dataUrl)}" alt="${escapeHtml(shot.title)}" class="sd-real-image" />`;
    }
    const { ratioCss, isPortrait } = getAspectStyles(shot);
    return `
      <div class="sd-sample-canvas ${isPortrait ? 'sd-sample-canvas--portrait' : ''}" style="--sd-aspect:${escapeHtml(ratioCss)};">
        ${renderThumbnailVisual(shot)}
      </div>
    `;
  };

  const applyViewerZoom = () => {
    const canvas = document.getElementById('sd-zoom-canvas');
    const pill = document.getElementById('sd-zoom-label');
    const outBtn = document.getElementById('sd-zoom-out-btn');
    const inBtn = document.getElementById('sd-zoom-in-btn');
    if (canvas) canvas.style.transform = `scale(${viewerZoom})`;
    if (pill) pill.textContent = `${Math.round(viewerZoom * 100)}%`;
    if (outBtn) outBtn.disabled = viewerZoom <= 0.5;
    if (inBtn) inBtn.disabled = viewerZoom >= 2.0;
  };

  const applyFsZoom = () => {
    const target = fsCanvas?.querySelector('.sd-zoom-canvas');
    if (target) target.style.transform = `scale(${fsZoom})`;
    if (fsZoomLabel) fsZoomLabel.textContent = `${Math.round(fsZoom * 100)}%`;
  };

  const copyText = async (rawText, successMessage) => {
    const value = String(rawText || '');
    if (!value.trim()) {
      UI.showToast('No text available to copy.');
      return;
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        const temp = document.createElement('textarea');
        temp.value = value;
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }
      UI.showToast(successMessage || 'Copied to clipboard.');
    } catch {
      UI.showToast('Clipboard permission denied in this browser context.');
    }
  };

  const triggerDownload = (shot) => {
    if (shot.dataUrl) {
      const link = document.createElement('a');
      link.href = shot.dataUrl;
      link.download = shot.fileName || `${shot.id}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      UI.showToast(`Downloaded "${shot.fileName || shot.title}".`);
      return;
    }

    // Honest sample export card (never fabricates original binary image)
    const { ratioCss } = getAspectStyles(shot);
    const [rw, rh] = ratioCss.split('/').map((n) => Number(n.trim()) || 16);
    const svgW = 960;
    const svgH = Math.round((svgW * rh) / rw);
    const cleanTitle = escapeHtml(shot.title);
    const cleanText = escapeHtml((shot.ocrText || shot.extractedText || '').slice(0, 140));
    const svgMarkup = `
      <svg xmlns="http://www.w3.org/2000/svg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}">
        <rect width="100%" height="100%" rx="24" fill="#f6f5f1" />
        <rect x="28" y="28" width="${svgW - 56}" height="${svgH - 56}" rx="18" fill="#ffffff" stroke="#d9d5cc" stroke-width="2" />
        <text x="56" y="88" font-family="Inter, sans-serif" font-size="16" font-weight="600" fill="#184e45">ScreenshotIQ · Sample Archive Preview</text>
        <text x="56" y="138" font-family="Inter, sans-serif" font-size="28" font-weight="700" fill="#14181f">${cleanTitle}</text>
        <text x="56" y="186" font-family="monospace" font-size="16" fill="#4b5563">${cleanText}</text>
      </svg>
    `.trim();
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = `${String(shot.id || 'sample')}-preview.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    UI.showToast('Downloaded sample preview card (.svg). Upload your own images to export original binaries.');
  };

  const openFullscreen = (shot) => {
    if (!fsBackdrop || !fsCanvas) return;
    fsZoom = 1;
    if (fsTitle) fsTitle.textContent = shot.title;
    if (fsSub) fsSub.textContent = `${getShotFileType(shot)} · ${shot.dimensions || 'Image'} · ${shot.uploadDate}`;
    fsCanvas.innerHTML = `<div class="sd-zoom-canvas">${renderPreviewMedia(shot)}</div>`;
    applyFsZoom();
    if (UI.openDialog) UI.openDialog(fsBackdrop);
    else {
      fsBackdrop.removeAttribute('hidden');
      fsBackdrop.classList.add('is-open');
    }
    chrome.syncScrollLock();
  };

  const closeFullscreen = () => {
    if (UI.closeDialog) {
      UI.closeDialog(fsBackdrop, chrome.syncScrollLock);
    } else {
      fsBackdrop?.classList.remove('is-open');
      fsBackdrop?.setAttribute('hidden', '');
      chrome.syncScrollLock();
    }
  };

  const openReminderModal = (shot, draftTitle, draftDate) => {
    if (!remModalBackdrop) return;
    pendingReminderDraft = { shotId: shot.id };
    if (remTitleInput) remTitleInput.value = draftTitle || `Review: ${shot.title}`;
    if (remDateInput) remDateInput.value = draftDate || shot.detectedDate || new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
    if (UI.openDialog) UI.openDialog(remModalBackdrop);
    else {
      remModalBackdrop.removeAttribute('hidden');
      remModalBackdrop.classList.add('is-open');
    }
    chrome.syncScrollLock();
    remTitleInput?.focus();
  };

  const closeReminderModal = () => {
    pendingReminderDraft = null;
    if (UI.closeDialog) {
      UI.closeDialog(remModalBackdrop, chrome.syncScrollLock);
    } else {
      remModalBackdrop?.classList.remove('is-open');
      remModalBackdrop?.setAttribute('hidden', '');
      chrome.syncScrollLock();
    }
  };

  const openDeleteModal = (shot) => {
    if (!delModalBackdrop) return;
    if (delModalDesc) delModalDesc.textContent = `Move "${shot.title}" to Trash? You can restore it anytime from the Trash view on your dashboard.`;
    if (UI.openDialog) UI.openDialog(delModalBackdrop);
    else {
      delModalBackdrop.removeAttribute('hidden');
      delModalBackdrop.classList.add('is-open');
    }
    chrome.syncScrollLock();
  };

  const closeDeleteModal = () => {
    if (UI.closeDialog) {
      UI.closeDialog(delModalBackdrop, chrome.syncScrollLock);
    } else {
      delModalBackdrop?.classList.remove('is-open');
      delModalBackdrop?.setAttribute('hidden', '');
      chrome.syncScrollLock();
    }
  };

  const getOcrStatusMeta = (shot) => {
    if (isOcrExtracting) {
      return {
        key: 'extracting',
        label: t('sd.ocrExtracting', 'Extracting text...'),
        notice: t('sd.ocrNoticeExtracting', 'Analyzing screenshot content for searchable text.')
      };
    }
    const status = shot.ocrStatus || 'waiting';
    if (status === 'failed' || ocrTransientError) {
      return {
        key: 'failed',
        label: t('sd.ocrFailed', 'Processing failed'),
        notice: ocrTransientError || t('sd.ocrNoticeFailed', 'OCR extraction could not complete. Retry below or enter searchable text manually.')
      };
    }
    if (status === 'completed') {
      return {
        key: 'completed',
        label: t('sd.ocrCompleted', 'Extraction completed'),
        notice: shot.isSample
          ? t('sd.ocrNoticeSample', 'Showing pre-indexed sample archive text. Add your own edits in the manual notes box below without overwriting the original record.')
          : t('sd.ocrNoticeDone', 'System OCR text extracted cleanly from the image.')
      };
    }
    if (status === 'no_text') {
      return {
        key: 'no_text',
        label: t('sd.ocrNoText', 'No readable text detected'),
        notice: t('sd.ocrNoticeNoText', 'The screenshot was scanned, and no readable text was found. You can still type manual notes below for search.')
      };
    }
    return {
      key: 'waiting',
      label: t('sd.ocrWaiting', 'Waiting for OCR processing'),
      notice: t(
        'sd.ocrNoticeWaiting',
        'Automatic OCR requires a connected server backend. Reprocess once configured, or enter manual searchable text below.'
      )
    };
  };

  const renderAccordionHead = (sectionId, title, badgeHtml = '') => `
    <button type="button" class="sd-section-head" data-toggle-section="${escapeHtml(sectionId)}" aria-expanded="${collapsedCards.has(sectionId) ? 'false' : 'true'}">
      <span class="sd-section-title-wrap">
        <span class="sd-section-title">${escapeHtml(title)}</span>
        ${badgeHtml}
      </span>
      <svg class="sd-section-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg>
    </button>
  `;

  const renderMissingState = (inTrash, trashShot) => {
    if (!mainEl) return;
    document.title = 'Screenshot Not Found — ScreenshotIQ';
    if (inTrash && trashShot) {
      mainEl.innerHTML = `
        <section class="sd-empty-missing">
          <h1 class="sd-shot-title">This screenshot is currently in Trash</h1>
          <p class="sd-modal-note">"${escapeHtml(trashShot.title)}" was moved to Trash. Restore it to view and edit its details.</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:6px;">
            <button type="button" class="btn btn-primary btn-sm" id="sd-restore-trash-btn">Restore Screenshot</button>
            <a href="all-screenshots.html" class="btn btn-secondary btn-sm" data-page-transition>Back to All Screenshots</a>
          </div>
        </section>
      `;
      document.getElementById('sd-restore-trash-btn')?.addEventListener('click', () => {
        workspace.trash = workspace.trash.filter((s) => s.id !== trashShot.id);
        workspace.screenshots.unshift(trashShot);
        persistWorkspace(`Restored "${trashShot.title}" from Trash`);
        UI.showToast(`Restored "${trashShot.title}".`);
        renderPage();
      });
      return;
    }

    mainEl.innerHTML = `
      <section class="sd-empty-missing">
        <h1 class="sd-shot-title" data-i18n="sd.missingTitle">Screenshot not found</h1>
        <p class="sd-modal-note" data-i18n="sd.missingDesc">The requested screenshot ID could not be found in your current workspace. It may have been deleted or belongs to a different session.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:6px;">
          <a href="all-screenshots.html" class="btn btn-primary btn-sm" data-page-transition>Browse All Screenshots</a>
          <a href="smart-search.html" class="btn btn-secondary btn-sm" data-page-transition>Open Smart Search</a>
        </div>
      </section>
    `;
    window.ScreenshotIQI18n?.applyTranslations(mainEl);
  };

  const renderPage = () => {
    if (!mainEl) return;
    const { shot, index, inTrash } = getCurrentShot();
    if (!shot || inTrash) {
      renderMissingState(inTrash, shot);
      return;
    }

    Service.ensureShotMetadata(shot);
    document.title = `${shot.title} — Screenshot Details — ScreenshotIQ`;

    const total = workspace.screenshots.length;
    const prevShot = index > 0 ? workspace.screenshots[index - 1] : null;
    const nextShot = index !== -1 && index < total - 1 ? workspace.screenshots[index + 1] : null;
    const cat = getCategoryObj(shot.category);
    const fileType = getShotFileType(shot);
    const ocrMeta = getOcrStatusMeta(shot);
    const effectiveTextForDetection = Array.from(new Set([shot.ocrText, shot.userEditedText].map((v) => String(v || '').trim()).filter(Boolean))).join('\n');
    const detectedItems = Service.extractImportantInfo(effectiveTextForDetection, shot);
    const linkedReminders = workspace.reminders.filter((r) => r.shotId === shot.id);
    const relatedEntries = Service.findRelatedScreenshots(workspace.screenshots, shot, 4);

    const catOptions = Service.CATEGORIES.map(
      (c) => `<option value="${escapeHtml(c.id)}" ${shot.category === c.id ? 'selected' : ''}>${escapeHtml(getCategoryObj(c.id).displayName)}</option>`
    ).join('');

    const cardCollapseAttr = (id) => (collapsedCards.has(id) ? 'data-collapsed="true"' : 'data-collapsed="false"');

    mainEl.innerHTML = `
      <header class="sd-header-bar">
        <nav class="sd-breadcrumb-row" aria-label="Breadcrumb">
          <a href="all-screenshots.html" class="sd-back-link" data-page-transition>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m15 18-6-6 6-6"/></svg>
            <span data-i18n="sd.backLibrary">All Screenshots</span>
          </a>
          <span class="sd-crumb-sep" aria-hidden="true">/</span>
          <span class="sd-crumb-current">${escapeHtml(shot.title)}</span>
        </nav>

        <div class="sd-header-actions">
          <div class="sd-nav-pill-group" role="group" aria-label="Screenshot navigation">
            <button type="button" class="sd-tool-btn" id="sd-header-prev" ${!prevShot ? 'disabled' : ''} aria-label="Previous screenshot">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m15 18-6-6 6-6"/></svg>
              <span>Prev</span>
            </button>
            <span class="sd-nav-count mono-meta">${index + 1} / ${total}</span>
            <button type="button" class="sd-tool-btn" id="sd-header-next" ${!nextShot ? 'disabled' : ''} aria-label="Next screenshot">
              <span>Next</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m9 18 6-6-6-6"/></svg>
            </button>
          </div>
        </div>
      </header>

      <div class="sd-layout">
        <!-- LEFT SECTION: Screenshot Preview -->
        <section class="sd-viewer-col" aria-label="Screenshot Preview">
          <div class="sd-viewer-card">
            <div class="sd-viewer-toolbar">
              <div class="sd-tool-group">
                <button type="button" class="sd-tool-btn" id="sd-zoom-out-btn" aria-label="Zoom out" title="Zoom out">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/><path d="M8 11h6"/></svg>
                </button>
                <span class="sd-zoom-pill mono-meta" id="sd-zoom-label">${Math.round(viewerZoom * 100)}%</span>
                <button type="button" class="sd-tool-btn" id="sd-zoom-in-btn" aria-label="Zoom in" title="Zoom in">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6"/><path d="M8 11h6"/></svg>
                </button>
                <button type="button" class="sd-tool-btn sd-tool-btn--label" id="sd-fit-btn" data-i18n="sd.fit">Fit to Screen</button>
              </div>

              <div class="sd-tool-group">
                <button type="button" class="sd-tool-btn sd-tool-btn--label" id="sd-fullscreen-btn" aria-label="Full-screen preview">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="m21 3-7 7"/><path d="m3 21 7-7"/></svg>
                  <span data-i18n="sd.fullscreen">Full Screen</span>
                </button>
                <button type="button" class="sd-tool-btn sd-tool-btn--label" id="sd-download-btn" aria-label="Download screenshot">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                  <span data-i18n="sd.download">Download</span>
                </button>
              </div>
            </div>

            <div class="sd-viewer-stage" id="sd-viewer-stage">
              <div class="sd-zoom-canvas" id="sd-zoom-canvas">${renderPreviewMedia(shot)}</div>
            </div>

            <div class="sd-viewer-footer">
              <span class="mono-meta">${escapeHtml(shot.fileName)} &middot; ${escapeHtml(fileType)} &middot; ${escapeHtml(shot.dimensions || 'Image')}</span>
              <span class="sd-immutability-note">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <span data-i18n="sd.originalProtected">Original image is preserved untouched</span>
              </span>
            </div>
          </div>
        </section>

        <!-- RIGHT SECTION: Information Panel -->
        <div class="sd-info-col">
          <!-- Identity & Quick Actions -->
          <section class="sd-card" aria-label="Screenshot summary">
            <div class="sd-hero-title-row">
              <h1 class="sd-shot-title">${escapeHtml(shot.title)}</h1>
              <button type="button" class="sd-fav-btn ${shot.favorite ? 'is-favorited' : ''}" id="sd-fav-toggle" aria-pressed="${shot.favorite ? 'true' : 'false'}">
                <svg viewBox="0 0 24 24" fill="${shot.favorite ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
                <span>${shot.favorite ? t('sd.favorited', 'Favorited') : t('sd.addFavorite', 'Favorite')}</span>
              </button>
            </div>

            <div class="sd-meta-chips">
              <span class="cat-badge cat-badge--${escapeHtml(cat.id)}">${escapeHtml(cat.displayName)}</span>
              <span class="sd-meta-chip mono-meta">${escapeHtml(shot.uploadDate)}</span>
              <span class="sd-meta-chip mono-meta">${escapeHtml(fileType)} &middot; ${escapeHtml(shot.fileSizeLabel)}</span>
            </div>

            ${shot.description ? `<p class="sd-modal-note">${escapeHtml(shot.description)}</p>` : ''}

            <div class="sd-quick-action-row">
              <a href="#sd-basic-details-card" class="btn btn-secondary btn-sm" id="sd-jump-edit-btn" data-i18n="sd.editDetails">Edit Details</a>
              <button type="button" class="btn btn-secondary btn-sm" id="sd-open-rem-btn" data-i18n="sd.addReminderBtn">Create Reminder</button>
              <button type="button" class="btn btn-ghost btn-sm" id="sd-delete-btn" style="color:var(--status-error);" data-i18n="sd.deleteBtn">Delete</button>
            </div>
          </section>

          <!-- Basic Details & Metadata Editor -->
          <section class="sd-card" id="sd-basic-details-card" ${cardCollapseAttr('details')} aria-label="Basic Details">
            ${renderAccordionHead('details', t('sd.basicDetailsTitle', 'Basic Details & Tags'))}
            <div class="sd-section-body">
              <div class="detail-field">
                <label for="sd-title-input" data-i18n="sd.fieldTitle">Screenshot Title</label>
                <input id="sd-title-input" type="text" class="detail-input" value="${escapeHtml(shot.title)}" />
              </div>

              <div class="detail-field">
                <label for="sd-desc-input" data-i18n="sd.fieldDescription">Description / Notes</label>
                <textarea id="sd-desc-input" class="detail-textarea" rows="2" placeholder="${escapeHtml(t('sd.descPlaceholder', 'Add a short note or summary about why you saved this screenshot...'))}">${escapeHtml(shot.description)}</textarea>
              </div>

              <div class="sd-form-grid-2">
                <div class="detail-field">
                  <label for="sd-category-select" data-i18n="sd.fieldCategory">Category</label>
                  <select id="sd-category-select" class="detail-select">${catOptions}</select>
                </div>
                <div class="detail-field">
                  <label for="sd-tag-input" data-i18n="sd.fieldTags">Add Tag</label>
                  <div class="sd-tag-input-row">
                    <input id="sd-tag-input" type="text" class="detail-input" placeholder="e.g. warranty" />
                    <button type="button" class="btn btn-secondary btn-sm" id="sd-add-tag-btn" data-i18n="sd.addTagBtn">Add</button>
                  </div>
                </div>
              </div>

              <div class="detail-field">
                <div class="tags-editor" id="sd-tags-editor">
                  ${
                    (shot.tags || []).length > 0
                      ? shot.tags
                          .map(
                            (tag) =>
                              `<span class="tag-chip">#${escapeHtml(tag)} <button type="button" class="tag-remove-btn" data-remove-tag="${escapeHtml(tag)}" aria-label="Remove tag ${escapeHtml(tag)}">&times;</button></span>`
                          )
                          .join('')
                      : `<span class="sd-save-hint" data-i18n="sd.noTags">No custom tags added yet.</span>`
                  }
                </div>
              </div>

              <div class="sd-form-footer">
                <span class="sd-save-hint" data-i18n="sd.saveMetaHint">Saves metadata changes only — original image stays intact.</span>
                <button type="button" class="btn btn-primary btn-sm" id="sd-save-basic-btn" data-i18n="sd.saveChanges">Save Changes</button>
              </div>
            </div>
          </section>

          <!-- OCR Processing & Extracted Text -->
          <section class="sd-card" id="sd-ocr-card" ${cardCollapseAttr('ocr')} aria-label="OCR Extracted Text">
            ${renderAccordionHead(
              'ocr',
              t('sd.ocrSectionTitle', 'Extracted Text & OCR'),
              `<span class="sd-ocr-status-badge sd-ocr-status-badge--${escapeHtml(ocrMeta.key)}">${isOcrExtracting ? '<span class="sd-spinner" aria-hidden="true"></span>' : ''}${escapeHtml(ocrMeta.label)}</span>`
            )}
            <div class="sd-section-body">
              <div class="sd-ocr-notice">${escapeHtml(ocrMeta.notice)}</div>

              <div class="sd-text-block">
                <div class="sd-text-block-head">
                  <span class="sd-text-label">
                    <span data-i18n="sd.ocrReadonlyLabel">System OCR Output</span>
                    <span class="sd-origin-pill">${shot.isSample ? t('sd.sampleRecordPill', 'Sample Archive Text') : t('sd.ocrEnginePill', 'OCR Output')}</span>
                  </span>
                </div>
                <div class="sd-ocr-readonly" id="sd-ocr-readonly" tabindex="0" aria-label="OCR extracted text">${shot.ocrText.trim() ? escapeHtml(shot.ocrText) : escapeHtml(t('sd.ocrEmptyReadonly', 'No system-extracted text yet.'))}</div>
                <div class="sd-ocr-actions">
                  <button type="button" class="btn btn-secondary btn-sm" id="sd-copy-all-ocr" data-i18n="sd.copyAll">Copy All Text</button>
                  <button type="button" class="btn btn-secondary btn-sm" id="sd-copy-sel-ocr" data-i18n="sd.copySelection">Copy Selected</button>
                  <button type="button" class="btn btn-secondary btn-sm" id="sd-reprocess-ocr-btn" ${isOcrExtracting ? 'disabled' : ''} data-i18n="sd.reprocessOcr">Reprocess OCR</button>
                </div>
              </div>

              <div class="sd-text-block" style="padding-top:8px;border-top:1px dashed var(--border-subtle);">
                <div class="sd-text-block-head">
                  <label class="sd-text-label" for="sd-user-text-input">
                    <span data-i18n="sd.userEditedLabel">Your Edited Searchable Text / Notes</span>
                    <span class="sd-origin-pill sd-origin-pill--user" data-i18n="sd.userEditedPill">User Edited</span>
                  </label>
                </div>
                <textarea id="sd-user-text-input" class="detail-textarea" rows="3" placeholder="${escapeHtml(t('sd.userTextPlaceholder', 'Optional: correct OCR wording or type notes from this screenshot for faster Smart Search...'))}">${escapeHtml(shot.userEditedText)}</textarea>
                <div class="sd-ocr-actions">
                  <button type="button" class="btn btn-primary btn-sm" id="sd-save-user-text-btn" data-i18n="sd.saveEditedText">Save Edited Text</button>
                  ${
                    shot.userEditedText
                      ? `<button type="button" class="btn btn-ghost btn-sm" id="sd-clear-user-text-btn" data-i18n="sd.revertToOcr">Clear Manual Edits</button>`
                      : ''
                  }
                </div>
              </div>
            </div>
          </section>

          <!-- Important Information Detection -->
          <section class="sd-card" id="sd-detected-card" ${cardCollapseAttr('detected')} aria-label="Detected Important Information">
            ${renderAccordionHead(
              'detected',
              t('sd.detectedTitle', 'Important Information Detection'),
              `<span class="sd-nav-count mono-meta">${detectedItems.length}</span>`
            )}
            <div class="sd-section-body">
              <p class="sd-save-hint" data-i18n="sd.detectedSub">Extracted structured details from available text. Review any date or reference before confirming a reminder.</p>
              ${
                detectedItems.length > 0
                  ? `<div class="sd-detected-list">
                      ${detectedItems
                        .map(
                          (item) => `
                        <div class="sd-detected-item">
                          <div class="sd-detected-main">
                            <span class="sd-detected-kind">${escapeHtml(item.label)}</span>
                            <span class="sd-detected-val">${escapeHtml(item.value)}</span>
                            ${item.importantHint ? `<span class="sd-detected-hint">${escapeHtml(item.importantHint)}</span>` : ''}
                          </div>
                          <div class="sd-detected-btns">
                            <button type="button" class="sd-tool-btn" data-copy-val="${escapeHtml(item.value)}" aria-label="Copy ${escapeHtml(item.value)}">Copy</button>
                            ${
                              item.remindable
                                ? `<button type="button" class="btn btn-secondary btn-sm" data-create-rem-title="${escapeHtml(shot.title)} (${escapeHtml(item.value)})" data-create-rem-date="${escapeHtml(item.isoDate || '')}">Confirm Reminder</button>`
                                : ''
                            }
                          </div>
                        </div>
                      `
                        )
                        .join('')}
                    </div>`
                  : `<div class="sd-ocr-notice" data-i18n="sd.noDetectedInfo">No dates, prices, order numbers, or addresses detected in the current text.</div>`
              }

              ${
                linkedReminders.length > 0
                  ? `<div class="sd-linked-reminders">
                      <span class="sd-text-label" data-i18n="sd.confirmedRemindersTitle">Confirmed Reminders for This Screenshot</span>
                      ${linkedReminders
                        .map(
                          (rem) => `
                        <div class="sd-rem-row ${rem.completed ? 'is-done' : ''}">
                          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;min-width:0;">
                            <input type="checkbox" data-toggle-rem="${escapeHtml(rem.id)}" ${rem.completed ? 'checked' : ''} />
                            <span>${escapeHtml(rem.title)}</span>
                          </label>
                          <span class="mono-meta" style="color:var(--ink-muted);">${escapeHtml(rem.dueDate)}</span>
                        </div>
                      `
                        )
                        .join('')}
                    </div>`
                  : ''
              }
            </div>
          </section>

          <!-- Category & Collection Management -->
          <section class="sd-card" id="sd-collections-card" ${cardCollapseAttr('collections')} aria-label="Collections">
            ${renderAccordionHead('collections', t('sd.collectionsTitle', 'Collections & Organization'))}
            <div class="sd-section-body">
              <div class="detail-field">
                <label data-i18n="sd.assignCollections">Assign or Move Between Collections</label>
                <div class="sd-col-checklist">
                  ${workspace.userCollections
                    .map((col) => {
                      const assigned = (shot.collections || []).includes(col.id);
                      return `
                        <label class="sd-col-pill ${assigned ? 'is-assigned' : ''}">
                          <input type="checkbox" data-toggle-col="${escapeHtml(col.id)}" ${assigned ? 'checked' : ''} />
                          <span>${escapeHtml(col.name)}</span>
                        </label>
                      `;
                    })
                    .join('')}
                </div>
              </div>

              <div class="detail-field">
                <label for="sd-new-col-input" data-i18n="sd.createCollectionLabel">Create New Collection &amp; Add Screenshot</label>
                <div class="sd-tag-input-row">
                  <input id="sd-new-col-input" type="text" class="detail-input" placeholder="${escapeHtml(t('sd.newColPlaceholder', 'e.g. 2026 Warranties'))}" />
                  <button type="button" class="btn btn-secondary btn-sm" id="sd-create-col-btn" data-i18n="sd.createColBtn">Create &amp; Add</button>
                </div>
              </div>
            </div>
          </section>

          <!-- Metadata & Activity -->
          <section class="sd-card" id="sd-meta-card" ${cardCollapseAttr('meta')} aria-label="Metadata and Activity">
            ${renderAccordionHead('meta', t('sd.metaActivityTitle', 'Metadata & Activity'))}
            <div class="sd-section-body">
              <dl class="sd-meta-dl">
                <div class="sd-meta-pair"><dt class="sd-meta-dt" data-i18n="sd.metaFileName">File Name</dt><dd class="sd-meta-dd mono-meta">${escapeHtml(shot.fileName)}</dd></div>
                <div class="sd-meta-pair"><dt class="sd-meta-dt" data-i18n="sd.metaTypeSize">Format &amp; Size</dt><dd class="sd-meta-dd mono-meta">${escapeHtml(fileType)} &middot; ${escapeHtml(shot.fileSizeLabel)}</dd></div>
                <div class="sd-meta-pair"><dt class="sd-meta-dt" data-i18n="sd.metaUploaded">Upload Date</dt><dd class="sd-meta-dd mono-meta">${escapeHtml(shot.uploadDate)}</dd></div>
                <div class="sd-meta-pair"><dt class="sd-meta-dt" data-i18n="sd.metaUpdated">Last Modified</dt><dd class="sd-meta-dd mono-meta">${escapeHtml(shot.updatedAt)}</dd></div>
                <div class="sd-meta-pair"><dt class="sd-meta-dt" data-i18n="sd.metaOcrStatus">OCR Status</dt><dd class="sd-meta-dd">${escapeHtml(ocrMeta.label)}</dd></div>
                <div class="sd-meta-pair"><dt class="sd-meta-dt" data-i18n="sd.metaDimensions">Dimensions &amp; Views</dt><dd class="sd-meta-dd mono-meta">${escapeHtml(shot.dimensions || 'Image')} &middot; ${escapeHtml(String(shot.views || 1))} views</dd></div>
              </dl>

              <div>
                <span class="sd-text-label" style="margin-bottom:6px;" data-i18n="sd.recentLogTitle">Recent Workspace Activity</span>
                <div class="sd-activity-list">
                  ${workspace.activity
                    .slice(0, 4)
                    .map(
                      (act) => `
                    <div class="sd-activity-entry">
                      <span>${escapeHtml(act.text)}</span>
                      <span class="mono-meta" style="color:var(--ink-muted);flex-shrink:0;">${escapeHtml(act.time)}</span>
                    </div>
                  `
                    )
                    .join('')}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <!-- Related Screenshots Section -->
      <section class="sd-related-section" aria-label="Related Screenshots">
        <div class="sd-section-title-wrap" style="justify-content:space-between;width:100%;">
          <div>
            <h2 class="sd-section-title" data-i18n="sd.relatedTitle">Related Screenshots</h2>
            <p class="sd-save-hint" data-i18n="sd.relatedSub">Matched only when this capture shares real tags, categories, collections, or extracted keywords with another screenshot.</p>
          </div>
        </div>

        ${
          relatedEntries.length > 0
            ? `<div class="sd-related-grid">
                ${relatedEntries
                  .map(({ shot: rel, reasons }) => {
                    const relCat = getCategoryObj(rel.category);
                    return `
                      <a href="screenshot-details.html?id=${encodeURIComponent(rel.id)}" class="sd-related-card" data-related-id="${escapeHtml(rel.id)}">
                        <div class="sd-related-thumb">${renderThumbnailVisual(rel)}</div>
                        <div class="sd-related-body">
                          <div class="sd-related-title">${escapeHtml(rel.title)}</div>
                          <span class="sd-related-reason">${escapeHtml(reasons[0] || 'Related')}</span>
                          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:2px;">
                            <span class="cat-badge cat-badge--${escapeHtml(relCat.id)}">${escapeHtml(relCat.displayName)}</span>
                            <span class="mono-meta" style="font-size:11px;color:var(--ink-muted);">${escapeHtml(rel.uploadDate)}</span>
                          </div>
                        </div>
                      </a>
                    `;
                  })
                  .join('')}
              </div>`
            : `<div class="sd-ocr-notice" data-i18n="sd.noRelated">No genuinely related screenshots found yet — assign a category, add tags, or save searchable text to link similar items.</div>`
        }
      </section>
    `;

    bindRenderedEvents(shot, prevShot, nextShot);
    applyViewerZoom();
    window.ScreenshotIQI18n?.applyTranslations(mainEl);
    UI.staggerChildren?.(mainEl, '.sd-info-col > .sd-card, .sd-related-card', 42, 8);
  };

  const bindRenderedEvents = (shot, prevShot, nextShot) => {
    // Prev / Next Header Nav
    document.getElementById('sd-header-prev')?.addEventListener('click', () => prevShot && navigateToShot(prevShot.id));
    document.getElementById('sd-header-next')?.addEventListener('click', () => nextShot && navigateToShot(nextShot.id));

    // Zoom & Viewer Controls
    document.getElementById('sd-zoom-in-btn')?.addEventListener('click', () => {
      viewerZoom = Math.min(2.0, Number((viewerZoom + 0.25).toFixed(2)));
      applyViewerZoom();
    });
    document.getElementById('sd-zoom-out-btn')?.addEventListener('click', () => {
      viewerZoom = Math.max(0.5, Number((viewerZoom - 0.25).toFixed(2)));
      applyViewerZoom();
    });
    document.getElementById('sd-fit-btn')?.addEventListener('click', () => {
      viewerZoom = 1;
      applyViewerZoom();
      const stage = document.getElementById('sd-viewer-stage');
      if (stage) {
        stage.scrollTop = 0;
        stage.scrollLeft = 0;
      }
    });
    document.getElementById('sd-fullscreen-btn')?.addEventListener('click', () => openFullscreen(shot));
    document.getElementById('sd-download-btn')?.addEventListener('click', () => triggerDownload(shot));

    // Accordion Sections on Mobile
    mainEl.querySelectorAll('[data-toggle-section]').forEach((headBtn) => {
      headBtn.addEventListener('click', () => {
        if (!window.matchMedia('(max-width: 768px)').matches) return;
        const secId = headBtn.getAttribute('data-toggle-section');
        if (!secId) return;
        if (collapsedCards.has(secId)) collapsedCards.delete(secId);
        else collapsedCards.add(secId);
        const card = headBtn.closest('.sd-card');
        const isCollapsed = collapsedCards.has(secId);
        card?.setAttribute('data-collapsed', isCollapsed ? 'true' : 'false');
        headBtn.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
      });
    });

    // Quick Actions
    document.getElementById('sd-fav-toggle')?.addEventListener('click', () => {
      shot.favorite = !shot.favorite;
      shot.updatedAt = todayIso();
      persistWorkspace(`${shot.favorite ? 'Favorited' : 'Unfavorited'} "${shot.title}"`);
      UI.showToast(shot.favorite ? 'Added to Favorites.' : 'Removed from Favorites.');
      renderPage();
    });
    document.getElementById('sd-jump-edit-btn')?.addEventListener('click', (e) => {
      e.preventDefault();
      collapsedCards.delete('details');
      const card = document.getElementById('sd-basic-details-card');
      card?.setAttribute('data-collapsed', 'false');
      document.getElementById('sd-title-input')?.focus();
    });
    document.getElementById('sd-open-rem-btn')?.addEventListener('click', () => openReminderModal(shot, `Review: ${shot.title}`, shot.detectedDate || ''));
    document.getElementById('sd-delete-btn')?.addEventListener('click', () => openDeleteModal(shot));

    // Tags
    const addTagFromInput = () => {
      const inp = document.getElementById('sd-tag-input');
      const cleanTag = (inp?.value || '').trim().toLowerCase().replace(/^#/, '');
      if (!cleanTag) return;
      shot.tags = Array.from(new Set([...(shot.tags || []), cleanTag]));
      shot.updatedAt = todayIso();
      persistWorkspace(`Added tag #${cleanTag} to "${shot.title}"`);
      UI.showToast(`Tag "#${cleanTag}" added.`);
      renderPage();
    };
    document.getElementById('sd-add-tag-btn')?.addEventListener('click', addTagFromInput);
    document.getElementById('sd-tag-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addTagFromInput();
      }
    });
    mainEl.querySelectorAll('[data-remove-tag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tg = btn.getAttribute('data-remove-tag');
        shot.tags = (shot.tags || []).filter((tName) => tName !== tg);
        shot.updatedAt = todayIso();
        persistWorkspace(`Removed tag #${tg} from "${shot.title}"`);
        renderPage();
      });
    });

    // Save Basic Details (Preserves original image & OCR text cleanly!)
    document.getElementById('sd-save-basic-btn')?.addEventListener('click', () => {
      const nextTitle = (document.getElementById('sd-title-input')?.value || '').trim();
      const nextDesc = (document.getElementById('sd-desc-input')?.value || '').trim();
      const nextCat = document.getElementById('sd-category-select')?.value || shot.category;
      if (nextTitle) shot.title = nextTitle;
      shot.description = nextDesc;
      shot.category = nextCat;
      shot.updatedAt = todayIso();
      persistWorkspace(`Updated details for "${shot.title}"`);
      UI.showToast('Screenshot metadata saved. Original image preserved.');
      renderPage();
    });

    // OCR Copy All / Copy Selected / Reprocess
    document.getElementById('sd-copy-all-ocr')?.addEventListener('click', () => {
      copyText(shot.ocrText || shot.userEditedText, 'Copied extracted text to clipboard.');
    });
    document.getElementById('sd-copy-sel-ocr')?.addEventListener('click', () => {
      const readonlyBox = document.getElementById('sd-ocr-readonly');
      const sel = window.getSelection();
      const selectedStr = sel ? String(sel.toString()).trim() : '';
      if (selectedStr && readonlyBox && readonlyBox.contains(sel.anchorNode)) {
        copyText(selectedStr, 'Copied selected text to clipboard.');
      } else if (selectedStr) {
        copyText(selectedStr, 'Copied highlighted text to clipboard.');
      } else {
        UI.showToast('Highlight a phrase inside the OCR box first, or use Copy All Text.');
      }
    });
    document.getElementById('sd-reprocess-ocr-btn')?.addEventListener('click', async () => {
      if (isOcrExtracting) return;
      isOcrExtracting = true;
      ocrTransientError = '';
      renderPage();
      try {
        await new Promise((resolve) => setTimeout(resolve, 260));
        const result = await Service.reprocessShotOcr(shot);
        isOcrExtracting = false;
        shot.ocrStatus = result.status;
        if (typeof result.text === 'string' && result.text) {
          shot.ocrText = result.text;
        }
        shot.updatedAt = todayIso();
        persistWorkspace(`Checked OCR status (${result.status}) for "${shot.title}"`);
        if (result.backendMissing) {
          UI.showToast('OCR backend endpoint not connected. You can still enter searchable notes manually.');
        } else {
          UI.showToast(`OCR processing status: ${result.status}.`);
        }
        renderPage();
      } catch (err) {
        isOcrExtracting = false;
        shot.ocrStatus = 'failed';
        ocrTransientError = err?.message || 'Unable to reach OCR service.';
        Service.saveWorkspaceState(workspace);
        UI.showToast('OCR processing failed.');
        renderPage();
      }
    });

    // Save Manual User Text (never mutates shot.ocrText!)
    document.getElementById('sd-save-user-text-btn')?.addEventListener('click', () => {
      const val = (document.getElementById('sd-user-text-input')?.value || '').trim();
      shot.userEditedText = val;
      shot.updatedAt = todayIso();
      persistWorkspace(`Saved manual searchable notes for "${shot.title}"`);
      UI.showToast('Saved manual text without altering original OCR record.');
      renderPage();
    });
    document.getElementById('sd-clear-user-text-btn')?.addEventListener('click', () => {
      shot.userEditedText = '';
      shot.updatedAt = todayIso();
      persistWorkspace(`Cleared manual edits on "${shot.title}"`);
      UI.showToast('Reverted searchable text to original OCR output.');
      renderPage();
    });

    // Important Information Actions
    mainEl.querySelectorAll('[data-copy-val]').forEach((btn) => {
      btn.addEventListener('click', () => {
        copyText(btn.getAttribute('data-copy-val'), 'Copied detected value.');
      });
    });
    mainEl.querySelectorAll('[data-create-rem-title]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openReminderModal(shot, btn.getAttribute('data-create-rem-title'), btn.getAttribute('data-create-rem-date'));
      });
    });
    mainEl.querySelectorAll('[data-toggle-rem]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const remId = cb.getAttribute('data-toggle-rem');
        const rem = workspace.reminders.find((r) => r.id === remId);
        if (!rem) return;
        rem.completed = cb.checked;
        persistWorkspace(`${rem.completed ? 'Completed' : 'Reopened'} reminder "${rem.title}"`);
        renderPage();
      });
    });

    // Collections Assignment & Creation
    mainEl.querySelectorAll('[data-toggle-col]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const colId = cb.getAttribute('data-toggle-col');
        if (!colId) return;
        const current = new Set(shot.collections || []);
        if (cb.checked) current.add(colId);
        else current.delete(colId);
        shot.collections = Array.from(current);
        shot.updatedAt = todayIso();
        const colObj = workspace.userCollections.find((c) => c.id === colId);
        persistWorkspace(`${cb.checked ? 'Added to' : 'Removed from'} collection "${colObj?.name || colId}"`);
        renderPage();
      });
    });
    const handleCreateCollection = () => {
      const inp = document.getElementById('sd-new-col-input');
      const name = (inp?.value || '').trim();
      if (!name) return;
      const existing = workspace.userCollections.find((c) => c.name.toLowerCase() === name.toLowerCase());
      const targetCol = existing || { id: `col-${Date.now()}`, name };
      if (!existing) workspace.userCollections.push(targetCol);
      shot.collections = Array.from(new Set([...(shot.collections || []), targetCol.id]));
      shot.updatedAt = todayIso();
      persistWorkspace(`Created collection "${targetCol.name}" and added "${shot.title}"`);
      UI.showToast(`Added to "${targetCol.name}".`);
      renderPage();
    };
    document.getElementById('sd-create-col-btn')?.addEventListener('click', handleCreateCollection);
    document.getElementById('sd-new-col-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleCreateCollection();
      }
    });

    // Related Cards client transition
    mainEl.querySelectorAll('[data-related-id]').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        const relId = card.getAttribute('data-related-id');
        if (relId) navigateToShot(relId);
      });
    });
  };

  // Global Modal & Keyboard Bindings
  document.getElementById('sd-fs-close')?.addEventListener('click', closeFullscreen);
  document.getElementById('sd-fs-zoom-in')?.addEventListener('click', () => {
    fsZoom = Math.min(2.25, Number((fsZoom + 0.25).toFixed(2)));
    applyFsZoom();
  });
  document.getElementById('sd-fs-zoom-out')?.addEventListener('click', () => {
    fsZoom = Math.max(0.5, Number((fsZoom - 0.25).toFixed(2)));
    applyFsZoom();
  });
  document.getElementById('sd-fs-fit')?.addEventListener('click', () => {
    fsZoom = 1;
    applyFsZoom();
  });
  fsBackdrop?.addEventListener('click', (e) => {
    if (e.target === fsBackdrop) closeFullscreen();
  });

  document.getElementById('sd-rem-modal-close')?.addEventListener('click', closeReminderModal);
  document.getElementById('sd-rem-cancel-btn')?.addEventListener('click', closeReminderModal);
  remModalBackdrop?.addEventListener('click', (e) => {
    if (e.target === remModalBackdrop) closeReminderModal();
  });
  document.getElementById('sd-rem-confirm-btn')?.addEventListener('click', () => {
    if (!pendingReminderDraft) return;
    const label = (remTitleInput?.value || '').trim();
    const due = (remDateInput?.value || '').trim();
    if (!label || !due) {
      UI.showToast('Please enter both a description and a date.');
      return;
    }
    workspace.reminders.unshift({
      id: `rem-${Date.now()}`,
      title: label,
      shotId: pendingReminderDraft.shotId,
      dueDate: due,
      completed: false
    });
    persistWorkspace(`Confirmed reminder "${label}" for ${due}`);
    closeReminderModal();
    UI.showToast(`Reminder confirmed for ${due}.`);
    renderPage();
  });

  document.getElementById('sd-delete-modal-close')?.addEventListener('click', closeDeleteModal);
  document.getElementById('sd-delete-cancel-btn')?.addEventListener('click', closeDeleteModal);
  delModalBackdrop?.addEventListener('click', (e) => {
    if (e.target === delModalBackdrop) closeDeleteModal();
  });
  document.getElementById('sd-delete-confirm-btn')?.addEventListener('click', () => {
    const { shot } = getCurrentShot();
    if (!shot) {
      closeDeleteModal();
      return;
    }
    workspace.screenshots = workspace.screenshots.filter((s) => s.id !== shot.id);
    workspace.trash.unshift({ ...shot, deletedAt: todayIso() });
    persistWorkspace(`Moved "${shot.title}" to Trash`);
    closeDeleteModal();
    UI.showToast(`Moved "${shot.title}" to Trash.`);
    renderPage();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeFullscreen();
      closeReminderModal();
      closeDeleteModal();
      return;
    }

    const activeTag = document.activeElement?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
    if (fsBackdrop?.classList.contains('is-open') || remModalBackdrop?.classList.contains('is-open') || delModalBackdrop?.classList.contains('is-open')) {
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      window.location.href = 'smart-search.html';
      return;
    }

    const { index } = getCurrentShot();
    if (index === -1) return;
    if (e.key === 'ArrowLeft' && index > 0) {
      navigateToShot(workspace.screenshots[index - 1].id);
    } else if (e.key === 'ArrowRight' && index < workspace.screenshots.length - 1) {
      navigateToShot(workspace.screenshots[index + 1].id);
    }
  });

  window.addEventListener('screenshotiq:langchange', renderPage);

  // Initial View Increment & Render
  const initial = getCurrentShot();
  if (initial.shot && !initial.inTrash) {
    initial.shot.views = (initial.shot.views || 0) + 1;
    Service.saveWorkspaceState(workspace);
    chrome.updateBadgesAndNotifs();
  }
  renderPage();
})();
