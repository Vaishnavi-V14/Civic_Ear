# 🎙️ CIVIC EAR — Live Voice Streaming & Civic Detector

Real-time WebRTC multilingual voice streaming and municipal civic issue detector powered by **Streamlit**, **streamlit-webrtc**, and **Faster-Whisper**.

---

## 📁 Project Structure

```
civic_ear/
├── app.py                 # Streamlit WebRTC live voice streaming & civic problem detector
├── requirements.txt       # Python dependencies
├── Dockerfile             # Standalone container build with FFmpeg & Whisper
├── docker-compose.yml     # Docker Compose orchestration
└── README.md              # Documentation & user guide
```

---

## ⚡ Key Features

1. **Live WebRTC Microphone Streaming (`streamlit-webrtc`)**:
   - Continuous audio streaming without needing to click stop or record repeatedly.
   - Dual-channel conversion to mono, normalized float32 format, and polyphase resampling to 16,000 Hz.
   - Energy-gated silence filter (`> 0.008`) to avoid processing background noise.

2. **Automatic Multilingual Language Detection**:
   - Recognizes Kannada (`ಕನ್ನಡ`), Hindi (`हिन्दी`), English, Tamil (`தமிழ்`), Telugu (`తెలుగు`), and 20+ languages.
   - Fast neural language identification with Unicode script verification.

3. **Real-time English Translation (Whisper Pass 2)**:
   - On-the-fly translation of regional speech segments directly into English.

4. **Automated Civic Issue & Hazard Detector**:
   - Automatically identifies:
     - **Issue Category**: 💧 Water Leakage, 🚧 Potholes & Road Collapse, ⚡ Electrical Hazard, 🌊 Drainage Overflow, 🗑️ Sanitation Dump, 💡 Streetlights.
     - **Location / Landmark**: Identifies Bengaluru wards (Indiranagar 100ft road, Koramangala, Silk Board, Whitefield, etc.).
     - **Severity Level**: `CRITICAL`, `HIGH`, `MODERATE`.

---

## 🚀 How to Run

### Method 1: Docker Compose (Recommended)

```bash
cd civic_ear
docker-compose up --build
```

Then open your browser to:
👉 **`http://localhost:3000`** (or `http://localhost:8501`)

---

### Method 2: Local Python Execution

```bash
cd civic_ear

# 1. Install dependencies
pip install -r requirements.txt

# 2. Launch the Streamlit application
streamlit run app.py
```

Then open your browser to:
👉 **`http://localhost:8501`**

---

## 🛠️ Configuration

* **Chunk Duration Slider**: Choose between 2s, 3s, 4s, or 5s processing intervals.
* **Silence Gate Threshold**: Adjust sensitivity to microphone ambient noise.
* **Ice Servers**: Uses Google public STUN server (`stun:stun.l.google.com:19302`) for reliable WebRTC peer connections.
