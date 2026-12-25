# ClipForge AI ⚡

> **Autonomous AI Video Production and Distribution Platform for Content Creators**

Transform long-form podcasts, webinars, and YouTube videos into platform-ready, high-retention short-form videos (9:16) with automated subtitle animations, viral hook optimization, and synchronized distribution across YouTube Shorts, Instagram Reels, and TikTok.

---

> **Status:** ClipForge is being prepared for a zero-cost invite-only beta. See [docs/DEPLOYMENT_ZERO_COST.md](docs/DEPLOYMENT_ZERO_COST.md) for the Cloudflare Pages + Firebase Spark + Oracle Always Free deployment shape and the guardrails required before wide public uploads.

## 🚀 Key Platform Capabilities

- **Multimodal Video Understanding**: Leverages Google Gemini to index speech, narrative pacing, and emotional peaks to automatically extract 3–7 high-retention clips (scored 0–100 on viral probability).
- **Intelligent 9:16 Reframing**: Converts 16:9 widescreen footage into vertical formats with active speaker centering.
- **Dynamic Animated Subtitles**: Generates Hormozi-style pop highlights, Karaoke word animations, and Cyberpunk subtitle effects.
- **Creator Brand Memory**: Persistently memorizes your brand colors, custom typography, watermarks, outros, and custom technical vocabulary dictionaries.
- **Autonomous Multi-Platform Distribution**: Scheduled publishing directly to YouTube Shorts, TikTok, and Instagram Reels with platform-tailored titles and hashtags.
- **Performance & Retention Analytics**: Analyzes second-by-second watch-time retention curves compared to industry benchmarks.

---

## 🛠️ Technology Stack

### Frontend
- **Framework**: React 19 + TypeScript
- **Bundler & Server**: Vite
- **Styling**: Tailwind CSS (Custom Dark Charcoal + Electric Blue & Violet Palette)
- **Component Primitives**: shadcn/ui design conventions + Framer Motion
- **Icons**: Lucide React

### Backend
- **Framework**: Python 3.12 + FastAPI
- **Authentication**: Firebase Authentication
- **Database**: Google Cloud Firestore
- **Storage**: Object storage for the public beta (local media volume only for early testing)
- **AI Engine**: Google Gemini API (`google-genai` SDK)
- **Video Engine**: FFmpeg with ASS subtitle burning & EBU R128 audio leveling
- **Infrastructure**: Cloudflare Pages + Firebase Spark + Oracle Always Free VM for the ₹0 beta

---

## 📂 Project Structure

```
ClipForge-AI/
├── frontend/             # React + TypeScript + Vite Client Application
│   ├── src/
│   │   ├── components/   # Reusable UI & Layout Components (Sidebar, Navbar, Modal, etc.)
│   │   ├── context/      # AuthContext and ProjectContext State Providers
│   │   ├── pages/        # All 12 Full Application Pages
│   │   ├── services/     # API Client & Mock Data Layer
│   │   ├── types/        # TypeScript Interfaces & Data Models
│   │   └── utils/        # Formatters & Helpers
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
├── backend/              # FastAPI Python Backend Application
│   ├── app/
│   │   ├── api/v1/       # REST API Endpoints (videos, clips, brand, etc.)
│   │   ├── core/         # Settings, Security, and Error Handling
│   │   ├── schemas/      # Pydantic Request & Response Models
│   │   └── services/     # Gemini, FFmpeg, and Storage Handlers
│   ├── requirements.txt  # Python Dependencies
│   └── Dockerfile        # Production container definition
├── docs/                 # Architecture & Blueprint Documentation
└── README.md
```

---

## 💻 Quick Start & Running the Project

### 1. Frontend Setup & Launch
```bash
cd frontend
npm install
npm run dev
```
The frontend will start at **http://localhost:5173**.

To build for production:
```bash
npm run build
npm run preview
```

### 2. Backend Setup
```bash
cd backend
# Create virtual environment (Python 3.12 64-bit recommended):
py -3.12 -m venv .venv

# On Windows:
.\.venv\Scripts\Activate.ps1
# (Or run python directly: .\.venv\Scripts\python.exe)

# On Linux/macOS:
source .venv/bin/activate

pip install -r requirements.txt
# FFmpeg must also be installed on the machine/container, or set FFMPEG_PATH in backend/.env
python -m uvicorn app.main:app --reload --port 8000
```
Backend Swagger interactive documentation is available at **http://localhost:8000/docs**.

---

## 🗺️ Application Pages Overview

| # | Route | Page | Purpose |
|---|---|---|---|
| 1 | `/` | **Landing Page** | Value proposition, interactive video before/after transformation showcase, pricing tiers. |
| 2 | `/login` | **Login** | Secure authentication portal. |
| 3 | `/register` | **Registration** | Creator onboarding with 30 free AI processing credits. |
| 4 | `/dashboard` | **Dashboard** | Central overview of views, active pipeline rendering tasks, and quick actions. |
| 5 | `/create` | **Create Shorts** | YouTube/TikTok/Drive URL importer + file dropzone with aspect ratio & subtitle presets. |
| 6 | `/studio` | **AI Studio** | Interactive 9:16 vertical video canvas, subtitle styling editor, hook scores, and B-roll inspector. |
| 7 | `/content` | **My Content** | Filterable, searchable library of all extracted clips and source video episodes. |
| 8 | `/calendar` | **Publishing Calendar** | Visual monthly schedule with optimal viral posting time recommendations. |
| 9 | `/accounts` | **Social Accounts** | OAuth integration manager for YouTube Shorts, TikTok, and Instagram Reels. |
| 10 | `/brand` | **Brand Kit** | Creator memory for fonts, primary/secondary colors, watermarks, and custom jargon dictionary. |
| 11 | `/analytics` | **Analytics** | Second-by-second audience retention curves, viral velocity, and platform breakdown. |
| 12 | `/settings` | **Settings** | Account details, Gemini API keys, default export resolutions (1080p/4K), and alerts. |

---

## 🛡️ Important Design & Development Standards

- **Accessible Overlays**: Uses native `<dialog>` elements with backdrop scroll isolation (`overscroll-behavior: contain`) following modern web standards.
- **Transparency**: Clearly separates demonstration simulated previews from live API connections.
- **Security**: Never exposes backend API keys in client-side bundles; keys and tokens are encrypted at rest with AES-256.
