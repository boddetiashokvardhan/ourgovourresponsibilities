/* =====================================================================
 * Our Government Our Responsibility (మన ప్రభుత్వం - మన బాధ్యత)
 * Powered by HackPulse Core (VIIT)
 * Main SPA Controller V2:
 *  - Friendly continuous phone-call voice mode (like ChatGPT Voice) from screen 1!
 *  - Zero default demo names!
 *  - Direct Phone Number + Normal 6-Digit OTP Verification
 *  - Name + Phone + Password Registration & Sign In fallback
 *  - ChatGPT-style Government Knowledge + FY 2026-27 State & Central Budgets
 *  - Required Documents & Financial Details for every scheme
 *  - State (AP) & Central (India) formal petition routing
 * ===================================================================== */
window.OGOR = window.OGOR || {};

(function () {
  const state = {
    lang: "en",
    user: null,
    activeTab: "voice", // voice | complaints | queue | budget | works | schemes | notifications
    authTab: "otp",     // otp | password | register
    pendingPhoneForOtp: "",
    otpSentConfirmed: false,
    generatedOtpInfo: null,
    verifiedPhone: "",
    chat: [],
    pendingDraft: null,
    proofDraft: {
      proofId: "PRF-" + Math.floor(100000 + Math.random() * 899999),
      geotag: "GPS pending capture",
      geotagLat: 17.738,
      geotagLng: 83.331,
      proofImage: null,
      fileName: ""
    },
    reminderTimer: null,
    blockTickTimer: null,
    callTimer: null,
    dbModalTab: "users",
    filterStatus: "all",
    searchQuery: "",
    schemeFilter: "all",
    schemeSearch: ""
  };
  window.OGOR.state = state;

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function daysSince(iso) {
    return iso ? Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)) : 0;
  }

  function formatDate(iso) {
    if (!iso) return "-";
    try {
      return new Date(iso).toLocaleDateString(state.lang === "te" ? "te-IN" : "en-IN", { day: "2-digit", month: "short", year: "numeric" });
    } catch (_) {
      return String(iso).slice(0, 10);
    }
  }

  function toast(message, type = "info", duration = 5000) {
    const stack = document.getElementById("toastStack");
    if (!stack) return;
    const el = document.createElement("div");
    el.className = "toast" + (type === "success" ? " toast-success" : type === "danger" ? " toast-danger" : "");
    el.innerHTML = message;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.25s";
      setTimeout(() => el.remove(), 260);
    }, duration);
  }

  function statusBadge(status) {
    const map = {
      Submitted: { cls: "badge-submitted", en: "Submitted", te: "నమోదైంది" },
      "Under Review": { cls: "badge-review", en: "Under Review", te: "పరిశీలనలో" },
      "In Progress": { cls: "badge-progress", en: "In Progress", te: "పురోగతిలో" },
      Rectified: { cls: "badge-rectified", en: "Rectified ✓", te: "పరిష్కారమైంది ✓" }
    };
    const info = map[status] || map.Submitted;
    return `<span class="badge ${info.cls}">${state.lang === "te" ? info.te : info.en}</span>`;
  }

  function levelBadge(level) {
    if (String(level).includes("State & Central")) return `<span class="badge badge-both">State & Central</span>`;
    if (String(level).includes("Central")) return `<span class="badge badge-central">Central (India)</span>`;
    return `<span class="badge badge-state">State (AP)</span>`;
  }

  function friendlyGreeting(lang, user) {
    const namePart = user ? (lang === "te" ? ` ${user.name}` : ` ${user.name}`) : "";
    if (lang === "te") {
      return `హలో మిత్రమా${namePart}! 'మన ప్రభుత్వం మన బాధ్యత' పోర్టల్‌కు స్వాగతం. ఫోన్ కాల్‌లో స్నేహితుడితో మాట్లాడినట్లు నాతో మాట్లాడండి. ప్రభుత్వ పథకాలు, అవసరమైన డాక్యుమెంట్లు, FY 2026-27 బడ్జెట్, లేదా ఏదైనా సమస్య గురించి అడగండి!`;
    }
    return `Hey friend${namePart}! Welcome to Our Government Our Responsibility. Talk to me just like you're on a phone call with a close friend! Ask me about any State or Central scheme, required documents, current year 2026-27 budget, or tell me any problem and I'll analyze it and send a formal letter to the right department.`;
  }

  function updateHeaderTexts() {
    const isTe = state.lang === "te";
    document.getElementById("hdrTitle").textContent = isTe ? "మన ప్రభుత్వం - మన బాధ్యత" : "Our Government Our Responsibility";
    document.getElementById("hdrSub").textContent = isTe
      ? "రాష్ట్ర (AP) & కేంద్ర ప్రభుత్వ వాయిస్ AI పోర్టల్ • హ్యాక్‌పల్స్ కోర్ (VIIT)"
      : "State (AP) & Central Voice AI Portal • Powered by HackPulse Core (VIIT)";
    document.getElementById("callBtnLabel").textContent = window.OGOR.Voice.isCallMode()
      ? (isTe ? "కాల్‌లో ఉంది" : "On Call")
      : (isTe ? "లైవ్ కాల్" : "Talk Live");
    document.getElementById("settingsBtnLabel").textContent = isTe ? "లైవ్ API" : "Live API";
    document.getElementById("dbBtnLabel").textContent = isTe ? "డేటాబేస్" : "Database";
    document.getElementById("logoutBtnLabel").textContent = isTe ? "లాగ్ అవుట్" : "Logout";
    document.getElementById("langBtnEn").classList.toggle("active", !isTe);
    document.getElementById("langBtnTe").classList.toggle("active", isTe);
    document.getElementById("btnHeaderLogout").classList.toggle("hidden", !state.user);
    document.getElementById("btnVoiceMute").innerHTML =
      `${window.OGOR.Voice.isMuted() ? "🔇" : "🔊"} <span id="muteLabel">${window.OGOR.Voice.isMuted() ? (isTe ? "మ్యూట్" : "Muted") : (isTe ? "వాయిస్ ఆన్" : "Voice On")}</span>`;
  }

  function setLanguage(lang) {
    state.lang = lang === "te" ? "te" : "en";
    updateHeaderTexts();
    render();
    const msg = state.lang === "te"
      ? "తెలుగు భాష ఎంచుకోబడింది మిత్రమా! ఇప్పుడు తెలుగులో మాట్లాడండి."
      : "Switched to English, friend! Feel free to talk to me anytime.";
    window.OGOR.Voice.speak(msg, state.lang);
  }

  // ========================== CONTINUOUS PHONE-CALL MODE ==========================
  function startCallTimer() {
    stopCallTimer();
    const update = () => {
      const started = window.OGOR.Voice.getCallStartedAt();
      const el = document.getElementById("liveCallTimer");
      if (!started || !el) return;
      const secs = Math.floor((Date.now() - started) / 1000);
      el.textContent = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
    };
    update();
    state.callTimer = setInterval(update, 1000);
  }

  function stopCallTimer() {
    if (state.callTimer) {
      clearInterval(state.callTimer);
      state.callTimer = null;
    }
  }

  function togglePhoneCallMode() {
    if (window.OGOR.Voice.isCallMode()) {
      window.OGOR.Voice.endCallMode();
      stopCallTimer();
      document.getElementById("liveCallBar").classList.add("hidden");
      updateHeaderTexts();
      toast(state.lang === "te" ? "వాయిస్ కాల్ ముగిసింది." : "Voice call ended. Tap Talk Live anytime!", "info", 2800);
      return;
    }

    const bar = document.getElementById("liveCallBar");
    bar.classList.remove("hidden");
    document.getElementById("liveCallTitle").textContent = state.lang === "te"
      ? "మిత్ర AI — లైవ్ వాయిస్ కాల్"
      : "Mitra AI — Live Voice Call";
    document.getElementById("liveCallSub").textContent = state.lang === "te"
      ? "ఫోన్ కాల్‌లా మాట్లాడండి... వింటోంది & బదులిస్తోంది"
      : "Hands-free continuous conversation — speak naturally in English or Telugu";

    startCallTimer();
    const greeting = friendlyGreeting(state.lang, state.user);
    window.OGOR.Voice.startCallMode(state.lang, greeting, (transcript) => {
      handleUserMessage(transcript, true);
    });
    updateHeaderTexts();
  }

  function bindVoiceStateUI() {
    window.OGOR.Voice.onStateChange((status, detail, meta) => {
      const fab = document.getElementById("globalVoiceFab");
      const tip = document.getElementById("voiceFabTooltip");
      const orb = document.getElementById("studioVoiceOrb");
      const wave = document.getElementById("studioWaveform");
      const orbStatus = document.getElementById("studioOrbStatus");
      const callSub = document.getElementById("liveCallSub");

      [fab, orb].forEach((el) => {
        if (!el) return;
        el.classList.toggle("listening", status === "listening");
        el.classList.toggle("speaking", status === "speaking");
      });
      if (wave) wave.classList.toggle("active", status === "listening" || status === "speaking" || (meta && meta.callMode));
      if (orbStatus) {
        orbStatus.textContent = status === "listening"
          ? (state.lang === "te" ? "వింటోంది మిత్రమా..." : "Listening to you...")
          : status === "speaking"
          ? (state.lang === "te" ? "మాట్లాడుతోంది..." : "Speaking like a friend...")
          : (meta && meta.callMode ? (state.lang === "te" ? "లైవ్ కాల్ కనెక్ట్ అయింది" : "On Live Call") : (state.lang === "te" ? "మాట్లాడటానికి సిద్ధం" : "Ready to Chat"));
      }
      if (callSub) {
        callSub.textContent = status === "listening"
          ? (state.lang === "te" ? "మీ గొంతు వింటోంది... చెప్పండి మిత్రమా!" : "Listening to you... go ahead, friend!")
          : status === "speaking"
          ? (state.lang === "te" ? "మిత్ర AI మాట్లాడుతోంది..." : "Mitra AI is replying...")
          : (state.lang === "te" ? "లైవ్ కాల్ సక్రియంగా ఉంది" : "Live call active — speak anytime");
      }
      if (tip) {
        if (status === "idle" && !(meta && meta.callMode)) tip.classList.add("hidden");
        else {
          tip.classList.remove("hidden");
          tip.textContent = status === "listening" ? (detail || "Listening...") : status === "speaking" ? "🔊 Speaking..." : "📞 On Call";
        }
      }
    });
  }

  // ========================== OFFICER REMINDERS ==========================
  function startOfficerReminderLoop() {
    stopOfficerReminderLoop();
    if (!state.user || (state.user.role !== "minister" && state.user.role !== "sachivalayam")) return;

    const check = (speakNow) => {
      if (!state.user) return;
      const pending = window.OGOR.DB.getComplaintsForUser(state.user).filter((c) => c.status !== "Rectified");
      if (!pending.length) return;
      const msg = state.lang === "te"
        ? `రిమైండర్: మీ విభాగంలో ${pending.length} ప్రజా సమస్యలు ఇంకా పరిష్కారం కాలేదు. దయచేసి వెంటనే పరిశీలించి పరిష్కరించండి.`
        : `Friendly reminder: you have ${pending.length} unresolved citizen complaint(s) awaiting rectification in your department.`;
      toast(`🔔 ${msg}`, "danger", 6000);
      if (speakNow) window.OGOR.Voice.speak(msg, state.lang);
    };
    setTimeout(() => check(true), 900);
    state.reminderTimer = setInterval(() => check(false), 65000);
  }

  function stopOfficerReminderLoop() {
    if (state.reminderTimer) {
      clearInterval(state.reminderTimer);
      state.reminderTimer = null;
    }
  }

  // ========================== AUTH FLOWS (PHONE + NORMAL OTP / PASSWORD / REGISTER) ==========================
  function renderOtpStatusHtml() {
    const isTe = state.lang === "te";
    const info = state.generatedOtpInfo;
    if (info && info.code && info.expiresAt > Date.now()) {
      return `
        <div style="background:#ECFDF5;border:1.5px solid #6EE7B7;color:#065F46;padding:12px 14px;border-radius:10px;margin-bottom:10px;">
          <div style="font-size:0.78rem;font-weight:700;margin-bottom:6px;">
            ✓ ${isTe ? `మీ మొబైల్ +91-${esc(info.phone)} కోసం OTP సిద్ధంగా ఉంది (5 నిమిషాలు చెల్లుతుంది):` : `Your OTP for +91-${esc(info.phone)} is ready (valid for 5 minutes):`}
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <span class="mono" style="font-size:1.5rem;font-weight:800;letter-spacing:6px;color:#0B2545;">${esc(info.code)}</span>
            <button type="button" class="btn btn-xs btn-emerald" onclick="window.OGOR.App.fillGeneratedOtp()">${isTe ? "OTP నింపండి" : "Fill OTP"}</button>
          </div>
        </div>`;
    }
    if (state.otpSentConfirmed && state.pendingPhoneForOtp) {
      return `<div style="color:#0F766E;font-weight:700;font-size:0.82rem;margin-bottom:8px;">✓ ${isTe ? `మీ మొబైల్ +91-${esc(state.pendingPhoneForOtp)} కు OTP పంపబడింది!` : `OTP has been sent to +91-${esc(state.pendingPhoneForOtp)}!`}</div>`;
    }
    return "";
  }

  function fillGeneratedOtp() {
    if (!state.generatedOtpInfo || !state.generatedOtpInfo.code) return;
    const inp = document.getElementById("loginOtpInput");
    if (inp) {
      inp.value = state.generatedOtpInfo.code;
      inp.focus();
    }
  }

  async function handleSendOtp() {
    const phoneEl = document.getElementById("loginPhoneInput");
    const phone = window.OGOR.DB.normalizePhone(phoneEl ? phoneEl.value : "");
    state.pendingPhoneForOtp = phone;
    const statusBox = document.getElementById("otpStatusBox");

    const res = await window.OGOR.LiveAPI.sendMobileOtp(phone);
    if (res.ok) {
      state.otpSentConfirmed = true;
      if (res.mode === "local" && res.otp) {
        state.generatedOtpInfo = { phone: res.phone, code: res.otp, expiresAt: res.expiresAt };
        if (statusBox) statusBox.innerHTML = renderOtpStatusHtml();
        const toastMsg = state.lang === "te"
          ? `మీ OTP: <strong>${esc(res.otp)}</strong> (5 నిమిషాలు చెల్లుతుంది)`
          : `Your OTP is: <strong>${esc(res.otp)}</strong> (valid for 5 minutes)`;
        toast(`🔑 ${toastMsg}`, "success", 7500);
        const spacedDigits = res.otp.split("").join(" ");
        window.OGOR.Voice.speak(
          state.lang === "te"
            ? `మీ 6 అంకెల OTP ${spacedDigits}. దయచేసి దానిని నమోదు చేసి లాగిన్ చేయండి.`
            : `Your 6 digit OTP is ${spacedDigits}. Please enter it to verify and sign in.`,
          state.lang
        );
      } else {
        state.generatedOtpInfo = null;
        const msg = state.lang === "te"
          ? `మీ మొబైల్ +91-${phone} కు OTP నేరుగా SMS ద్వారా పంపబడింది!`
          : `OTP has been sent directly to your mobile +91-${phone} via SMS!`;
        if (statusBox) statusBox.innerHTML = renderOtpStatusHtml();
        toast(`📩 ${msg}`, "success", 6000);
        window.OGOR.Voice.speak(msg, state.lang);
      }
    } else {
      state.otpSentConfirmed = false;
      state.generatedOtpInfo = null;
      const err = state.lang === "te" ? res.errorTe : res.errorEn;
      if (statusBox) {
        statusBox.innerHTML = `<div style="background:#FEF2F2;border:1px solid #FCA5A5;color:#991B1B;padding:10px 12px;border-radius:10px;font-size:0.8rem;margin-bottom:10px;">⚠️ ${esc(err)}</div>`;
      }
      toast(err, "danger", 5000);
      window.OGOR.Voice.speak(err, state.lang);
    }
  }

  async function handleVerifyOtp() {
    const phone = window.OGOR.DB.normalizePhone(document.getElementById("loginPhoneInput")?.value || "");
    const otp = (document.getElementById("loginOtpInput")?.value || "").replace(/\D/g, "");
    const res = await window.OGOR.LiveAPI.verifyMobileOtp(phone, otp);
    if (!res.ok) {
      const err = state.lang === "te" ? res.errorTe : res.errorEn;
      toast(err, "danger", 5000);
      window.OGOR.Voice.speak(err, state.lang);
      return;
    }
    state.generatedOtpInfo = null;
    state.otpSentConfirmed = false;
    state.verifiedPhone = phone;
    const existing = window.OGOR.DB.findUserByPhone(phone);
    if (!existing) {
      // Verified phone but not registered yet -> route seamlessly to registration with phone prefilled!
      state.pendingPhoneForOtp = phone;
      state.authTab = "register";
      render();
      const msg = state.lang === "te"
        ? "మీ ఫోన్ నంబర్ ధృవీకరించబడింది! దయచేసి మీ పేరు మరియు పాస్‌వర్డ్ ఇచ్చి ఖాతా పూర్తి చేయండి."
        : "Phone verified! Please enter your name and password to finish creating your account.";
      toast(`✓ ${msg}`, "success");
      window.OGOR.Voice.speak(msg, state.lang);
      return;
    }
    completeLogin(existing);
  }

  function completeLogin(user) {
    if (window.OGOR.DB.isUserBlocked(user)) {
      showBlockedModal(user);
      return;
    }
    state.generatedOtpInfo = null;
    state.otpSentConfirmed = false;
    state.verifiedPhone = "";
    state.user = user;
    state.activeTab = user.role === "citizen" ? "voice" : "queue";
    state.pendingDraft = null;
    state.chat = [{
      role: "bot",
      text: friendlyGreeting(state.lang, user),
      lang: state.lang,
      ts: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    }];
    updateHeaderTexts();
    render();

    if (user.age !== null && user.age < 18) {
      const warn = state.lang === "te"
        ? `హెచ్చరిక ${user.name}! మీ వయస్సు ${user.age} సంవత్సరాలు (18 లోపు). దయచేసి తల్లిదండ్రులు లేదా సంరక్షకుల అవగాహనతో మాత్రమే అధికారిక ఫిర్యాదులు పంపండి.`
        : `Heads up, ${user.name}! Since you are ${user.age} years old (below 18), please submit formal government petitions only with your parent or guardian's awareness.`;
      toast(`⚠️ ${warn}`, "danger", 8500);
      window.OGOR.Voice.speak(warn, state.lang);
    } else {
      window.OGOR.Voice.speak(friendlyGreeting(state.lang, user), state.lang);
    }
    startOfficerReminderLoop();
  }

  function logout() {
    stopOfficerReminderLoop();
    state.user = null;
    state.pendingDraft = null;
    state.chat = [];
    updateHeaderTexts();
    render();
    const bye = state.lang === "te"
      ? "మీరు సురక్షితంగా లాగ్ అవుట్ అయ్యారు మిత్రమా! మళ్లీ కలుద్దాం."
      : "You're signed out safely, friend. Talk to you again soon!";
    toast(bye, "info", 3000);
    window.OGOR.Voice.speak(bye, state.lang);
  }

  // ========================== MODALS ==========================
  function closeModal() {
    if (state.blockTickTimer) { clearInterval(state.blockTickTimer); state.blockTickTimer = null; }
    const host = document.getElementById("modalHost");
    if (host) { host.classList.add("hidden"); host.innerHTML = ""; }
  }

  function openModal(html, wide = false, warn = false) {
    const host = document.getElementById("modalHost");
    host.classList.remove("hidden");
    host.innerHTML = `<div class="modal-backdrop" id="modalBackdrop"><div class="modal-box ${wide ? "modal-lg" : ""} ${warn ? "modal-warn" : ""}">${html}</div></div>`;
    document.getElementById("modalBackdrop").addEventListener("click", (e) => {
      if (e.target.id === "modalBackdrop") closeModal();
    });
  }

  function openLiveSettingsModal() {
    const cfg = window.OGOR.LiveAPI.getConfig();
    openModal(`
      <div class="modal-head">
        <h3>⚙️ Live SMS OTP & Agentic AI Settings</h3>
        <button class="modal-close" onclick="window.OGOR.App.closeModal()">×</button>
      </div>
      <p style="font-size:0.84rem;color:#475569;margin-top:0;">
        By default, 6-digit OTPs are generated and verified normally right inside this website. Optionally, you can connect <strong>Gemini AI</strong> for open-ended answers or plug in <code>backend/server.js</code> for external SMS/AI proxying.
      </p>
      <div class="field">
        <label>Real SMS OTP / AI Backend URL (Optional)</label>
        <input class="input mono" id="cfgBackendUrl" value="${esc(cfg.backendBaseUrl || "")}" placeholder="e.g., http://localhost:4000" />
        <div class="muted" style="font-size:0.74rem;margin-top:4px;">Run <code>node backend/server.js</code> with your Twilio or Fast2SMS key in <code>backend/.env</code>.</div>
      </div>
      <div class="field">
        <label>Direct Gemini API Key (Optional — for unlimited open-ended AI Q&A)</label>
        <input class="input mono" type="password" id="cfgGeminiKey" value="${esc(cfg.geminiApiKey || "")}" placeholder="AIzaSy... (leave empty to use rich built-in civic AI)" />
        <div class="muted" style="font-size:0.74rem;margin-top:4px;">Stored only in this browser's localStorage. When set, any brand-new question is answered live in friendly English or Telugu speech!</div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <span style="font-size:0.78rem;font-weight:700;color:${window.OGOR.LiveAPI.hasLiveAi() ? "#0F766E" : "#64748B"};">
          AI Status: ${window.OGOR.LiveAPI.hasLiveAi() ? "● Live AI Connected" : "● Rich Built-in Govt Knowledge Engine Active"}
        </span>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-outline" onclick="window.OGOR.App.closeModal()">Cancel</button>
          <button class="btn btn-primary" id="btnSaveLiveCfg">Save Settings</button>
        </div>
      </div>
    `);
    document.getElementById("btnSaveLiveCfg").onclick = () => {
      window.OGOR.LiveAPI.saveConfig({
        backendBaseUrl: document.getElementById("cfgBackendUrl").value.trim(),
        geminiApiKey: document.getElementById("cfgGeminiKey").value.trim()
      });
      closeModal();
      toast("✅ Live API settings saved!", "success");
    };
  }

  function showWarningModal(warningsCount, reasonText) {
    const isFinal = warningsCount === 3;
    const msg = state.lang === "te"
      ? `హెచ్చరిక ${warningsCount} / 3: ${reasonText}. ${isFinal ? "ఇది చివరి హెచ్చరిక! మరలా పంపితే మీ ఖాతా 2 రోజుల పాటు బ్లాక్ చేయబడుతుంది." : "దయచేసి నిజమైన ప్రజా సమస్యలను మాత్రమే పంపండి."}`
      : `Official warning ${warningsCount} of 3: ${reasonText}. ${isFinal ? "This is your final warning — one more joke or spam message will block your account for 2 days." : "Please use this portal only for genuine questions or civic issues."}`;
    openModal(`
      <div class="modal-head">
        <h3 style="color:#991B1B;">⚠️ Warning ${warningsCount} of 3</h3>
        <button class="modal-close" onclick="window.OGOR.App.closeModal()">×</button>
      </div>
      <div style="background:#FEF2F2;border:1px solid #FCA5A5;border-radius:12px;padding:14px;color:#7F1D1D;margin-bottom:14px;">${esc(msg)}</div>
      <div style="display:flex;gap:8px;margin-bottom:14px;">
        ${[1, 2, 3].map((n) => `<div style="flex:1;padding:8px;border-radius:8px;text-align:center;font-weight:800;background:${n <= warningsCount ? "#DC2626" : "#F1F5F9"};color:${n <= warningsCount ? "#fff" : "#64748B"};">Strike ${n}</div>`).join("")}
      </div>
      <div style="text-align:right;"><button class="btn btn-danger" onclick="window.OGOR.App.closeModal()">OK</button></div>
    `, false, true);
    window.OGOR.Voice.speak(msg, state.lang, { force: true });
  }

  function showBlockedModal(user) {
    const rem = window.OGOR.DB.getBlockRemaining(user);
    openModal(`
      <div class="modal-head">
        <h3 style="color:#991B1B;">🚫 Account Blocked for 2 Days (48 Hours)</h3>
        <button class="modal-close" onclick="window.OGOR.App.closeModal()">×</button>
      </div>
      <div class="banner banner-blocked" style="margin-bottom:14px;">
        <div><h4>${esc(user.name)} (+91-${esc(user.phone)})</h4><p>Suspended for 48 hours after repeated joke/prank submissions past 3 warnings.</p></div>
      </div>
      <div style="text-align:center;padding:14px;background:#F8FAFC;border-radius:12px;margin-bottom:14px;">
        <div class="muted" style="font-size:0.78rem;font-weight:700;">TIME REMAINING</div>
        <div id="liveBlockTimer" class="mono" style="font-size:1.9rem;font-weight:800;color:#991B1B;">${rem ? rem.formatted : "48h 00m 00s"}</div>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button class="btn btn-primary" onclick="window.OGOR.App.closeModal()">Close</button>
      </div>
    `, false, true);
    window.OGOR.Voice.speak("Your account has been temporarily blocked for 2 days after repeated misuse warnings.", state.lang, { force: true });
    if (state.blockTickTimer) clearInterval(state.blockTickTimer);
    state.blockTickTimer = setInterval(() => {
      const r = window.OGOR.DB.getBlockRemaining(window.OGOR.DB.findUserById(user.id));
      const el = document.getElementById("liveBlockTimer");
      if (el && r) el.textContent = r.formatted;
    }, 1000);
  }

  function showComplaintDetailModal(complaintId) {
    const c = window.OGOR.DB.getComplaints().find((x) => x.id === complaintId);
    if (!c) return;
    const isOfficer = state.user && (state.user.role === "minister" || state.user.role === "sachivalayam");
    openModal(`
      <div class="modal-head">
        <h3>📄 ${esc(c.id)} ${statusBadge(c.status)} ${levelBadge(c.govtLevel)}</h3>
        <button class="modal-close" onclick="window.OGOR.App.closeModal()">×</button>
      </div>
      <div class="grid-2" style="margin-bottom:12px;">
        <img src="${esc(c.proofImage)}" alt="Proof" style="width:100%;border-radius:10px;max-height:200px;object-fit:cover;border:1px solid #CBD5E1;" />
        <div style="font-size:0.83rem;background:#F8FAFC;padding:12px;border-radius:10px;">
          <div><strong>Department:</strong> ${esc(c.deptName)}</div>
          <div><strong>Official Email:</strong> <span class="mono">${esc(c.deptEmail || "-")}</span></div>
          <div><strong>Citizen:</strong> ${esc(c.citizenName)} (+91-${esc(c.citizenPhone || "-")})</div>
          <div><strong>Proof ID:</strong> <span class="mono">${esc(c.proofId)}</span> • 📍 ${esc(c.geotag)}</div>
          <div><strong>Reminders:</strong> ${c.reminderCount}</div>
          ${c.resolutionNote ? `<div style="margin-top:6px;background:#ECFDF5;padding:6px 8px;border-radius:6px;color:#065F46;"><strong>✓ Resolved:</strong> ${esc(c.resolutionNote)}</div>` : ""}
        </div>
      </div>
      <div class="letter-paper" style="margin-bottom:12px;">${esc(c.formalLetter)}</div>
      <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;">
        <button class="btn btn-outline btn-sm" onclick="window.OGOR.Voice.speak(window.OGOR.DB.getComplaints().find(x=>x.id==='${c.id}').formalLetter, '${c.language}')">🔊 Read Aloud</button>
        ${isOfficer && c.status !== "Rectified" ? `<button class="btn btn-emerald btn-sm" onclick="window.OGOR.App.openRectifyModal('${c.id}')">✓ Rectify & Resolve</button>` : ""}
        <button class="btn btn-primary btn-sm" onclick="window.OGOR.App.closeModal()">Close</button>
      </div>
    `, true);
  }

  function openRectifyModal(complaintId) {
    const c = window.OGOR.DB.getComplaints().find((x) => x.id === complaintId);
    if (!c) return;
    openModal(`
      <div class="modal-head">
        <h3>✅ Rectify Problem — ${esc(c.id)}</h3>
        <button class="modal-close" onclick="window.OGOR.App.closeModal()">×</button>
      </div>
      <div class="field"><label>Official Action / Rectification Note</label><textarea id="rectifyNoteInput" class="textarea" placeholder="Describe the action taken..."></textarea></div>
      <div class="field"><label>Completion Photo (Optional)</label><input type="file" accept="image/*" id="rectifyPhotoInput" class="input" /></div>
      <div style="display:flex;gap:8px;justify-content:flex-end;">
        <button class="btn btn-outline" onclick="window.OGOR.App.closeModal()">Cancel</button>
        <button class="btn btn-emerald" id="confirmRectifyBtn">Confirm & Notify Citizen</button>
      </div>
    `);
    document.getElementById("confirmRectifyBtn").onclick = () => {
      const note = document.getElementById("rectifyNoteInput").value.trim() || "Issue successfully rectified.";
      const f = document.getElementById("rectifyPhotoInput");
      const done = (img) => {
        window.OGOR.DB.updateComplaintStatus(c.id, "Rectified", state.user, note, img || null);
        closeModal();
        toast(`✅ ${c.id} rectified! Citizen notified.`, "success");
        window.OGOR.Voice.speak(`Great work! Complaint ${c.id} is marked rectified and the citizen has been notified.`, state.lang);
        render();
      };
      if (f.files && f.files[0]) {
        const r = new FileReader();
        r.onload = (e) => done(e.target.result);
        r.readAsDataURL(f.files[0]);
      } else done(null);
    };
  }

  function openDatabaseModal(tab) {
    if (tab) state.dbModalTab = tab;
    const db = window.OGOR.DB.getData();
    const active = state.dbModalTab;
    let body = "";
    if (active === "users") {
      body = db.users.length
        ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Role</th><th>Name</th><th>Phone</th><th>District</th><th>Warnings</th><th>Status</th></tr></thead><tbody>${db.users.map((u) => `<tr><td><span class="badge badge-state">${u.role}</span></td><td><strong>${esc(u.name)}</strong></td><td class="mono">+91-${esc(u.phone)}</td><td>${esc(u.district)}</td><td>${u.warnings || 0}/3</td><td>${window.OGOR.DB.isUserBlocked(u) ? `<span class="badge badge-overdue">Blocked</span>` : `<span class="badge badge-rectified">Active</span>`}</td></tr>`).join("")}</tbody></table></div>`
        : `<div class="muted" style="text-align:center;padding:22px;">No users registered yet — clean database with zero default demo names!</div>`;
    } else if (active === "complaints") {
      body = db.complaints.length
        ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>ID</th><th>Level</th><th>Department</th><th>Citizen</th><th>Status</th></tr></thead><tbody>${db.complaints.map((c) => `<tr><td class="mono"><strong>${esc(c.id)}</strong></td><td>${levelBadge(c.govtLevel)}</td><td>${esc(c.deptName)}</td><td>${esc(c.citizenName)}</td><td>${statusBadge(c.status)}</td></tr>`).join("")}</tbody></table></div>`
        : `<div class="muted" style="text-align:center;padding:22px;">No complaints filed yet.</div>`;
    } else {
      body = `<div style="display:flex;gap:8px;margin-bottom:8px;"><button class="btn btn-primary btn-sm" id="btnDlSql">⬇️ Download SQL</button><button class="btn btn-outline btn-sm" id="btnDlJson">⬇️ Download JSON</button></div><div class="sql-box">${esc(window.OGOR.DB.exportMySQLDump())}</div>`;
    }
    openModal(`
      <div class="modal-head">
        <h3>🗄️ Database Inspector (Clean LocalDB + MySQL Export)</h3>
        <button class="modal-close" onclick="window.OGOR.App.closeModal()">×</button>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
        <button class="btn btn-sm ${active === "users" ? "btn-primary" : "btn-outline"}" onclick="window.OGOR.App.openDatabaseModal('users')">Users (${db.users.length})</button>
        <button class="btn btn-sm ${active === "complaints" ? "btn-primary" : "btn-outline"}" onclick="window.OGOR.App.openDatabaseModal('complaints')">Complaints (${db.complaints.length})</button>
        <button class="btn btn-sm ${active === "sql" ? "btn-primary" : "btn-outline"}" onclick="window.OGOR.App.openDatabaseModal('sql')">MySQL Export</button>
        <button class="btn btn-sm btn-danger" style="margin-left:auto;" id="btnResetDbClean">Clear / Reset DB</button>
      </div>
      ${body}
    `, true);
    document.getElementById("btnResetDbClean")?.addEventListener("click", async () => {
      await window.OGOR.DB.resetDatabase();
      toast("Database cleared (zero demo names).", "success");
      openDatabaseModal(active);
    });
    document.getElementById("btnDlSql")?.addEventListener("click", () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([window.OGOR.DB.exportMySQLDump()], { type: "text/sql" }));
      a.download = "ogor_live_export.sql";
      a.click();
    });
    document.getElementById("btnDlJson")?.addEventListener("click", () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(window.OGOR.DB.getData(), null, 2)], { type: "application/json" }));
      a.download = "ogor_live_backup.json";
      a.click();
    });
  }

  // ========================== FRIENDLY AGENTIC CHAT HANDLER ==========================
  function appendChat(role, text, extra) {
    state.chat.push({
      role,
      text,
      lang: state.lang,
      ts: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      ...(extra || {})
    });
  }

  async function handleUserMessage(rawText, fromCallOrFab = false) {
    const text = String(rawText || "").trim();
    if (!text) return;

    const detectedLang = window.OGOR.NLP.detectLanguage(text, state.lang);
    if (/[\u0C00-\u0C7F]/.test(text) && state.lang !== "te") {
      state.lang = "te";
      updateHeaderTexts();
    }

    // Even BEFORE login, Mitra AI talks warmly like a friend & answers general govt questions!
    const intent = window.OGOR.NLP.detectIntent(text);

    // 1. Check letter confirmation first if logged in with a pending draft
    if (state.user && state.pendingDraft) {
      const conf = window.OGOR.NLP.classifyConfirmation(text);
      if (conf === "yes") {
        appendChat("user", text);
        await submitPendingDraft();
        return;
      }
      if (conf === "no") {
        state.pendingDraft = null;
        const msg = detectedLang === "te"
          ? "సరే మిత్రమా, లేఖను రద్దు చేశాను. మీరు మళ్లీ మీ సమస్యను చెప్పవచ్చు!"
          : "No problem, friend — I cancelled that draft. Tell me how you'd like to change it whenever you're ready!";
        appendChat("user", text);
        appendChat("bot", msg);
        render();
        window.OGOR.Voice.speak(msg, detectedLang);
        return;
      }
    }

    // 2. Silly joke / abuse check for citizens
    if (state.user && state.user.role === "citizen") {
      const abuse = window.OGOR.NLP.isSillyOrAbusive(text);
      if (abuse.flagged) {
        const res = window.OGOR.DB.recordAbuseAttempt(state.user.id, text);
        state.user = res.user;
        const reason = detectedLang === "te" ? abuse.reasonTe : abuse.reasonEn;
        appendChat("user", text);
        appendChat("warn", `⚠️ ${reason} (Strike ${res.warnings}/3)`);
        render();
        if (res.blocked) {
          showBlockedModal(res.user);
          setTimeout(() => { logout(); showBlockedModal(res.user); }, 1000);
        } else {
          showWarningModal(res.warnings, reason);
        }
        return;
      }
    }

    // 3. Always add to chat if logged in
    if (state.user) appendChat("user", text);

    // Helper to speak & show reply (works both pre-login & post-login!)
    const respond = (replyText, navTab) => {
      if (state.user) {
        appendChat("bot", replyText);
        if (navTab && fromCallOrFab) state.activeTab = navTab;
        render();
      } else {
        toast(`🤖 <strong>Mitra AI:</strong> ${esc(replyText)}`, "success", 8500);
      }
      window.OGOR.Voice.speak(replyText, detectedLang);
    };

    if (intent === "NAV_LOGOUT" && state.user) { logout(); return; }
    if (intent === "NAV_SETTINGS") { openLiveSettingsModal(); return; }
    if (intent === "NAV_DATABASE") { openDatabaseModal("users"); return; }
    if (intent === "NAV_BUDGET" && state.user) { state.activeTab = "budget"; respond(detectedLang === "te" ? "FY 2026-27 ఆర్థిక బడ్జెట్ పేజీ తెరిచాను మిత్రమా!" : "Opened the FY 2026-27 Finance Budget dashboard for you, friend!"); return; }
    if (intent === "NAV_WORKS" && state.user) { state.activeTab = "works"; respond(detectedLang === "te" ? "ప్రభుత్వ పనుల ఖర్చుల వివరాలు చూపిస్తున్నాను!" : "Opening Public Works & Road Expenditure ledger!"); return; }
    if (intent === "NAV_SCHEMES" && state.user) { state.activeTab = "schemes"; respond(detectedLang === "te" ? "పథకాలు మరియు డాక్యుమెంట్ల పేజీ తెరిచాను!" : "Here are all State and Central schemes with financial details and required documents!"); return; }
    if (intent === "NAV_COMPLAINTS" && state.user) { state.activeTab = state.user.role === "citizen" ? "complaints" : "queue"; respond(detectedLang === "te" ? "మీ ఫిర్యాదుల విభాగం తెరిచాను!" : "Opened your complaints tracker!"); return; }

    if (intent === "GREETING") { respond(friendlyGreeting(detectedLang, state.user)); return; }
    if (intent === "SMALL_TALK") { respond(window.OGOR.NLP.answerSmallTalk(text, detectedLang)); return; }

    if (intent === "SCHEME_DOCS" || intent === "SCHEME_DOCS_ALL") {
      const s = window.OGOR.NLP.findMatchingScheme(text);
      const ans = window.OGOR.NLP.answerSchemeDocs(s, detectedLang);
      respond(ans.text, ans.navigate);
      return;
    }

    if (intent === "CIVIC_GUIDE") {
      const g = window.OGOR.NLP.findMatchingGuide(text);
      if (g) {
        respond(detectedLang === "te" ? g.answerTe : g.answerEn);
        return;
      }
    }

    if (intent === "BUDGET_QUERY") {
      const ans = window.OGOR.NLP.answerBudgetQuery(text, detectedLang);
      respond(ans.text, ans.navigate);
      return;
    }

    if (intent === "SCHEME_QUERY") {
      const ans = window.OGOR.NLP.answerSchemeQuery(text, detectedLang);
      respond(ans.text, ans.navigate);
      return;
    }

    if (intent === "STATUS_QUERY" && state.user) {
      const ans = window.OGOR.NLP.answerStatusQuery(text, state.user, detectedLang);
      respond(ans.text, ans.navigate);
      return;
    }

    // 4. General Open-Ended Question -> Try Live AI (Gemini / Backend) first, else smart friendly analysis!
    if (intent === "GENERAL_QUESTION") {
      const live = await window.OGOR.LiveAPI.askLiveAI(text, detectedLang, "FY 2026-27 Andhra Pradesh & Central India Civic Portal");
      if (live.ok) {
        respond(live.reply);
        return;
      }
      const fallback = detectedLang === "te"
        ? `మంచి ప్రశ్న మిత్రమా! నేను దీనిని విశ్లేషించాను. మీరు ప్రభుత్వ పథకాల డాక్యుమెంట్లు, FY 2026-27 బడ్జెట్, పాస్‌పోర్ట్/పాన్/ఓటర్ ID, లేదా అత్యవసర హెల్ప్‌లైన్ల (112, 1930, 1100) గురించి అడగవచ్చు. మీకు లైవ్ ChatGPT-లాంటి సమాధానాలు కావాలంటే పైన 'Live API' లో Gemini API Key జతచేయండి — లేదా ఇది మీ సమస్య అయితే నాకు స్పష్టంగా చెప్పండి, నేను వెంటనే అధికారిక లేఖ రాస్తాను!`
        : `Great question, friend! Here's how I can help right away: I can share financial details and required documents for 12+ State and Central schemes, FY 2026-27 budgets, Passport/PAN/Voter ID/DL guides, and 24x7 helplines (112, 1930, 1100). If you want unlimited live ChatGPT-style answers for brand-new topics, add a Gemini API key in Live API Settings — or if you're facing a personal problem, tell me what happened and I'll draft a formal letter to the right department!`;
      respond(fallback);
      return;
    }

    // 5. Actionable Grievance -> Check login, analyze department (State AP OR Central India), draft formal letter & read aloud!
    if (!state.user) {
      const dept = window.OGOR.NLP.classifyDepartment(text);
      const reply = detectedLang === "te"
        ? `మీ సమస్యను నేను అర్థం చేసుకున్నాను — ఇది ${dept.nameTe} (${dept.level}) కు సంబంధించినది. ఈ సమస్యకు అధికారిక లేఖ పంపడానికి దయచేసి ముందుగా మీ పేరు, ఫోన్ నంబర్ మరియు పాస్‌వర్డ్‌తో లాగిన్ లేదా నమోదు చేసుకోండి!`
        : `I hear you, friend, and I'm sorry you're dealing with that! I analyzed your problem and it belongs to ${dept.nameEn} under ${dept.level}. Just sign in or register with your name, phone number, and password so I can generate the formal letter in your name and send it with proof!`;
      respond(reply);
      return;
    }

    const dept = window.OGOR.NLP.classifyDepartment(text);
    const letterObj = window.OGOR.NLP.generateFormalLetter(state.user, text, dept, detectedLang, state.proofDraft.proofId, state.proofDraft.geotag);
    state.pendingDraft = {
      dept,
      subject: letterObj.subject,
      formalLetter: letterObj.formalLetter,
      rawTranscript: text,
      language: detectedLang
    };
    state.activeTab = "voice";

    const msg = detectedLang === "te"
      ? `నేను మీ సమస్యను విశ్లేషించాను మిత్రమా! ఇది ${dept.nameTe} (${dept.level}) కు వెళ్తుంది. అధికారిక లేఖను సిద్ధం చేశాను — నేను చదివి వినిపిస్తాను. సరిగ్గా ఉంటే "అవును" అని చెప్పండి లేదా Confirm బటన్ నొక్కండి!`
      : `I've analyzed your problem, friend, and I'm on it! This goes directly to **${dept.nameEn}** (${dept.level}). I drafted your formal petition letter below. Let me read it back to you — say "Yes" or click OK to send it right now!`;
    appendChat("bot", msg);
    render();

    const speakFull = `${letterObj.formalLetter.replace(/__PETITION_ID__/g, "new reference").replace(/__PROOF_ID__/g, state.proofDraft.proofId)} ${detectedLang === "te" ? "దయచేసి నిర్ధారించండి. పంపడానికి అవును అని చెప్పండి లేదా OK నొక్కండి." : "Should I send this formal letter with your proof now? Just say Yes or click OK."}`;
    window.OGOR.Voice.speak(speakFull, detectedLang);
  }

  async function submitPendingDraft() {
    if (!state.pendingDraft || !state.user) return;
    const d = state.pendingDraft;
    const saved = await window.OGOR.DB.addComplaint({
      citizen: state.user,
      dept: d.dept,
      rawTranscript: d.rawTranscript,
      subject: d.subject,
      formalLetter: d.formalLetter,
      language: d.language,
      proofId: state.proofDraft.proofId,
      geotag: state.proofDraft.geotag,
      geotagLat: state.proofDraft.geotagLat,
      geotagLng: state.proofDraft.geotagLng,
      proofImage: state.proofDraft.proofImage
    });
    state.pendingDraft = null;
    state.proofDraft = {
      proofId: "PRF-" + Math.floor(100000 + Math.random() * 899999),
      geotag: state.proofDraft.geotag,
      geotagLat: state.proofDraft.geotagLat,
      geotagLng: state.proofDraft.geotagLng,
      proofImage: null,
      fileName: ""
    };
    const msg = d.language === "te"
      ? `పంపేసాను మిత్రమా! మీ అధికారిక ఫిర్యాదు సంఖ్య ${saved.id}. ఇది ${d.dept.nameTe} (${d.dept.level}) కు పంపబడింది. సమస్య పరిష్కారమయ్యే వరకు రిమైండర్లు వెళ్తూనే ఉంటాయి!`
      : `All sent, friend! Your formal petition ID is ${saved.id}, routed straight to ${d.dept.nameEn} (${d.dept.level}). Reminders stay active until they resolve your problem!`;
    appendChat("bot", msg);
    toast(`✅ ${msg}`, "success", 7500);
    render();
    window.OGOR.Voice.speak(msg, d.language);
  }

  function captureGeotag() {
    if (!navigator.geolocation) {
      toast("Location not supported in browser.", "info");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lng = Number(pos.coords.longitude.toFixed(4));
        state.proofDraft.geotagLat = lat;
        state.proofDraft.geotagLng = lng;
        state.proofDraft.geotag = `${lat}° N, ${lng}° E`;
        toast(`📍 Geotag captured: ${state.proofDraft.geotag}`, "success");
        render();
      },
      () => toast("Location permission unavailable. You can still submit your proof.", "info"),
      { timeout: 5000 }
    );
  }

  // ========================== VIEWS ==========================
  function renderAuthView() {
    const isTe = state.lang === "te";
    const tab = state.authTab;

    return `
      <section class="auth-wrapper">
        <div class="auth-grid">
          <div class="auth-hero">
            <div class="hero-badge">📞 ${isTe ? "ఫోన్ కాల్‌లా మాట్లాడే వాయిస్ AI • తెలుగు & English" : "Friendly Phone-Call Voice AI • English & Telugu"}</div>
            <h1>${isTe ? "మీ స్నేహితుడిలా మాట్లాడే ప్రభుత్వ సహాయకుడు" : "Talk to Your Government Like a Friend on a Call"}</h1>
            <p>${isTe
              ? "పథకాల ఆర్థిక వివరాలు, అవసరమైన డాక్యుమెంట్లు, FY 2026-27 బడ్జెట్ ఖర్చులు అడగండి — లేదా ఏదైనా సమస్య చెబితే దాన్ని అధికారిక లేఖగా మార్చి రాష్ట్ర (AP) లేదా కేంద్ర ప్రభుత్వ శాఖకు పంపిస్తాము!"
              : "Ask anything about government schemes, required documents, or FY 2026-27 State & Central budgets — or simply tell us your problem and our AI drafts a formal petition letter and sends it to the right department."}</p>

            <div class="call-welcome-strip">
              <div>
                <strong style="font-size:1.02rem;color:#FFFFFF;">📞 ${isTe ? "మిత్ర AI తో ఇప్పుడే మాట్లాడండి" : "Start Friendly Voice Call with Mitra AI"}</strong><br/>
                <span style="font-size:0.82rem;color:#D1FAE5;">${isTe ? "బటన్ నొక్కండి — నిరంతర వాయిస్ సంభాషణ వెంటనే మొదలవుతుంది!" : "Tap once for continuous hands-free ChatGPT-style conversation!"}</span>
              </div>
              <button type="button" class="btn btn-emerald" id="heroCallStartBtn" style="padding:12px 20px;font-size:0.95rem;">
                🎙️ ${isTe ? "ఇప్పుడే మాట్లాడండి" : "Talk Live Now"}
              </button>
            </div>

            <div class="hero-features" style="margin-top:18px;">
              <div class="hero-feat"><div class="hero-feat-icon">📄</div><div><strong>${isTe ? "పథకాల డాక్యుమెంట్లు" : "Scheme Documents"}</strong><br/>${isTe ? "ఏ పథకానికి ఏ పత్రాలు కావాలో వెంటనే చెబుతుంది" : "Instant checklists for 12+ State & Central schemes"}</div></div>
              <div class="hero-feat"><div class="hero-feat-icon">💰</div><div><strong>FY 2026-27 ${isTe ? "బడ్జెట్" : "Budget"}</strong><br/>${isTe ? "రాష్ట్ర (AP) & కేంద్ర బడ్జెట్, ఖర్చుల వివరాలు" : "AP State & Union Budget + scheme spending"}</div></div>
              <div class="hero-feat"><div class="hero-feat-icon">🏛️</div><div><strong>${isTe ? "రాష్ట్ర & కేంద్ర రూటింగ్" : "State & Central Routing"}</strong><br/>${isTe ? "సమస్యను సరైన శాఖకు లేఖతో పంపుతుంది" : "Sends formal letters to AP or Central Ministries"}</div></div>
              <div class="hero-feat"><div class="hero-feat-icon">🔐</div><div><strong>${isTe ? "సులభమైన OTP లాగిన్" : "Quick OTP Login"}</strong><br/>${isTe ? "6 అంకెల OTP లేదా పేరు & పాస్‌వర్డ్" : "6-digit normal OTP or Name & Password login"}</div></div>
            </div>
            <div class="hero-team-pill">⚡ Powered by HackPulse Core (VIIT)</div>
          </div>

          <div class="auth-card">
            <h2>${tab === "register" ? (isTe ? "కొత్త ఖాతా నమోదు" : "Create Your Account") : (isTe ? "మీ ఫోన్ నంబర్‌తో లాగిన్" : "Sign In to Your Portal")}</h2>
            <p class="auth-sub">${tab === "register"
              ? (isTe ? "మీ పేరు, ఫోన్ నంబర్ మరియు పాస్‌వర్డ్ నమోదు చేయండి." : "Register with your name, mobile number, and password.")
              : (isTe ? "ఇక్కడే 6 అంకెల OTP పొందండి లేదా పాస్‌వర్డ్‌తో లాగిన్ చేయండి." : "Generate a 6-digit OTP directly on screen, or use Phone + Password.")}</p>

            <div class="auth-tabs" style="grid-template-columns:1fr 1fr 1fr;">
              <button type="button" class="auth-tab ${tab === "otp" ? "active" : ""}" data-authtab="otp">📩 Phone OTP</button>
              <button type="button" class="auth-tab ${tab === "password" ? "active" : ""}" data-authtab="password">🔑 Password</button>
              <button type="button" class="auth-tab ${tab === "register" ? "active" : ""}" data-authtab="register">📝 Register</button>
            </div>

            ${tab === "otp" ? `
              <div class="field">
                <label>${isTe ? "మొబైల్ నంబర్ (10 అంకెలు)" : "Mobile Number (+91)"}</label>
                <div class="input-row">
                  <input class="input mono" id="loginPhoneInput" maxlength="10" value="${esc(state.pendingPhoneForOtp)}" placeholder="Enter 10-digit phone number" />
                  <button type="button" class="btn btn-voice btn-sm" id="btnSpeakPhone">🎙️</button>
                </div>
              </div>
              <button type="button" class="btn btn-saffron" style="width:100%;margin-bottom:10px;" id="btnSendRealOtp">🔑 ${isTe ? "OTP పొందండి" : "Generate OTP"}</button>
              <div id="otpStatusBox">${renderOtpStatusHtml()}</div>
              <div class="field">
                <label>${isTe ? "6 అంకెల OTP నమోదు చేయండి" : "Enter 6-Digit OTP"}</label>
                <div class="input-row">
                  <input class="input mono" id="loginOtpInput" maxlength="6" placeholder="${isTe ? "6 అంకెల OTP" : "Enter 6-digit OTP"}" />
                  <button type="button" class="btn btn-voice btn-sm" id="btnSpeakOtp">🎙️</button>
                </div>
              </div>
              <button type="button" class="btn btn-primary" style="width:100%;padding:12px;" id="btnVerifyRealOtp">✓ ${isTe ? "నిర్ధారించి లాగిన్ చేయండి" : "Verify OTP & Sign In"}</button>
              <div style="text-align:center;margin-top:12px;font-size:0.82rem;">
                ${isTe ? "కొత్త వినియోగదారులా?" : "New here?"}
                <button type="button" style="border:none;background:none;color:#1D4ED8;font-weight:800;cursor:pointer;" onclick="window.OGOR.App.switchAuthTab('register')">${isTe ? "పేరు & పాస్‌వర్డ్‌తో నమోదు చేసుకోండి" : "Register with Name, Phone & Password"}</button>
              </div>
            ` : tab === "password" ? `
              <form id="phonePassLoginForm">
                <div class="field">
                  <label>${isTe ? "మొబైల్ నంబర్" : "Mobile Number"}</label>
                  <input class="input mono" id="pwPhoneInput" maxlength="10" required value="${esc(state.pendingPhoneForOtp)}" placeholder="10-digit mobile number" />
                </div>
                <div class="field">
                  <label>${isTe ? "పాస్‌వర్డ్" : "Password"}</label>
                  <input class="input" type="password" id="pwPassInput" required placeholder="Enter your password" />
                </div>
                <button type="submit" class="btn btn-primary" style="width:100%;padding:12px;">🔐 ${isTe ? "లాగిన్ చేయండి" : "Sign In"}</button>
              </form>
              <div style="text-align:center;margin-top:12px;font-size:0.82rem;">
                ${isTe ? "కొత్త వినియోగదారులా?" : "New here?"}
                <button type="button" style="border:none;background:none;color:#1D4ED8;font-weight:800;cursor:pointer;" onclick="window.OGOR.App.switchAuthTab('register')">${isTe ? "ఇక్కడ నమోదు చేసుకోండి" : "Create Account"}</button>
              </div>
            ` : `
              ${state.verifiedPhone && state.verifiedPhone === state.pendingPhoneForOtp ? `<div style="background:#ECFDF5;border:1px solid #6EE7B7;color:#065F46;padding:8px 12px;border-radius:8px;font-size:0.8rem;font-weight:700;margin-bottom:10px;">✓ ${isTe ? `మొబైల్ +91-${esc(state.verifiedPhone)} OTP ధృవీకరించబడింది` : `Mobile +91-${esc(state.verifiedPhone)} verified via OTP`}</div>` : ""}
              <form id="registerUserForm">
                <div class="field">
                  <label>${isTe ? "మీ పూర్తి పేరు *" : "Full Name *"}</label>
                  <input class="input" id="regName" required placeholder="Enter your full name" />
                </div>
                <div class="grid-2" style="gap:10px;">
                  <div class="field">
                    <label>${isTe ? "మొబైల్ నంబర్ *" : "Mobile Number *"}</label>
                    <input class="input mono" id="regPhone" maxlength="10" required value="${esc(state.pendingPhoneForOtp)}" placeholder="10-digit mobile" />
                  </div>
                  <div class="field">
                    <label>${isTe ? "పాస్‌వర్డ్ *" : "Password *"}</label>
                    <input class="input" type="password" id="regPassword" minlength="4" required placeholder="Create password" />
                  </div>
                </div>
                <div class="grid-2" style="gap:10px;">
                  <div class="field">
                    <label>${isTe ? "ఖాతా రకం" : "Portal Role"}</label>
                    <select class="select" id="regRole">
                      <option value="citizen">Common Citizen</option>
                      <option value="sachivalayam">Sachivalayam Member</option>
                      <option value="minister">Minister / Dept Officer</option>
                    </select>
                  </div>
                  <div class="field">
                    <label>${isTe ? "పుట్టిన తేదీ (ఐచ్ఛికం)" : "Date of Birth (Optional)"}</label>
                    <input class="input" type="date" id="regDob" />
                  </div>
                </div>
                <div class="grid-2" style="gap:10px;">
                  <div class="field">
                    <label>${isTe ? "జిల్లా" : "District"}</label>
                    <select class="select" id="regDistrict">${window.OGOR.DISTRICTS.map((d) => `<option value="${d}">${d}</option>`).join("")}</select>
                  </div>
                  <div class="field">
                    <label>${isTe ? "ఆధార్ (ఐచ్ఛికం)" : "Aadhaar (Optional)"}</label>
                    <input class="input mono" id="regAadhaar" maxlength="12" placeholder="12 digits (optional)" />
                  </div>
                </div>
                <div class="field hidden" id="regDeptWrap">
                  <label>Assigned Department (For Minister / Officer)</label>
                  <select class="select" id="regDept">
                    <option value="all">All Departments</option>
                    ${window.OGOR.DEPARTMENTS.map((d) => `<option value="${d.id}">${d.nameEn}</option>`).join("")}
                  </select>
                </div>
                <button type="submit" class="btn btn-emerald" style="width:100%;padding:12px;">✅ ${isTe ? "ఖాతా సృష్టించి ప్రారంభించండి" : "Register & Enter Portal"}</button>
              </form>
            `}
          </div>
        </div>
      </section>`;
  }

  function renderSidebar() {
    const u = state.user;
    const isTe = state.lang === "te";
    const isOfficer = u.role === "minister" || u.role === "sachivalayam";
    const pendingCount = window.OGOR.DB.getComplaintsForUser(u).filter((c) => c.status !== "Rectified").length;
    const unread = window.OGOR.DB.getNotificationsForUser(u.id).filter((n) => !n.read).length;

    const items = isOfficer
      ? [
          { id: "queue", icon: "📥", label: isTe ? "ప్రజా సమస్యలు" : "Citizen Problems", badge: pendingCount || null },
          { id: "voice", icon: "🤖", label: isTe ? "మిత్ర AI సహాయకుడు" : "Mitra AI Chat" },
          { id: "budget", icon: "💰", label: isTe ? "FY 2026-27 బడ్జెట్" : "FY 2026-27 Budget" },
          { id: "schemes", icon: "📋", label: isTe ? "పథకాలు & పత్రాలు" : "Schemes & Docs" },
          { id: "works", icon: "🏗️", label: isTe ? "ప్రభుత్వ పనులు" : "Public Works" },
          { id: "notifications", icon: "🔔", label: isTe ? "రిమైండర్లు" : "Notifications", badge: unread || null }
        ]
      : [
          { id: "voice", icon: "📞", label: isTe ? "మిత్ర AI (వాయిస్ చాట్)" : "Mitra AI (Voice)" },
          { id: "complaints", icon: "📂", label: isTe ? "నా ఫిర్యాదులు" : "My Complaints", badge: pendingCount || null, badgeCls: "warn" },
          { id: "schemes", icon: "📋", label: isTe ? "పథకాలు & పత్రాలు" : "Schemes & Docs" },
          { id: "budget", icon: "💰", label: isTe ? "FY 2026-27 బడ్జెట్" : "FY 2026-27 Budget" },
          { id: "works", icon: "🏗️", label: isTe ? "ప్రభుత్వ పనులు" : "Public Works" },
          { id: "notifications", icon: "🔔", label: isTe ? "సూచనలు" : "Notifications", badge: unread || null }
        ];

    return `
      <aside class="sidebar">
        <div class="role-card ${u.role === "minister" ? "role-minister" : u.role === "sachivalayam" ? "role-sachivalayam" : ""}">
          <span class="role-chip">${u.role}</span>
          <h4>${esc(u.name)}</h4>
          <p>+91-${esc(u.phone)}<br/>${esc(u.district)}</p>
        </div>
        <nav class="nav-list">
          ${items.map((it) => `
            <button type="button" class="nav-item ${state.activeTab === it.id ? "active" : ""}" data-tab="${it.id}">
              <span class="nav-item-left"><span>${it.icon}</span><span>${it.label}</span></span>
              ${it.badge ? `<span class="nav-badge ${it.badgeCls || ""}">${it.badge}</span>` : ""}
            </button>`).join("")}
        </nav>
        <div class="sidebar-footer"><strong>Powered by HackPulse Core (VIIT)</strong></div>
      </aside>`;
  }

  function renderVoiceHub() {
    const u = state.user;
    const isTe = state.lang === "te";
    const draft = state.pendingDraft;
    const previewImg = state.proofDraft.proofImage ||
      window.OGOR.getSampleProofSvgDataUrl(state.proofDraft.fileName || "Attach Proof Photo", state.proofDraft.geotag, state.proofDraft.proofId);

    return `
      <div class="page-hero">
        <div>
          <h2>${isTe ? `హలో ${esc(u.name)} మిత్రమా!` : `Hey ${esc(u.name)}!`} 👋</h2>
          <p>${isTe ? "ఫోన్ కాల్‌లా మాట్లాడండి! పథకాల డాక్యుమెంట్లు, FY 2026-27 బడ్జెట్, పాస్‌పోర్ట్/పాన్, లేదా మీ సమస్య ఏదైనా అడగండి." : "Chat or talk live like a friend on a call. Ask about scheme finances, required documents, FY 2026-27 budgets, civic guides, or speak any problem to draft a formal letter to State or Central government!"}</p>
        </div>
        <button type="button" class="btn btn-saffron" id="btnStartCallInside">📞 ${window.OGOR.Voice.isCallMode() ? (isTe ? "కాల్ ముగించు" : "End Voice Call") : (isTe ? "లైవ్ కాల్ ప్రారంభించు" : "Start Live Voice Call")}</button>
      </div>

      ${u.age !== null && u.age < 18 ? `<div class="banner banner-minor"><div><h4>⚠️ ${isTe ? `మైనర్ ఖాతా హెచ్చరిక (వయస్సు ${u.age})` : `Under-18 Minor Account Notice (Age ${u.age})`}</h4><p>${isTe ? "అధికారిక ఫిర్యాదులను తల్లిదండ్రులు/సంరక్షకుల అవగాహనలో మాత్రమే పంపండి." : "Please submit official petitions only with parent or guardian awareness."}</p></div></div>` : ""}

      <div class="voice-studio-grid">
        <div class="card chat-panel">
          <div class="card-head" style="margin-bottom:8px;">
            <h3>🤖 Mitra AI — ${isTe ? "తెలుగు & English స్నేహపూర్వక అసిస్టెంట్" : "Friendly State & Central AI Companion"}</h3>
            <span class="badge ${window.OGOR.LiveAPI.hasLiveAi() ? "badge-rectified" : "badge-state"}">${window.OGOR.LiveAPI.hasLiveAi() ? "LIVE GEMINI" : "VOICE AI"}</span>
          </div>

          <div class="quick-chips">
            <button type="button" class="chip" data-quick="What documents are required for Thalliki Vandanam scheme?">📄 Thalliki Vandanam Docs</button>
            <button type="button" class="chip" data-quick="దీపం 2.0 కోసం ఏ డాక్యుమెంట్లు కావాలి మరియు బడ్జెట్ ఎంత?">🔥 దీపం 2.0 వివరాలు</button>
            <button type="button" class="chip" data-quick="Explain the current year 2026-27 Central and AP finance budget">💰 FY 2026-27 Budget</button>
            <button type="button" class="chip" data-quick="How much is spent on NTR Bharosa pension scheme?">🏦 Pension Financials</button>
            <button type="button" class="chip" data-quick="How do I apply for an Indian passport and what documents are needed?">🛂 Passport Guide</button>
            <button type="button" class="chip" data-quick="My train ticket refund from IRCTC is stuck and delayed for 2 weeks">🚆 Central Railway Issue</button>
            <button type="button" class="chip" data-quick="There are huge potholes on our main road causing accidents">🕳️ State Road Issue</button>
            <button type="button" class="chip chip-warn" data-quick="Haha tell me a funny ghost joke">⚠️ Test Joke Warning</button>
          </div>

          <div class="chat-messages" id="chatMessagesBox">
            ${state.chat.map((m) => `
              <div class="msg-bubble ${m.role === "user" ? "msg-user" : m.role === "warn" ? "msg-warn" : "msg-bot"}">
                <div>${esc(m.text).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")}</div>
                <div class="msg-meta">
                  <span>${m.role === "user" ? esc(u.name) : "Mitra AI"} • ${esc(m.ts || "")}</span>
                  ${m.role === "bot" ? `<button type="button" style="border:none;background:none;cursor:pointer;color:inherit;" onclick="window.OGOR.Voice.speak(decodeURIComponent('${encodeURIComponent(m.text.replace(/\*\*/g, ""))}'), '${m.lang || state.lang}')">🔊</button>` : ""}
                </div>
              </div>`).join("")}
          </div>

          <form class="chat-input-bar" id="chatSendForm">
            <button type="button" class="btn btn-voice" id="btnChatMic" title="Speak">🎙️</button>
            <input class="input" id="chatTextInput" placeholder="${isTe ? "ఏదైనా ప్రశ్న లేదా సమస్యను తెలుగు లేదా ఇంగ్లీష్‌లో అడగండి..." : "Ask anything or describe your problem in English or Telugu..."}" autocomplete="off" />
            <button type="submit" class="btn btn-primary">${isTe ? "పంపండి" : "Send"}</button>
          </form>
        </div>

        <div style="display:flex;flex-direction:column;gap:14px;">
          <div class="voice-orb-card">
            <div style="font-size:0.78rem;color:#FCD34D;font-weight:700;text-transform:uppercase;" id="studioOrbStatus">${isTe ? "మాట్లాడటానికి సిద్ధం" : "Ready to Chat"}</div>
            <button type="button" class="voice-orb" id="studioVoiceOrb" title="Tap to Speak">📞</button>
            <div style="font-weight:700;font-size:0.95rem;">${isTe ? "ఒకసారి నొక్కి స్నేహితుడిలా మాట్లాడండి" : "Tap to Talk Like a Phone Call"}</div>
            <div style="font-size:0.76rem;color:#CBD5E1;margin-top:4px;">${isTe ? "సమాధానం చెప్పాక మైక్ మళ్లీ ఆటోమేటిక్‌గా ఆన్ అవుతుంది!" : "Speaks back warmly and auto-listens for your next reply!"}</div>
            <div class="waveform" id="studioWaveform"><span></span><span></span><span></span><span></span><span></span></div>
          </div>

          <div class="proof-box">
            <div style="font-weight:800;font-size:0.88rem;color:#0B2545;margin-bottom:8px;">📸 ${isTe ? "జియోట్యాగ్ ఫోటో / ఆధారం" : "Attach Proof Photo & GPS"}</div>
            <input class="input mono" id="proofIdInput" value="${esc(state.proofDraft.proofId)}" style="margin-bottom:8px;" />
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
              <label class="btn btn-outline btn-xs" style="cursor:pointer;">📷 Upload / Camera<input type="file" accept="image/*" capture="environment" id="proofFileInput" class="hidden" /></label>
              <button type="button" class="btn btn-outline btn-xs" id="btnCaptureGps">📍 Get GPS</button>
            </div>
            <div style="font-size:0.75rem;color:#0F766E;font-weight:700;">GPS: ${esc(state.proofDraft.geotag)}</div>
            <img src="${previewImg}" alt="Proof" class="proof-preview-img" />
          </div>
        </div>
      </div>

      ${draft ? `
        <div class="card" style="border:2px solid #D4A359;background:#FFFDF7;">
          <div class="card-head">
            <div>
              <h3>📜 ${isTe ? "అధికారిక ఫిర్యాదు లేఖ నమూనా" : "Formal Official Letter Preview"} ${levelBadge(draft.dept.level)}</h3>
              <div style="font-size:0.82rem;color:#475569;"><strong>Routing To:</strong> ${esc(draft.dept.nameEn)} (${esc(draft.dept.email)})</div>
            </div>
            <span class="badge badge-review">Say "Yes" or Click OK</span>
          </div>
          <div class="letter-paper">${esc(draft.formalLetter.replace(/__PETITION_ID__/g, "AUTO-ID").replace(/__PROOF_ID__/g, state.proofDraft.proofId))}</div>
          <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:12px;">
            <button type="button" class="btn btn-outline btn-sm" id="btnReadDraftAloud">🔊 Read Aloud</button>
            <button type="button" class="btn btn-outline btn-sm" id="btnCancelDraft">Cancel</button>
            <button type="button" class="btn btn-emerald" id="btnConfirmSubmitDraft">✓ OK — Send to Department</button>
          </div>
        </div>` : ""}
    `;
  }

  function renderSchemesTab() {
    const isTe = state.lang === "te";
    const all = window.OGOR.DB.getSchemes();
    const filtered = all.filter((s) => {
      const okLvl = state.schemeFilter === "all" || s.level.toLowerCase().includes(state.schemeFilter);
      const q = state.schemeSearch.trim().toLowerCase();
      const okQ = !q || `${s.name} ${s.nameTe} ${s.category} ${s.descEn} ${(s.keywords || []).join(" ")}`.toLowerCase().includes(q);
      return okLvl && okQ;
    });

    return `
      <div class="page-hero">
        <div>
          <h2>📋 ${isTe ? "రాష్ట్ర (AP) & కేంద్ర ప్రభుత్వ పథకాలు, ఆర్థిక వివరాలు & డాక్యుమెంట్లు" : "State (AP) & Central Schemes: Financials & Required Documents"}</h2>
          <p>${isTe ? "ప్రతి పథకానికి కేటాయించిన బడ్జెట్, ఖర్చు, వచ్చే సహాయం మరియు కావలసిన డాక్యుమెంట్ల పూర్తి జాబితా." : "Exact financial allocations, amounts spent, beneficiary benefits, and complete required document checklists."}</p>
        </div>
      </div>

      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <input class="input" id="schemeSearchInput" style="max-width:320px;" placeholder="Search scheme (e.g., Pension, Deepam, PM-KISAN, Ration)..." value="${esc(state.schemeSearch)}" />
        <select class="select" id="schemeLevelFilter" style="max-width:200px;">
          <option value="all" ${state.schemeFilter === "all" ? "selected" : ""}>All Levels (State & Central)</option>
          <option value="state" ${state.schemeFilter === "state" ? "selected" : ""}>Andhra Pradesh State</option>
          <option value="central" ${state.schemeFilter === "central" ? "selected" : ""}>Central Government (India)</option>
        </select>
      </div>

      <div class="grid-2">
        ${filtered.map((s) => {
          const pct = Math.round((s.spentCr / s.budgetCr) * 100);
          const docs = isTe ? s.documentsTe : s.documentsEn;
          return `
            <div class="scheme-card">
              <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                ${levelBadge(s.level)}
                <span class="badge badge-rectified">${pct}% Budget Utilized</span>
              </div>
              <h4>${esc(isTe ? s.nameTe : s.name)}</h4>
              <p style="font-size:0.82rem;color:#475569;margin:0;">${esc(isTe ? s.descTe : s.descEn)}</p>
              <div class="scheme-kpi-row">
                <div><strong>₹${s.budgetCr.toLocaleString("en-IN")} Cr</strong><span>Allocated</span></div>
                <div><strong style="color:#0F766E;">₹${s.spentCr.toLocaleString("en-IN")} Cr</strong><span>Spent</span></div>
                <div><strong>${s.resolvedPercent}%</strong><span>Grievances Solved</span></div>
              </div>
              <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
              <div class="scheme-details-box">
                <strong style="color:#0B2545;">💰 ${isTe ? "ఆర్థిక సహాయం" : "Financial Benefit"}:</strong> ${esc(isTe ? s.benefitTe : s.benefitEn)}
              </div>
              <div class="scheme-details-box" style="background:#FFFDF7;border-color:#FDE68A;">
                <strong style="color:#92400E;">📄 ${isTe ? "అవసరమైన డాక్యుమెంట్లు" : "Required Documents"}:</strong>
                <ul class="docs-list">${docs.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:auto;">
                <a href="${esc(s.portal)}" target="_blank" rel="noopener" class="btn btn-outline btn-xs">↗ Official Portal</a>
                <button class="btn btn-saffron btn-xs" onclick="window.OGOR.Voice.speak(decodeURIComponent('${encodeURIComponent(isTe ? `${s.nameTe}. బడ్జెట్ ${s.budgetCr} కోట్లు, ఖర్చు ${s.spentCr} కోట్లు. సహాయం: ${s.benefitTe}. కావలసిన డాక్యుమెంట్లు: ${docs.join(', ')}.` : `${s.name}. Budget ${s.budgetCr} Crores, spent ${s.spentCr} Crores. Benefit: ${s.benefitEn}. Required documents: ${docs.join(', ')}.`)}'), '${state.lang}')">🔊 ${isTe ? "వాయిస్‌లో వినండి" : "Listen Details & Docs"}</button>
              </div>
            </div>`;
        }).join("")}
      </div>`;
  }

  function renderBudgetTab() {
    const isTe = state.lang === "te";
    const budget = window.OGOR.DB.getBudget();
    const central = window.OGOR.CENTRAL_BUDGET_2026;
    const totalAlloc = budget.reduce((s, b) => s + b.allocatedCr, 0);
    const totalUtil = budget.reduce((s, b) => s + b.utilizedCr, 0);
    const rate = Math.round((totalUtil / totalAlloc) * 100);

    return `
      <div class="page-hero">
        <div>
          <h2>💰 ${isTe ? "ప్రస్తుత సంవత్సరం (FY 2026-27) రాష్ట్ర & కేంద్ర ఆర్థిక బడ్జెట్" : "Current Year (FY 2026-27) State & Central Finance Budget"}</h2>
          <p>${isTe ? "ఆంధ్రప్రదేశ్ శాఖల వారీ బడ్జెట్, ఖర్చుల వివరాలు మరియు భారత కేంద్ర బడ్జెట్ ముఖ్యాంశాలు." : "Transparent FY 2026-27 Andhra Pradesh department budgets alongside India's Union Budget highlights."}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a href="https://rtionline.gov.in/" target="_blank" rel="noopener" class="btn btn-saffron btn-sm">↗ Central RTI Portal</a>
          <a href="https://www.indiabudget.gov.in/" target="_blank" rel="noopener" class="btn btn-ghost-light btn-sm">↗ Union Budget</a>
          <button class="btn btn-ghost-light btn-sm" id="btnSpeakBudgetSummary">🔊 Speak Summary</button>
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-card"><div><div class="stat-label">AP Tracked Budget</div><div class="stat-val">₹${(totalAlloc / 1000).toFixed(1)}K Cr</div></div><div class="stat-icon icon-navy">🏛️</div></div>
        <div class="stat-card"><div><div class="stat-label">AP Expenditure</div><div class="stat-val" style="color:#0F766E;">₹${(totalUtil / 1000).toFixed(1)}K Cr</div></div><div class="stat-icon icon-emerald">📊</div></div>
        <div class="stat-card"><div><div class="stat-label">AP Utilization</div><div class="stat-val">${rate}%</div></div><div class="stat-icon icon-saffron">✅</div></div>
        <div class="stat-card"><div><div class="stat-label">Union Budget FY 26-27</div><div class="stat-val">₹${central.totalExpenditureLakhCr}L Cr</div></div><div class="stat-icon icon-navy">🇮🇳</div></div>
      </div>

      <div class="grid-2" style="grid-template-columns:1.45fr 0.75fr;">
        <div class="card"><div class="card-head"><h3>Andhra Pradesh FY 2026-27 Department Expenditure (₹ Cr)</h3></div><div id="budgetBarsChart"></div></div>
        <div class="card"><div class="card-head"><h3>AP Utilization Rate</h3></div><div id="budgetDonutChart"></div></div>
      </div>

      <div class="card">
        <div class="card-head"><h3>🇮🇳 Union (Central Government) Budget FY 2026-27 Highlights</h3><span class="badge badge-central">Capital Exp: ₹${central.capitalExpenditureLakhCr} Lakh Cr</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Sector</th><th>Allocation (₹ Cr)</th><th>Focus Area</th></tr></thead>
            <tbody>
              ${central.highlights.map((h) => `<tr><td><strong>${esc(isTe ? h.sectorTe : h.sector)}</strong></td><td class="mono" style="color:#0F766E;font-weight:700;">₹${h.allocatedCr.toLocaleString("en-IN")} Cr</td><td>${esc(h.note)}</td></tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderWorksTab() {
    const works = window.OGOR.DB.getWorks();
    return `
      <div class="card">
        <div class="card-head"><h3>🏗️ Public Works & Road Repair Expenditure (FY 2026-27)</h3><a href="https://rtionline.gov.in/" target="_blank" rel="noopener" class="btn btn-outline btn-sm">↗ RTI Portal</a></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Work ID / RTI</th><th>Project</th><th>District</th><th>Sanctioned</th><th>Spent</th><th>Progress</th><th>Status</th></tr></thead>
            <tbody>
              ${works.map((w) => `<tr><td class="mono"><strong>${esc(w.id)}</strong><br/><span class="muted">${esc(w.rtiRef)}</span></td><td><strong>${esc(state.lang === "te" ? w.titleTe : w.title)}</strong></td><td>${esc(w.district)}</td><td class="mono">₹${w.sanctionedCr.toFixed(1)} Cr</td><td class="mono" style="color:#0F766E;font-weight:700;">₹${w.spentCr.toFixed(1)} Cr</td><td style="min-width:110px;"><div class="progress-track"><div class="progress-fill" style="width:${w.progress}%"></div></div><div style="font-size:0.72rem;font-weight:700;">${w.progress}%</div></td><td><span class="badge ${w.status === "Completed" ? "badge-rectified" : "badge-progress"}">${esc(w.status)}</span></td></tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  function renderComplaintsList(isOfficer) {
    const all = window.OGOR.DB.getComplaintsForUser(state.user);
    const filtered = all.filter((c) => {
      const okS = state.filterStatus === "all" || c.status === state.filterStatus || (state.filterStatus === "pending" && c.status !== "Rectified");
      const q = state.searchQuery.trim().toLowerCase();
      return okS && (!q || `${c.id} ${c.subject} ${c.deptName} ${c.citizenName}`.toLowerCase().includes(q));
    });
    const pending = all.filter((c) => c.status !== "Rectified").length;

    return `
      ${isOfficer ? `
        <div class="page-hero ${state.user.role === "minister" ? "minister-hero" : "sachivalayam-hero"}">
          <div><h2>${state.user.role === "minister" ? "🏛️ Minister / Dept Officer Desk" : "🏘️ Sachivalayam Action Desk"}</h2><p>All citizen petitions routed to your department stay reminded until rectified.</p></div>
        </div>
        ${pending > 0 ? `<div class="banner banner-reminder"><div><h4>🔔 ${pending} Pending Citizen Problem(s) Require Rectification</h4><p>Automated reminders remain active until every problem is resolved.</p></div></div>` : ""}
      ` : `<div class="card-head"><h3>📂 My Complaints (${all.length})</h3><button class="btn btn-saffron btn-sm" onclick="window.OGOR.App.switchTab('voice')">+ Speak New Problem</button></div>`}
      <div class="card">
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${filtered.length ? filtered.map((c) => `
            <div class="complaint-card ${c.status === "Rectified" ? "is-rectified" : "is-overdue"}">
              <img src="${esc(c.proofImage)}" alt="Proof" class="complaint-thumb" onclick="window.OGOR.App.showComplaintDetailModal('${c.id}')" />
              <div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                  <span class="mono" style="font-weight:800;font-size:0.78rem;color:#134074;">${esc(c.id)}</span>
                  ${levelBadge(c.govtLevel)} ${statusBadge(c.status)}
                </div>
                <div class="complaint-title">${esc(c.subject)}</div>
                <div class="complaint-meta"><span>🏛️ ${esc(c.deptName)}</span><span>👤 ${esc(c.citizenName)}</span><span>🔔 ${c.reminderCount} reminder(s)</span></div>
              </div>
              <div class="complaint-actions">
                <button class="btn btn-outline btn-xs" onclick="window.OGOR.App.showComplaintDetailModal('${c.id}')">📄 View Letter</button>
                ${isOfficer && c.status !== "Rectified" ? `<button class="btn btn-emerald btn-xs" onclick="window.OGOR.App.openRectifyModal('${c.id}')">✓ Rectify</button>` : ""}
                ${c.status !== "Rectified" ? `<button class="btn btn-saffron btn-xs" onclick="window.OGOR.App.sendReminder('${c.id}')">🔔 Remind</button>` : ""}
              </div>
            </div>`).join("") : `<div class="muted" style="text-align:center;padding:28px;">No complaints filed yet. Use Mitra AI to speak a problem and generate a formal petition letter!</div>`}
        </div>
      </div>`;
  }

  function renderNotificationsTab() {
    const list = window.OGOR.DB.getNotificationsForUser(state.user.id);
    return `
      <div class="card">
        <div class="card-head"><h3>🔔 Notifications (${list.length})</h3><button class="btn btn-outline btn-sm" id="btnMarkAllRead">Mark All Read</button></div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${list.length ? list.map((n) => `<div class="notif-item ${n.read ? "" : "unread"}"><div><strong>${esc(state.lang === "te" ? n.titleTe : n.titleEn)}</strong><div style="font-size:0.84rem;color:#475569;">${esc(state.lang === "te" ? n.messageTe : n.messageEn)}</div></div>${n.complaintId ? `<button class="btn btn-primary btn-xs" onclick="window.OGOR.App.showComplaintDetailModal('${n.complaintId}')">View</button>` : ""}</div>`).join("") : `<div class="muted" style="text-align:center;padding:24px;">No notifications yet.</div>`}
        </div>
      </div>`;
  }

  // ========================== MAIN RENDER & BIND ==========================
  function render() {
    const root = document.getElementById("appRoot");
    if (!root) return;
    if (!state.user) {
      root.innerHTML = renderAuthView();
      bindAuthEvents();
      return;
    }
    let body = "";
    switch (state.activeTab) {
      case "voice": body = renderVoiceHub(); break;
      case "complaints": body = renderComplaintsList(false); break;
      case "queue": body = renderComplaintsList(true); break;
      case "schemes": body = renderSchemesTab(); break;
      case "budget": body = renderBudgetTab(); break;
      case "works": body = renderWorksTab(); break;
      case "notifications": body = renderNotificationsTab(); break;
      default: body = renderVoiceHub();
    }
    root.innerHTML = `<div class="portal-shell">${renderSidebar()}<section class="main-content">${body}</section></div>`;
    bindPortalEvents();
    if (state.activeTab === "budget") {
      const b = window.OGOR.DB.getBudget();
      window.OGOR.Charts.renderBudgetBars(document.getElementById("budgetBarsChart"), b, state.lang);
      window.OGOR.Charts.renderUtilizationDonut(document.getElementById("budgetDonutChart"), b.reduce((s, x) => s + x.allocatedCr, 0), b.reduce((s, x) => s + x.utilizedCr, 0), state.lang);
    }
    const cb = document.getElementById("chatMessagesBox");
    if (cb) cb.scrollTop = cb.scrollHeight;
  }

  function bindAuthEvents() {
    document.querySelectorAll("[data-authtab]").forEach((b) => {
      b.onclick = () => { state.authTab = b.getAttribute("data-authtab"); render(); };
    });
    document.getElementById("heroCallStartBtn")?.addEventListener("click", togglePhoneCallMode);
    document.getElementById("btnSendRealOtp")?.addEventListener("click", handleSendOtp);
    document.getElementById("btnVerifyRealOtp")?.addEventListener("click", handleVerifyOtp);

    document.getElementById("btnSpeakPhone")?.addEventListener("click", () => {
      window.OGOR.Voice.listen(state.lang, {
        onResult: (t) => {
          const digits = window.OGOR.Voice.extractDigitsFromSpeech(t, 10);
          const inp = document.getElementById("loginPhoneInput");
          if (inp && digits) { inp.value = digits; state.pendingPhoneForOtp = digits; toast(`Heard phone: ${digits}`, "success"); }
        },
        onError: (e) => toast(e, "danger")
      });
    });
    document.getElementById("btnSpeakOtp")?.addEventListener("click", () => {
      window.OGOR.Voice.listen(state.lang, {
        onResult: (t) => {
          const digits = window.OGOR.Voice.extractDigitsFromSpeech(t, 6);
          const inp = document.getElementById("loginOtpInput");
          if (inp && digits) inp.value = digits;
        },
        onError: (e) => toast(e, "danger")
      });
    });

    document.getElementById("phonePassLoginForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const res = await window.OGOR.DB.verifyPhonePassword(
        document.getElementById("pwPhoneInput").value,
        document.getElementById("pwPassInput").value
      );
      if (!res.ok) {
        toast(res.reason, "danger");
        window.OGOR.Voice.speak(res.reason, state.lang);
        return;
      }
      completeLogin(res.user);
    });

    const roleSel = document.getElementById("regRole");
    if (roleSel) {
      roleSel.onchange = () => {
        document.getElementById("regDeptWrap")?.classList.toggle("hidden", roleSel.value !== "minister");
      };
    }

    document.getElementById("registerUserForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const res = await window.OGOR.DB.registerUser({
        name: document.getElementById("regName").value,
        phone: document.getElementById("regPhone").value,
        password: document.getElementById("regPassword").value,
        role: document.getElementById("regRole").value,
        dob: document.getElementById("regDob").value,
        district: document.getElementById("regDistrict").value,
        aadhaar: document.getElementById("regAadhaar").value,
        assignedDept: document.getElementById("regDept")?.value || null
      });
      if (!res.ok) {
        toast(res.error, "danger");
        window.OGOR.Voice.speak(res.error, state.lang);
        return;
      }
      toast(`✅ Welcome ${res.user.name}! Your account is created.`, "success");
      completeLogin(res.user);
    });
  }

  function bindPortalEvents() {
    document.querySelectorAll("[data-tab]").forEach((b) => {
      b.onclick = () => { state.activeTab = b.getAttribute("data-tab"); render(); };
    });
    document.getElementById("btnStartCallInside")?.addEventListener("click", togglePhoneCallMode);
    document.getElementById("chatSendForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = document.getElementById("chatTextInput");
      const val = inp.value;
      inp.value = "";
      handleUserMessage(val, false);
    });
    document.querySelectorAll("[data-quick]").forEach((c) => {
      c.onclick = () => handleUserMessage(c.getAttribute("data-quick"), false);
    });
    ["btnChatMic", "studioVoiceOrb"].forEach((id) => {
      document.getElementById(id)?.addEventListener("click", () => {
        if (id === "studioVoiceOrb") { togglePhoneCallMode(); return; }
        window.OGOR.Voice.listen(state.lang, {
          onInterim: (t) => { const inp = document.getElementById("chatTextInput"); if (inp) inp.value = t; },
          onResult: (t) => handleUserMessage(t, false),
          onError: (e) => toast(e, "danger")
        });
      });
    });

    document.getElementById("proofIdInput")?.addEventListener("change", (e) => { state.proofDraft.proofId = e.target.value.trim() || state.proofDraft.proofId; });
    document.getElementById("proofFileInput")?.addEventListener("change", (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = (ev) => { state.proofDraft.proofImage = ev.target.result; state.proofDraft.fileName = f.name; render(); };
      r.readAsDataURL(f);
    });
    document.getElementById("btnCaptureGps")?.addEventListener("click", captureGeotag);
    document.getElementById("btnConfirmSubmitDraft")?.addEventListener("click", submitPendingDraft);
    document.getElementById("btnCancelDraft")?.addEventListener("click", () => { state.pendingDraft = null; render(); });
    document.getElementById("btnReadDraftAloud")?.addEventListener("click", () => {
      if (state.pendingDraft) window.OGOR.Voice.speak(state.pendingDraft.formalLetter.replace(/__PETITION_ID__/g, "new ID").replace(/__PROOF_ID__/g, state.proofDraft.proofId), state.pendingDraft.language);
    });
    document.getElementById("btnSpeakBudgetSummary")?.addEventListener("click", () => {
      const ans = window.OGOR.NLP.answerBudgetQuery("budget", state.lang);
      window.OGOR.Voice.speak(ans.text, state.lang);
    });
    document.getElementById("btnMarkAllRead")?.addEventListener("click", () => { window.OGOR.DB.markAllNotificationsRead(state.user.id); render(); });
    document.getElementById("schemeLevelFilter")?.addEventListener("change", (e) => { state.schemeFilter = e.target.value; render(); });
    document.getElementById("schemeSearchInput")?.addEventListener("input", (e) => {
      state.schemeSearch = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const fresh = document.getElementById("schemeSearchInput");
      if (fresh) { fresh.focus(); fresh.setSelectionRange(pos, pos); }
    });
  }

  window.OGOR.App = {
    closeModal,
    openDatabaseModal,
    openLiveSettingsModal,
    showComplaintDetailModal,
    openRectifyModal,
    fillGeneratedOtp,
    switchTab: (tab) => { state.activeTab = tab; render(); },
    switchAuthTab: (tab) => { state.authTab = tab; render(); },
    sendReminder: (id) => {
      const c = window.OGOR.DB.triggerReminder(id, state.user);
      if (c) { toast(`🔔 Reminder #${c.reminderCount} sent for ${id}!`, "danger"); render(); }
    }
  };

  async function boot() {
    await window.OGOR.DB.init();
    bindVoiceStateUI();
    document.getElementById("langBtnEn").onclick = () => setLanguage("en");
    document.getElementById("langBtnTe").onclick = () => setLanguage("te");
    document.getElementById("btnHeaderCallMode").onclick = togglePhoneCallMode;
    document.getElementById("btnEndCallBar").onclick = togglePhoneCallMode;
    document.getElementById("globalVoiceFab").onclick = togglePhoneCallMode;
    document.getElementById("btnOpenSettings").onclick = openLiveSettingsModal;
    document.getElementById("btnOpenDbHeader").onclick = () => openDatabaseModal("users");
    document.getElementById("btnHeaderLogout").onclick = logout;
    document.getElementById("btnVoiceMute").onclick = () => {
      window.OGOR.Voice.setMuted(!window.OGOR.Voice.isMuted());
      updateHeaderTexts();
    };
    document.getElementById("brandHomeBtn").onclick = () => { if (state.user) { state.activeTab = "voice"; render(); } };

    updateHeaderTexts();
    render();

    // Friendly initial greeting from the very first screen!
    // Autoplays if browser allows, otherwise speaks instantly on user's first tap/click anywhere!
    window.OGOR.Voice.queueInitialGreeting(friendlyGreeting(state.lang, null), state.lang);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
