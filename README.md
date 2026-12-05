# ScreenshotIQ — Intelligent Screenshot Management & Retrieval System

ScreenshotIQ is an intelligent web-based application that helps users organize, categorize, inspect, and quickly retrieve important information from their screenshots across desktop and mobile devices.

Repository link: [Intelligent-Screenshot-Management-and-Retrieval-System](https://github.com/praveen-s-codes/Intelligent-Screenshot-Management-and-Retrieval-System)

---

## Key Features

### Public & Account Experience
- **Landing & Product Pages** (`index.html`, `features.html`, `how-it-works.html`, `about.html`): Responsive editorial overview, interactive workspace category filter preview, bilingual support (**English** and **Tamil**), and light/dark theme adaptation.
- **Authentication Flows** (`login.html`, `signup.html`, `forgot-password.html`): Client-side email and password validation, password visibility toggle, "Remember me" support, and session state stored in `localStorage`.

### Workspace Application
- **Dashboard** (`dashboard.html`): Overview stats, natural-language quick search, smart categories, recent captures, quick actions, and dedicated sidebar views for **All Screenshots**, **Smart Collections**, **Categories**, **Favorites**, **Activity**, **Reminders**, **Trash**, and **Settings**.
- **All Screenshots Library** (`all-screenshots.html`): Grid and list layouts, category/date/file-type/attribute filters, sorting, multi-select bulk actions, quick preview drawer, and URL query deep-linking (`?q=` and `?category=`).
- **Smart Search** (`smart-search.html`): Natural-language query matching across titles, tags, notes, and OCR text with highlighted snippets, user-scoped search history, and deep links to collections and full search results.
- **Screenshot Details & OCR Viewer** (`screenshot-details.html`): Aspect-ratio-preserving zoom viewer (`Zoom In`, `Zoom Out`, `Fit`, `Full Screen`), previous/next capture navigation, editable metadata and tags, separate read-only OCR text vs. user-edited notes, detected dates/IDs/amounts, and reminder creation.
- **Upload Management** (`upload.html`): Multi-file drag-and-drop and file picker supporting `JPG`, `JPEG`, `PNG`, and `WEBP` (4.00 MB per-file limit), validation feedback, pre-upload category/collection/tag organization, upload progress, honest processing status, retry on failure, and upload history.
- **Consistent Design & Motion System**: Glassmorphism surfaces, responsive `360px`–`1440px+` scaling, keyboard accessibility, and `prefers-reduced-motion` compliance.

---

## Project Architecture

The codebase separates static frontend assets from the Node.js HTTP server:

```text
ScrrenshotIQ/
├── backend/
│   └── server.mjs                # Zero-dependency Node.js HTTP server + /api/health
├── frontend/
│   ├── index.html                # Landing page
│   ├── features.html             # Feature showcase
│   ├── how-it-works.html         # Workflow overview
│   ├── about.html                # Product background & contact form
│   ├── login.html                # Sign-in page
│   ├── signup.html               # Account registration page
│   ├── forgot-password.html      # Password reset request page
│   ├── dashboard.html            # Main workspace shell & views
│   ├── all-screenshots.html      # Filterable gallery & bulk actions
│   ├── smart-search.html         # Natural-language search & history
│   ├── screenshot-details.html   # Full screenshot preview & OCR details
│   ├── upload.html               # Multi-file upload & queue manager
│   ├── favicon.svg
│   ├── robots.txt
│   ├── sitemap.xml
│   ├── styles/
│   │   ├── tokens.css            # Light/dark theme & spacing tokens
│   │   ├── base.css              # Shared typography, glassmorphism, animations
│   │   ├── landing.css
│   │   ├── login.css
│   │   ├── dashboard.css
│   │   ├── all-screenshots.css
│   │   ├── smart-search.css
│   │   ├── screenshot-details.css
│   │   └── upload.css
│   └── scripts/
│       ├── preferences.js        # Early theme (light/dark) & language (en/ta) loader
│       ├── i18n.js               # English & Tamil translations
│       ├── components.js         # Shared public & workspace navigation chrome
│       ├── shared.js             # Modals, toasts, page transitions, scroll progress
│       ├── landing.js            # Landing preview filtering & contact form validation
│       ├── login.js              # Auth validation & local session helpers
│       ├── dashboard-service.js  # Local workspace store, search, upload & OCR hooks
│       ├── dashboard-chrome.js   # Sidebar, topbar, quick upload & theme/lang bindings
│       ├── dashboard.js          # Dashboard views, collections CRUD, reminders, trash
│       ├── all-screenshots.js    # Gallery filters, selection, detail drawer
│       ├── smart-search.js       # Hybrid/local search UI & result drawer
│       ├── screenshot-details.js # Viewer controls, metadata & OCR editor
│       └── upload.js             # Drag-and-drop queue, validation, retry & history
└── package.json
```

---

## Getting Started

### Prerequisites
- **Node.js** (ES Modules enabled via `"type": "module"` in `package.json`; verified on Node `v26.x`).
- No external npm dependencies are required to run the application.

### Run Locally

```bash
npm start
```

Or run the backend server directly:

```bash
node backend/server.mjs
```

By default, the server listens on port `4173` (override with the `PORT` environment variable) and serves `frontend/` with extensionless route resolution (e.g., `/dashboard` -> `/dashboard.html`):

- **App URL:** `http://localhost:4173`
- **Health Endpoint:** `http://localhost:4173/api/health`

---

## Current Storage & Backend Integration Status

Out of the box, the app runs as a **client-side local workspace** with explicit backend integration hooks:

| Capability | Current Default Behavior | Optional Backend Hook |
| :--- | :--- | :--- |
| **Workspace Storage** | Browser `localStorage` (`screenshotiq_workspace_v1`) | Server REST/DB endpoints |
| **Authentication** | Client validation + `localStorage` (`screenshotiq_session`) | Server auth endpoints |
| **File Uploads** | Client-side validation & `FileReader` data URL preview | `window.SCREENSHOTIQ_UPLOAD_CONFIG.endpoint` |
| **OCR Processing** | Pre-seeded sample captures + `Waiting for OCR processing` state for new uploads | `window.SCREENSHOTIQ_OCR_CONFIG.endpoint` |
| **Smart Search** | Local keyword & metadata fallback (`keyword-fallback`) | `window.SCREENSHOTIQ_SEARCH_CONFIG.semanticEndpoint` |

Verify live integration status anytime at `GET /api/health`:

```json
{
  "status": "ok",
  "server": "online",
  "frontendDir": "frontend",
  "backendDir": "backend",
  "storageMode": "client-localStorage-only",
  "integrations": {
    "databaseConnected": false,
    "authBackendConnected": false,
    "ocrBackendConnected": false,
    "uploadEndpointConfigured": false
  }
}
```
