/* ==========================================================================
   ScreenshotIQ Reusable Chrome Components
   Eliminates duplicated headers, footers, sidebars, and modals across pages.
   ========================================================================== */

(() => {
  const BRAND_SVG = `
    <svg viewBox="0 0 24 24" fill="none" stroke="#FDFCFA" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M4 8V6a2 2 0 0 1 2-2h2" />
      <path d="M4 16v2a2 2 0 0 0 2 2h2" />
      <path d="M16 4h2a2 2 0 0 1 2 2v2" />
      <path d="M16 20h2a2 2 0 0 0 2-2v-2" />
      <rect x="8" y="8" width="8" height="8" rx="2" fill="rgba(253,252,250,0.16)" />
      <circle cx="15.5" cy="8.5" r="1.3" fill="#E8B878" stroke="none" />
    </svg>
  `;

  const renderPublicChrome = () => {
    const body = document.body;
    const activePage = body.getAttribute('data-active-nav') || '';
    const headerHost = document.getElementById('public-header-host');
    const footerHost = document.getElementById('public-footer-host');

    const navItems = [
      { id: 'home', href: 'index.html', key: 'nav.home', fallback: 'Home' },
      { id: 'features', href: 'features.html', key: 'nav.features', fallback: 'Features' },
      { id: 'how-it-works', href: 'how-it-works.html', key: 'nav.howItWorks', fallback: 'How It Works' },
      { id: 'about', href: 'about.html', key: 'nav.about', fallback: 'About' }
    ];

    if (headerHost) {
      headerHost.innerHTML = `
        <header class="site-header" id="site-header">
          <div class="container nav-inner">
            <a href="index.html" class="brand-link" data-page-transition aria-label="ScreenshotIQ Home">
              <span class="brand-mark" aria-hidden="true">${BRAND_SVG}</span>
              <span>ScreenshotIQ</span>
            </a>

            <nav aria-label="Primary navigation">
              <ul class="nav-links">
                ${navItems
                  .map(
                    (item) =>
                      `<li><a class="nav-link ${activePage === item.id ? 'is-active' : ''}" href="${item.href}" ${activePage === item.id ? 'aria-current="page"' : ''} data-page-transition data-i18n="${item.key}">${item.fallback}</a></li>`
                  )
                  .join('')}
              </ul>
            </nav>

            <div class="nav-actions">
              <a href="login.html" class="btn btn-ghost btn-sm ${activePage === 'login' ? 'nav-login-active' : ''}" ${activePage === 'login' ? 'aria-current="page"' : ''} data-page-transition data-i18n="nav.login">Login</a>
              <a href="signup.html" class="btn btn-primary btn-sm ${activePage === 'signup' ? 'nav-signup-active' : ''}" ${activePage === 'signup' ? 'aria-current="page"' : ''} data-page-transition data-i18n="nav.getStarted">Get Started</a>
            </div>

            <button type="button" class="nav-toggle" id="nav-toggle" aria-expanded="false" aria-controls="mobile-drawer" aria-label="Open navigation menu">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <line x1="4" y1="7" x2="20" y2="7" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="17" x2="20" y2="17" />
              </svg>
            </button>
          </div>
        </header>

        <div class="mobile-drawer" id="mobile-drawer" aria-hidden="true">
          <ul class="mobile-nav-list">
            ${navItems
              .map(
                (item) =>
                  `<li><a class="mobile-nav-link ${activePage === item.id ? 'is-active' : ''}" href="${item.href}" data-page-transition data-i18n="${item.key}">${item.fallback}</a></li>`
              )
              .join('')}
          </ul>
          <div class="mobile-nav-actions">
            <a href="login.html" class="btn btn-secondary btn-sm" data-page-transition data-i18n="nav.login">Login</a>
            <a href="signup.html" class="btn btn-primary btn-sm" data-page-transition data-i18n="nav.getStarted">Get Started</a>
          </div>
        </div>
      `;
    }

    if (footerHost) {
      footerHost.innerHTML = `
        <footer class="site-footer">
          <div class="container">
            <div class="footer-grid">
              <div class="footer-brand">
                <a href="index.html" class="brand-link" data-page-transition>
                  <span class="brand-mark" aria-hidden="true">${BRAND_SVG}</span>
                  <span>ScreenshotIQ</span>
                </a>
                <p data-i18n="footer.tagline">
                  Smart Screenshot Collection &amp; Management System. Built to keep your visual notes searchable, structured, and effortless to revisit.
                </p>
              </div>

              <div class="footer-col">
                <h3 data-i18n="footer.pages">Pages</h3>
                <ul class="footer-links">
                  <li><a href="index.html" data-page-transition data-i18n="nav.home">Home</a></li>
                  <li><a href="features.html" data-page-transition data-i18n="nav.features">Features</a></li>
                  <li><a href="how-it-works.html" data-page-transition data-i18n="nav.howItWorks">How It Works</a></li>
                  <li><a href="about.html" data-page-transition data-i18n="nav.about">About</a></li>
                  <li><a href="login.html" data-page-transition data-i18n="nav.login">Login</a></li>
                  <li><a href="signup.html" data-page-transition data-i18n="footer.createAccount">Create Account</a></li>
                  <li><a href="dashboard.html" data-page-transition data-i18n="sb.dashboard">Dashboard</a></li>
                  <li><a href="all-screenshots.html" data-page-transition data-i18n="sb.allScreenshots">All Screenshots</a></li>
                  <li><a href="smart-search.html" data-page-transition data-i18n="sb.smartSearch">Smart Search</a></li>
                </ul>
              </div>

              <div class="footer-col">
                <h3 data-i18n="footer.privacyCol">Privacy &amp; Security</h3>
                <ul class="footer-links">
                  <li><button type="button" data-modal-target="privacy" data-i18n="footer.privacyLink">Privacy Commitment</button></li>
                  <li><button type="button" data-modal-target="security" data-i18n="footer.securityLink">Storage &amp; Encryption</button></li>
                  <li><button type="button" data-modal-target="terms" data-i18n="footer.portabilityLink">Data Portability</button></li>
                </ul>
              </div>

              <div class="footer-col">
                <h3 data-i18n="footer.contactCol">Contact</h3>
                <ul class="footer-links">
                  <li><a href="mailto:hello@screenshotiq.app">hello@screenshotiq.app</a></li>
                  <li><a href="about.html#contact" data-page-transition data-i18n="footer.contactPage">Contact Page</a></li>
                </ul>
                <p class="footer-contact-note" data-i18n="footer.contactNote">
                  Questions about archives or capture workflows? Reach out anytime.
                </p>
              </div>
            </div>

            <div class="footer-bottom">
              <span data-i18n="footer.copyright">&copy; 2026 ScreenshotIQ. All rights reserved.</span>
              <div class="footer-badges">
                <span class="footer-pill" data-i18n="footer.zeroTracking">Zero Ad Tracking</span>
                <span data-i18n="footer.encrypted">Encrypted Personal Archives</span>
                <div class="footer-lang-group" role="group" aria-label="Language selector">
                  <button type="button" class="footer-lang-btn" data-set-lang="en">English</button>
                  <button type="button" class="footer-lang-btn" data-set-lang="ta">தமிழ்</button>
                </div>
              </div>
            </div>
          </div>
        </footer>

        <div class="modal-backdrop" id="info-modal" role="dialog" aria-modal="true" aria-labelledby="info-modal-title" hidden>
          <div class="modal-dialog">
            <div class="modal-header">
              <h3 id="info-modal-title">Information</h3>
              <button type="button" class="modal-close" id="info-modal-close" aria-label="Close dialog">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>
            <div class="modal-body" id="info-modal-body"></div>
          </div>
        </div>

        <div class="toast-banner" id="toast-banner" role="status" aria-live="polite"></div>
      `;
    }
  };

  const renderWorkspaceChrome = () => {
    const shell = document.getElementById('dash-shell');
    if (!shell) return;

    const mode = document.body.getAttribute('data-workspace-page') || 'dashboard';
    const isAllPage = mode === 'all-screenshots';
    const isSmartSearchPage = mode === 'smart-search';
    const isDetailsPage = mode === 'screenshot-details';
    const isUploadPage = mode === 'upload';
    const isStandaloneSubpage = isAllPage || isSmartSearchPage || isDetailsPage || isUploadPage;

    const sidebarHost = document.getElementById('workspace-sidebar-host');
    const topbarHost = document.getElementById('workspace-topbar-host');
    const modalsHost = document.getElementById('workspace-modals-host');

    const navButtonOrLink = (view, i18nKey, fallback, iconSvg, badgeId = '', staticBadge = '') => {
      if (view === 'all') {
        return `
          <a href="all-screenshots.html" class="sidebar-nav-item ${isAllPage ? 'is-active' : ''}" ${isAllPage ? 'aria-current="page"' : ''} data-page-transition title="${fallback}">
            <span class="sidebar-nav-left">${iconSvg}<span class="sidebar-nav-label" data-i18n="${i18nKey}">${fallback}</span></span>
            <span class="sidebar-nav-badge" id="${badgeId}">0</span>
          </a>
        `;
      }

      if (view === 'smart-search') {
        return `
          <a href="smart-search.html" class="sidebar-nav-item ${isSmartSearchPage ? 'is-active' : ''}" ${isSmartSearchPage ? 'aria-current="page"' : ''} data-page-transition title="${fallback}">
            <span class="sidebar-nav-left">${iconSvg}<span class="sidebar-nav-label" data-i18n="${i18nKey}">${fallback}</span></span>
          </a>
        `;
      }

      if (isStandaloneSubpage) {
        const href = view === 'dashboard' ? 'dashboard.html' : `dashboard.html?view=${view}`;
        return `
          <a href="${href}" class="sidebar-nav-item" data-page-transition title="${fallback}">
            <span class="sidebar-nav-left">${iconSvg}<span class="sidebar-nav-label" data-i18n="${i18nKey}">${fallback}</span></span>
            ${badgeId ? `<span class="sidebar-nav-badge" id="${badgeId}">0</span>` : staticBadge ? `<span class="sidebar-nav-badge">${staticBadge}</span>` : ''}
          </a>
        `;
      }

      return `
        <button type="button" class="sidebar-nav-item ${view === 'dashboard' ? 'is-active' : ''}" data-view="${view}" title="${fallback}">
          <span class="sidebar-nav-left">${iconSvg}<span class="sidebar-nav-label" data-i18n="${i18nKey}">${fallback}</span></span>
          ${badgeId ? `<span class="sidebar-nav-badge" id="${badgeId}">0</span>` : staticBadge ? `<span class="sidebar-nav-badge">${staticBadge}</span>` : ''}
        </button>
      `;
    };

    if (sidebarHost) {
      sidebarHost.outerHTML = `
        <aside class="dash-sidebar" id="dash-sidebar" aria-label="Workspace navigation">
          <div class="sidebar-top">
            <div class="sidebar-brand-bar">
              <a href="index.html" class="sidebar-brand-link" data-page-transition title="ScreenshotIQ Website">
                <span class="brand-mark" aria-hidden="true">${BRAND_SVG}</span>
                <span class="sidebar-brand-text">ScreenshotIQ</span>
              </a>
              <button type="button" class="sidebar-collapse-btn" id="sidebar-collapse-btn" aria-label="Collapse sidebar" aria-expanded="true" title="Toggle sidebar">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6" /></svg>
              </button>
            </div>

            <nav class="sidebar-nav" id="sidebar-nav" aria-label="Workspace sections">
              ${navButtonOrLink('dashboard', 'sb.dashboard', 'Dashboard', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>')}
              ${navButtonOrLink('all', 'sb.allScreenshots', 'All Screenshots', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>', 'badge-all')}
              ${navButtonOrLink('smart-search', 'sb.smartSearch', 'Smart Search', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/><path d="M8 11h6"/></svg>')}
              ${navButtonOrLink('collections', 'sb.collections', 'Smart Collections', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 16.5 9 4.5 9-4.5"/></svg>')}
              ${navButtonOrLink('categories', 'sb.categories', 'Categories', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></svg>', '', '8')}
              ${navButtonOrLink('favorites', 'sb.favorites', 'Favorites', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>', 'badge-favorites')}
              ${navButtonOrLink('activity', 'sb.activity', 'Recent Activity', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>')}
              ${navButtonOrLink('reminders', 'sb.reminders', 'Reminders', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>', 'badge-reminders')}
              <div class="sidebar-divider" aria-hidden="true"></div>
              ${navButtonOrLink('trash', 'sb.trash', 'Trash', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>', 'badge-trash')}
              ${navButtonOrLink('settings', 'sb.settings', 'Settings', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>')}
            </nav>
          </div>

          <div class="sidebar-bottom">
            <div class="sidebar-user-card">
              <div class="user-avatar" id="sidebar-avatar">AM</div>
              <div class="sidebar-user-meta">
                <div class="sidebar-user-name" id="sidebar-user-name">Alex Morgan</div>
                <div class="sidebar-user-email" id="sidebar-user-email">alex@screenshotiq.app</div>
              </div>
            </div>

            <div class="sidebar-footer-actions">
              ${
                isStandaloneSubpage
                  ? `<a href="dashboard.html?view=settings" class="sidebar-mini-btn" data-page-transition title="Account Settings">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                      <span class="sidebar-mini-text" data-i18n="sb.account">Account</span>
                    </a>`
                  : `<button type="button" class="sidebar-mini-btn" id="sidebar-account-btn" title="Account Settings">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                      <span class="sidebar-mini-text" data-i18n="sb.account">Account</span>
                    </button>`
              }
              <button type="button" class="sidebar-mini-btn sidebar-mini-btn--logout" id="sidebar-logout-btn" title="Logout">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                <span class="sidebar-mini-text" data-i18n="sb.logout">Logout</span>
              </button>
            </div>
          </div>
        </aside>
      `;
    }

    if (topbarHost) {
      topbarHost.outerHTML = `
        <header class="dash-topbar">
          <div class="topbar-left">
            <button type="button" class="mobile-sidebar-btn" id="mobile-sidebar-btn" aria-label="Open workspace menu">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <line x1="4" y1="7" x2="20" y2="7" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="17" x2="20" y2="17" />
              </svg>
            </button>

            <div class="topbar-title-group">
              <span class="topbar-page-title" id="topbar-page-title" data-i18n="${isAllPage ? 'sb.allScreenshots' : isSmartSearchPage ? 'sb.smartSearch' : isDetailsPage ? 'sb.screenshotDetails' : isUploadPage ? 'sb.uploadManager' : 'sb.dashboard'}">${isAllPage ? 'All Screenshots' : isSmartSearchPage ? 'Smart Search' : isDetailsPage ? 'Screenshot Details' : isUploadPage ? 'Upload Manager' : 'Dashboard'}</span>
              <span class="topbar-demo-tag" id="topbar-workspace-mode">Local Sample Workspace</span>
            </div>
          </div>

          <div class="topbar-right">
            <button type="button" class="topbar-search-trigger" id="topbar-search-btn" title="Search">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
              <span class="topbar-search-label" data-i18n="tb.search">Search</span>
              <span class="topbar-kbd">Ctrl K</span>
            </button>

            <button type="button" class="topbar-upload-btn" id="topbar-upload-btn" aria-label="Upload Screenshot" title="Upload Screenshot">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
              <span class="topbar-upload-label" data-i18n="tb.upload">Upload</span>
            </button>

            <div class="popover-anchor">
              <button type="button" class="topbar-icon-btn" id="notif-btn" aria-expanded="false" aria-label="Notifications and date reminders">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
                <span class="notif-dot" id="notif-dot"></span>
              </button>

              <div class="glass-dropdown" id="notif-dropdown" role="region" aria-label="Notifications">
                <div class="dropdown-head">
                  <span data-i18n="dash.remindersTitle">Reminders &amp; Important Dates</span>
                  ${
                    isStandaloneSubpage
                      ? `<a href="dashboard.html?view=reminders" class="section-link-btn" data-page-transition>View all</a>`
                      : `<button type="button" class="section-link-btn" id="notif-view-all">View all</button>`
                  }
                </div>
                <div class="dropdown-list" id="notif-list"></div>
              </div>
            </div>

            <div class="popover-anchor">
              <button type="button" class="profile-menu-btn" id="profile-menu-btn" aria-expanded="false" aria-label="User profile menu">
                <span class="user-avatar" id="topbar-avatar">AM</span>
                <span class="profile-menu-name" id="topbar-user-name">Alex Morgan</span>
              </button>

              <div class="glass-dropdown glass-dropdown--narrow" id="profile-dropdown">
                ${
                  isStandaloneSubpage
                    ? `<a href="dashboard.html?view=settings" class="menu-action-btn" data-page-transition>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
                        <span data-i18n="sb.settings">Settings</span>
                      </a>`
                    : `<button type="button" class="menu-action-btn" id="menu-settings-btn">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
                        <span data-i18n="sb.settings">Settings</span>
                      </button>`
                }
                <a href="index.html" class="menu-action-btn" data-page-transition>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
                  <span data-i18n="nav.home">Home</span>
                </a>
                <button type="button" class="menu-action-btn" id="menu-logout-btn">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                  <span data-i18n="sb.logout">Logout</span>
                </button>
              </div>
            </div>
          </div>
        </header>
      `;
    }

    if (modalsHost) {
      modalsHost.outerHTML = `
        <div class="dash-modal-backdrop" id="upload-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="upload-modal-title" hidden>
          <div class="dash-modal">
            <div class="upload-modal-head">
              <div class="upload-head-left">
                <span class="upload-head-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                </span>
                <div>
                  <h3 id="upload-modal-title" data-i18n="up.title">Upload Screenshots</h3>
                  <p class="upload-head-sub" data-i18n="up.sub">Add images to preview, categorize, and save into your workspace.</p>
                </div>
              </div>
              <button type="button" class="modal-close" id="upload-modal-close" aria-label="Close upload dialog">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>

            <div class="upload-modal-body">
              <div class="dash-alert" id="upload-alert" role="alert" aria-live="polite"></div>

              <div class="dropzone" id="upload-dropzone" tabindex="0" role="button" aria-label="Drag and drop screenshots or click to browse">
                <div class="dropzone-icon-ring" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
                </div>
                <p data-i18n="up.dropPrompt">Drag and drop screenshots here, or browse your files</p>
                <div class="dropzone-sub">Multiple images supported &middot; Instant thumbnail preview</div>
                <div class="dropzone-formats" aria-hidden="true">
                  <span class="format-tag">PNG</span>
                  <span class="format-tag">JPG</span>
                  <span class="format-tag">JPEG</span>
                  <span class="format-tag">WEBP</span>
                </div>
                <div style="margin-top:14px;">
                  <input type="file" id="upload-file-input" accept="image/png,image/jpeg,image/webp,.jpg,.jpeg,.png,.webp" multiple hidden />
                  <button type="button" class="btn btn-secondary btn-sm" id="upload-browse-btn" data-i18n="up.browse">Browse Files</button>
                </div>
              </div>

              <div class="upload-options-grid">
                <div class="detail-field">
                  <label for="upload-category-select">Initial category</label>
                  <select id="upload-category-select" class="detail-select"></select>
                </div>
                <div class="detail-field">
                  <label for="upload-collection-select">Collection (optional)</label>
                  <select id="upload-collection-select" class="detail-select"></select>
                </div>
              </div>

              <div class="upload-queue-header" id="upload-queue-header">
                <span id="upload-queue-count">0 files selected</span>
                <button type="button" class="section-link-btn" id="upload-clear-all-btn">Clear all</button>
              </div>

              <div class="upload-queue" id="upload-queue"></div>

              <div class="upload-progress-track" id="upload-progress-track">
                <div class="upload-progress-fill" id="upload-progress-fill"></div>
              </div>
            </div>

            <div class="upload-modal-foot">
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                <span class="dash-section-sub" id="upload-status-note">Saved locally in browser preview (OCR requires backend service).</span>
                ${!isUploadPage ? `<a href="upload.html" class="section-link-btn" style="font-size:12px;" data-page-transition>Upload Manager &rarr;</a>` : ''}
              </div>
              <div style="display:flex;gap:8px;margin-left:auto;">
                <button type="button" class="btn btn-ghost btn-sm" id="upload-cancel-btn" data-i18n="up.cancel">Cancel</button>
                <button type="button" class="btn btn-primary btn-sm" id="upload-confirm-btn" disabled data-i18n="up.confirm">Confirm Upload</button>
              </div>
            </div>
          </div>
        </div>

        <div class="detail-backdrop" id="detail-backdrop" role="dialog" aria-modal="true" aria-labelledby="detail-drawer-title" hidden>
          <aside class="detail-drawer" id="detail-drawer"></aside>
        </div>

        <div class="toast-banner" id="toast-banner" role="status" aria-live="polite"></div>
      `;
    }
  };

  renderPublicChrome();
  renderWorkspaceChrome();

  if (window.ScreenshotIQI18n) {
    window.ScreenshotIQI18n.applyTranslations();
  }
})();
