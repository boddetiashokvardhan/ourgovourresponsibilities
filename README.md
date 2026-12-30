# Our Government Our Responsibility (మన ప్రభుత్వం - మన బాధ్యత)
**State (Andhra Pradesh) & Central Government Friendly Voice AI Portal**  
**Powered by HackPulse Core (VIIT)**

---

## How to Run
1. Double-click **`index.html`** or **`launch.bat`** in **Google Chrome** or **Microsoft Edge**.
2. Click **Talk Live** (or anywhere on the page once) to start the **friendly continuous phone-call voice conversation with Mitra AI** in **English or Telugu**.

---

## What Changed in V2
- **Friendly Phone-Call Continuous Voice Mode** (`js/voice.js`):
  - Talks like a close friend on a mobile phone right from the initial screen (speaks warmly → automatically re-opens your microphone → replies → keeps conversing hands-free!).
  - Fixes browser autoplay & Chrome `speechSynthesis` freeze stalls.
- **Zero Default Demo Names**:
  - Starts with a completely clean database (`users: []`, `complaints: []`).
  - No fake pre-filled names or manual on-screen demo OTP generation.
- **Phone Number + Real SMS OTP Integration & Password Registration**:
  - Ask for **Mobile Number (+91) + Real SMS OTP** directly via [`backend/server.js`](backend/server.js) (supports **Fast2SMS** and **Twilio** so OTPs arrive strictly on the user's real mobile phone).
  - If OTP gateway is not connected yet, users can immediately **Register / Sign In with Full Name, Phone Number, and Password**.
- **Comprehensive State (AP) & Central Government AI Knowledge** (`js/knowledge.js` + `js/nlp.js`):
  - **12 Major State & Central Schemes** with exact **financial budgets, amount spent, beneficiary benefits, and complete Required Documents checklists** in both English & Telugu.
  - **Current Year (FY 2026-27)** **Andhra Pradesh State Budget** + **Union (Central) Budget** summary and Public Works road-repair ledger.
  - **General Civic Guides**: Passport, PAN, Voter ID, Driving License, Income/Caste/Birth/Death certificates, Aadhaar updates, RTI filing steps, and 24×7 Helplines (`112`, `100`, `108`, `181`, `1930`, `1100`).
  - **Automatic State vs Central Routing**: Converts specific problems into formal petition letters addressed to the matching **AP State** or **Central Government (Railways, NHAI, Passport/MEA, Finance/IT/GST, Telecom, UIDAI)** department.
  - **Optional Live Gemini AI Connector** inside **Live API** settings for unlimited open-ended ChatGPT-like voice conversations.

---

## Optional: Enable Real Mobile SMS OTP + Live Gemini AI
1. Install Node.js, then inside `backend/`:
   ```bash
   npm init -y
   npm install express cors dotenv
   ```
2. Copy `backend/.env.example` to `backend/.env` and fill in `FAST2SMS_API_KEY` (or `TWILIO_*`) and/or `GEMINI_API_KEY`.
3. Run `node backend/server.js`.
4. Open the web app → click **Live API** → enter `http://localhost:4000` → Save!

---
**Team:** HackPulse Core (VIIT)
