/* =====================================================================
 * Our Government Our Responsibility (మన ప్రభుత్వం - మన బాధ్యత)
 * Powered by HackPulse Core (VIIT)
 * Friendly ChatGPT-Style Bilingual NLP & Agentic Problem Analyzer
 *  - Understands casual friend-like conversation (EN & TE)
 *  - Answers scheme FINANCIAL details, REQUIRED DOCUMENTS, eligibility & portals
 *  - Answers current year FY 2026-27 AP State & Union (Central) Budget
 *  - Answers Passport, PAN, Voter ID, DL, Certificates, RTI, Helplines
 *  - Smartly distinguishes Questions vs Specific Complaints
 *  - Routes complaints to State (AP) OR Central (India) Departments
 * ===================================================================== */
window.OGOR = window.OGOR || {};

(function () {
  const TELUGU_SCRIPT_RE = /[\u0C00-\u0C7F]/;

  const SILLY_PATTERNS = [
    /\b(joke|jokes|funny|haha|hahaha|hehe|lol|lmao|rofl|prank|comedy|meme|troll|kidding|timepass|time pass)\b/i,
    /\b(ghost|alien|ufo|unicorn|dragon|batman|spiderman|superman|zombie|vampire|dinosaur)\b/i,
    /\b(free pizza|send pizza|order pizza|biryani|chocolate|ice cream|burger|girlfriend|boyfriend|marry me|pubg|free fire|iphone free)\b/i,
    /\b(asdf|qwerty|zxcv|stupid govt|idiot|fool|fuck|shit|bastard|bitch|dumb|rascal)\b/i,
    /(జోక్|హాస్యం|తమాషా|సరదాగా|భూతం|దెయ్యం|బిర్యానీ|పిజ్జా|టైమ్‌పాస్|మూర్ఖ|వెధవ)/i,
    /\b(tamasha|deyyam|bhootham|pichi|vedhava|bakwas|mazaak|mazak)\b/i
  ];

  function detectLanguage(text, preferredLang) {
    if (TELUGU_SCRIPT_RE.test(text || "")) return "te";
    if (preferredLang === "te") return "te";
    return "en";
  }

  function isSillyOrAbusive(text) {
    const clean = String(text || "").trim();
    if (!clean) return { flagged: false };
    if (/^(.)\1{4,}$/.test(clean.replace(/\s+/g, ""))) {
      return { flagged: true, reasonEn: "Repeated nonsense characters detected.", reasonTe: "అసందర్భ పునరావృత అక్షరాలు గుర్తించబడ్డాయి." };
    }
    if (/^[bcdfghjklmnpqrstvwxyz]{7,}$/i.test(clean.replace(/\s+/g, ""))) {
      return { flagged: true, reasonEn: "Random gibberish text detected.", reasonTe: "అసందర్భ అక్షరాలు గుర్తించబడ్డాయి." };
    }
    for (const re of SILLY_PATTERNS) {
      if (re.test(clean)) {
        return {
          flagged: true,
          reasonEn: "Silly joke, prank, or inappropriate message detected on an official government portal.",
          reasonTe: "అధికారిక ప్రభుత్వ పోర్టల్‌లో తమాషా / జోక్ / అసందర్భ సందేశం గుర్తించబడింది."
        };
      }
    }
    return { flagged: false };
  }

  function classifyConfirmation(text) {
    const t = String(text || "").trim().toLowerCase();
    if (/^(yes|yeah|yep|ok|okay|confirm|send|submit|send it|submit it|go ahead|proceed|approve|correct|sure|అవును|సరే|పంపండి|నిర్ధారించు|ఓకే|పంపు)[\s.!?,]*$/i.test(t) ||
        /\b(yes send|ok send|confirm and send|submit the letter|అవును పంపండి|సరే పంపండి)\b/i.test(t)) {
      return "yes";
    }
    if (/^(no|nope|cancel|edit|change|stop|wait|reject|wrong|వద్దు|రద్దు|మార్చు|ఆగు|కాదు)[\s.!?,]*$/i.test(t)) {
      return "no";
    }
    return null;
  }

  function classifyDepartment(text) {
    const t = String(text || "").toLowerCase();
    let best = window.OGOR.DEPARTMENTS[1]; // default Municipal
    let bestScore = 0;

    for (const dept of window.OGOR.DEPARTMENTS) {
      let score = 0;
      for (const kw of dept.keywords) {
        if (t.includes(kw.toLowerCase())) {
          // Give slight priority bonus to Central matches like "national highway" or "railway"
          score += kw.length > 6 ? 3 : kw.length > 4 ? 2 : 1;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        best = dept;
      }
    }
    return best;
  }

  function findMatchingScheme(text) {
    const t = String(text || "").toLowerCase();
    const schemes = window.OGOR.GOVT_SCHEMES || [];
    for (const s of schemes) {
      if ((s.keywords || []).some((kw) => t.includes(kw.toLowerCase()))) return s;
    }
    return null;
  }

  function findMatchingGuide(text) {
    const t = String(text || "").toLowerCase();
    const guides = window.OGOR.CIVIC_GUIDES || [];
    for (const g of guides) {
      if ((g.keywords || []).some((kw) => t.includes(kw.toLowerCase()))) return g;
    }
    return null;
  }

  function detectIntent(text) {
    const t = String(text || "").toLowerCase().trim();

    // Navigation voice commands
    if (/\b(logout|log out|sign out)\b|లాగ్\s*అవుట్/i.test(t)) return "NAV_LOGOUT";
    if (/\b(open budget|show budget|go to budget)\b|బడ్జెట్ చూపించు/i.test(t) && t.length < 36) return "NAV_BUDGET";
    if (/\b(open works|show works)\b|పనులు చూపించు/i.test(t) && t.length < 36) return "NAV_WORKS";
    if (/\b(open schemes|show schemes)\b|పథకాలు చూపించు/i.test(t) && t.length < 36) return "NAV_SCHEMES";
    if (/\b(my complaints|show complaints|open complaints)\b|నా ఫిర్యాదులు/i.test(t) && t.length < 36) return "NAV_COMPLAINTS";
    if (/\b(open database|show database)\b|డేటాబేస్/i.test(t) && t.length < 30) return "NAV_DATABASE";
    if (/\b(open settings|api settings|sms settings)\b/i.test(t)) return "NAV_SETTINGS";

    // Friendly casual chat
    if (/^(hi|hello|hey|namaste|namaskaram|good morning|good afternoon|good evening|hlo|hai|నమస్కారం|హలో|హాయ్)[\s.!?]*$/i.test(t)) {
      return "GREETING";
    }
    if (/\b(how are you|who are you|what is your name|what can you do|thank you|thanks|bye|goodbye|ela unnav|nuvvu evaru)\b|ఎలా ఉన్నావు|నీ పేరు|ధన్యవాదాలు|బై/i.test(t) && t.length < 55) {
      return "SMALL_TALK";
    }

    // Scheme Required Documents / Scheme Financial Details Q&A
    const matchedScheme = findMatchingScheme(t);
    const isDocsQuery = /\b(document|documents|doc|papers|proofs|required|needed|eligibility|eligible|how to apply|apply)\b|డాక్యుమెంట్|పత్రాలు|కాగితాలు|అర్హత|ఎలా దరఖాస్తు|కావాలి/i.test(t);
    const isMoneyQuery = /\b(budget|spent|spending|money|amount|fund|funds|finance|financial|cost|how much|benefit|allocation|crore|crores)\b|బడ్జెట్|ఖర్చు|డబ్బు|మొత్తం|నిధులు|కోట్లు|ఆర్థిక/i.test(t);
    const isStatusAsk = /\b(status|details|about|explain|tell me|what is|info|information)\b|స్థితి|వివరాలు|గురించి|చెప్పు|ఏమిటి/i.test(t);

    if (matchedScheme && (isDocsQuery || isMoneyQuery || isStatusAsk || t.split(/\s+/).length <= 5)) {
      return isDocsQuery ? "SCHEME_DOCS" : "SCHEME_QUERY";
    }

    // General docs question without naming a scheme yet
    if (isDocsQuery && /\b(scheme|schemes|పథకం|పథకాలు)\b/i.test(t)) return "SCHEME_DOCS_ALL";

    // General civic guide (Passport, PAN, Voter ID, DL, Certificates, Aadhaar update, RTI, Helplines)
    if (findMatchingGuide(t) && !/\b(complaint|problem|not working|delayed|bribe|fraud|broken|missing|ఫిర్యాదు|సమస్య|పని చేయడం లేదు|లంచం)\b/i.test(t)) {
      return "CIVIC_GUIDE";
    }

    // Current Year Finance Budget (State AP + Central Union Budget)
    if (isMoneyQuery || /\b(rti|expenditure|treasury|fiscal)\b|ఆర్‌టిఐ|ఆర్థిక సంవత్సరం/i.test(t)) {
      return "BUDGET_QUERY";
    }

    // General Schemes overview
    if (/\b(scheme|schemes|yojana|welfare|all schemes)\b|పథకం|పథకాలు|సంక్షేమ/i.test(t)) {
      return "SCHEME_QUERY";
    }

    // Specific complaint tracking
    if (/ogor-(ap|in)-\d{4}-\d+/i.test(t) || /\b(track my complaint|complaint status|is my problem solved)\b|నా సమస్య స్థితి/i.test(t)) {
      return "STATUS_QUERY";
    }

    // Question vs Actionable Grievance!
    // If it sounds like an open question about something general, answer nicely (or via Live AI if connected!)
    const isComplaintLike = /\b(pothole|broken|leak|leaking|garbage|drain|drainage|overflow|no water|no power|no current|street light|streetlight|hospital|doctor|bribe|not received|pending|problem|issue|suffer|suffering|help me fix|complain|complaint|petition|repair|dirty|bad road|delayed|stuck|cheated|missing|damaged|blocked|faulty|unsafe)\b|గుంత|డ్రైనేజీ|మురుగు|చెత్త|నీరు రావడం లేదు|కరెంట్|లైట్|సమస్య|ఫిర్యాదు|మరమ్మతు|పాడైపోయింది|ఆగిపోయింది|ఇబ్బంది|రాలేదు/i.test(t);

    if (isComplaintLike) return "GRIEVANCE";
    if (/\?$/.test(t) || /^(what|why|how|when|where|who|can you|tell me|explain|is there|do you)\b|ఏమిటి|ఎలా|ఎప్పుడు|ఎక్కడ|ఎందుకు|చెప్పండి/i.test(t)) {
      return "GENERAL_QUESTION";
    }
    return "GRIEVANCE";
  }

  function answerSchemeDocs(scheme, lang) {
    if (!scheme) {
      return {
        text: lang === "te"
          ? "తప్పకుండా మిత్రమా! ఏ పథకం యొక్క అవసరమైన డాక్యుమెంట్లు కావాలో చెప్పండి — ఉదాహరణకు NTR భరోసా పెన్షన్, తల్లికి వందనం, దీపం 2.0, ఆరోగ్యశ్రీ, అన్నదాత సుఖీభవ, PM-KISAN, పీఎం ఆవాస్, లేదా రేషన్ కార్డు."
          : "Of course, friend! Just tell me which scheme you're asking about — for example: NTR Bharosa Pension, Thalliki Vandanam, Deepam 2.0, Aarogyasri, Annadata Sukhibhava, PM-KISAN, Ayushman Bharat, PMAY Housing, PM Mudra Loan, Sukanya Samriddhi, or New Ration Card — and I'll list every document and financial detail!",
        navigate: "schemes"
      };
    }

    const docs = lang === "te" ? scheme.documentsTe : scheme.documentsEn;
    const docListText = docs.map((d, i) => `${i + 1}) ${d}`).join(". ");
    if (lang === "te") {
      return {
        text: `${scheme.nameTe} (${scheme.level}) కోసం అవసరమైన డాక్యుమెంట్లు ఇవిగో: ${docListText}. ఆర్థిక సహాయం: ${scheme.benefitTe}. మొత్తం బడ్జెట్: ₹${scheme.budgetCr.toLocaleString("en-IN")} కోట్లు (ఇప్పటివరకు ఖర్చు: ₹${scheme.spentCr.toLocaleString("en-IN")} కోట్లు). మీరు ఈ పథకాల పేజీలో పూర్తి వివరాలు చూడవచ్చు!`,
        navigate: "schemes",
        schemeCard: scheme
      };
    }
    return {
      text: `Sure friend! Here are the required documents for ${scheme.name} (${scheme.level}): ${docListText}. Financial benefit: ${scheme.benefitEn}. Budget allocated: ₹${scheme.budgetCr.toLocaleString("en-IN")} Crores, with ₹${scheme.spentCr.toLocaleString("en-IN")} Crores spent so far. I've also opened the Schemes view for quick reference!`,
      navigate: "schemes",
      schemeCard: scheme
    };
  }

  function answerBudgetQuery(text, lang) {
    const t = String(text || "").toLowerCase();
    const fy = window.OGOR.CURRENT_FY || "2026-27";
    const budget = window.OGOR.DB.getBudget();
    const central = window.OGOR.CENTRAL_BUDGET_2026;
    const totalAlloc = budget.reduce((s, b) => s + b.allocatedCr, 0);
    const totalUtil = budget.reduce((s, b) => s + b.utilizedCr, 0);
    const rate = Math.round((totalUtil / totalAlloc) * 100);

    // Central / Union budget query
    if (/\b(central|union|india|national|defence|railway|pm budget)\b|కేంద్ర|భారత బడ్జెట్|రక్షణ|రైల్వే/i.test(t)) {
      const topLine = central.highlights.map((h) => `${lang === "te" ? h.sectorTe : h.sector}: ₹${h.allocatedCr.toLocaleString("en-IN")} Cr`).join("; ");
      return {
        text: lang === "te"
          ? `ప్రస్తుత ఆర్థిక సంవత్సరం FY ${fy} కేంద్ర ప్రభుత్వ (భారత) బడ్జెట్ మొత్తం వ్యయం సుమారు ₹${central.totalExpenditureLakhCr} లక్షల కోట్లు (మూలధన వ్యయం ₹${central.capitalExpenditureLakhCr} లక్షల కోట్లు). ప్రధాన కేటాయింపులు: ${topLine}.`
          : `For the current fiscal year FY ${fy}, India's Union (Central) Budget outlines roughly ₹${central.totalExpenditureLakhCr} Lakh Crores in total expenditure, including ₹${central.capitalExpenditureLakhCr} Lakh Crores in capital spending. Major highlights: ${topLine}. I've opened the Finance Budget tab for you!`,
        navigate: "budget"
      };
    }

    // Specific AP department match
    let matched = null;
    if (/road|రోడ్|రహదారి|pothole/i.test(t)) matched = budget.find((b) => b.id === "BDG-ROADS");
    else if (/educat|school|విద్య|పాఠశాల/i.test(t)) matched = budget.find((b) => b.id === "BDG-EDU");
    else if (/health|hospital|ఆరోగ్య|వైద్య/i.test(t)) matched = budget.find((b) => b.id === "BDG-HLT");
    else if (/water|irrigation|polavaram|నీరు|పోలవరం/i.test(t)) matched = budget.find((b) => b.id === "BDG-IRR");
    else if (/welfare|pension|సంక్షేమ|పెన్షన్/i.test(t)) matched = budget.find((b) => b.id === "BDG-WEL");
    else if (/municipal|drain|పురపాలక|డ్రైనేజీ/i.test(t)) matched = budget.find((b) => b.id === "BDG-MUN");
    else if (/agri|farmer|వ్యవసాయ|రైతు/i.test(t)) matched = budget.find((b) => b.id === "BDG-AGRI");
    else if (/energy|electric|power|విద్యుత్/i.test(t)) matched = budget.find((b) => b.id === "BDG-ENG");

    if (matched) {
      const pct = Math.round((matched.utilizedCr / matched.allocatedCr) * 100);
      return {
        text: lang === "te"
          ? `FY ${fy} లో ${matched.deptTe} శాఖకు మొత్తం ₹${matched.allocatedCr.toLocaleString("en-IN")} కోట్లు కేటాయించారు మిత్రమా. ఇప్పటివరకు ₹${matched.releasedCr.toLocaleString("en-IN")} కోట్లు విడుదలై, ₹${matched.utilizedCr.toLocaleString("en-IN")} కోట్లు (${pct}%) ఖర్చు చేశారు. RTI రిఫరెన్స్: ${matched.rtiRef}.`
          : `For FY ${fy}, ${matched.dept} has an allocation of ₹${matched.allocatedCr.toLocaleString("en-IN")} Crores. Out of that, ₹${matched.releasedCr.toLocaleString("en-IN")} Crores was released and ₹${matched.utilizedCr.toLocaleString("en-IN")} Crores (${pct}%) has been spent so far! RTI Ref: ${matched.rtiRef}.`,
        navigate: "budget"
      };
    }

    return {
      text: lang === "te"
        ? `ప్రస్తుత FY ${fy} ఆంధ్రప్రదేశ్ రాష్ట్ర బడ్జెట్‌లో మనం ట్రాక్ చేస్తున్న ప్రధాన శాఖలకు మొత్తం ₹${totalAlloc.toLocaleString("en-IN")} కోట్లు కేటాయించగా, ₹${totalUtil.toLocaleString("en-IN")} కోట్లు (${rate}%) ఖర్చు చేయబడింది. అలాగే కేంద్ర బడ్జెట్ మొత్తం సుమారు ₹${central.totalExpenditureLakhCr} లక్షల కోట్లు. మీకు ఏదైనా ప్రత్యేక శాఖ లేదా పథకం ఖర్చు కావాలంటే అడగండి!`
        : `Here's the FY ${fy} finance snapshot, friend! Andhra Pradesh's tracked key sectors total ₹${totalAlloc.toLocaleString("en-IN")} Crores allocated, with ₹${totalUtil.toLocaleString("en-IN")} Crores (${rate}%) spent so far. At the Central level, India's Union Budget stands at roughly ₹${central.totalExpenditureLakhCr} Lakh Crores. Ask me about any specific department or scheme anytime!`,
      navigate: "budget"
    };
  }

  function answerSchemeQuery(text, lang) {
    const scheme = findMatchingScheme(text);
    if (scheme) {
      const pct = Math.round((scheme.spentCr / scheme.budgetCr) * 100);
      if (lang === "te") {
        return {
          text: `${scheme.nameTe} (${scheme.level}) వివరాలు ఇవిగో మిత్రమా: బడ్జెట్ ₹${scheme.budgetCr.toLocaleString("en-IN")} కోట్లు కాగా ఇప్పటివరకు ₹${scheme.spentCr.toLocaleString("en-IN")} కోట్లు (${pct}%) ఖర్చు చేశారు. ఆర్థిక సహాయం: ${scheme.benefitTe}. లబ్ధిదారులు: ${scheme.beneficiaries}. ప్రస్తుత స్థితి: ${scheme.statusTe}. అవసరమైన డాక్యుమెంట్లు తెలుసుకోవాలంటే "డాక్యుమెంట్లు చెప్పు" అని అడగండి!`,
          navigate: "schemes"
        };
      }
      return {
        text: `Here are the full financial details for ${scheme.name} (${scheme.level}): Allocated budget is ₹${scheme.budgetCr.toLocaleString("en-IN")} Crores, and ₹${scheme.spentCr.toLocaleString("en-IN")} Crores (${pct}%) has been spent so far. Benefit: ${scheme.benefitEn}. Covering ${scheme.beneficiaries}. Status: ${scheme.status}. Ask me "what documents are required for ${scheme.name}?" if you'd like to apply!`,
        navigate: "schemes"
      };
    }

    const total = (window.OGOR.GOVT_SCHEMES || []).length;
    return {
      text: lang === "te"
        ? `మన పోర్టల్‌లో ${total} ప్రధాన రాష్ట్ర (AP) మరియు కేంద్ర ప్రభుత్వ పథకాల ఆర్థిక వివరాలు మరియు అవసరమైన డాక్యుమెంట్లు ఉన్నాయి. మీరు ఏ పథకం గురించి అయినా — ఉదాహరణకు "తల్లికి వందనం బడ్జెట్ ఎంత?", "దీపం 2.0 డాక్యుమెంట్లు ఏమిటి?", లేదా "పీఎం కిసాన్ ఎంత ఇస్తారు?" అని అడగవచ్చు!`
        : `I have financial details, budgets, and required document checklists for ${total} major Andhra Pradesh State and Central Government schemes! You can ask me things like "how much is spent on Thalliki Vandanam?", "what documents do I need for Deepam 2.0?", or "tell me about PM-KISAN and Ayushman Bharat".`,
      navigate: "schemes"
    };
  }

  function answerStatusQuery(text, user, lang) {
    const complaints = user ? window.OGOR.DB.getComplaintsForUser(user) : [];
    const idMatch = String(text || "").match(/OGOR-(AP|IN)-\d{4}-\d+/i);
    let target = idMatch
      ? window.OGOR.DB.getComplaints().find((c) => c.id.toLowerCase() === idMatch[0].toLowerCase())
      : complaints[0];

    if (!target) {
      return {
        text: lang === "te"
          ? "మీ ఖాతాలో ఇంకా ఫిర్యాదులు లేవు మిత్రమా. ఏదైనా సమస్య ఉంటే నాకు చెప్పండి, నేను అధికారిక లేఖ రాసి సంబంధిత శాఖకు పంపిస్తాను!"
          : "You don't have any complaints filed yet, friend! Just tell me any problem you're facing and I'll draft a formal letter and send it straight to the right State or Central department.",
        navigate: "complaints"
      };
    }
    return {
      text: lang === "te"
        ? `మీ ఫిర్యాదు ${target.id} (${target.deptName}) ప్రస్తుత స్థితి "${target.status}". ఇప్పటివరకు ${target.reminderCount} రిమైండర్లు వెళ్లాయి.`
        : `Your petition ${target.id} with ${target.deptName} is currently "${target.status}". ${target.reminderCount} reminder alert(s) have been sent to the department.`,
      navigate: "complaints"
    };
  }

  function answerSmallTalk(text, lang) {
    const t = String(text || "").toLowerCase();
    if (/thank|ధన్యవాదాలు/i.test(t)) {
      return lang === "te"
        ? "ఏమీ లేదు మిత్రమా! మీకు సహాయం చేయడం నాకు చాలా సంతోషంగా ఉంది. ఇంకేమైనా అడగాలనుకుంటున్నారా?"
        : "You're so welcome, friend! I'm always here for you. Is there any other scheme, budget detail, or problem I can help you with?";
    }
    if (/how are you|ela unnav|ఎలా ఉన్నావు/i.test(t)) {
      return lang === "te"
        ? "నేను చాలా బాగున్నాను మిత్రమా! మీరు ఎలా ఉన్నారు? ఈరోజు మీకు ప్రభుత్వ పథకాలు, బడ్జెట్ లేదా ఏదైనా సమస్య గురించి సహాయం చేయమంటారా?"
        : "I'm doing awesome, friend! Hope you're having a great day too. Tell me, how can I help you with any government scheme, documents, budget, or civic issue right now?";
    }
    if (/who are you|your name|నీ పేరు|nuvvu evaru/i.test(t)) {
      return lang === "te"
        ? "నేను మిత్ర AI — 'మన ప్రభుత్వం మన బాధ్యత' పోర్టల్‌లో మీ స్నేహితుడిలా మాట్లాడే వాయిస్ అసిస్టెంట్! నన్ను హ్యాక్‌పల్స్ కోర్ (VIIT) బృందం తయారు చేసింది."
        : "I'm Mitra AI, your friendly voice companion built by HackPulse Core at VIIT inside Our Government Our Responsibility! You can talk to me just like a friend on a phone call — ask about any State or Central scheme, required documents, current year budgets, or speak a problem so I can send a formal letter to the right department.";
    }
    return lang === "te"
      ? "నేను మీకు ప్రభుత్వ పథకాల వివరాలు, అవసరమైన డాక్యుమెంట్లు, FY 2026-27 బడ్జెట్ ఖర్చులు, పాస్‌పోర్ట్/పాన్/ఓటర్ ID ప్రక్రియలు, మరియు ఏ సమస్యకైనా అధికారిక లేఖ రాసి పంపడంలో సహాయం చేస్తాను. నిస్సంకోచంగా మాట్లాడండి!"
      : "I can help you check any State or Central scheme's finances and required documents, explore FY 2026-27 budgets, guide you through Passport, PAN, Voter ID or certificates, analyze any problem, and draft & send formal petition letters to the right government department! What's on your mind?";
  }

  function generateFormalLetter(user, problemText, dept, lang, proofId, geotag) {
    const dateStr = new Date().toLocaleDateString(lang === "te" ? "te-IN" : "en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric"
    });
    const senderName = user ? user.name : "Concerned Citizen";
    const senderPhone = user ? user.phone : "Phone not linked";
    const senderWard = user ? `${user.ward}, ${user.district}` : "Andhra Pradesh";
    const masked = user && user.aadhaar ? window.OGOR.DB.maskAadhaar(user.aadhaar) : "Verified via Phone";
    const snippet = String(problemText || "").trim();
    const shortTitle = snippet.length > 68 ? snippet.slice(0, 65) + "..." : snippet;
    const isCentral = dept.level.startsWith("Central");

    if (lang === "te") {
      const subject = `${dept.nameTe} - ప్రజా సమస్య పరిష్కారం కోరుతూ వినతి పత్రం`;
      const letter =
`గౌరవనీయులకు,
${dept.authorityTe},
${dept.nameTe} (${isCentral ? "భారత ప్రభుత్వం" : "ఆంధ్రప్రదేశ్ ప్రభుత్వం"}).

తేదీ: ${dateStr}
ఫిర్యాదు నంబర్: __PETITION_ID__
ప్రూఫ్ ID: __PROOF_ID__

విషయం: ${subject}

అయ్యా / అమ్మా,

నేను ${senderName} (ఫోన్: ${senderPhone}, ఆధార్: ${masked}), ${senderWard} నివాసిని. ఈ క్రింది ప్రజా సమస్యను తమరి దృష్టికి తీసుకువస్తున్నాను:

"${snippet}"

దీనికి సంబంధించిన జియోట్యాగ్ ఆధారం (Proof ID: ${proofId || "PRF-NEW"}, GPS: ${geotag || "లొకేషన్ జతచేయబడింది"}) జతచేయబడింది. దయచేసి వెంటనే పరిశీలించి ఈ సమస్యను పరిష్కరించి, తీసుకున్న చర్య వివరాలను నాకు తెలియజేయగలరు.

భవదీయుడు / భవదీయురాలు,
${senderName}
ఫోన్: ${senderPhone}`;
      return { subject, formalLetter: letter, dept, shortTitle };
    }

    const subject = `Formal Grievance Petition to ${dept.nameEn}: ${shortTitle}`;
    const letter =
`To,
${dept.authorityEn},
${dept.nameEn}
(${dept.level})

Date: ${dateStr}
Reference Petition ID: __PETITION_ID__
Evidence Proof ID: __PROOF_ID__

Subject: ${subject}

Respected Sir / Madam,

I, ${senderName} (Phone: +91-${senderPhone}, ID: ${masked}), residing at ${senderWard}, respectfully submit the following grievance for your urgent review and corrective action:

"${snippet}"

Supporting geotagged evidence (Proof ID: ${proofId || "PRF-NEW"}, GPS: ${geotag || "Pending capture"}) has been enclosed with this petition for field verification.

I kindly request your good office to analyze this issue, take timely action to resolve it, and notify me once the grievance is rectified.

Thanking you.

Yours faithfully,
${senderName}
Contact: +91-${senderPhone}
${senderWard}`;
    return { subject, formalLetter: letter, dept, shortTitle };
  }

  window.OGOR.NLP = {
    detectLanguage,
    isSillyOrAbusive,
    classifyConfirmation,
    classifyDepartment,
    findMatchingScheme,
    findMatchingGuide,
    detectIntent,
    answerSchemeDocs,
    answerBudgetQuery,
    answerSchemeQuery,
    answerStatusQuery,
    answerSmallTalk,
    generateFormalLetter
  };
})();
