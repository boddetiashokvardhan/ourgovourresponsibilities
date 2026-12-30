/* =====================================================================
 * Our Government Our Responsibility (మన ప్రభుత్వం - మన బాధ్యత)
 * Powered by HackPulse Core (VIIT)
 * Friendly Phone-Call Style Voice Engine (Web Speech API STT + TTS)
 *  - Continuous Call Mode: speaks → auto-listens → replies → loops hands-free!
 *  - Fixes Chrome speechSynthesis freeze bug (periodic resume + safety timer)
 *  - Warm human-like voice selection (prefer Google / Natural / en-IN / te-IN)
 *  - Clean speech text sanitizer (removes emojis/markdown so voice sounds smooth!)
 * ===================================================================== */
window.OGOR = window.OGOR || {};

(function () {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  let activeRecognition = null;
  let isListening = false;
  let isSpeaking = false;
  let muted = false;
  let callMode = false;
  let callStartedAt = null;
  let callHandler = null; // fn(transcript) called automatically in continuous mode
  let stateListeners = [];
  let cachedVoices = [];
  let synthResumeTimer = null;
  let unlocked = false;
  let pendingGreeting = null;

  function loadVoices() {
    if (!window.speechSynthesis) return [];
    cachedVoices = window.speechSynthesis.getVoices() || [];
    return cachedVoices;
  }
  if (window.speechSynthesis) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }

  function emitState(status, detail) {
    isListening = status === "listening";
    isSpeaking = status === "speaking";
    stateListeners.forEach((fn) => {
      try {
        fn(status, detail || "", { callMode, callStartedAt });
      } catch (_) {}
    });
  }

  function cleanForSpeech(raw) {
    return String(raw || "")
      .replace(/\*\*/g, "")
      .replace(/[#*_`~]/g, "")
      .replace(/https?:\/\/\S+/g, "")
      // Strip common UI emojis so TTS doesn't read "sparkling emoji"
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function pickVoice(lang) {
    const voices = cachedVoices.length ? cachedVoices : loadVoices();
    if (!voices.length) return null;

    if (lang === "te") {
      return (
        voices.find((v) => v.lang.toLowerCase() === "te-in" && /google|natural|shruti|mohan/i.test(v.name)) ||
        voices.find((v) => v.lang.toLowerCase() === "te-in") ||
        voices.find((v) => v.lang.toLowerCase().startsWith("te")) ||
        voices.find((v) => /telugu/i.test(v.name)) ||
        voices.find((v) => v.lang.toLowerCase() === "en-in") ||
        voices[0]
      );
    }
    // Prefer warm Indian English or Natural/Google female/friendly voices
    return (
      voices.find((v) => v.lang.toLowerCase() === "en-in" && /google|natural|neerja|heera|ravi/i.test(v.name)) ||
      voices.find((v) => v.lang.toLowerCase() === "en-in") ||
      voices.find((v) => /google us english|natural|aria|jenny|samantha/i.test(v.name)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith("en-")) ||
      voices[0]
    );
  }

  function chunkText(text, maxLen = 175) {
    const clean = cleanForSpeech(text);
    if (!clean) return [];
    const parts = clean.match(/[^.!?\n।]+[.!?\n।]?/g) || [clean];
    const chunks = [];
    let current = "";
    for (const p of parts) {
      if ((current + " " + p).trim().length <= maxLen) {
        current = (current + " " + p).trim();
      } else {
        if (current) chunks.push(current);
        current = p.trim();
      }
    }
    if (current) chunks.push(current);
    return chunks;
  }

  function clearResumeWatchdog() {
    if (synthResumeTimer) {
      clearInterval(synthResumeTimer);
      synthResumeTimer = null;
    }
  }

  function stopSpeaking() {
    clearResumeWatchdog();
    try {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    } catch (_) {}
    if (isSpeaking) emitState("idle");
  }

  function unlockAudio() {
    unlocked = true;
    try {
      if (window.speechSynthesis) {
        window.speechSynthesis.resume();
      }
    } catch (_) {}
    if (pendingGreeting) {
      const { text, lang } = pendingGreeting;
      pendingGreeting = null;
      speak(text, lang);
    }
  }

  // Register global one-time gesture unlock so first tap anywhere starts friendly speech!
  ["pointerdown", "keydown", "touchstart"].forEach((evt) => {
    document.addEventListener(
      evt,
      () => {
        if (!unlocked) unlockAudio();
      },
      { once: true, passive: true }
    );
  });

  function queueInitialGreeting(text, lang) {
    // Try immediate speak; if browser blocks autoplay, queue for first tap!
    pendingGreeting = { text, lang };
    try {
      if (window.speechSynthesis && !muted) {
        const u = new SpeechSynthesisUtterance(cleanForSpeech(text).slice(0, 12));
        u.volume = 0.01;
        u.onstart = () => {
          // Autoplay actually worked!
          window.speechSynthesis.cancel();
          const g = pendingGreeting;
          pendingGreeting = null;
          unlocked = true;
          if (g) speak(g.text, g.lang);
        };
        window.speechSynthesis.speak(u);
      }
    } catch (_) {}
  }

  function speak(text, lang, opts) {
    opts = opts || {};
    if (muted && !opts.force) {
      if (opts.onDone) opts.onDone();
      return Promise.resolve(false);
    }
    const clean = cleanForSpeech(text);
    if (!window.speechSynthesis || !clean) {
      if (opts.onDone) opts.onDone();
      return Promise.resolve(false);
    }

    stopSpeaking();
    const detectedLang = lang || (window.OGOR.NLP ? window.OGOR.NLP.detectLanguage(clean) : "en");
    const voice = pickVoice(detectedLang);
    const chunks = chunkText(clean);

    if (!chunks.length) {
      if (opts.onDone) opts.onDone();
      return Promise.resolve(false);
    }

    return new Promise((resolve) => {
      let idx = 0;
      let finished = false;
      emitState("speaking", clean.slice(0, 90));

      // Chrome pauses long TTS after ~15s unless resumed periodically!
      synthResumeTimer = setInterval(() => {
        try {
          if (window.speechSynthesis && window.speechSynthesis.speaking) {
            window.speechSynthesis.resume();
          }
        } catch (_) {}
      }, 4500);

      function finish(ok) {
        if (finished) return;
        finished = true;
        clearResumeWatchdog();
        emitState("idle");
        if (opts.onDone) opts.onDone();
        // In Continuous Phone Call Mode, automatically re-open microphone after finishing speaking!
        if (callMode && !opts.noAutoListen && ok !== "cancelled") {
          setTimeout(() => {
            if (callMode && !isSpeaking && !isListening && callHandler) {
              const activeLang = (window.OGOR.state && window.OGOR.state.lang) || detectedLang;
              listen(activeLang, {
                onResult: (transcript) => callHandler && callHandler(transcript),
                onError: () => {
                  // Gently retry listening once on silence during an active phone call
                  if (callMode) {
                    setTimeout(() => {
                      if (callMode && !isSpeaking && !isListening && callHandler) {
                        listen(activeLang, {
                          onResult: (t2) => callHandler && callHandler(t2),
                          onError: () => {}
                        });
                      }
                    }, 900);
                  }
                }
              });
            }
          }, 380);
        }
        resolve(Boolean(ok));
      }

      function speakNext() {
        if (finished) return;
        if (idx >= chunks.length) return finish(true);

        const part = chunks[idx++];
        const u = new SpeechSynthesisUtterance(part);
        u.lang = detectedLang === "te" ? "te-IN" : "en-IN";
        if (voice) u.voice = voice;
        u.rate = opts.rate || (detectedLang === "te" ? 0.96 : 1.01);
        u.pitch = 1.04; // Slightly warmer friendly tone

        // Safety timeout in case a browser voice never fires onend
        const safetyMs = Math.max(4500, part.length * 110);
        const timer = setTimeout(() => speakNext(), safetyMs);

        u.onend = () => {
          clearTimeout(timer);
          speakNext();
        };
        u.onerror = (e) => {
          clearTimeout(timer);
          if (e && (e.error === "canceled" || e.error === "interrupted")) {
            return finish("cancelled");
          }
          speakNext();
        };

        try {
          window.speechSynthesis.resume();
          window.speechSynthesis.speak(u);
        } catch (_) {
          clearTimeout(timer);
          finish(false);
        }
      }

      speakNext();
    });
  }

  function stopListening() {
    if (activeRecognition) {
      try {
        activeRecognition.stop();
      } catch (_) {}
      activeRecognition = null;
    }
    if (isListening) emitState("idle");
  }

  function listen(lang, callbacks) {
    callbacks = callbacks || {};
    if (!SpeechRecognition) {
      const msg =
        lang === "te"
          ? "ఈ బ్రౌజర్‌లో వాయిస్ రికగ్నిషన్ సపోర్ట్ లేదు. దయచేసి Google Chrome లేదా Microsoft Edge ఉపయోగించండి."
          : "Voice recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge.";
      if (callbacks.onError) callbacks.onError(msg);
      return false;
    }

    stopSpeaking();
    stopListening();

    const rec = new SpeechRecognition();
    activeRecognition = rec;
    rec.lang = lang === "te" ? "te-IN" : "en-IN";
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.continuous = false;

    let finalTranscript = "";
    emitState("listening", rec.lang === "te-IN" ? "తెలుగులో మాట్లాడండి మిత్రమా..." : "Listening to you...");

    rec.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) finalTranscript += res[0].transcript + " ";
        else interim += res[0].transcript;
      }
      if (callbacks.onInterim) callbacks.onInterim((finalTranscript + interim).trim());
    };

    rec.onerror = (e) => {
      activeRecognition = null;
      emitState("idle");
      const errMap = {
        "no-speech": lang === "te" ? "మీ గొంతు వినిపించలేదు. మళ్లీ చెప్పండి." : "I didn't catch that. Please try speaking again.",
        "not-allowed": lang === "te" ? "మైక్రోఫోన్ అనుమతి ఇవ్వండి." : "Microphone permission denied. Please allow mic access.",
        "audio-capture": lang === "te" ? "మైక్రోఫోన్ కనుగొనబడలేదు." : "No microphone found."
      };
      if (callbacks.onError) callbacks.onError(errMap[e.error] || `Voice error: ${e.error}`);
    };

    rec.onend = () => {
      const cleaned = finalTranscript.trim();
      activeRecognition = null;
      emitState("idle");
      if (cleaned && callbacks.onResult) callbacks.onResult(cleaned);
      else if (callbacks.onError && e_empty) callbacks.onError("");
    };
    const e_empty = false;

    try {
      rec.start();
      return true;
    } catch (_) {
      emitState("idle");
      if (callbacks.onError) callbacks.onError("Could not start microphone.");
      return false;
    }
  }

  function startCallMode(lang, greetingText, onUserSpoke) {
    unlocked = true;
    muted = false;
    callMode = true;
    callStartedAt = Date.now();
    callHandler = onUserSpoke;
    emitState("idle");
    if (greetingText) {
      speak(greetingText, lang, { force: true });
    } else if (onUserSpoke) {
      listen(lang, {
        onResult: (t) => callHandler && callHandler(t),
        onError: () => {}
      });
    }
  }

  function endCallMode() {
    callMode = false;
    callStartedAt = null;
    callHandler = null;
    stopListening();
    stopSpeaking();
    emitState("idle");
  }

  function extractDigitsFromSpeech(text, maxDigits) {
    const wordMap = {
      zero: "0", oh: "0", o: "0", "సున్నా": "0", sunna: "0",
      one: "1", won: "1", "ఒకటి": "1", okati: "1",
      two: "2", to: "2", too: "2", "రెండు": "2", rendu: "2",
      three: "3", tree: "3", "మూడు": "3", moodu: "3",
      four: "4", for: "4", "నాలుగు": "4", naalugu: "4",
      five: "5", "ఐదు": "5", aidu: "5",
      six: "6", "ఆరు": "6", aaru: "6",
      seven: "7", "ఏడు": "7", edu: "7",
      eight: "8", ate: "8", "ఎనిమిది": "8", enimidi: "8",
      nine: "9", "తొమ్మిది": "9", tommidi: "9"
    };

    let s = String(text || "").toLowerCase();
    s = s.replace(/[\u0C66-\u0C6F]/g, (ch) => String(ch.charCodeAt(0) - 0x0C66));

    const tokens = s.split(/[\s,\-–]+/);
    let out = "";
    let repeat = 1;
    for (const tok of tokens) {
      if (!tok) continue;
      if (tok === "double") { repeat = 2; continue; }
      if (tok === "triple") { repeat = 3; continue; }
      if (/^\d+$/.test(tok)) {
        out += tok.repeat(repeat);
        repeat = 1;
      } else if (wordMap[tok] !== undefined) {
        out += wordMap[tok].repeat(repeat);
        repeat = 1;
      } else {
        repeat = 1;
      }
    }
    return maxDigits ? out.slice(0, maxDigits) : out;
  }

  window.OGOR.Voice = {
    isSupported: () => Boolean(SpeechRecognition),
    isTtsSupported: () => Boolean(window.speechSynthesis),
    listen,
    stopListening,
    speak,
    stopSpeaking,
    unlockAudio,
    queueInitialGreeting,
    startCallMode,
    endCallMode,
    isCallMode: () => callMode,
    getCallStartedAt: () => callStartedAt,
    extractDigitsFromSpeech,
    setMuted: (val) => {
      muted = Boolean(val);
      if (muted) stopSpeaking();
    },
    isMuted: () => muted,
    isListening: () => isListening,
    isSpeaking: () => isSpeaking,
    onStateChange: (fn) => stateListeners.push(fn),
    getVoiceInfo: () => ({
      totalVoices: (cachedVoices.length ? cachedVoices : loadVoices()).length,
      hasTeluguVoice: Boolean(
        (cachedVoices.length ? cachedVoices : loadVoices()).find((v) =>
          v.lang.toLowerCase().startsWith("te") || /telugu/i.test(v.name)
        )
      )
    })
  };
})();
