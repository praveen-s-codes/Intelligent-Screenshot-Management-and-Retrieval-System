/* ==========================================================================
   ScreenshotIQ Workspace Data & Service Layer
   Clearly identified local sample data + structured client-side service API.
   ========================================================================== */

(() => {
  const SESSION_KEY = 'screenshotiq_session';
  const WORKSPACE_KEY = 'screenshotiq_workspace_v1';

  const CATEGORIES = [
    { id: 'education', name: 'Education', colorVar: 'var(--cat-education)', softVar: 'var(--cat-education-soft)' },
    { id: 'shopping', name: 'Shopping', colorVar: 'var(--cat-shopping)', softVar: 'var(--cat-shopping-soft)' },
    { id: 'work', name: 'Work', colorVar: 'var(--cat-work)', softVar: 'var(--cat-work-soft)' },
    { id: 'travel', name: 'Travel', colorVar: 'var(--cat-travel)', softVar: 'var(--cat-travel-soft)' },
    { id: 'finance', name: 'Finance', colorVar: 'var(--cat-finance)', softVar: 'var(--cat-finance-soft)' },
    { id: 'technology', name: 'Technology', colorVar: 'var(--cat-technology)', softVar: 'var(--cat-technology-soft)' },
    { id: 'personal', name: 'Personal', colorVar: 'var(--cat-personal)', softVar: 'var(--cat-personal-soft)' },
    { id: 'uncategorized', name: 'Uncategorized', colorVar: 'var(--cat-uncategorized)', softVar: 'var(--cat-uncategorized-soft)' }
  ];

  const SAMPLE_SCREENSHOTS = [
    {
      id: 'shot-1',
      title: 'Modern History Exam Revision Notes',
      category: 'education',
      uploadDate: '2026-12-03',
      views: 19,
      favorite: true,
      important: true,
      detectedDate: null,
      tags: ['exam', 'notes', 'study'],
      collections: ['col-study'],
      duplicateGroup: null,
      isSample: true,
      aspectLabel: '16:10 · PNG',
      dimensions: '1440 × 900',
      extractedText:
        'History Revision Notes: Key chapter dates, Friday exam study checklist, and timeline summary for semester review.',
      previewKind: 'notes',
      previewMeta: { header: 'Semester Exam · Chapter 7', highlight: 'Revision checklist · Key dates for Friday exam', sub: 'Study Notes' }
    },
    {
      id: 'shot-2',
      title: 'CloudHost Monthly Receipt #INV-8842',
      category: 'finance',
      uploadDate: '2026-11-18',
      views: 27,
      favorite: true,
      important: true,
      detectedDate: '2026-12-15',
      tags: ['receipt', 'invoice', 'last month'],
      collections: ['col-tax'],
      duplicateGroup: 'dup-inv-8842',
      isSample: true,
      aspectLabel: '4:3 · PNG',
      dimensions: '1200 × 900',
      extractedText:
        'Receipt #INV-8842 · CloudHost Pro Plan · Billing Period: Nov 2026 (Last Month) · Total Paid: ₹1,499 · Card ending 4219 · Next check: Dec 15, 2026.',
      previewKind: 'receipt',
      previewMeta: { badge: 'Paid · Nov 18', amount: '₹1,499', sub: 'Invoice #INV-8842 · CloudHost' }
    },
    {
      id: 'shot-3',
      title: 'Studio Delivery & Warehouse Address',
      category: 'shopping',
      uploadDate: '2026-11-29',
      views: 14,
      favorite: false,
      important: true,
      detectedDate: '2026-12-22',
      tags: ['address', 'delivery', 'receipt'],
      collections: [],
      duplicateGroup: null,
      isSample: true,
      aspectLabel: '4:3 · JPG',
      dimensions: '1280 × 960',
      extractedText:
        'Order #SH-3109 · Shipping Address: 418 Mercer Street, Suite 4B, Seattle, WA 98109 · Return window closes Dec 22, 2026 · Desk Lamp & Monitor Stand.',
      previewKind: 'address',
      previewMeta: { badge: 'Order #SH-3109', title: '418 Mercer St, Suite 4B', sub: 'Seattle, WA 98109 · Return by Dec 22' }
    },
    {
      id: 'shot-4',
      title: 'Q1 Design System & Project References',
      category: 'work',
      uploadDate: '2026-12-02',
      views: 34,
      favorite: true,
      important: true,
      detectedDate: null,
      tags: ['project', 'references', 'design'],
      collections: ['col-design'],
      duplicateGroup: null,
      isSample: true,
      aspectLabel: '16:9 · WEBP',
      dimensions: '1920 × 1080',
      extractedText:
        'Project Reference Board: ScreenshotIQ Design System · Archival Pine #184E45 · Alabaster #F6F5F1 · Glass surface tokens and spacing scale.',
      previewKind: 'palette',
      previewMeta: { badge: 'Project Ref', sub: '#184E45 · #2D5B7A · #C2593F' }
    },
    {
      id: 'shot-5',
      title: 'Flight OS-412 · Gate B14 Boarding Pass',
      category: 'travel',
      uploadDate: '2026-12-01',
      views: 22,
      favorite: false,
      important: true,
      detectedDate: '2026-12-08',
      tags: ['flight', 'boarding', 'travel'],
      collections: [],
      duplicateGroup: null,
      isSample: true,
      aspectLabel: '9:16 · PNG',
      dimensions: '1170 × 2080',
      extractedText:
        'Boarding Pass · SFO to ZRH · Flight OS-412 · Gate B14 · Seat 14A · Departure Date: Dec 08, 2026 at 10:15 AM.',
      previewKind: 'boarding',
      previewMeta: { route: 'SFO → ZRH', code: 'OS-412', badge: 'Gate B14 · Dec 08' }
    },
    {
      id: 'shot-6',
      title: 'Home Wi-Fi Router Setup & Passcode',
      category: 'technology',
      uploadDate: '2026-11-24',
      views: 16,
      favorite: false,
      important: false,
      detectedDate: null,
      tags: ['wifi', 'gadget', 'home'],
      collections: [],
      duplicateGroup: null,
      isSample: true,
      aspectLabel: '16:10 · PNG',
      dimensions: '1440 × 900',
      extractedText:
        'Home Wi-Fi Setup Card · Guest Network: LivingRoom_5G · Router setup guide and device serial #WIFI-9042 saved for quick troubleshooting.',
      previewKind: 'notes',
      previewMeta: { header: 'Home Device · Wi-Fi Setup', highlight: 'Network: LivingRoom_5G · Serial #WIFI-9042', sub: 'Saved Gadget Info' }
    },
    {
      id: 'shot-7',
      title: 'Morning Pour-Over Brew Ratio Note',
      category: 'personal',
      uploadDate: '2026-11-21',
      views: 9,
      favorite: false,
      important: false,
      detectedDate: null,
      tags: ['coffee', 'personal', 'note'],
      collections: [],
      duplicateGroup: null,
      isSample: true,
      aspectLabel: '4:3 · PNG',
      dimensions: '1080 × 810',
      extractedText:
        'Personal Recipe Note: 18g medium-fine coffee to 300g water at 93°C. 45s bloom with 50g water, finish pour by 2:45.',
      previewKind: 'notes',
      previewMeta: { header: 'Personal Note', highlight: '18g coffee · 300g water · 93°C', sub: '2:45 total brew' }
    },
    {
      id: 'shot-8',
      title: 'IMG_4092_unnamed_capture.png',
      category: 'uncategorized',
      uploadDate: '2026-12-04',
      views: 3,
      favorite: false,
      important: false,
      detectedDate: null,
      tags: ['needs-review'],
      collections: [],
      duplicateGroup: null,
      isSample: true,
      aspectLabel: '16:9 · PNG',
      dimensions: '1600 × 900',
      extractedText:
        'Office Visitor Parking Pass · Guest Lot B · Valid 09:00 AM – 06:00 PM · Entry PIN 8420 · 210 Pine St Garage.',
      previewKind: 'address',
      previewMeta: { badge: 'Uncategorized', title: '210 Pine St Garage', sub: 'Visitor PIN 8420 · Lot B' }
    },
    {
      id: 'shot-9',
      title: 'CloudHost Monthly Receipt #INV-8842 (Copy)',
      category: 'finance',
      uploadDate: '2026-11-19',
      views: 4,
      favorite: false,
      important: false,
      detectedDate: null,
      tags: ['receipt', 'duplicate'],
      collections: [],
      duplicateGroup: 'dup-inv-8842',
      isSample: true,
      aspectLabel: '4:3 · PNG',
      dimensions: '1200 × 900',
      extractedText:
        'Receipt #INV-8842 · CloudHost Pro Plan · Billing Period: Nov 2026 · Total Paid: ₹1,499 · Card ending 4219.',
      previewKind: 'receipt',
      previewMeta: { badge: 'Duplicate · Nov 19', amount: '₹1,499', sub: 'Invoice #INV-8842 · Copy' }
    }
  ];

  const INITIAL_USER_COLLECTIONS = [
    { id: 'col-design', name: 'Project References' },
    { id: 'col-tax', name: 'Tax & Reimbursements' },
    { id: 'col-study', name: 'Exam & Study Pack' }
  ];

  const INITIAL_REMINDERS = [
    { id: 'rem-1', title: 'Verify CloudHost monthly billing cycle', shotId: 'shot-2', dueDate: '2026-12-15', completed: false },
    { id: 'rem-2', title: 'Review Q1 design references before sprint', shotId: 'shot-4', dueDate: '2026-12-10', completed: true }
  ];

  const INITIAL_CANDIDATES = [
    { id: 'cand-1', title: 'Flight OS-412 Departure (Gate B14)', shotId: 'shot-5', dueDate: '2026-12-08', sourceText: 'Detected date "Dec 08, 2026" in Flight OS-412 boarding pass' },
    { id: 'cand-2', title: 'Order #SH-3109 Return Window Deadline', shotId: 'shot-3', dueDate: '2026-12-22', sourceText: 'Detected date "Dec 22, 2026" in Studio Delivery receipt' }
  ];

  const INITIAL_ACTIVITY = [
    { id: 'act-1', text: 'Loaded 9 sample captures into local demo archive', time: 'Just now' },
    { id: 'act-2', text: 'Detected 2 date candidates awaiting your confirmation', time: 'Today' },
    { id: 'act-3', text: 'Flagged 1 duplicate pair (#INV-8842)', time: 'Nov 19, 2026' }
  ];

  const escapeHtml = (value) =>
    String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const getCategoryObj = (catId) => {
    const base = CATEGORIES.find((c) => c.id === catId) || CATEGORIES[CATEGORIES.length - 1];
    const i18n = window.ScreenshotIQI18n;
    return {
      ...base,
      displayName: i18n ? i18n.t(`cat.${base.id}`, base.name) : base.name
    };
  };

  const formatNameFromEmail = (email) =>
    String(email || '').split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase()) || 'User';

  const getSessionUser = () => {
    try {
      const raw = window.localStorage.getItem(SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.email) {
          return { name: parsed.name || formatNameFromEmail(parsed.email), email: parsed.email, isAuthenticated: true };
        }
      }
    } catch {
      // Ignore storage errors
    }
    return { name: 'Alex Morgan', email: 'alex@screenshotiq.app', isAuthenticated: false };
  };

  const clearSession = () => {
    try {
      window.localStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore
    }
  };

  const OCR_STATES = new Set(['waiting', 'extracting', 'completed', 'no_text', 'failed']);
  const LEGACY_UPLOAD_PLACEHOLDER = 'Image saved in local browser preview. Connect a backend OCR service to extract text automatically, or add searchable notes below.';

  const formatFileSize = (bytes) => {
    const num = Number(bytes);
    if (!Number.isFinite(num) || num <= 0) return '';
    if (num < 1024) return `${num} B`;
    if (num < 1048576) return `${Math.max(1, Math.round(num / 1024))} KB`;
    return `${(num / 1048576).toFixed(2)} MB`;
  };

  const deriveSampleFileName = (shot) => {
    const rawTitle = String(shot?.title || 'screenshot').trim();
    if (/\.(png|jpe?g|webp)$/i.test(rawTitle)) return rawTitle;
    const slug = rawTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const ext = getShotFileType(shot).toLowerCase();
    return `${slug || shot?.id || 'capture'}.${ext}`;
  };

  const ensureShotMetadata = (shot) => {
    if (!shot || typeof shot !== 'object') return shot;
    const isSample = Boolean(shot.isSample);
    const sampleDefault = isSample ? SAMPLE_SCREENSHOTS.find((s) => s.id === shot.id) : null;
    const rawExtracted = typeof shot.extractedText === 'string' ? shot.extractedText : '';

    if (typeof shot.ocrText !== 'string') {
      if (isSample) {
        shot.ocrText = sampleDefault ? sampleDefault.extractedText : rawExtracted;
      } else if (rawExtracted && rawExtracted !== LEGACY_UPLOAD_PLACEHOLDER) {
        shot.ocrText = '';
      } else {
        shot.ocrText = '';
      }
    }

    if (typeof shot.userEditedText !== 'string') {
      if (!isSample && rawExtracted && rawExtracted !== LEGACY_UPLOAD_PLACEHOLDER && rawExtracted !== shot.ocrText) {
        shot.userEditedText = rawExtracted;
      } else if (isSample && rawExtracted && shot.ocrText && rawExtracted !== shot.ocrText) {
        shot.userEditedText = rawExtracted;
      } else {
        shot.userEditedText = '';
      }
    }

    if (!OCR_STATES.has(shot.ocrStatus)) {
      if (isSample && shot.ocrText.trim()) {
        shot.ocrStatus = 'completed';
      } else if (shot.ocrText.trim()) {
        shot.ocrStatus = 'completed';
      } else {
        shot.ocrStatus = 'waiting';
      }
    }

    if (typeof shot.description !== 'string') shot.description = '';
    if (!shot.fileName) shot.fileName = deriveSampleFileName(shot);
    if (!shot.fileSizeLabel) {
      shot.fileSizeLabel = shot.fileSizeBytes ? formatFileSize(shot.fileSizeBytes) : isSample ? 'Sample preview asset' : 'Local browser image';
    }
    if (!shot.updatedAt) shot.updatedAt = shot.uploadDate || new Date().toISOString().slice(0, 10);

    // Keep extractedText synchronized for cross-page search & snippets
    shot.extractedText = shot.userEditedText.trim() || shot.ocrText.trim() || '';
    return shot;
  };

  const createDefaultWorkspace = () => {
    const base = {
      screenshots: structuredClone(SAMPLE_SCREENSHOTS),
      trash: [],
      userCollections: structuredClone(INITIAL_USER_COLLECTIONS),
      reminders: structuredClone(INITIAL_REMINDERS),
      dateCandidates: structuredClone(INITIAL_CANDIDATES),
      recentSearches: ['Exam notes', 'INV-8842', 'Seattle address'],
      activity: structuredClone(INITIAL_ACTIVITY),
      settings: { defaultCategory: 'uncategorized', confirmBeforeReminder: true }
    };
    base.screenshots.forEach(ensureShotMetadata);
    return base;
  };

  const loadWorkspaceState = () => {
    try {
      const raw = window.localStorage.getItem(WORKSPACE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.screenshots)) {
          parsed.screenshots.forEach(ensureShotMetadata);
          if (Array.isArray(parsed.trash)) parsed.trash.forEach(ensureShotMetadata);
          return parsed;
        }
      }
    } catch {
      // Fallback
    }
    return createDefaultWorkspace();
  };

  const saveWorkspaceState = (state) => {
    if (state && Array.isArray(state.screenshots)) state.screenshots.forEach(ensureShotMetadata);
    if (state && Array.isArray(state.trash)) state.trash.forEach(ensureShotMetadata);
    try {
      window.localStorage.setItem(WORKSPACE_KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  };

  const saveWorkspaceStateStrict = (state) => {
    if (state && Array.isArray(state.screenshots)) state.screenshots.forEach(ensureShotMetadata);
    if (state && Array.isArray(state.trash)) state.trash.forEach(ensureShotMetadata);
    window.localStorage.setItem(WORKSPACE_KEY, JSON.stringify(state));
    return true;
  };

  const getShotFileType = (shot) => {
    const label = String(shot?.aspectLabel || '').toUpperCase();
    if (label.includes('WEBP')) return 'WEBP';
    if (label.includes('JPG') || label.includes('JPEG')) return 'JPG';
    if (label.includes('PNG')) return 'PNG';
    const dataUrl = String(shot?.dataUrl || '');
    if (dataUrl.startsWith('data:image/webp')) return 'WEBP';
    if (dataUrl.startsWith('data:image/jpeg')) return 'JPG';
    return 'PNG';
  };

  const getSearchCapabilities = () => {
    const cfg = window.SCREENSHOTIQ_SEARCH_CONFIG || {};
    const semanticConnected = Boolean(cfg.semanticEndpoint && cfg.embeddingsReady);
    return {
      mode: semanticConnected ? 'hybrid' : 'keyword-fallback',
      semanticConnected,
      endpoint: cfg.semanticEndpoint || null
    };
  };

  const SEARCH_STOP_WORDS = new Set([
    'find', 'my', 'show', 'me', 'screenshots', 'screenshot', 'containing', 'with',
    'saved', 'the', 'a', 'an', 'in', 'for', 'of', 'on', 'to', 'from', 'about',
    'that', 'is', 'are', 'i', 'was', 'were', 'please', 'get', 'look', 'looking'
  ]);

  const QUERY_CONCEPT_HINTS = [
    { terms: ['receipt', 'receipts', 'invoice', 'bill', 'billing', 'payment'], categories: ['finance', 'shopping'], aliases: ['receipt', 'invoice', 'paid', 'order'] },
    { terms: ['address', 'street', 'location', 'warehouse', 'garage'], categories: ['shopping', 'uncategorized'], aliases: ['street', 'suite', 'seattle', 'garage', 'address'] },
    { terms: ['travel', 'flight', 'boarding', 'hotel', 'booking', 'trip', 'airport'], categories: ['travel'], aliases: ['flight', 'boarding', 'gate', 'seat', 'sfo'] },
    { terms: ['study', 'exam', 'timetable', 'lecture', 'notes', 'revision', 'chapter', 'course', 'class'], categories: ['education', 'personal'], aliases: ['lecture', 'notes', 'exam', 'revision', 'chapter'] },
    { terms: ['technology', 'wifi', 'router', 'gadget', 'laptop', 'phone', 'tv', 'device', 'setup', 'appliance'], categories: ['technology', 'education'], aliases: ['wifi', 'setup', 'gadget', 'device'] },
    { terms: ['work', 'project', 'design', 'internship', 'deadline', 'office', 'visitor'], categories: ['work', 'uncategorized'], aliases: ['project', 'design', 'office', 'pass'] },
    { terms: ['shopping', 'product', 'delivery', 'desk', 'lamp', 'return'], categories: ['shopping'], aliases: ['order', 'shipping', 'return', 'lamp', 'monitor'] }
  ];

  const normalizeNaturalQuery = (rawQuery) => {
    const original = String(rawQuery || '').trim();
    const lower = original.toLowerCase();
    const cleanedWords = lower
      .replace(/[^\w\s#-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 1 && !SEARCH_STOP_WORDS.has(w));
    const tokens = Array.from(new Set(cleanedWords));

    const inferredCategories = new Set();
    const relatedAliases = new Set();
    for (const group of QUERY_CONCEPT_HINTS) {
      if (group.terms.some((term) => lower.includes(term))) {
        group.categories.forEach((c) => inferredCategories.add(c));
        group.aliases.forEach((a) => relatedAliases.add(a));
      }
    }

    const fileTypeHint = lower.includes('webp') ? 'WEBP' : lower.includes('jpg') || lower.includes('jpeg') ? 'JPG' : lower.includes('png') ? 'PNG' : '';

    return {
      original,
      normalized: tokens.join(' '),
      tokens,
      inferredCategories: Array.from(inferredCategories),
      relatedAliases: Array.from(relatedAliases),
      wantsToday: lower.includes('today'),
      wantsYesterday: lower.includes('yesterday'),
      wantsLastWeek: lower.includes('last week') || lower.includes('this week'),
      wantsLastMonth: lower.includes('last month') || lower.includes('november') || lower.includes('nov'),
      wantsDeadline: lower.includes('deadline') || lower.includes('expires') || lower.includes('due') || lower.includes('reminder'),
      fileTypeHint
    };
  };

  const runHybridSearch = (screenshots, rawQuery, options = {}) => {
    const capabilities = getSearchCapabilities();
    const qInfo = normalizeNaturalQuery(rawQuery);
    const semanticScores = options.semanticScores || {};

    if (!qInfo.original) {
      return {
        results: screenshots.map((shot) => ({
          shot,
          tier: 'strong',
          matchedKeywords: [],
          matchedFields: [],
          explanation: '',
          relevanceScore: 0
        })),
        mode: capabilities.mode,
        semanticConnected: capabilities.semanticConnected,
        queryInfo: qInfo,
        explanation: ''
      };
    }

    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const todayMs = new Date(`${todayIso}T00:00:00`).getTime();
    const lowerRaw = qInfo.original.toLowerCase();

    const ranked = screenshots
      .map((shot) => {
        const titleLower = String(shot.title || '').toLowerCase();
        const textLower = `${shot.extractedText || ''} ${shot.ocrText || ''} ${shot.userEditedText || ''}`.toLowerCase();
        const catLower = String(shot.category || '').toLowerCase();
        const tagsLower = (shot.tags || []).map((t) => String(t).toLowerCase());
        const fileType = getShotFileType(shot);

        let score = 0;
        const matchedKeywords = new Set();
        const matchedFields = new Set();

        if (titleLower.includes(lowerRaw)) {
          score += 8;
          matchedFields.add('Title');
        }
        if (textLower.includes(lowerRaw)) {
          score += 7;
          matchedFields.add('Extracted text');
        }

        let directTokenHits = 0;
        for (const tok of qInfo.tokens) {
          let hitThisToken = false;
          if (titleLower.includes(tok)) {
            score += 4;
            matchedFields.add('Title');
            hitThisToken = true;
          }
          if (textLower.includes(tok)) {
            score += 3;
            matchedFields.add('Extracted text');
            hitThisToken = true;
          }
          if (tagsLower.some((tag) => tag.includes(tok))) {
            score += 3;
            matchedFields.add('Tags');
            hitThisToken = true;
          }
          if (catLower.includes(tok)) {
            score += 3;
            matchedFields.add('Category');
            hitThisToken = true;
          }
          if (hitThisToken) {
            directTokenHits += 1;
            matchedKeywords.add(tok);
          }
        }

        // Subtle local domain intent fallback ONLY when query tokens are relevant or query hints a known domain
        let relatedHits = 0;
        if (qInfo.inferredCategories.includes(shot.category) && qInfo.tokens.some((tok) => QUERY_CONCEPT_HINTS.some((g) => g.categories.includes(shot.category) && g.terms.includes(tok)))) {
          for (const alias of qInfo.relatedAliases) {
            if (titleLower.includes(alias) || textLower.includes(alias) || tagsLower.some((t) => t.includes(alias))) {
              score += 1.5;
              relatedHits += 1;
              matchedFields.add('Related context');
              break;
            }
          }
        }

        if (qInfo.wantsLastMonth && String(shot.uploadDate || '').startsWith('2026-11') && directTokenHits > 0) {
          score += 2;
          matchedFields.add('Last month date');
        }
        if (qInfo.wantsToday && shot.uploadDate === todayIso && directTokenHits > 0) {
          score += 2;
          matchedFields.add('Uploaded today');
        }
        if (qInfo.wantsYesterday && shot.uploadDate) {
          const diff = (todayMs - new Date(`${shot.uploadDate}T00:00:00`).getTime()) / 86400000;
          if (diff >= 1 && diff <= 2 && directTokenHits > 0) {
            score += 2;
            matchedFields.add('Recent upload');
          }
        }
        if (qInfo.wantsLastWeek && shot.uploadDate && directTokenHits > 0) {
          const diff = (todayMs - new Date(`${shot.uploadDate}T00:00:00`).getTime()) / 86400000;
          if (diff >= 0 && diff <= 10) {
            score += 2;
            matchedFields.add('Recent upload');
          }
        }
        if (qInfo.wantsDeadline && shot.detectedDate && (directTokenHits > 0 || relatedHits > 0)) {
          score += 2;
          matchedFields.add('Detected deadline');
        }
        if (qInfo.fileTypeHint && fileType === qInfo.fileTypeHint && directTokenHits > 0) {
          score += 1.5;
          matchedFields.add(`Format (${fileType})`);
        }

        if (capabilities.semanticConnected && typeof semanticScores[shot.id] === 'number' && semanticScores[shot.id] > 0) {
          score += semanticScores[shot.id] * 6;
          matchedFields.add('Semantic similarity');
        }

        if (score <= 0) return null;

        const fieldList = Array.from(matchedFields);
        const keywordList = Array.from(matchedKeywords);
        const isStrong =
          titleLower.includes(lowerRaw) ||
          textLower.includes(lowerRaw) ||
          directTokenHits >= 2 ||
          (directTokenHits >= 1 && (matchedFields.has('Title') || score >= 6));

        const explanation =
          keywordList.length > 0
            ? `Matched ${fieldList.slice(0, 3).join(' & ')}: ${keywordList.slice(0, 4).map((k) => `"${k}"`).join(', ')}`
            : `Related via ${fieldList.join(', ')}`;

        return {
          shot,
          tier: isStrong ? 'strong' : 'partial',
          matchedKeywords: keywordList,
          matchedFields: fieldList,
          explanation,
          relevanceScore: score
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.relevanceScore - a.relevanceScore || String(b.shot.uploadDate).localeCompare(String(a.shot.uploadDate)));

    return {
      results: ranked,
      mode: capabilities.mode,
      semanticConnected: capabilities.semanticConnected,
      queryInfo: qInfo,
      explanation: `Matched ${ranked.length} ${ranked.length === 1 ? 'capture' : 'captures'} for "${qInfo.original}" via local keyword & OCR matching.`
    };
  };

  const searchNaturalLanguage = (screenshots, rawQuery) => {
    const res = runHybridSearch(screenshots, rawQuery);
    return {
      results: res.results.map((entry) => entry.shot),
      explanation: res.explanation
    };
  };

  const getHistoryBucketKey = (userEmail) => String(userEmail || 'guest@screenshotiq.app').trim().toLowerCase();

  const getPrivateSearchHistory = (workspace, userEmail) => {
    const key = getHistoryBucketKey(userEmail);
    const map = workspace?.searchHistoryByUser;
    if (map && Array.isArray(map[key])) return map[key];
    return [];
  };

  const recordPrivateSearchHistory = (workspace, userEmail, rawQuery, resultCount) => {
    const query = String(rawQuery || '').trim();
    if (!query || !workspace) return;
    if (!workspace.searchHistoryByUser || typeof workspace.searchHistoryByUser !== 'object') {
      workspace.searchHistoryByUser = {};
    }
    const key = getHistoryBucketKey(userEmail);
    const existing = Array.isArray(workspace.searchHistoryByUser[key]) ? workspace.searchHistoryByUser[key] : [];
    const filtered = existing.filter((item) => String(item.query || '').toLowerCase() !== query.toLowerCase());
    filtered.unshift({
      id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      query,
      timestamp: new Date().toISOString(),
      resultCount: Number.isFinite(resultCount) ? resultCount : 0
    });
    workspace.searchHistoryByUser[key] = filtered.slice(0, 20);

    // Keep compact recentSearches array in sync for Dashboard/All Screenshots chips
    workspace.recentSearches = workspace.searchHistoryByUser[key].slice(0, 6).map((item) => item.query);
  };

  const removePrivateSearchHistoryItem = (workspace, userEmail, id) => {
    const key = getHistoryBucketKey(userEmail);
    if (!workspace?.searchHistoryByUser?.[key]) return;
    workspace.searchHistoryByUser[key] = workspace.searchHistoryByUser[key].filter((item) => item.id !== id);
    workspace.recentSearches = workspace.searchHistoryByUser[key].slice(0, 6).map((item) => item.query);
  };

  const clearPrivateSearchHistory = (workspace, userEmail) => {
    const key = getHistoryBucketKey(userEmail);
    if (!workspace) return;
    if (!workspace.searchHistoryByUser || typeof workspace.searchHistoryByUser !== 'object') {
      workspace.searchHistoryByUser = {};
    }
    workspace.searchHistoryByUser[key] = [];
    workspace.recentSearches = [];
  };

  const highlightMatches = (text, rawQuery) => {
    const source = String(text ?? '');
    const query = String(rawQuery || '').trim();
    if (!query) return escapeHtml(source);

    const normalizedTokens = normalizeNaturalQuery(query).tokens;
    const tokens = normalizedTokens.length > 0 ? [...normalizedTokens] : [query];

    const escapedTokens = tokens.sort((a, b) => b.length - a.length).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const pattern = new RegExp(`(${escapedTokens.join('|')})`, 'gi');

    let result = '';
    let lastIdx = 0;
    for (const match of source.matchAll(pattern)) {
      const idx = match.index ?? 0;
      result += escapeHtml(source.slice(lastIdx, idx));
      result += `<mark class="search-hl">${escapeHtml(match[0])}</mark>`;
      lastIdx = idx + match[0].length;
    }
    result += escapeHtml(source.slice(lastIdx));
    return result;
  };

  const renderThumbnailVisual = (shot) => {
    if (shot.dataUrl) {
      return `<img class="shot-media-img" src="${escapeHtml(shot.dataUrl)}" alt="${escapeHtml(shot.title)}" loading="lazy" />`;
    }

    const meta = shot.previewMeta || {};
    if (shot.previewKind === 'receipt') {
      return `
        <div class="shot-sample-canvas" style="background:var(--bg-canvas-elevated);">
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;color:var(--ink-muted);">
            <span>${escapeHtml(meta.badge || 'Receipt')}</span>
            <span style="padding:2px 6px;border-radius:4px;background:var(--cat-finance-soft);color:var(--cat-finance);font-weight:600;">PDF/PNG</span>
          </div>
          <div style="font-family:var(--font-display);font-size:22px;font-weight:700;color:var(--ink-primary);">${escapeHtml(meta.amount || '₹1,499')}</div>
          <div style="font-size:11.5px;color:var(--ink-secondary);">${escapeHtml(meta.sub || shot.title)}</div>
        </div>
      `;
    }

    if (shot.previewKind === 'boarding') {
      return `
        <div class="shot-sample-canvas" style="background:var(--accent-slate-soft);">
          <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--ink-secondary);">
            <span>${escapeHtml(meta.route || 'SFO → ZRH')}</span>
            <span style="padding:2px 6px;border-radius:4px;background:var(--cat-travel-soft);color:var(--cat-travel);font-weight:600;">${escapeHtml(meta.badge || 'Gate B14')}</span>
          </div>
          <div style="font-family:var(--font-display);font-size:20px;font-weight:700;color:var(--ink-primary);">${escapeHtml(meta.code || 'OS-412')}</div>
          <div style="height:14px;border-radius:2px;opacity:0.58;background:repeating-linear-gradient(90deg,var(--ink-primary) 0 2px,transparent 2px 4px,var(--ink-primary) 4px 5px,transparent 5px 8px);"></div>
        </div>
      `;
    }

    if (shot.previewKind === 'code') {
      return `
        <div class="shot-sample-canvas" style="background:var(--bg-canvas-elevated);color:var(--ink-primary);">
          <div style="font-family:var(--font-mono);font-size:10.5px;color:var(--ink-muted);">${escapeHtml(meta.file || 'Saved Info')}</div>
          <div style="font-size:12px;line-height:1.45;">
            <div>${escapeHtml(meta.line1 || 'Home Wi-Fi Setup')}</div>
            <div style="color:var(--accent-primary);font-weight:600;">${escapeHtml(meta.line2 || 'Network: LivingRoom_5G')}</div>
          </div>
        </div>
      `;
    }

    if (shot.previewKind === 'palette') {
      return `
        <div class="shot-sample-canvas" style="background:var(--bg-inset);">
          <div style="font-size:11px;color:var(--ink-muted);">${escapeHtml(meta.badge || 'Reference')}</div>
          <div style="display:flex;gap:6px;">
            <span style="flex:1;height:36px;border-radius:6px;background:#184e45;"></span>
            <span style="flex:1;height:36px;border-radius:6px;background:#2d5b7a;"></span>
            <span style="flex:1;height:36px;border-radius:6px;background:#c2593f;"></span>
            <span style="flex:1;height:36px;border-radius:6px;background:#b46914;"></span>
          </div>
          <div style="font-family:var(--font-mono);font-size:10.5px;color:var(--ink-secondary);">${escapeHtml(meta.sub || '')}</div>
        </div>
      `;
    }

    if (shot.previewKind === 'address') {
      return `
        <div class="shot-sample-canvas" style="background:var(--bg-canvas-elevated);">
          <div style="font-size:11px;font-weight:600;color:var(--cat-shopping);">${escapeHtml(meta.badge || 'Address')}</div>
          <div style="font-family:var(--font-display);font-size:14.5px;font-weight:700;color:var(--ink-primary);">${escapeHtml(meta.title || shot.title)}</div>
          <div style="font-size:11.5px;color:var(--ink-secondary);">${escapeHtml(meta.sub || '')}</div>
        </div>
      `;
    }

    return `
      <div class="shot-sample-canvas" style="background:var(--bg-canvas-elevated);">
        <div style="font-size:11px;color:var(--ink-muted);">${escapeHtml(meta.header || 'Saved Note')}</div>
        <div style="padding:7px 9px;border-left:2.5px solid var(--accent-primary);background:var(--accent-primary-soft);font-size:11.5px;color:var(--ink-primary);line-height:1.35;">
          ${escapeHtml(meta.highlight || shot.title)}
        </div>
        <div style="font-size:11px;color:var(--ink-muted);">${escapeHtml(meta.sub || '')}</div>
      </div>
    `;
  };

  const filterAndSortScreenshots = (screenshots, filters, reminders = [], dateCandidates = []) => {
    const query = String(filters.query || '').trim();
    let items = query ? searchNaturalLanguage(screenshots, query).results : [...screenshots];

    if (filters.category && filters.category !== 'all') {
      items = items.filter((s) => s.category === filters.category);
    }

    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const todayMs = new Date(`${todayIso}T00:00:00`).getTime();

    if (filters.dateRange && filters.dateRange !== 'all') {
      items = items.filter((s) => {
        const d = s.uploadDate || '';
        if (!d) return false;
        if (filters.dateRange === 'today') return d === todayIso;
        if (filters.dateRange === 'week') {
          const ms = new Date(`${d}T00:00:00`).getTime();
          const diffDays = (todayMs - ms) / 86400000;
          return diffDays >= 0 && diffDays <= 7;
        }
        if (filters.dateRange === 'month') return d.slice(0, 7) === todayIso.slice(0, 7);
        if (filters.dateRange === 'last-month') {
          const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
          const prevMonthPrefix = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`;
          return d.startsWith(prevMonthPrefix);
        }
        if (filters.dateRange === 'custom') {
          if (filters.dateFrom && d < filters.dateFrom) return false;
          if (filters.dateTo && d > filters.dateTo) return false;
          return true;
        }
        return true;
      });
    }

    if (filters.fileType && filters.fileType !== 'all') {
      items = items.filter((s) => getShotFileType(s) === filters.fileType);
    }

    if (filters.favoritesOnly) items = items.filter((s) => s.favorite);
    if (filters.recentlyUploadedOnly) {
      items = items.filter((s) => {
        const ms = new Date(`${s.uploadDate}T00:00:00`).getTime();
        const diffDays = (todayMs - ms) / 86400000;
        return diffDays >= 0 && diffDays <= 7;
      });
    }
    if (filters.hasTextOnly) {
      items = items.filter((s) => Boolean(s.extractedText) && !s.extractedText.startsWith('Image saved in local browser preview.'));
    }
    if (filters.hasRemindersOnly) {
      const reminderShotIds = new Set([...reminders.map((r) => r.shotId), ...dateCandidates.map((c) => c.shotId)]);
      items = items.filter((s) => Boolean(s.detectedDate) || reminderShotIds.has(s.id));
    }

    const sortBy = filters.sortBy || 'newest';
    if (sortBy === 'newest') items.sort((a, b) => b.uploadDate.localeCompare(a.uploadDate));
    else if (sortBy === 'oldest') items.sort((a, b) => a.uploadDate.localeCompare(b.uploadDate));
    else if (sortBy === 'name-asc') items.sort((a, b) => a.title.localeCompare(b.title));
    else if (sortBy === 'name-desc') items.sort((a, b) => b.title.localeCompare(a.title));
    else if (sortBy === 'relevant') {
      // Ordering already ranked by runHybridSearch when filters.query is non-empty
    }

    return items;
  };

  const getAutoCollections = (screenshots) => [
    { id: 'auto-recent', name: 'Recently Added', description: 'Newest captures from the last 14 days', items: [...screenshots].sort((a, b) => b.uploadDate.localeCompare(a.uploadDate)).slice(0, 4) },
    { id: 'auto-viewed', name: 'Most Viewed', description: 'Frequently opened reference screenshots', items: [...screenshots].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 4) },
    { id: 'auto-important', name: 'Important Information', description: 'Receipts, passes, addresses, and flagged notes', items: screenshots.filter((s) => s.important) },
    { id: 'auto-dates', name: 'Screenshots with Dates', description: 'Images containing detected calendar dates', items: screenshots.filter((s) => Boolean(s.detectedDate)) },
    { id: 'auto-unorganized', name: 'Unorganized Screenshots', description: 'Uncategorized captures needing quick review', items: screenshots.filter((s) => s.category === 'uncategorized') }
  ];

  const findDuplicates = (screenshots) => {
    const groups = new Map();
    screenshots.forEach((shot) => {
      const key = shot.duplicateGroup || `${shot.title.replace(/\s*\(Copy\)$/i, '').toLowerCase()}::${shot.dimensions}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(shot);
    });
    const duplicateIds = new Set();
    for (const items of groups.values()) {
      if (items.length > 1) items.forEach((item) => duplicateIds.add(item.id));
    }
    return screenshots.filter((s) => duplicateIds.has(s.id));
  };

  const getOcrCapabilities = () => {
    const cfg = window.SCREENSHOTIQ_OCR_CONFIG || {};
    const endpoint = typeof cfg.endpoint === 'string' ? cfg.endpoint.trim() : '';
    return {
      ocrConnected: Boolean(endpoint),
      endpoint: endpoint || null
    };
  };

  const reprocessShotOcr = async (shot) => {
    const { ocrConnected, endpoint } = getOcrCapabilities();
    if (ocrConnected && endpoint) {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: shot?.id,
          title: shot?.title,
          fileName: shot?.fileName,
          dataUrl: shot?.dataUrl || null
        })
      });
      if (!response.ok) {
        throw new Error(`OCR service responded with status ${response.status}.`);
      }
      const payload = await response.json();
      const extracted = String(payload?.text || '').trim();
      return {
        status: extracted ? 'completed' : 'no_text',
        text: extracted
      };
    }

    if (shot?.isSample) {
      const baseline = SAMPLE_SCREENSHOTS.find((s) => s.id === shot.id)?.extractedText || shot.ocrText || '';
      return {
        status: baseline.trim() ? 'completed' : 'no_text',
        text: baseline.trim(),
        isSampleArchive: true
      };
    }

    return {
      status: shot?.ocrText?.trim() ? 'completed' : 'waiting',
      text: shot?.ocrText?.trim() || '',
      backendMissing: true
    };
  };

  const MONTH_MAP = {
    jan: '01', january: '01',
    feb: '02', february: '02',
    mar: '03', march: '03',
    apr: '04', april: '04',
    may: '05',
    jun: '06', june: '06',
    jul: '07', july: '07',
    aug: '08', august: '08',
    sep: '09', sept: '09', september: '09',
    oct: '10', october: '10',
    nov: '11', november: '11',
    dec: '12', december: '12'
  };

  const toIsoDateGuess = (rawDate) => {
    const str = String(rawDate || '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
    const named = str.match(/^(jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december)\s+(\d{1,2}),?\s+(\d{4})$/i);
    if (named) {
      const mm = MONTH_MAP[named[1].toLowerCase()];
      const dd = named[2].padStart(2, '0');
      return `${named[3]}-${mm}-${dd}`;
    }
    return '';
  };

  const extractImportantInfo = (rawText, shot = null) => {
    const text = String(rawText || '').trim();
    const detected = [];
    const seen = new Set();

    const pushItem = (kind, label, value, opts = {}) => {
      const cleanVal = String(value || '').trim();
      if (!cleanVal) return;
      const dedupeKey = `${kind}::${cleanVal.toLowerCase()}`;
      if (seen.has(dedupeKey)) return;
      seen.add(dedupeKey);
      detected.push({
        id: `det-${kind}-${detected.length + 1}`,
        kind,
        label,
        value: cleanVal,
        isoDate: opts.isoDate || '',
        remindable: Boolean(opts.remindable),
        importantHint: opts.importantHint || ''
      });
    };

    if (!text) {
      return detected;
    }

    // 1. Dates (ISO & Month-Day-Year, plus fallback verified shot.detectedDate only if reflected or explicitly flagged)
    const isoDates = text.match(/\b\d{4}-\d{2}-\d{2}\b/g) || [];
    isoDates.forEach((d) => pushItem('date', 'Date', d, { isoDate: d, remindable: true, importantHint: 'Review whether this date marks a deadline or appointment.' }));

    const namedDates = text.match(/\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:,?\s+\d{4})\b/gi) || [];
    namedDates.forEach((d) => {
      const iso = toIsoDateGuess(d) || (shot?.detectedDate || '');
      const hasDeadlineCue = /due|return|closes|check|departure|deadline|exam|expires|valid/i.test(text);
      pushItem('date', 'Date', d, {
        isoDate: iso,
        remindable: true,
        importantHint: hasDeadlineCue ? 'Detected alongside a schedule or deadline cue.' : 'Confirm if this date requires a reminder.'
      });
    });

    // 2. Time references
    const timeRanges = text.match(/\b\d{1,2}:\d{2}\s*(?:AM|PM)(?:\s*[–-]\s*\d{1,2}:\d{2}\s*(?:AM|PM))?\b/gi) || [];
    timeRanges.forEach((tm) => pushItem('time', 'Time', tm, { isoDate: shot?.detectedDate || '', remindable: true, importantHint: 'Verify time zone or schedule relevance before setting an alert.' }));

    // 3. Amounts / Prices
    const amounts = text.match(/(?:₹|Rs\.?\s?|INR\s?|\$)\s?\d[\d,]*(?:\.\d{1,2})?/gi) || [];
    amounts.forEach((amt) => pushItem('price', 'Amount / Price', amt.replace(/\s+/g, ' ').trim(), { importantHint: 'Informational financial amount; review before filing.' }));

    // 4. Order IDs & Transaction References
    const orderMatches = text.match(/(?:Order|Receipt|Invoice|Flight|Serial|Pin|PIN)\s+#?[A-Z0-9-]+|#[A-Z]{2,5}-\d{3,6}/gi) || [];
    orderMatches.forEach((ref) => {
      const isTx = /inv|tx|receipt|card ending/i.test(ref);
      pushItem(isTx ? 'transaction' : 'order', isTx ? 'Transaction Reference' : 'Order / Reference ID', ref.trim());
    });

    const cardEnding = text.match(/Card ending\s+\d{4}/gi) || [];
    cardEnding.forEach((c) => pushItem('transaction', 'Payment Method Ref', c.trim()));

    // 5. Phone Numbers
    const phones = text.match(/(?:\+?\d{1,3}[\s-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/g) || [];
    phones.forEach((ph) => pushItem('phone', 'Phone Number', ph.trim()));

    // 6. Addresses & Locations
    const addrMatches = text.match(/\b\d{2,5}\s+[A-Za-z0-9\s.'-]+(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Garage|Lane|Ln)(?:,\s*(?:Suite|Ste|Apt|Unit)?\s*[A-Za-z0-9-]+)?(?:,\s*[A-Za-z\s]+,\s*[A-Z]{2}\s*\d{5})?/gi) || [];
    addrMatches.forEach((addr) => pushItem('address', 'Address / Location', addr.trim()));

    const gateMatches = text.match(/\b(?:Gate\s+[A-Z0-9]+|Guest\s+Lot\s+[A-Z0-9]+)\b/gi) || [];
    gateMatches.forEach((g) => pushItem('address', 'Location / Gate', g.trim()));

    // 7. Product / Plan Names
    const productRegex = /\b(?:CloudHost\s+Pro\s+Plan|Desk\s+Lamp\s*&\s*Monitor\s+Stand|Office\s+Visitor\s+Parking\s+Pass|Home\s+Wi-Fi\s+Setup\s+Card)\b/gi;
    const products = text.match(productRegex) || [];
    products.forEach((p) => pushItem('product', 'Product / Item', p.trim()));

    return detected;
  };

  const RELATED_STOPWORDS = new Set([
    'with', 'from', 'that', 'this', 'your', 'saved', 'notes', 'screenshot', 'capture',
    'text', 'local', 'browser', 'preview', 'image', 'sample', 'plan', 'period'
  ]);

  const extractMeaningfulWords = (shot) => {
    const blob = `${shot?.title || ''} ${shot?.ocrText || ''} ${shot?.userEditedText || ''}`.toLowerCase();
    return new Set(
      blob
        .replace(/[^a-z0-9#₹-]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 4 && !RELATED_STOPWORDS.has(w))
    );
  };

  const findRelatedScreenshots = (screenshots, targetShot, limit = 4) => {
    if (!Array.isArray(screenshots) || !targetShot) return [];
    const targetTags = new Set((targetShot.tags || []).map((t) => String(t).toLowerCase()));
    const targetCols = new Set(targetShot.collections || []);
    const targetWords = extractMeaningfulWords(targetShot);

    return screenshots
      .filter((s) => s.id !== targetShot.id)
      .map((candidate) => {
        ensureShotMetadata(candidate);
        let score = 0;
        const reasons = [];

        if (candidate.category && candidate.category !== 'uncategorized' && candidate.category === targetShot.category) {
          score += 3;
          reasons.push(`Same category (${getCategoryObj(candidate.category).displayName})`);
        }

        const candTags = (candidate.tags || []).map((t) => String(t).toLowerCase());
        const sharedTags = candTags.filter((t) => targetTags.has(t));
        if (sharedTags.length > 0) {
          score += sharedTags.length * 4;
          reasons.push(`Shared tag: #${sharedTags[0]}`);
        }

        const sharedCols = (candidate.collections || []).filter((c) => targetCols.has(c));
        if (sharedCols.length > 0) {
          score += sharedCols.length * 3;
          reasons.push('Same collection');
        }

        if (targetShot.duplicateGroup && candidate.duplicateGroup === targetShot.duplicateGroup) {
          score += 4;
          reasons.push('Similar capture candidate');
        }

        const candWords = extractMeaningfulWords(candidate);
        const sharedKeywords = Array.from(targetWords).filter((w) => candWords.has(w));
        if (sharedKeywords.length >= 2) {
          score += Math.min(6, sharedKeywords.length * 2);
          reasons.push(`Matching topic: "${sharedKeywords.slice(0, 2).join('", "')}"`);
        }

        return { shot: candidate, score, reasons };
      })
      .filter((entry) => entry.score >= 3)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  };

  const getUploadConstraints = () => {
    const cfg = window.SCREENSHOTIQ_UPLOAD_CONFIG || {};
    const endpoint = typeof cfg.endpoint === 'string' ? cfg.endpoint.trim() : '';
    const allowedTypes =
      Array.isArray(cfg.allowedTypes) && cfg.allowedTypes.length > 0
        ? cfg.allowedTypes
        : ['image/png', 'image/jpeg', 'image/webp'];
    const allowedExtensions =
      Array.isArray(cfg.allowedExtensions) && cfg.allowedExtensions.length > 0
        ? cfg.allowedExtensions.map((ext) => String(ext).toLowerCase().replace(/^\./, ''))
        : ['png', 'jpg', 'jpeg', 'webp'];
    const maxFileSizeBytes =
      Number(cfg.maxFileSizeBytes) > 0
        ? Number(cfg.maxFileSizeBytes)
        : endpoint
          ? 10 * 1024 * 1024
          : 4 * 1024 * 1024;
    const maxFilesPerBatch = Number(cfg.maxFilesPerBatch) > 0 ? Number(cfg.maxFilesPerBatch) : 20;
    return {
      uploadConnected: Boolean(endpoint),
      endpoint: endpoint || null,
      allowedTypes,
      allowedExtensions,
      maxFileSizeBytes,
      maxFilesPerBatch
    };
  };

  const validateUploadFile = (file, existingQueue = []) => {
    const constraints = getUploadConstraints();
    if (!file) return { valid: false, reason: 'Invalid file entry.' };
    const name = file.name || 'unnamed-file';
    const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
    const typeLower = String(file.type || '').toLowerCase();

    const typeOk = typeLower
      ? constraints.allowedTypes.includes(typeLower)
      : constraints.allowedExtensions.includes(ext);
    const extOk = !ext || constraints.allowedExtensions.includes(ext);

    if (!typeOk || !extOk) {
      return {
        valid: false,
        reason: `Unsupported file type for "${name}". Allowed formats: JPG, JPEG, PNG, and WEBP.`
      };
    }

    if (!Number.isFinite(file.size) || file.size <= 0) {
      return {
        valid: false,
        reason: `"${name}" is empty (0 bytes).`
      };
    }

    if (file.size > constraints.maxFileSizeBytes) {
      return {
        valid: false,
        reason: `"${name}" (${formatFileSize(file.size)}) exceeds the ${formatFileSize(constraints.maxFileSizeBytes)} per-file limit.`
      };
    }

    const isDup = existingQueue.some(
      (entry) =>
        entry?.file &&
        entry.file.name === file.name &&
        entry.file.size === file.size &&
        entry.file.lastModified === file.lastModified
    );
    if (isDup) {
      return {
        valid: false,
        reason: `"${name}" is already selected in the upload list.`
      };
    }

    return { valid: true };
  };

  const readImageFileAsRecord = (file, defaultCategory, options = {}) =>
    new Promise((resolve, reject) => {
      const check = validateUploadFile(file);
      if (!check.valid) {
        reject(new Error(check.reason));
        return;
      }

      let aborted = false;
      const reader = new FileReader();
      if (typeof options.registerCancel === 'function') {
        options.registerCancel(() => {
          aborted = true;
          try {
            reader.abort();
          } catch {
            // Ignore
          }
        });
      }

      reader.onabort = () => {
        const err = new Error('Upload cancelled.');
        err.name = 'AbortError';
        reject(err);
      };
      reader.onerror = () => reject(new Error(`Could not read "${file.name}".`));
      reader.onprogress = (evt) => {
        if (aborted || typeof options.onProgress !== 'function') return;
        if (evt.lengthComputable && evt.total > 0) {
          options.onProgress(Math.min(85, Math.round((evt.loaded / evt.total) * 85)));
        }
      };
      reader.onload = () => {
        if (aborted) return;
        const dataUrl = String(reader.result || '');
        const img = new Image();
        img.onload = () => {
          if (aborted) return;
          const cleanName = file.name.replace(/\.[^/.]+$/, '');
          const ext = file.name.split('.').pop()?.toUpperCase() || 'IMG';
          const now = new Date();
          const todayIso = now.toISOString().slice(0, 10);
          const sizeLabel = formatFileSize(file.size);
          const customTags = Array.isArray(options.tags) && options.tags.length > 0 ? options.tags : ['uploaded'];

          resolve(ensureShotMetadata({
            id: `shot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: cleanName || 'Uploaded Screenshot',
            fileName: file.name,
            fileSizeBytes: file.size,
            fileSizeLabel: sizeLabel,
            description: String(options.description || '').trim(),
            category: defaultCategory || 'uncategorized',
            uploadDate: todayIso,
            uploadedAt: now.toISOString(),
            updatedAt: todayIso,
            views: 1,
            favorite: false,
            important: false,
            detectedDate: null,
            tags: Array.from(new Set(customTags.map((tg) => String(tg).trim().toLowerCase()).filter(Boolean))),
            collections: Array.isArray(options.collections) ? options.collections.filter(Boolean) : [],
            duplicateGroup: null,
            isSample: false,
            dataUrl,
            aspectLabel: `${ext} · ${sizeLabel}`,
            dimensions: `${img.naturalWidth} × ${img.naturalHeight}`,
            ocrStatus: 'waiting',
            ocrText: '',
            userEditedText: '',
            extractedText: ''
          }));
        };
        img.onerror = () => reject(new Error(`"${file.name}" is not a valid image or could not be decoded.`));
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });

  const uploadScreenshotFile = async ({ file, category, collections = [], tags = [], description = '', onProgress, registerCancel }) => {
    const constraints = getUploadConstraints();
    const validation = validateUploadFile(file);
    if (!validation.valid) {
      throw new Error(validation.reason);
    }

    if (constraints.uploadConnected && constraints.endpoint) {
      // Backend HTTP upload mode: waits strictly for confirmed 2xx JSON response
      const localBaseRecord = await readImageFileAsRecord(file, category, { collections, tags, description });
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const formData = new FormData();
        formData.append('file', file);
        formData.append('title', localBaseRecord.title);
        formData.append('category', localBaseRecord.category);
        formData.append('collections', JSON.stringify(localBaseRecord.collections));
        formData.append('tags', JSON.stringify(localBaseRecord.tags));
        formData.append('description', localBaseRecord.description);

        if (typeof registerCancel === 'function') {
          registerCancel(() => xhr.abort());
        }

        xhr.open('POST', constraints.endpoint, true);
        xhr.timeout = 45000;

        xhr.upload.onprogress = (evt) => {
          if (typeof onProgress === 'function' && evt.lengthComputable && evt.total > 0) {
            onProgress(Math.min(96, Math.round((evt.loaded / evt.total) * 96)));
          }
        };

        xhr.onabort = () => {
          const err = new Error('Upload cancelled by user.');
          err.name = 'AbortError';
          reject(err);
        };
        xhr.onerror = () => reject(new Error(`Network error uploading "${file.name}". Please retry.`));
        xhr.ontimeout = () => reject(new Error(`Upload timed out for "${file.name}".`));
        xhr.onload = () => {
          if (xhr.status < 200 || xhr.status >= 300) {
            reject(new Error(`Upload server returned HTTP ${xhr.status} for "${file.name}".`));
            return;
          }
          let payload = {};
          try {
            payload = xhr.responseText ? JSON.parse(xhr.responseText) : {};
          } catch {
            reject(new Error(`Invalid server response confirming "${file.name}".`));
            return;
          }
          if (payload.id) localBaseRecord.id = String(payload.id);
          if (payload.ocrStatus && OCR_STATES.has(payload.ocrStatus)) localBaseRecord.ocrStatus = payload.ocrStatus;
          if (typeof payload.ocrText === 'string') localBaseRecord.ocrText = payload.ocrText;
          ensureShotMetadata(localBaseRecord);
          if (typeof onProgress === 'function') onProgress(100);
          resolve({ record: localBaseRecord, backendConfirmed: true });
        };
        xhr.send(formData);
      });
    }

    // Local workspace persistence mode (when no remote upload API endpoint is connected)
    const record = await readImageFileAsRecord(file, category, {
      collections,
      tags,
      description,
      onProgress,
      registerCancel
    });
    return { record, backendConfirmed: false };
  };

  const getRealUploadHistory = (workspace) => {
    const active = Array.isArray(workspace?.screenshots) ? workspace.screenshots : [];
    return active
      .filter((s) => s && !s.isSample)
      .map(ensureShotMetadata)
      .sort((a, b) => String(b.uploadedAt || b.uploadDate).localeCompare(String(a.uploadedAt || a.uploadDate)));
  };

  window.ScreenshotIQService = {
    CATEGORIES,
    escapeHtml,
    getCategoryObj,
    getShotFileType,
    getSearchCapabilities,
    getOcrCapabilities,
    getUploadConstraints,
    validateUploadFile,
    reprocessShotOcr,
    ensureShotMetadata,
    extractImportantInfo,
    findRelatedScreenshots,
    formatFileSize,
    normalizeNaturalQuery,
    runHybridSearch,
    highlightMatches,
    renderThumbnailVisual,
    getSessionUser,
    clearSession,
    loadWorkspaceState,
    saveWorkspaceState,
    saveWorkspaceStateStrict,
    createDefaultWorkspace,
    searchNaturalLanguage,
    getPrivateSearchHistory,
    recordPrivateSearchHistory,
    removePrivateSearchHistoryItem,
    clearPrivateSearchHistory,
    filterAndSortScreenshots,
    getAutoCollections,
    findDuplicates,
    readImageFileAsRecord,
    uploadScreenshotFile,
    getRealUploadHistory
  };
})();
