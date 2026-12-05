/* ==========================================================================
   ScreenshotIQ Shared Workspace Chrome Controller
   Handles Sidebar, Topbar, Notifications, Profile, Logout & Upload Modal
   for both dashboard.html and all-screenshots.html (Zero Duplication).
   ========================================================================== */

(() => {
  const Service = window.ScreenshotIQService;
  const UI = window.ScreenshotIQUI || { showToast: () => {} };
  if (!Service) return;

  const { escapeHtml } = Service;

  const getInitials = (name) => {
    const parts = String(name || 'User').trim().split(/\s+/);
    return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'U';
  };

  const initWorkspaceChrome = ({ getWorkspace, onWorkspaceMutated, onNavigateView, onSearchTrigger }) => {
    const user = Service.getSessionUser();
    const dashShell = document.getElementById('dash-shell');
    const dashSidebar = document.getElementById('dash-sidebar');
    const sidebarBackdrop = document.getElementById('sidebar-backdrop');
    const sidebarCollapseBtn = document.getElementById('sidebar-collapse-btn');
    const mobileSidebarBtn = document.getElementById('mobile-sidebar-btn');

    const notifBtn = document.getElementById('notif-btn');
    const notifDropdown = document.getElementById('notif-dropdown');
    const profileMenuBtn = document.getElementById('profile-menu-btn');
    const profileDropdown = document.getElementById('profile-dropdown');

    // Upload Modal Elements
    const uploadBackdrop = document.getElementById('upload-modal-backdrop');
    const uploadDropzone = document.getElementById('upload-dropzone');
    const uploadFileInput = document.getElementById('upload-file-input');
    const uploadQueueEl = document.getElementById('upload-queue');
    const uploadQueueHeader = document.getElementById('upload-queue-header');
    const uploadQueueCount = document.getElementById('upload-queue-count');
    const uploadConfirmBtn = document.getElementById('upload-confirm-btn');
    const uploadCategorySelect = document.getElementById('upload-category-select');
    const uploadCollectionSelect = document.getElementById('upload-collection-select');
    const uploadAlert = document.getElementById('upload-alert');
    const uploadProgressTrack = document.getElementById('upload-progress-track');
    const uploadProgressFill = document.getElementById('upload-progress-fill');

    let pendingUploadFiles = [];

    const applyProfileUI = () => {
      const initials = getInitials(user.name);
      const setTxt = (id, txt) => {
        const el = document.getElementById(id);
        if (el) el.textContent = txt;
      };
      setTxt('sidebar-avatar', initials);
      setTxt('topbar-avatar', initials);
      setTxt('sidebar-user-name', user.name);
      setTxt('topbar-user-name', user.name);
      setTxt('sidebar-user-email', user.email);
      setTxt('topbar-workspace-mode', user.isAuthenticated ? 'Signed-in Workspace' : 'Sample Workspace');
    };

    const updateBadgesAndNotifs = () => {
      const ws = getWorkspace();
      const setBadge = (id, count) => {
        const el = document.getElementById(id);
        if (el) el.textContent = String(count);
      };
      setBadge('badge-all', ws.screenshots.length);
      setBadge('badge-favorites', ws.screenshots.filter((s) => s.favorite).length);
      setBadge('badge-reminders', ws.reminders.filter((r) => !r.completed).length + ws.dateCandidates.length);
      setBadge('badge-trash', ws.trash.length);

      const notifDot = document.getElementById('notif-dot');
      if (notifDot) {
        const hasAlerts = ws.reminders.some((r) => !r.completed) || ws.dateCandidates.length > 0;
        notifDot.classList.toggle('is-hidden', !hasAlerts);
      }

      const listEl = document.getElementById('notif-list');
      if (!listEl) return;
      const openRems = ws.reminders.filter((r) => !r.completed);
      const cands = ws.dateCandidates;

      if (openRems.length === 0 && cands.length === 0) {
        listEl.innerHTML = '<div style="padding:10px;font-size:12.5px;color:var(--ink-muted);">All caught up—no pending reminders.</div>';
        return;
      }

      const pageMode = document.body.getAttribute('data-workspace-page') || 'dashboard';
      const isSubpage = pageMode === 'all-screenshots' || pageMode === 'smart-search' || pageMode === 'screenshot-details' || pageMode === 'upload';
      listEl.innerHTML = [
        ...cands.map((c) =>
          isSubpage
            ? `<a href="dashboard.html?view=reminders" class="notif-item" data-page-transition><strong>Confirm date: ${escapeHtml(c.dueDate)}</strong><span>${escapeHtml(c.title)}</span></a>`
            : `<button type="button" class="notif-item" data-notif-jump="reminders"><strong>Confirm date: ${escapeHtml(c.dueDate)}</strong><span>${escapeHtml(c.title)}</span></button>`
        ),
        ...openRems.map((r) =>
          isSubpage
            ? `<a href="dashboard.html?view=reminders" class="notif-item" data-page-transition><strong>Reminder due ${escapeHtml(r.dueDate)}</strong><span>${escapeHtml(r.title)}</span></a>`
            : `<button type="button" class="notif-item" data-notif-jump="reminders"><strong>Reminder due ${escapeHtml(r.dueDate)}</strong><span>${escapeHtml(r.title)}</span></button>`
        )
      ].join('');

      listEl.querySelectorAll('[data-notif-jump]').forEach((btn) => {
        btn.addEventListener('click', () => {
          notifDropdown?.classList.remove('is-open');
          onNavigateView?.('reminders');
        });
      });
    };

    const syncScrollLock = () => {
      const anyOpen =
        uploadBackdrop?.classList.contains('is-open') ||
        document.getElementById('collection-modal-backdrop')?.classList.contains('is-open') ||
        document.getElementById('action-modal-backdrop')?.classList.contains('is-open') ||
        document.getElementById('ss-confirm-modal-backdrop')?.classList.contains('is-open') ||
        document.getElementById('sd-fullscreen-backdrop')?.classList.contains('is-open') ||
        document.getElementById('sd-reminder-modal-backdrop')?.classList.contains('is-open') ||
        document.getElementById('sd-delete-modal-backdrop')?.classList.contains('is-open') ||
        document.getElementById('detail-backdrop')?.classList.contains('is-open');
      document.body.style.overflow = anyOpen ? 'hidden' : '';
    };

    const closeMobileSidebar = () => {
      dashSidebar?.classList.remove('is-mobile-open');
      sidebarBackdrop?.classList.remove('is-open');
    };

    sidebarCollapseBtn?.addEventListener('click', () => {
      const collapsed = dashShell?.classList.toggle('is-sidebar-collapsed');
      sidebarCollapseBtn.setAttribute('aria-expanded', String(!collapsed));
    });

    mobileSidebarBtn?.addEventListener('click', () => {
      dashSidebar?.classList.add('is-mobile-open');
      sidebarBackdrop?.classList.add('is-open');
    });

    sidebarBackdrop?.addEventListener('click', closeMobileSidebar);

    document.querySelectorAll('#sidebar-nav .sidebar-nav-item[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.getAttribute('data-view');
        if (view) {
          closeMobileSidebar();
          onNavigateView?.(view);
        }
      });
    });

    notifBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      profileDropdown?.classList.remove('is-open');
      const open = notifDropdown?.classList.toggle('is-open');
      notifBtn.setAttribute('aria-expanded', String(Boolean(open)));
    });

    profileMenuBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      notifDropdown?.classList.remove('is-open');
      const open = profileDropdown?.classList.toggle('is-open');
      profileMenuBtn.setAttribute('aria-expanded', String(Boolean(open)));
    });

    document.getElementById('notif-view-all')?.addEventListener('click', () => {
      notifDropdown?.classList.remove('is-open');
      onNavigateView?.('reminders');
    });

    document.getElementById('topbar-search-btn')?.addEventListener('click', () => onSearchTrigger?.());

    const handleLogout = () => {
      Service.clearSession();
      window.location.href = 'login.html';
    };

    document.getElementById('sidebar-logout-btn')?.addEventListener('click', handleLogout);
    document.getElementById('menu-logout-btn')?.addEventListener('click', handleLogout);
    document.getElementById('sidebar-account-btn')?.addEventListener('click', () => {
      closeMobileSidebar();
      onNavigateView?.('settings');
    });
    document.getElementById('menu-settings-btn')?.addEventListener('click', () => {
      profileDropdown?.classList.remove('is-open');
      onNavigateView?.('settings');
    });

    // Upload Modal Logic
    const populateUploadOptions = () => {
      const ws = getWorkspace();
      if (uploadCategorySelect) {
        uploadCategorySelect.innerHTML = Service.CATEGORIES.map((c) => {
          const catObj = Service.getCategoryObj(c.id);
          return `<option value="${escapeHtml(c.id)}" ${ws.settings.defaultCategory === c.id ? 'selected' : ''}>${escapeHtml(catObj.displayName)}</option>`;
        }).join('');
      }
      if (uploadCollectionSelect) {
        uploadCollectionSelect.innerHTML = [
          '<option value="">None</option>',
          ...ws.userCollections.map((col) => `<option value="${escapeHtml(col.id)}">${escapeHtml(col.name)}</option>`)
        ].join('');
      }
    };

    const renderUploadQueue = () => {
      if (!uploadQueueEl || !uploadConfirmBtn) return;
      if (pendingUploadFiles.length === 0) {
        uploadQueueEl.innerHTML = '';
        uploadQueueHeader?.classList.remove('is-visible');
        uploadConfirmBtn.disabled = true;
        return;
      }

      uploadQueueHeader?.classList.add('is-visible');
      if (uploadQueueCount) {
        uploadQueueCount.textContent = `${pendingUploadFiles.length} ${pendingUploadFiles.length === 1 ? 'file' : 'files'} selected`;
      }
      uploadConfirmBtn.disabled = false;
      uploadQueueEl.innerHTML = pendingUploadFiles
        .map(
          (item, idx) => `
          <div class="upload-file-row">
            <div class="upload-file-left">
              <img class="upload-thumb-mini" src="${escapeHtml(item.previewUrl)}" alt="" />
              <div style="min-width:0;">
                <div style="font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(item.file.name)}</div>
                <div style="font-size:11.5px;color:var(--ink-muted);">${Math.max(1, Math.round(item.file.size / 1024))} KB</div>
              </div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-remove-upload="${idx}">Remove</button>
          </div>
        `
        )
        .join('');

      uploadQueueEl.querySelectorAll('[data-remove-upload]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-remove-upload'));
          const removed = pendingUploadFiles.splice(idx, 1)[0];
          if (removed?.previewUrl) URL.revokeObjectURL(removed.previewUrl);
          renderUploadQueue();
        });
      });
    };

    const addFilesToQueue = (fileList) => {
      if (uploadAlert) {
        uploadAlert.className = 'dash-alert';
        uploadAlert.textContent = '';
      }
      const allowed = ['image/png', 'image/jpeg', 'image/webp'];
      const rejected = [];

      for (const file of Array.from(fileList || [])) {
        if (!allowed.includes(file.type)) rejected.push(file.name);
        else pendingUploadFiles.push({ file, previewUrl: URL.createObjectURL(file) });
      }

      if (rejected.length > 0 && uploadAlert) {
        uploadAlert.className = 'dash-alert is-visible dash-alert--error';
        uploadAlert.textContent = `Skipped unsupported file(s): ${rejected.join(', ')}. Use JPG, JPEG, PNG, or WEBP.`;
      }
      renderUploadQueue();
    };

    const openUploadModal = (initialFiles = null) => {
      populateUploadOptions();
      pendingUploadFiles = [];
      if (uploadAlert) {
        uploadAlert.className = 'dash-alert';
        uploadAlert.textContent = '';
      }
      uploadProgressTrack?.classList.remove('is-visible');
      if (uploadProgressFill) uploadProgressFill.style.width = '0%';
      if (UI.openDialog) UI.openDialog(uploadBackdrop);
      else {
        uploadBackdrop?.removeAttribute('hidden');
        uploadBackdrop?.classList.add('is-open');
      }
      syncScrollLock();
      if (initialFiles && initialFiles.length > 0) addFilesToQueue(initialFiles);
      else renderUploadQueue();
    };

    const closeUploadModal = () => {
      pendingUploadFiles.forEach((p) => p.previewUrl && URL.revokeObjectURL(p.previewUrl));
      pendingUploadFiles = [];
      if (UI.closeDialog) {
        UI.closeDialog(uploadBackdrop, syncScrollLock);
      } else {
        uploadBackdrop?.classList.remove('is-open');
        uploadBackdrop?.setAttribute('hidden', '');
        syncScrollLock();
      }
    };

    document.getElementById('topbar-upload-btn')?.addEventListener('click', () => openUploadModal());
    document.getElementById('upload-modal-close')?.addEventListener('click', closeUploadModal);
    document.getElementById('upload-cancel-btn')?.addEventListener('click', closeUploadModal);
    uploadBackdrop?.addEventListener('click', (e) => {
      if (e.target === uploadBackdrop) closeUploadModal();
    });

    document.getElementById('upload-browse-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      uploadFileInput?.click();
    });

    document.getElementById('upload-clear-all-btn')?.addEventListener('click', () => {
      pendingUploadFiles.forEach((p) => p.previewUrl && URL.revokeObjectURL(p.previewUrl));
      pendingUploadFiles = [];
      renderUploadQueue();
    });

    uploadFileInput?.addEventListener('change', () => {
      addFilesToQueue(uploadFileInput.files);
      uploadFileInput.value = '';
    });

    if (uploadDropzone) {
      uploadDropzone.addEventListener('click', (e) => {
        if (e.target.closest('button') || e.target.closest('input')) return;
        uploadFileInput?.click();
      });
      uploadDropzone.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          uploadFileInput?.click();
        }
      });
      ['dragenter', 'dragover'].forEach((evt) => {
        uploadDropzone.addEventListener(evt, (e) => {
          e.preventDefault();
          uploadDropzone.classList.add('is-dragover');
        });
      });
      ['dragleave', 'drop'].forEach((evt) => {
        uploadDropzone.addEventListener(evt, (e) => {
          e.preventDefault();
          uploadDropzone.classList.remove('is-dragover');
        });
      });
      uploadDropzone.addEventListener('drop', (e) => {
        e.stopPropagation();
        addFilesToQueue(e.dataTransfer?.files);
      });
    }

    uploadConfirmBtn?.addEventListener('click', async () => {
      if (pendingUploadFiles.length === 0) return;
      const targetCategory = uploadCategorySelect?.value || 'uncategorized';
      const targetCollection = uploadCollectionSelect?.value || '';

      uploadConfirmBtn.disabled = true;
      uploadProgressTrack?.classList.add('is-visible');
      if (uploadProgressFill) uploadProgressFill.style.width = '30%';

      try {
        const records = [];
        for (let i = 0; i < pendingUploadFiles.length; i += 1) {
          const rec = await Service.readImageFileAsRecord(pendingUploadFiles[i].file, targetCategory);
          if (targetCollection) rec.collections = [targetCollection];
          records.push(rec);
          if (uploadProgressFill) {
            uploadProgressFill.style.width = `${Math.round(((i + 1) / pendingUploadFiles.length) * 100)}%`;
          }
        }

        const ws = getWorkspace();
        ws.screenshots.unshift(...records);
        closeUploadModal();
        onWorkspaceMutated(`Uploaded ${records.length} ${records.length === 1 ? 'screenshot' : 'screenshots'}`);
        UI.showToast(`Saved ${records.length} ${records.length === 1 ? 'screenshot' : 'screenshots'} locally.`, 'success');
      } catch (err) {
        if (uploadAlert) {
          uploadAlert.className = 'dash-alert is-visible dash-alert--error';
          uploadAlert.textContent = err instanceof Error ? err.message : 'Upload failed.';
        }
        uploadConfirmBtn.disabled = false;
      }
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.popover-anchor')) {
        notifDropdown?.classList.remove('is-open');
        profileDropdown?.classList.remove('is-open');
      }
      if (!e.target.closest('.shot-menu-wrap')) {
        document.querySelectorAll('.shot-context-menu.is-open').forEach((m) => m.classList.remove('is-open'));
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeUploadModal();
        closeMobileSidebar();
        notifDropdown?.classList.remove('is-open');
        profileDropdown?.classList.remove('is-open');
      }
    });

    const topbarEl = document.querySelector('.dash-topbar');
    const syncTopbarScroll = () => {
      if (!topbarEl) return;
      topbarEl.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    window.addEventListener('scroll', syncTopbarScroll, { passive: true });
    syncTopbarScroll();

    applyProfileUI();
    updateBadgesAndNotifs();

    return {
      user,
      openUploadModal,
      closeUploadModal,
      closeMobileSidebar,
      syncScrollLock,
      updateBadgesAndNotifs,
      handleLogout
    };
  };

  window.ScreenshotIQChrome = { initWorkspaceChrome };
})();
