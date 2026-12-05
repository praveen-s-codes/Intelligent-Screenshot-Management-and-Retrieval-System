/* ==========================================================================
   ScreenshotIQ — Upload Management Page Controller
   Multi-file validation, preview queue, real upload/cancel/retry tracking,
   optional pre-upload organization, honest OCR pipeline, and real history.
   ========================================================================== */

(() => {
  const Service = window.ScreenshotIQService;
  const UI = window.ScreenshotIQUI || { showToast: () => {} };
  const Chrome = window.ScreenshotIQChrome;
  if (!Service || !Chrome) return;

  const { escapeHtml, getCategoryObj, formatFileSize } = Service;
  const t = (key, fallback) => (window.ScreenshotIQI18n ? window.ScreenshotIQI18n.t(key, fallback) : fallback);

  let workspace = Service.loadWorkspaceState();
  let queueItems = [];
  let stagedTags = [];
  let isBatchRunning = false;
  let batchCancelled = false;
  let uidCounter = 1;

  // DOM References
  const dropzone = document.getElementById('up-dropzone');
  const fileInput = document.getElementById('up-file-input');
  const browseBtn = document.getElementById('up-browse-btn');
  const validationAlert = document.getElementById('up-validation-alert');
  const constraintsHint = document.getElementById('up-constraints-hint');
  const envPill = document.getElementById('up-env-pill');
  const envLabel = document.getElementById('up-env-label');

  const selectedBadge = document.getElementById('up-selected-badge');
  const clearSelBtn = document.getElementById('up-clear-selection-btn');
  const retryFailedBtn = document.getElementById('up-retry-failed-btn');
  const cancelBatchBtn = document.getElementById('up-cancel-batch-btn');
  const startUploadBtn = document.getElementById('up-start-upload-btn');

  const overallBox = document.getElementById('up-overall-box');
  const overallText = document.getElementById('up-overall-status-text');
  const overallPercent = document.getElementById('up-overall-percent');
  const overallProgressbar = document.getElementById('up-overall-progressbar');
  const overallFill = document.getElementById('up-overall-fill');
  const batchFeedback = document.getElementById('up-batch-feedback');
  const queueListEl = document.getElementById('up-queue-list');

  const catSelect = document.getElementById('up-category-select');
  const colSelect = document.getElementById('up-collection-select');
  const tagInput = document.getElementById('up-tag-input');
  const addTagBtn = document.getElementById('up-add-tag-btn');
  const tagsPreview = document.getElementById('up-tags-preview');
  const descInput = document.getElementById('up-desc-input');

  const serviceRowsEl = document.getElementById('up-service-rows');
  const historyCountEl = document.getElementById('up-history-count');
  const historyListEl = document.getElementById('up-history-list');
  const pageDropOverlay = document.getElementById('up-page-drop-overlay');

  const chrome = Chrome.initWorkspaceChrome({
    getWorkspace: () => workspace,
    onWorkspaceMutated: (nextWs) => {
      workspace = nextWs;
      populateOrganizeSelects();
      renderHistory();
    },
    onNavigateView: (view) => {
      window.location.href =
        view === 'all'
          ? 'all-screenshots.html'
          : view === 'smart-search'
            ? 'smart-search.html'
            : `dashboard.html?view=${encodeURIComponent(view)}`;
    },
    onSearchTrigger: () => {
      window.location.href = 'smart-search.html';
    }
  });

  const STATUS_LABELS = {
    queued: () => t('upPage.statusQueued', 'Queued'),
    uploading: () => t('upPage.statusUploading', 'Uploading'),
    uploaded: () => t('upPage.statusUploaded', 'Uploaded'),
    ocr_pending: () => t('upPage.statusOcrPending', 'OCR Pending'),
    extracting: () => t('upPage.statusExtracting', 'Extracting Text'),
    completed: () => t('upPage.statusCompleted', 'Completed'),
    failed: () => t('upPage.statusFailed', 'Failed'),
    cancelled: () => t('upPage.statusCancelled', 'Cancelled')
  };

  const getItemStatusLabel = (statusKey) => (STATUS_LABELS[statusKey] ? STATUS_LABELS[statusKey]() : 'Queued');

  const showValidationAlert = (msg) => {
    if (!validationAlert) return;
    if (!msg) {
      validationAlert.hidden = true;
      validationAlert.className = 'up-alert';
      validationAlert.textContent = '';
      return;
    }
    validationAlert.hidden = false;
    validationAlert.className = 'up-alert up-alert--error';
    validationAlert.textContent = msg;
  };

  const showBatchFeedback = (msg, kind = 'info') => {
    if (!batchFeedback) return;
    if (!msg) {
      batchFeedback.hidden = true;
      batchFeedback.className = 'up-batch-feedback';
      batchFeedback.textContent = '';
      return;
    }
    batchFeedback.hidden = false;
    batchFeedback.className = `up-batch-feedback up-batch-feedback--${kind}`;
    batchFeedback.textContent = msg;
  };

  const renderEnvironmentInfo = () => {
    const uploadCaps = Service.getUploadConstraints();
    const ocrCaps = Service.getOcrCapabilities();

    if (constraintsHint) {
      constraintsHint.textContent = `Multiple JPG, JPEG, PNG, or WEBP images · Max ${formatFileSize(uploadCaps.maxFileSizeBytes)} per file · Up to ${uploadCaps.maxFilesPerBatch} files per batch.`;
    }

    if (envPill && envLabel) {
      envPill.classList.toggle('is-backend', uploadCaps.uploadConnected);
      envLabel.textContent = uploadCaps.uploadConnected
        ? t('upPage.envConnected', 'Connected Upload Service')
        : t('upPage.envLocal', 'Local Workspace Storage');
    }

    if (serviceRowsEl) {
      serviceRowsEl.innerHTML = `
        <div class="up-service-row">
          <span>${escapeHtml(t('upPage.pipeUploadTarget', 'Upload Target'))}</span>
          <strong>${escapeHtml(uploadCaps.uploadConnected ? 'Remote Upload API' : 'Local Browser Archive')}</strong>
        </div>
        <div class="up-service-row">
          <span>${escapeHtml(t('upPage.pipeMaxSize', 'Max File Size'))}</span>
          <strong class="mono-meta">${escapeHtml(formatFileSize(uploadCaps.maxFileSizeBytes))}</strong>
        </div>
        <div class="up-service-row">
          <span>${escapeHtml(t('upPage.pipeOcrEngine', 'OCR Service'))}</span>
          <strong>${escapeHtml(ocrCaps.ocrConnected ? 'Connected' : 'Not Connected')}</strong>
        </div>
      `;
    }
  };

  const populateOrganizeSelects = () => {
    if (catSelect) {
      const prev = catSelect.value;
      catSelect.innerHTML = Service.CATEGORIES.map(
        (c) =>
          `<option value="${escapeHtml(c.id)}" ${(prev || workspace.settings?.defaultCategory) === c.id ? 'selected' : ''}>${escapeHtml(getCategoryObj(c.id).displayName)}</option>`
      ).join('');
    }
    if (colSelect) {
      const prevCol = colSelect.value;
      colSelect.innerHTML = [
        `<option value="">${escapeHtml(t('upPage.noCollection', 'None (Library only)'))}</option>`,
        ...workspace.userCollections.map(
          (col) => `<option value="${escapeHtml(col.id)}" ${prevCol === col.id ? 'selected' : ''}>${escapeHtml(col.name)}</option>`
        )
      ].join('');
    }
  };

  const renderStagedTags = () => {
    if (!tagsPreview) return;
    if (stagedTags.length === 0) {
      tagsPreview.innerHTML = `<span class="up-side-hint" style="font-size:12px;">${escapeHtml(t('upPage.noTags', 'Optional — defaults apply if empty.'))}</span>`;
      return;
    }
    tagsPreview.innerHTML = stagedTags
      .map(
        (tg) =>
          `<span class="tag-chip">#${escapeHtml(tg)} <button type="button" class="tag-remove-btn" data-remove-staged-tag="${escapeHtml(tg)}" aria-label="Remove tag">&times;</button></span>`
      )
      .join('');
    tagsPreview.querySelectorAll('[data-remove-staged-tag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tg = btn.getAttribute('data-remove-staged-tag');
        stagedTags = stagedTags.filter((item) => item !== tg);
        renderStagedTags();
      });
    });
  };

  const addStagedTag = () => {
    const raw = (tagInput?.value || '').trim().toLowerCase().replace(/^#/, '');
    if (!raw) return;
    const parts = raw
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    stagedTags = Array.from(new Set([...stagedTags, ...parts]));
    if (tagInput) tagInput.value = '';
    renderStagedTags();
  };

  const addFilesToQueue = (rawFiles) => {
    const constraints = Service.getUploadConstraints();
    showValidationAlert('');
    showBatchFeedback('');

    const incoming = Array.from(rawFiles || []);
    if (incoming.length === 0) return;

    const rejections = [];
    let addedCount = 0;

    for (const file of incoming) {
      if (queueItems.length >= constraints.maxFilesPerBatch) {
        rejections.push(`Batch limit reached (${constraints.maxFilesPerBatch} files maximum). Skipped "${file.name}".`);
        continue;
      }

      const check = Service.validateUploadFile(file, queueItems);
      if (!check.valid) {
        rejections.push(check.reason);
        continue;
      }

      queueItems.push({
        uid: `uq-${Date.now()}-${uidCounter++}`,
        file,
        previewUrl: URL.createObjectURL(file),
        progress: 0,
        status: 'queued',
        errorMsg: '',
        shotId: null,
        abortFn: null
      });
      addedCount += 1;
    }

    if (rejections.length > 0) {
      showValidationAlert(rejections.slice(0, 3).join(' '));
    }
    if (addedCount > 0) {
      UI.showToast(`Added ${addedCount} ${addedCount === 1 ? 'screenshot' : 'screenshots'} to upload queue.`);
    }
    renderQueue();
  };

  const removeQueueItem = (uid) => {
    const idx = queueItems.findIndex((i) => i.uid === uid);
    if (idx === -1) return;
    const item = queueItems[idx];
    if (item.status === 'uploading' || item.status === 'extracting') return;
    if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    queueItems.splice(idx, 1);
    renderQueue();
  };

  const clearSelection = () => {
    if (isBatchRunning) return;
    queueItems.forEach((item) => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });
    queueItems = [];
    showValidationAlert('');
    showBatchFeedback('');
    renderQueue();
  };

  const syncOverallProgress = () => {
    if (!overallBox || !overallText || !overallPercent || !overallFill || !overallProgressbar) return;

    if (queueItems.length === 0) {
      overallBox.hidden = true;
      return;
    }

    const total = queueItems.length;
    const finishedCount = queueItems.filter((i) => i.status === 'uploaded' || i.status === 'completed').length;
    const failedCount = queueItems.filter((i) => i.status === 'failed').length;
    const activeCount = queueItems.filter((i) => i.status === 'uploading' || i.status === 'ocr_pending' || i.status === 'extracting').length;

    if (!isBatchRunning && finishedCount === 0 && failedCount === 0 && queueItems.every((i) => i.status === 'queued')) {
      overallBox.hidden = true;
      return;
    }

    overallBox.hidden = false;
    const avg = Math.round(queueItems.reduce((acc, item) => acc + item.progress, 0) / total);
    overallPercent.textContent = `${avg}%`;
    overallFill.style.width = `${avg}%`;
    overallProgressbar.setAttribute('aria-valuenow', String(avg));

    overallFill.classList.remove('is-error', 'is-success');
    if (isBatchRunning || activeCount > 0) {
      overallText.textContent = `Processing ${finishedCount + activeCount} of ${total} screenshots...`;
    } else if (failedCount > 0 && finishedCount === 0) {
      overallFill.classList.add('is-error');
      overallText.textContent = `Upload failed for ${failedCount} ${failedCount === 1 ? 'file' : 'files'}`;
    } else if (failedCount > 0) {
      overallFill.classList.add('is-error');
      overallText.textContent = `${finishedCount} uploaded · ${failedCount} failed`;
    } else if (finishedCount === total) {
      overallFill.classList.add('is-success');
      overallText.textContent = `All ${total} ${total === 1 ? 'screenshot' : 'screenshots'} uploaded cleanly`;
    } else {
      overallText.textContent = `${finishedCount} of ${total} processed`;
    }
  };

  const renderQueue = () => {
    if (!queueListEl) return;

    const totalBytes = queueItems.reduce((sum, item) => sum + (item.file?.size || 0), 0);
    if (selectedBadge) {
      selectedBadge.textContent =
        queueItems.length > 0
          ? `${queueItems.length} ${queueItems.length === 1 ? 'file' : 'files'} · ${formatFileSize(totalBytes)}`
          : '0 selected';
    }

    const queuedOrRetryable = queueItems.some((i) => i.status === 'queued');
    const hasFailedOrCancelled = queueItems.some((i) => i.status === 'failed' || i.status === 'cancelled');

    if (clearSelBtn) clearSelBtn.disabled = queueItems.length === 0 || isBatchRunning;
    if (startUploadBtn) startUploadBtn.disabled = !queuedOrRetryable || isBatchRunning;
    if (retryFailedBtn) retryFailedBtn.hidden = !hasFailedOrCancelled || isBatchRunning;
    if (cancelBatchBtn) cancelBatchBtn.hidden = !isBatchRunning;

    syncOverallProgress();

    if (queueItems.length === 0) {
      queueListEl.innerHTML = `
        <div class="up-queue-empty">
          ${escapeHtml(t('upPage.queueEmpty', 'No screenshots selected yet. Drop files above or browse to add images to your queue.'))}
        </div>
      `;
      return;
    }

    queueListEl.innerHTML = queueItems
      .map((item) => {
        const isDone = item.status === 'uploaded' || item.status === 'completed';
        const isBusy = item.status === 'uploading' || item.status === 'ocr_pending' || item.status === 'extracting';
        const canRetry = item.status === 'failed' || item.status === 'cancelled';

        return `
          <article class="up-file-item" data-queue-uid="${escapeHtml(item.uid)}">
            <img class="up-thumb" src="${escapeHtml(item.previewUrl)}" alt="" />
            <div class="up-file-info">
              <div class="up-file-top">
                <span class="up-file-name">${escapeHtml(item.file.name)}</span>
                <span class="up-status-badge up-status-badge--${escapeHtml(item.status)}">${escapeHtml(getItemStatusLabel(item.status))}</span>
              </div>
              <div class="up-file-meta-row">
                <span class="mono-meta">${escapeHtml(formatFileSize(item.file.size))}</span>
                <span class="mono-meta">${Math.round(item.progress)}%</span>
              </div>
              <div class="up-progress-track up-progress-track--sm">
                <div class="up-progress-fill ${item.status === 'failed' ? 'is-error' : isDone ? 'is-success' : ''}" style="width:${item.progress}%"></div>
              </div>
              ${item.errorMsg ? `<div class="up-file-error-text">${escapeHtml(item.errorMsg)}</div>` : ''}
            </div>

            <div class="up-file-actions">
              ${
                isBusy
                  ? `<button type="button" class="btn btn-secondary btn-sm" data-cancel-uid="${escapeHtml(item.uid)}">Cancel</button>`
                  : isDone && item.shotId
                    ? `<a href="screenshot-details.html?id=${encodeURIComponent(item.shotId)}" class="btn btn-secondary btn-sm" data-page-transition>Details &rarr;</a>
                       <button type="button" class="btn btn-ghost btn-sm" data-remove-uid="${escapeHtml(item.uid)}">Dismiss</button>`
                    : `${canRetry ? `<button type="button" class="btn btn-secondary btn-sm" data-retry-uid="${escapeHtml(item.uid)}">Retry</button>` : ''}
                       <button type="button" class="btn btn-ghost btn-sm" data-remove-uid="${escapeHtml(item.uid)}">Remove</button>`
              }
            </div>
          </article>
        `;
      })
      .join('');

    queueListEl.querySelectorAll('[data-remove-uid]').forEach((btn) => {
      btn.addEventListener('click', () => removeQueueItem(btn.getAttribute('data-remove-uid')));
    });
    queueListEl.querySelectorAll('[data-cancel-uid]').forEach((btn) => {
      btn.addEventListener('click', () => cancelQueueItem(btn.getAttribute('data-cancel-uid')));
    });
    queueListEl.querySelectorAll('[data-retry-uid]').forEach((btn) => {
      btn.addEventListener('click', () => runUploadQueue([btn.getAttribute('data-retry-uid')]));
    });
    UI.staggerChildren?.(queueListEl, '.up-file-item', 28, 10);
  };

  const cancelQueueItem = (uid) => {
    const item = queueItems.find((i) => i.uid === uid);
    if (!item) return;
    if (typeof item.abortFn === 'function') {
      item.abortFn();
    } else if (item.status === 'uploading' || item.status === 'ocr_pending') {
      item.status = 'cancelled';
      item.errorMsg = 'Upload cancelled.';
      item.progress = 0;
      renderQueue();
    }
  };

  const processSingleItem = async (item) => {
    const ocrCaps = Service.getOcrCapabilities();
    const targetCat = catSelect?.value || workspace.settings?.defaultCategory || 'uncategorized';
    const targetCol = colSelect?.value || '';
    const desc = (descInput?.value || '').trim();

    item.status = 'uploading';
    item.progress = 8;
    item.errorMsg = '';
    renderQueue();

    try {
      const { record, backendConfirmed } = await Service.uploadScreenshotFile({
        file: item.file,
        category: targetCat,
        collections: targetCol ? [targetCol] : [],
        tags: stagedTags.length > 0 ? stagedTags : ['uploaded'],
        description: desc,
        onProgress: (pct) => {
          item.progress = pct;
          // Update bar directly to avoid full DOM rebuild jitter during byte progress
          const row = queueListEl?.querySelector(`[data-queue-uid="${item.uid}"]`);
          const fill = row?.querySelector('.up-progress-fill');
          const pctLabel = row?.querySelector('.up-file-meta-row .mono-meta:last-child');
          if (fill) fill.style.width = `${pct}%`;
          if (pctLabel) pctLabel.textContent = `${Math.round(pct)}%`;
          syncOverallProgress();
        },
        registerCancel: (abortFn) => {
          item.abortFn = abortFn;
        }
      });

      item.abortFn = null;

      // Never mark successful before persistence confirms!
      workspace.screenshots.unshift(record);
      try {
        Service.saveWorkspaceStateStrict(workspace);
      } catch (storageErr) {
        // Roll back uncommitted entry immediately if browser quota failed
        workspace.screenshots = workspace.screenshots.filter((s) => s.id !== record.id);
        throw new Error(
          storageErr?.name === 'QuotaExceededError'
            ? 'Browser storage quota reached. Free space in Trash or connect an upload backend.'
            : 'Could not save uploaded screenshot to workspace storage.'
        );
      }

      item.shotId = record.id;
      item.progress = 100;
      item.status = 'uploaded';

      workspace.activity.unshift({
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        text: `Uploaded "${record.fileName}"${backendConfirmed ? ' via upload server' : ''}`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
      workspace.activity = workspace.activity.slice(0, 25);
      Service.saveWorkspaceState(workspace);
      chrome.updateBadgesAndNotifs();

      // Only transition into OCR states when an actual OCR backend endpoint is connected!
      if (ocrCaps.ocrConnected) {
        item.status = 'ocr_pending';
        renderQueue();
        await new Promise((r) => setTimeout(r, 120));
        item.status = 'extracting';
        renderQueue();

        try {
          const ocrResult = await Service.reprocessShotOcr(record);
          record.ocrStatus = ocrResult.status;
          record.ocrText = ocrResult.text || '';
          record.updatedAt = new Date().toISOString().slice(0, 10);
          Service.saveWorkspaceState(workspace);
          item.status = ocrResult.status === 'completed' ? 'completed' : 'uploaded';
        } catch (ocrErr) {
          record.ocrStatus = 'failed';
          Service.saveWorkspaceState(workspace);
          item.status = 'failed';
          item.errorMsg = ocrErr?.message || 'OCR processing failed after upload.';
        }
      }

      renderQueue();
      renderHistory();
    } catch (err) {
      item.abortFn = null;
      if (err?.name === 'AbortError') {
        item.status = 'cancelled';
        item.errorMsg = 'Upload cancelled.';
        item.progress = 0;
      } else {
        item.status = 'failed';
        item.errorMsg = err?.message || 'Upload failed.';
      }
      renderQueue();
      renderHistory();
    }
  };

  const runUploadQueue = async (onlyUids = null) => {
    if (isBatchRunning) return;
    const targets = onlyUids
      ? queueItems.filter((i) => onlyUids.includes(i.uid))
      : queueItems.filter((i) => i.status === 'queued' || i.status === 'failed' || i.status === 'cancelled');

    if (targets.length === 0) return;

    isBatchRunning = true;
    batchCancelled = false;
    showValidationAlert('');
    showBatchFeedback('');
    renderQueue();

    for (const item of targets) {
      if (batchCancelled) break;
      await processSingleItem(item);
    }

    isBatchRunning = false;
    renderQueue();
    renderHistory();

    const succeeded = targets.filter((i) => i.status === 'uploaded' || i.status === 'completed').length;
    const failed = targets.filter((i) => i.status === 'failed').length;
    const cancelled = targets.filter((i) => i.status === 'cancelled').length;

    if (failed > 0) {
      showBatchFeedback(`${succeeded} uploaded · ${failed} failed. Review errors below and retry.`, 'error');
    } else if (cancelled > 0) {
      showBatchFeedback(`Batch paused/cancelled (${succeeded} uploaded, ${cancelled} cancelled).`, 'info');
    } else if (succeeded > 0) {
      showBatchFeedback(`Successfully uploaded ${succeeded} ${succeeded === 1 ? 'screenshot' : 'screenshots'}.`, 'success');
      UI.showToast(`Uploaded ${succeeded} ${succeeded === 1 ? 'screenshot' : 'screenshots'}.`);
    }
  };

  const getHistoryStatusDisplay = (shot, ocrConnected) => {
    if (shot.ocrStatus === 'failed') return { key: 'failed', label: getItemStatusLabel('failed') };
    if (ocrConnected) {
      if (shot.ocrStatus === 'completed') return { key: 'completed', label: getItemStatusLabel('completed') };
      if (shot.ocrStatus === 'extracting') return { key: 'extracting', label: getItemStatusLabel('extracting') };
      if (shot.ocrStatus === 'waiting') return { key: 'ocr_pending', label: getItemStatusLabel('ocr_pending') };
    }
    return { key: 'uploaded', label: getItemStatusLabel('uploaded') };
  };

  const renderHistory = () => {
    if (!historyListEl) return;
    const ocrCaps = Service.getOcrCapabilities();
    const realHistory = Service.getRealUploadHistory(workspace);

    if (historyCountEl) {
      historyCountEl.textContent = `${realHistory.length} uploaded`;
    }

    if (realHistory.length === 0) {
      historyListEl.innerHTML = `
        <div class="up-queue-empty">
          ${escapeHtml(t('upPage.historyEmpty', 'No real uploads recorded yet. Screenshots you upload will appear here with actual timestamps and details links.'))}
        </div>
      `;
      return;
    }

    historyListEl.innerHTML = realHistory
      .map((shot) => {
        const statusInfo = getHistoryStatusDisplay(shot, ocrCaps.ocrConnected);
        const cat = getCategoryObj(shot.category);
        const displayDate = shot.uploadedAt ? shot.uploadedAt.slice(0, 16).replace('T', ' ') : shot.uploadDate;
        const canRetryOcr = statusInfo.key === 'failed' && ocrCaps.ocrConnected;

        return `
          <article class="up-history-row" data-history-id="${escapeHtml(shot.id)}">
            ${
              shot.dataUrl
                ? `<img class="up-history-thumb" src="${escapeHtml(shot.dataUrl)}" alt="" />`
                : `<div class="up-history-thumb"></div>`
            }
            <div class="up-history-main">
              <div class="up-history-title">${escapeHtml(shot.title)}</div>
              <div class="up-history-sub">
                <span class="mono-meta">${escapeHtml(displayDate)}</span>
                <span class="mono-meta">${escapeHtml(shot.fileSizeLabel)}</span>
                <span>${escapeHtml(cat.displayName)}</span>
              </div>
            </div>
            <span class="up-status-badge up-status-badge--${escapeHtml(statusInfo.key)}">${escapeHtml(statusInfo.label)}</span>
            <div class="up-history-actions">
              ${
                canRetryOcr
                  ? `<button type="button" class="btn btn-secondary btn-sm" data-retry-history-ocr="${escapeHtml(shot.id)}">Retry OCR</button>`
                  : ''
              }
              <a href="screenshot-details.html?id=${encodeURIComponent(shot.id)}" class="btn btn-secondary btn-sm" data-page-transition>${escapeHtml(t('upPage.openDetails', 'Open Details'))} &rarr;</a>
            </div>
          </article>
        `;
      })
      .join('');

    historyListEl.querySelectorAll('[data-retry-history-ocr]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const shotId = btn.getAttribute('data-retry-history-ocr');
        const shot = workspace.screenshots.find((s) => s.id === shotId);
        if (!shot) return;
        shot.ocrStatus = 'extracting';
        renderHistory();
        try {
          const res = await Service.reprocessShotOcr(shot);
          shot.ocrStatus = res.status;
          shot.ocrText = res.text || '';
          Service.saveWorkspaceState(workspace);
        } catch {
          shot.ocrStatus = 'failed';
          Service.saveWorkspaceState(workspace);
        }
        renderHistory();
      });
    });

    UI.staggerChildren?.(historyListEl, '.up-history-row', 32, 12);
  };

  // Event Bindings
  browseBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    fileInput?.click();
  });

  fileInput?.addEventListener('change', () => {
    addFilesToQueue(fileInput.files);
    fileInput.value = '';
  });

  if (dropzone) {
    dropzone.addEventListener('click', (e) => {
      if (e.target.closest('button') || e.target.closest('input')) return;
      fileInput?.click();
    });
    dropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        fileInput?.click();
      }
    });
    ['dragenter', 'dragover'].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.add('is-dragover');
      });
    });
    ['dragleave', 'drop'].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.remove('is-dragover');
      });
    });
    dropzone.addEventListener('drop', (e) => {
      e.stopPropagation();
      addFilesToQueue(e.dataTransfer?.files);
    });
  }

  // Page-wide drag overlay
  let dragCounter = 0;
  document.addEventListener('dragenter', (e) => {
    if (e.dataTransfer?.types?.includes('Files')) {
      dragCounter += 1;
      pageDropOverlay?.classList.add('is-active');
    }
  });
  document.addEventListener('dragleave', () => {
    if (dragCounter > 0) dragCounter -= 1;
    if (dragCounter === 0) pageDropOverlay?.classList.remove('is-active');
  });
  document.addEventListener('dragover', (e) => {
    if (e.dataTransfer?.types?.includes('Files')) e.preventDefault();
  });
  document.addEventListener('drop', (e) => {
    if (e.dataTransfer?.files?.length) {
      e.preventDefault();
      dragCounter = 0;
      pageDropOverlay?.classList.remove('is-active');
      addFilesToQueue(e.dataTransfer.files);
    }
  });

  clearSelBtn?.addEventListener('click', clearSelection);
  startUploadBtn?.addEventListener('click', () => runUploadQueue());
  retryFailedBtn?.addEventListener('click', () => {
    const failedUids = queueItems.filter((i) => i.status === 'failed' || i.status === 'cancelled').map((i) => i.uid);
    runUploadQueue(failedUids);
  });
  cancelBatchBtn?.addEventListener('click', () => {
    batchCancelled = true;
    queueItems.forEach((item) => {
      if (typeof item.abortFn === 'function') item.abortFn();
    });
  });

  addTagBtn?.addEventListener('click', addStagedTag);
  tagInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addStagedTag();
    }
  });

  window.addEventListener('beforeunload', () => {
    queueItems.forEach((item) => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });
  });

  window.addEventListener('screenshotiq:langchange', () => {
    renderEnvironmentInfo();
    populateOrganizeSelects();
    renderStagedTags();
    renderQueue();
    renderHistory();
  });

  // Initial Render
  renderEnvironmentInfo();
  populateOrganizeSelects();
  renderStagedTags();
  renderQueue();
  renderHistory();
})();
