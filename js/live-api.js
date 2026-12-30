/* =====================================================================
 * Our Government Our Responsibility (మన ప్రభుత్వం - మన బాధ్యత)
 * Powered by HackPulse Core (VIIT)
 * Live API / OTP / Agentic AI (Gemini) Connector Configuration
 *  - Generates and verifies standard 6-digit OTPs locally in the browser by default!
 *  - Optionally supports plugging in a Backend URL (Fast2SMS/Twilio + MySQL)
 *    OR a direct Gemini API key for live open-ended AI answers.
 * ===================================================================== */
window.OGOR = window.OGOR || {};

(function () {
  const CFG_KEY = "OGOR_LIVE_API_CONFIG_V1";
  const localOtpStore = new Map();

  function getConfig() {
    try {
      const raw = localStorage.getItem(CFG_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {
      backendBaseUrl: "", // Optional: e.g. http://localhost:4000 (serves /api/otp/send, /api/otp/verify, /api/ai/chat)
      geminiApiKey: "",   // Optional: direct Gemini API key for live open-ended AI responses
      smsProvider: "local", // local (normal browser OTP) | backend (optional server)
      continuousVoice: true
    };
  }

  function saveConfig(partial) {
    const merged = { ...getConfig(), ...(partial || {}) };
    try {
      localStorage.setItem(CFG_KEY, JSON.stringify(merged));
    } catch (_) {}
    return merged;
  }

  async function sendMobileOtp(phone) {
    const cfg = getConfig();
    const clean = String(phone || "").replace(/\D/g, "").slice(-10);
    if (clean.length !== 10) {
      return { ok: false, errorEn: "Please enter a valid 10-digit Indian mobile number.", errorTe: "దయచేసి సరైన 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి." };
    }

    // Default: normal browser-generated 6-digit OTP (no external SMS gateway required)
    if (!cfg.backendBaseUrl) {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      const expiresAt = Date.now() + 5 * 60 * 1000;
      localOtpStore.set(clean, { code, expiresAt });
      return {
        ok: true,
        mode: "local",
        phone: clean,
        otp: code,
        expiresAt,
        message: `OTP generated for +91-${clean}`
      };
    }

    try {
      const resp = await fetch(`${cfg.backendBaseUrl.replace(/\/$/, "")}/api/otp/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: "+91" + clean })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || data.ok === false) {
        return {
          ok: false,
          errorEn: data.error || `SMS server returned HTTP ${resp.status}.`,
          errorTe: data.error || `SMS సర్వర్ లోపం (${resp.status}).`
        };
      }
      return { ok: true, mode: "backend", phone: clean, message: data.message || `OTP sent directly to +91-${clean}` };
    } catch (err) {
      return {
        ok: false,
        errorEn: `Could not reach SMS OTP backend (${cfg.backendBaseUrl}). Please ensure the server is running or sign in with password.`,
        errorTe: `SMS OTP సర్వర్‌ను చేరుకోలేకపోయాము. సర్వర్ రన్ అవుతుందో లేదో చూడండి లేదా పాస్‌వర్డ్‌తో లాగిన్ చేయండి.`
      };
    }
  }

  async function verifyMobileOtp(phone, otp) {
    const cfg = getConfig();
    const cleanPhone = String(phone || "").replace(/\D/g, "").slice(-10);
    const cleanOtp = String(otp || "").replace(/\D/g, "");
    if (cleanPhone.length !== 10 || cleanOtp.length !== 6) {
      return { ok: false, errorEn: "Please provide a valid 10-digit phone number and 6-digit OTP.", errorTe: "దయచేసి సరైన 10 అంకెల ఫోన్ నంబర్ మరియు 6 అంకెల OTP నమోదు చేయండి." };
    }

    if (!cfg.backendBaseUrl) {
      const record = localOtpStore.get(cleanPhone);
      if (!record) {
        return { ok: false, errorEn: "Please generate an OTP first.", errorTe: "దయచేసి ముందుగా OTP పొందండి." };
      }
      if (record.expiresAt < Date.now()) {
        localOtpStore.delete(cleanPhone);
        return { ok: false, errorEn: "OTP expired. Please generate a new OTP.", errorTe: "OTP గడువు ముగిసింది. దయచేసి కొత్త OTP పొందండి." };
      }
      if (record.code !== cleanOtp) {
        return { ok: false, errorEn: "Incorrect OTP. Please try again.", errorTe: "తప్పు OTP. దయచేసి మళ్లీ ప్రయత్నించండి." };
      }
      localOtpStore.delete(cleanPhone);
      return { ok: true, mode: "local", phone: cleanPhone, verified: true };
    }
    try {
      const resp = await fetch(`${cfg.backendBaseUrl.replace(/\/$/, "")}/api/otp/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: "+91" + cleanPhone, otp: cleanOtp })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.ok) {
        return { ok: false, errorEn: data.error || "Invalid or expired OTP.", errorTe: data.error || "తప్పు లేదా గడువు ముగిసిన OTP." };
      }
      return { ok: true, phone: cleanPhone, verified: true };
    } catch (err) {
      return { ok: false, errorEn: "Verification server unreachable.", errorTe: "ధృవీకరణ సర్వర్ అందుబాటులో లేదు." };
    }
  }

  // Optional live LLM response (Gemini API or backend /api/ai/chat) for brand-new open-ended questions!
  async function askLiveAI(question, lang, contextSummary) {
    const cfg = getConfig();
    const systemInstruction =
      `You are Mitra AI, a warm, friendly voice companion talking on a phone call inside "Our Government Our Responsibility" (Andhra Pradesh & Central India Civic Portal, powered by HackPulse Core VIIT). ` +
      `Reply in ${lang === "te" ? "natural conversational Telugu (తెలుగు)" : "warm, simple conversational English"} in 2 to 4 crisp, easy-to-speak sentences (no markdown symbols or bullet asterisks). ` +
      `Help with any Indian or Andhra Pradesh government question, schemes, required documents, budgets, rights, or everyday problem analysis. Context: ${contextSummary || ""}`;

    // 1. Prefer backend AI proxy if configured
    if (cfg.backendBaseUrl) {
      try {
        const resp = await fetch(`${cfg.backendBaseUrl.replace(/\/$/, "")}/api/ai/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question, lang, systemInstruction })
        });
        if (resp.ok) {
          const data = await resp.json();
          if (data.reply) return { ok: true, reply: data.reply, source: "Backend AI" };
        }
      } catch (_) {}
    }

    // 2. Direct Gemini API if user provided their own key
    if (cfg.geminiApiKey && cfg.geminiApiKey.trim().length > 10) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(cfg.geminiApiKey.trim())}`;
        const resp = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: "user", parts: [{ text: question }] }]
          })
        });
        if (resp.ok) {
          const data = await resp.json();
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) return { ok: true, reply: text.replace(/[*#_`]/g, "").trim(), source: "Gemini Live AI" };
        }
      } catch (_) {}
    }

    return { ok: false };
  }

  window.OGOR.LiveAPI = {
    getConfig,
    saveConfig,
    sendMobileOtp,
    verifyMobileOtp,
    askLiveAI,
    hasLiveSms: () => Boolean(getConfig().backendBaseUrl),
    hasLiveAi: () => Boolean(getConfig().backendBaseUrl || (getConfig().geminiApiKey && getConfig().geminiApiKey.trim().length > 10))
  };
})();
