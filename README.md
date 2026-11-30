# 🎙️ CIVIC EAR — AI for a Quieter, Safer City

> **Listen • Detect • Investigate • Act**  
> Multilingual Acoustic AI & Voice Investigation Cockpit for Urban Hazard Detection

[![Status](https://img.shields.io/badge/Status-Live%20System%20Online-06b6d4?style=for-the-badge&logo=radar)](http://localhost:3000)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://typescriptlang.org)
[![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://python.org)
[![CSS3](https://img.shields.io/badge/CSS3-Tailwind-1572B6?style=for-the-badge&logo=css3&logoColor=white)](https://tailwindcss.com)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://docker.com)
[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Vaishnavi-V14/Civic_Ear)

---

## 📌 Overview

**CIVIC EAR** is a voice-first, AI-powered municipal intelligence system designed to detect, verify, investigate, and dispatch city hazards in real time. Citizens can speak naturally in their native language—whether **Kannada, Hindi, Tamil, Telugu, English**, or any of **20+ supported languages**—and the system automatically detects the language, transcribes original speech, translates into English independently, extracts structured civic entities, and conducts an adaptive voice investigation.

Simultaneously, CIVIC EAR fuses citizen voice reports with **YAMNet neural acoustic classification** (detecting pipe bursts, transformer hums, road jackhammers, and sirens) and visualizes incidents on a **3D Holographic City Twin**.

---

## 🌟 Key Capabilities

### 1. 🌐 Live Multilingual Voice Intelligence
- **Universal Auto-Detection**: Speak in Kannada (`ಕನ್ನಡ`), Hindi (`हिन्दी`), Tamil (`தமிழ்`), Telugu (`తెలుగు`), Malayalam, Marathi, Bengali, English, French, Spanish, German, and more.
- **Code-Switching Support**: Seamlessly recognizes mixed-language sentences (e.g., Hinglish, Kanglish).
- **Zero Language Locking**: The microphone never forces a single language—users can switch languages mid-session without restarting.
- **Dual-Stream Output**: Preserves the **exact original spoken script** while providing an **independent English translation** in real time.
- **Faster-Whisper Engine**: Powered by quantized `int8` CPU neural models for sub-second offline inference.

### 2. 🧠 Autonomous Civic Investigation Agent
- **Structured Entity Extraction**: Automatically extracts:
  - **Issue Category**: 💧 Water Supply & Leakage, 🚧 Roads & Potholes, ⚡ Power & Electrical Hazards, 🌊 Drainage & Flooding, 🗑️ Sanitation & Waste, 💡 Streetlights, 🔊 Infrasound & Vibration.
  - **Location & Landmark**: Resolves ward names, cross-roads, metro stations, and key landmarks across Bengaluru (198 wards).
  - **Severity & Hazard Level**: `Critical`, `High`, `Moderate`, `Low`.
- **Adaptive Clarification Questions**: Dynamically generates single-question follow-ups in the citizen's native language to verify hazards (e.g., *"Is there sparking near pedestrians?"*).
- **Multilingual Speech Synthesis (TTS)**: Verbalizes AI follow-up questions back to the citizen.

### 3. 🎧 Neural Acoustic Sound Classifier (YAMNet)
- Verifies physical acoustic evidence from ambient audio recordings.
- Classifies sound events: turbulent liquid flow, electrical hum & sparking, drill impact, sirens, and mechanical resonance.
- Generates transparent evidence fusion scores to prevent false reports.

### 4. 🏙️ 3D Holographic City Twin
- Real-time interactive WebGL canvas mapping acoustic sensor beacons and propagating wavefronts.
- Live city telemetry: Active Incidents, Acoustic Quality Score, Resolved Cases, and Average Response Time.

---

## 📁 Repository Structure

```
civic/
├── backend/
│   ├── lib/
│   │   ├── speech_engine.py       # Faster-Whisper ASR, 30-language registry, entity extraction
│   │   ├── acoustic_engine.py     # YAMNet neural audio event classifier
│   │   ├── voice_investigator.py  # Adaptive conversational AI question planner
│   │   ├── evidence_fusion.py     # Multi-modal fusion (voice + sound + location)
│   │   ├── civic_rules.py         # Priority scoring and Bengaluru ward taxonomy
│   │   └── civic_db.py            # SQLite persistent incident database
│   ├── routers/
│   │   └── civic.py               # REST API endpoints (/api/voice, /api/reports, etc.)
│   ├── models/                    # Pydantic schemas
│   └── requirements.txt           # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── VoiceCapture.tsx               # Multilingual Voice Cockpit & live waveform
│   │   │   ├── CivicEarDashboardView.tsx      # Main Command Center Dashboard
│   │   │   ├── CivicEarCityCanvas.tsx         # 3D City Twin canvas
│   │   │   ├── VoiceInvestigationDialog.tsx   # Adaptive AI conversation modal
│   │   │   └── LocationPicker.tsx             # Interactive ward & GPS pin map
│   │   ├── pages/
│   │   │   ├── Report.tsx                     # Citizen Issue Reporting page
│   │   │   └── Dispatcher.tsx                 # Municipal Dispatcher view
│   │   ├── lib/                               # API clients, offline queues, edge audio
│   │   └── styles.css                         # Dark holographic cyber styling
│   ├── package.json
│   ├── vite.config.ts
│   └── Dockerfile                             # Nginx production build
├── civic_ear/                                 # WebRTC streaming sub-module
├── server.py                                  # Root FastAPI application entry point
├── Dockerfile                                 # Root backend container
├── docker-compose.yml                         # Full-stack container orchestration
└── README.md                                  # Root documentation (this file)
```

---

## 🚀 Quickstart Guide

### Option A: Local Development (Recommended)

#### Prerequisites
- **Python 3.11+**
- **Node.js 20+** and **npm**

#### 1. Start the Backend API
```bash
# Install Python dependencies
pip install -r backend/requirements.txt

# Run the FastAPI server (Port 8001)
python server.py
```
*API will be live at: [http://localhost:8001/api/health](http://localhost:8001/api/health)*

#### 2. Start the Frontend UI
```bash
# In a new terminal:
cd frontend
npm install
npm run dev
```
*Open your browser at: **[http://localhost:3000](http://localhost:3000)***

---

### Option B: Docker Compose

Run the entire application in isolated production containers:

```bash
docker compose up --build
```

Access the system:
- **Frontend Dashboard**: [http://localhost:3000](http://localhost:3000)
- **Backend API**: [http://localhost:8001](http://localhost:8001)

---

## 🎙️ Supported Languages

CIVIC EAR natively supports 20+ Indian and International languages with instant translation:

| Language | Script / Native | BCP-47 Code | Auto-Detect | Translation |
| :--- | :--- | :--- | :---: | :---: |
| **English** | English (India) | `en-IN` | ✅ | Native |
| **Hindi** | हिन्दी | `hi-IN` | ✅ | ✅ |
| **Kannada** | ಕನ್ನಡ | `kn-IN` | ✅ | ✅ |
| **Tamil** | தமிழ் | `ta-IN` | ✅ | ✅ |
| **Telugu** | తెలుగు | `te-IN` | ✅ | ✅ |
| **Malayalam** | മലയാളം | `ml-IN` | ✅ | ✅ |
| **Marathi** | मराठी | `mr-IN` | ✅ | ✅ |
| **Bengali** | বাংলা | `bn-IN` | ✅ | ✅ |
| **Gujarati** | ગુજરાતી | `gu-IN` | ✅ | ✅ |
| **Punjabi** | ਪੰਜਾਬੀ | `pa-IN` | ✅ | ✅ |
| **Urdu** | اردو | `ur-IN` | ✅ | ✅ |
| **Spanish** | Español | `es-ES` | ✅ | ✅ |
| **French** | Français | `fr-FR` | ✅ | ✅ |
| **German** | Deutsch | `de-DE` | ✅ | ✅ |

---

## 🔌 API Endpoints Summary

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Healthcheck and server readiness |
| `POST` | `/api/voice/process` | Multilingual STT, language detection, and entity extraction |
| `POST` | `/api/voice/translate` | Independent translation of regional speech to English |
| `POST` | `/api/acoustic/analyze` | YAMNet environmental acoustic audio event classification |
| `POST` | `/api/investigate/dialog`| Adaptive conversational AI follow-up planner |
| `GET` | `/api/reports` | List civic incident reports with priority scores |
| `POST` | `/api/reports` | Submit structured civic report with audio evidence |
| `PATCH`| `/api/reports/{id}/status`| Update report workflow status (`open`, `investigating`, `resolved`) |

---

## 🛡️ License

Built for hackathons and smart city civic governance. Licensed under the MIT License.
