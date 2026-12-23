# ClipForge AI — Architecture & Technical Blueprint

ClipForge AI is an autonomous AI video production and distribution platform engineered for content creators, podcast studios, and digital media teams. It ingests long-form video, analyzes narrative structure via Google Gemini multimodal models, reframes scenes dynamically to 9:16 vertical shorts, overlays animated karaoke-style subtitles, and automates scheduled distribution across YouTube Shorts, Instagram Reels, and TikTok.

---

## 1. System Architecture Overview

```
                      ┌──────────────────────────────────────┐
                      │    Client (Web Application)          │
                      │  React + TypeScript + Vite + Tailwind│
                      └──────────────────┬───────────────────┘
                                         │  HTTPS / REST / SSE
                                         ▼
                      ┌──────────────────────────────────────┐
                      │     FastAPI Backend Gateway          │
                      │  Cloud Run (Containerized Service)   │
                      └───────┬──────────────┬───────────────┘
                              │              │
             ┌────────────────┘              └────────────────┐
             ▼                                                ▼
┌─────────────────────────┐                      ┌─────────────────────────┐
│ Google Cloud Firestore  │                      │ Google Cloud Storage    │
│  - User Profiles        │                      │  - Source Video Storage │
│  - Projects & Metadata  │                      │  - Rendered 9:16 Clips  │
│  - Scheduled Queues     │                      │  - Brand Watermarks/Logs│
└─────────────────────────┘                      └────────────┬────────────┘
                                                              │
                                                              ▼
                      ┌──────────────────────────────────────┐
                      │ Cloud Tasks & Worker Pipeline        │
                      │  - Task Queue: High-Throughput Jobs  │
                      └───────┬──────────────────────┬───────┘
                              │                      │
             ┌────────────────┘                      └────────────────┐
             ▼                                                        ▼
┌───────────────────────────┐                        ┌───────────────────────────────────┐
│ Google Gemini Multimodal  │                        │ FFmpeg Render Engine              │
│  - Video Understanding    │                        │  - Dynamic 9:16 Crop (Facial Pan) │
│  - Highlight Extraction   │                        │  - Burned Animated Subtitles (ASS)│
│  - Hook Viral Scoring     │                        │  - EBU R128 Audio Normalization   │
│  - Platform Captions/Tags │                        │  - Hardware Accel (NVENC/VAAPI)   │
└───────────────────────────┘                        └─────────────────┬─────────────────┘
                                                                       │
                                                                       ▼
                                                     ┌───────────────────────────────────┐
                                                     │ Autonomous Publisher Service      │
                                                     │  - YouTube Data API v3            │
                                                     │  - TikTok Content Posting API     │
                                                     │  - Instagram Graph API (Reels)    │
                                                     └───────────────────────────────────┘
```

---

## 2. Directory Layout

```
ClipForge-AI/
├── frontend/                        # React + TypeScript + Vite Client Application
│   ├── public/
│   │   ├── favicon.svg              # Brand Icon
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/              # Button, Card, Badge, Modal, Input, Switch, Tabs, EmptyState
│   │   │   └── layout/              # AppLayout, Sidebar, Navbar
│   │   ├── context/                 # AuthContext, ProjectContext
│   │   ├── lib/                     # utils (cn helper)
│   │   ├── pages/                   # All 12 Initial App & Marketing Pages
│   │   │   ├── LandingPage.tsx      # High-converting SaaS landing page with live interactive preview
│   │   │   ├── LoginPage.tsx        # Authentication entrypoint
│   │   │   ├── RegisterPage.tsx     # Onboarding & free credits claim
│   │   │   ├── DashboardPage.tsx    # Central KPI hub & processing monitor
│   │   │   ├── CreateShortsPage.tsx # URL import, file dropzone, duration & subtitle selection
│   │   │   ├── AIStudioPage.tsx     # 9:16 video canvas, subtitle styles, viral hook inspector
│   │   │   ├── ContentLibraryPage.tsx # Searchable filterable library of clips & source videos
│   │   │   ├── CalendarPage.tsx     # Interactive publishing calendar with scheduling modal
│   │   │   ├── SocialAccountsPage.tsx # OAuth accounts (YouTube, TikTok, Instagram) & auto-publish
│   │   │   ├── BrandKitPage.tsx     # Creator brand memory, custom fonts, colors & vocabulary
│   │   │   ├── AnalyticsPage.tsx    # Retention curves, viral velocity, and platform breakdown
│   │   │   └── SettingsPage.tsx     # Gemini API key, export defaults, billing & preferences
│   │   ├── services/                # API client layer & mock fallback data
│   │   ├── types/                   # Comprehensive TypeScript domain interfaces
│   │   ├── utils/                   # Formatters for numbers, dates, durations, bytes
│   │   ├── App.tsx                  # Client router & page state switcher
│   │   ├── index.css                # Tailwind, charcoal theme, dialog scroll chaining isolation
│   │   └── main.tsx                 # App mount
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   ├── tsconfig.app.json
│   └── vite.config.ts
├── backend/                         # FastAPI Python Backend Service
│   ├── app/
│   │   ├── api/v1/
│   │   │   ├── endpoints/
│   │   │   │   ├── videos.py        # Video ingest, upload, and status polling
│   │   │   │   ├── clips.py         # Generated clips querying and transcript inspection
│   │   │   │   └── brand.py         # Creator brand kit settings and vocabulary
│   │   │   └── router.py            # API v1 route aggregator
│   │   ├── core/
│   │   │   ├── config.py            # Pydantic Settings (CORS, Gemini, Cloud Storage)
│   │   │   └── security.py          # Firebase token auth validator
│   │   ├── schemas/
│   │   │   └── common.py            # Request/Response validation schemas
│   │   ├── services/
│   │   │   ├── gemini_service.py    # Multimodal highlight scoring and title generation
│   │   │   ├── ffmpeg_service.py    # Reframing, subtitles ASS burning, audio leveling
│   │   │   └── storage_service.py   # Cloud Storage signed URLs and asset upload
│   │   └── main.py                  # FastAPI application with CORS and healthcheck
│   ├── Dockerfile                   # Cloud Run container definition with FFmpeg
│   ├── requirements.txt             # Python dependencies
│   ├── pyproject.toml
│   └── .env.example
├── docs/
│   └── ARCHITECTURE.md              # Technical specifications & roadmap
└── README.md
```

---

## 3. Phased Implementation Roadmap

- **Phase 1: Foundation & Design System (Completed)**
  - Initialize React + TypeScript + Vite frontend.
  - Setup Tailwind CSS with electric blue (`#3B82F6`) and violet (`#8B5CF6`) dark charcoal aesthetic.
  - Implement full 12 production pages with functional navigation and interactive states.
  - Structure FastAPI backend, requirements, Dockerfile, and environment templates.
- **Phase 2: Authentication & Cloud Ingestion**
  - Connect Firebase Authentication (Google SSO + Email/Password).
  - Deploy Cloud Storage buckets with pre-signed chunked upload URLs.
  - Real-time Firestore project document synchronizers.
- **Phase 3: Gemini 2.0 Multimodal Pipeline & FFmpeg Engine**
  - Implement Gemini Video Understanding for transcript timestamp scoring and viral moment extraction.
  - Build smart facial-tracking reframing scripts with FFmpeg to convert 16:9 to 9:16.
  - Generate styled ASS subtitle files (Hormozi, Karaoke, Minimal) burned into vertical outputs.
- **Phase 4: Social Media Distribution & Analytics**
  - Integrate YouTube Data API v3, TikTok Content Posting API, and Meta Graph API (Reels).
  - Cloud Scheduler + Cloud Tasks execution for cron-based automated publishing.
  - Live metric aggregation of view counts and retention curves.

---

## 4. Technical Risks & Mitigations

1. **Long Video Processing Latency & Timeouts**:
   - *Risk*: Processing 60-minute video files can exceed standard HTTP request timeouts.
   - *Mitigation*: Asynchronous architecture via Google Cloud Tasks. Ingestion returns `202 Accepted` with a `project_id`. Frontend receives progress updates via Server-Sent Events (SSE) or Firestore real-time listeners.
2. **Video Reframing Speaker Tracking**:
   - *Risk*: Fixed center crop cuts off speakers who sit off-center in landscape podcasts.
   - *Mitigation*: Two-pass detection: Gemini visual scene detection identifies speaker coordinates; FFmpeg dynamic pan filters shift the 9:16 window smoothly toward the active speaker.
3. **Social Media OAuth Quotas & Refresh**:
   - *Risk*: Platform token expirations and strict rate limits (e.g. YouTube upload quota units).
   - *Mitigation*: Encrypted refresh token vault with automated 50-minute pre-emptive refreshes and rate-limit backoff queues in Cloud Tasks.
