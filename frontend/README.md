# 🖥️ CIVIC EAR — Frontend Dashboard & Voice Cockpit

Interactive, real-time civic intelligence and multilingual voice investigation client built with **React 18**, **TypeScript**, **Tailwind CSS**, and **Vite**.

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Local Development Server
```bash
npm run dev
```
The frontend starts on **`http://localhost:3000`** (or `http://localhost:3001` if port 3000 is occupied).

### 3. Production Build & Typecheck
```bash
npm run build
```

---

## 📁 Key Components

* `src/components/CivicEarDashboardView.tsx`: Main command center featuring live telemetry cards, top insights, and acoustic feed.
* `src/components/VoiceCapture.tsx`: Multilingual Voice Intelligence Cockpit with real-time waveform bars, universal language auto-detection, and manual language tuners (20+ languages).
* `src/components/CivicEarCityCanvas.tsx`: 3D Holographic City Twin with propagating wavefront beacons.
* `src/components/VoiceInvestigationDialog.tsx`: Conversational AI dialog for adaptive civic hazard clarification.
* `src/pages/Report.tsx`: Citizen report submission cockpit with acoustic lab fusion.

---

## 🌐 API Proxy Configuration

Vite automatically proxies all `/api/*` network requests to the backend server at `http://127.0.0.1:8001`:

```ts
// vite.config.ts
server: {
  proxy: {
    '/api': {
      target: 'http://127.0.0.1:8001',
      changeOrigin: true,
    },
  },
}
```
