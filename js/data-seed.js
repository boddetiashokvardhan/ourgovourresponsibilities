/* =====================================================================
 * Our Government Our Responsibility (మన ప్రభుత్వం - మన బాధ్యత)
 * Powered by HackPulse Core (VIIT)
 * Clean Structural Seed Data (NO default demo citizen names or fake users!)
 *  - State (AP) & Central Government Departments
 *  - Current Year (FY 2026-27) AP Finance Budget & Public Works
 *  - Pulls rich Schemes with financials & documents from knowledge.js
 * ===================================================================== */
window.OGOR = window.OGOR || {};

window.OGOR.DEPARTMENTS = [
  // ---- ANDHRA PRADESH STATE DEPARTMENTS ----
  {
    id: "roads",
    level: "State Government (Andhra Pradesh)",
    nameEn: "Roads & Buildings Department (R&B), AP",
    nameTe: "రోడ్లు & భవనాల శాఖ (R&B), AP",
    authorityEn: "Hon'ble Minister for Roads & Buildings, Govt. of AP",
    authorityTe: "గౌరవ రోడ్లు & భవనాల శాఖ మంత్రి, ఆంధ్రప్రదేశ్ ప్రభుత్వం",
    email: "minister.rb@ap.gov.in",
    keywords: ["road", "pothole", "bridge", "footpath", "tar", "asphalt", "culvert", "broken road", "రోడ్డు", "గుంత", "వంతెన", "రహదారి", "మార్గం"]
  },
  {
    id: "municipal",
    level: "State Government (Andhra Pradesh)",
    nameEn: "Municipal Administration & Urban Development (MA&UD), AP",
    nameTe: "పురపాలక పరిపాలన & పట్టణాభివృద్ధి శాఖ, AP",
    authorityEn: "Hon'ble Minister for MA&UD & Municipal Commissioner",
    authorityTe: "గౌరవ పురపాలక శాఖ మంత్రి & మునిసిపల్ కమిషనర్",
    email: "minister.maud@ap.gov.in",
    keywords: ["garbage", "drain", "drainage", "sewage", "sanitation", "dustbin", "street light", "streetlight", "cleaning", "waste", "mosquito", "canal", "చెత్త", "డ్రైనేజీ", "మురుగు", "కాలువ", "వీధి దీపం", "లైట్", "పారిశుధ్యం", "దోమలు"]
  },
  {
    id: "water",
    level: "State Government (Andhra Pradesh)",
    nameEn: "Water Resources & Drinking Water Supply, AP",
    nameTe: "నీటి వనరులు & త్రాగునీటి సరఫరా శాఖ, AP",
    authorityEn: "Hon'ble Minister for Water Resources, Govt. of AP",
    authorityTe: "గౌరవ నీటి వనరుల శాఖ మంత్రి, ఆంధ్రప్రదేశ్ ప్రభుత్వం",
    email: "water.grievance@ap.gov.in",
    keywords: ["water", "drinking water", "tap", "pipeline", "leak", "borewell", "tank", "contamination", "shortage", "నీరు", "త్రాగునీరు", "మంచినీరు", "నల్లా", "పైపు", "లీక్", "బోరు"]
  },
  {
    id: "electricity",
    level: "State Government (Andhra Pradesh)",
    nameEn: "Energy & Electricity (APSPDCL / APEPDCL)",
    nameTe: "విద్యుత్ & ఇంధన శాఖ (APSPDCL / APEPDCL)",
    authorityEn: "Hon'ble Minister for Energy & DISCOM Chief Engineer, AP",
    authorityTe: "గౌరవ విద్యుత్ శాఖ మంత్రి, ఆంధ్రప్రదేశ్ ప్రభుత్వం",
    email: "energy.grievance@ap.gov.in",
    keywords: ["electricity", "power", "current", "transformer", "pole", "wire", "bill", "voltage", "outage", "meter", "కరెంటు", "విద్యుత్", "పవర్", "ట్రాన్స్‌ఫార్మర్", "స్తంభం", "వైరు", "బిల్లు"]
  },
  {
    id: "health",
    level: "State Government (Andhra Pradesh)",
    nameEn: "Health, Medical & Family Welfare, AP",
    nameTe: "ఆరోగ్య, వైద్య & కుటుంబ సంక్షేమ శాఖ, AP",
    authorityEn: "Hon'ble Minister for Health & Family Welfare, AP",
    authorityTe: "గౌరవ ఆరోగ్య శాఖ మంత్రి, ఆంధ్రప్రదేశ్ ప్రభుత్వం",
    email: "health.grievance@ap.gov.in",
    keywords: ["hospital", "doctor", "medicine", "ambulance", "health", "clinic", "phc", "aarogyasri", "fever", "nurse", "ఆసుపత్రి", "డాక్టర్", "మందులు", "అంబులెన్స్", "ఆరోగ్యం", "ఆరోగ్యశ్రీ"]
  },
  {
    id: "welfare",
    level: "State Government (Andhra Pradesh)",
    nameEn: "Welfare Schemes, Pensions & Civil Supplies, AP",
    nameTe: "సంక్షేమ పథకాలు, పెన్షన్లు & పౌరసరఫరాల శాఖ, AP",
    authorityEn: "Hon'ble Minister for Social Welfare / Civil Supplies, AP",
    authorityTe: "గౌరవ సంక్షేమ / పౌరసరఫరాల శాఖ మంత్రి, AP",
    email: "welfare.grievance@ap.gov.in",
    keywords: ["pension", "ration", "rice", "amma vodi", "thalliki", "subsidy", "gas", "deepam", "housing", "ntr bharosa", "పెన్షన్", "రేషన్", "బియ్యం", "సబ్సిడీ", "గ్యాస్", "దీపం", "ఇల్లు", "తల్లికి వందనం"]
  },
  {
    id: "education",
    level: "State Government (Andhra Pradesh)",
    nameEn: "School & Higher Education Department, AP",
    nameTe: "పాఠశాల & ఉన్నత విద్య శాఖ, AP",
    authorityEn: "Hon'ble Minister for Education, Govt. of AP",
    authorityTe: "గౌరవ విద్యా శాఖ మంత్రి, ఆంధ్రప్రదేశ్ ప్రభుత్వం",
    email: "education.grievance@ap.gov.in",
    keywords: ["school", "college", "teacher", "mid day meal", "textbook", "scholarship", "classroom", "education", "పాఠశాల", "స్కూల్", "కాలేజీ", "ఉపాధ్యాయుడు", "టీచర్", "విద్య"]
  },
  {
    id: "agriculture",
    level: "State Government (Andhra Pradesh)",
    nameEn: "Agriculture & Farmers Welfare, AP",
    nameTe: "వ్యవసాయం & రైతు సంక్షేమ శాఖ, AP",
    authorityEn: "Hon'ble Minister for Agriculture, Govt. of AP",
    authorityTe: "గౌరవ వ్యవసాయ శాఖ మంత్రి, ఆంధ్రప్రదేశ్ ప్రభుత్వం",
    email: "agri.grievance@ap.gov.in",
    keywords: ["farmer", "crop", "fertilizer", "seed", "irrigation", "paddy", "loss", "compensation", "agriculture", "రైతు", "పంట", "ఎరువులు", "విత్తనాలు", "సాగునీరు", "వ్యవసాయం"]
  },
  {
    id: "police",
    level: "State Government (Andhra Pradesh)",
    nameEn: "Home Affairs & Police Department, AP",
    nameTe: "హోం & పోలీస్ శాఖ, AP",
    authorityEn: "Director General of Police (DGP) / District SP, AP",
    authorityTe: "డీజీపీ / జిల్లా ఎస్పీ, ఆంధ్రప్రదేశ్ పోలీస్",
    email: "dgp@appolice.gov.in",
    keywords: ["police", "theft", "robbery", "crime", "safety", "harassment", "cyber fraud", "scam", "fir", "పోలీస్", "దొంగతనం", "మోసం", "రక్షణ", "సైబర్"]
  },
  {
    id: "revenue",
    level: "State Government (Andhra Pradesh)",
    nameEn: "Revenue, Land Records & MeeSeva, AP",
    nameTe: "రెవెన్యూ, భూ రికార్డులు & మీసేవ శాఖ, AP",
    authorityEn: "District Collector / Tahsildar (MRO), AP",
    authorityTe: "జిల్లా కలెక్టర్ / తహసీల్దార్, AP",
    email: "revenue.grievance@ap.gov.in",
    keywords: ["land", "patta", "adangal", "survey", "encroachment", "caste certificate", "income certificate", "revenue", "tahsildar", "mro", "భూమి", "పట్టా", "అడంగల్", "ఆక్రమణ", "తహసీల్దార్"]
  },
  // ---- CENTRAL GOVERNMENT OF INDIA DEPARTMENTS ----
  {
    id: "central_railways",
    level: "Central Government (India)",
    nameEn: "Ministry of Railways, Government of India",
    nameTe: "రైల్వే మంత్రిత్వ శాఖ, భారత ప్రభుత్వం",
    authorityEn: "Hon'ble Union Minister of Railways / Railway Board (RailMadad)",
    authorityTe: "గౌరవ కేంద్ర రైల్వే మంత్రి / రైల్వే బోర్డు",
    email: "railmadad@indianrailways.gov.in",
    keywords: ["train", "railway", "station", "ticket", "irctc", "platform", "rail", "track", "delay train", "రైలు", "రైల్వే", "స్టేషన్", "టికెట్"]
  },
  {
    id: "central_highways",
    level: "Central Government (India)",
    nameEn: "Ministry of Road Transport & Highways (NHAI), India",
    nameTe: "జాతీయ రహదారులు & రవాణా మంత్రిత్వ శాఖ (NHAI), భారత ప్రభుత్వం",
    authorityEn: "Hon'ble Union Minister of Road Transport & Highways / NHAI",
    authorityTe: "గౌరవ కేంద్ర రహదారి రవాణా మంత్రి / NHAI",
    email: "nhai.grievance@gov.in",
    keywords: ["national highway", "nh-", "nh16", "nh44", "nh65", "toll", "fastag", "nhai", "expressway", "జాతీయ రహదారి", "టోల్", "ఫాస్టాగ్"]
  },
  {
    id: "central_passport",
    level: "Central Government (India)",
    nameEn: "Ministry of External Affairs (Passport Seva), India",
    nameTe: "విదేశీ వ్యవహారాల మంత్రిత్వ శాఖ (పాస్‌పోర్ట్ సేవ)",
    authorityEn: "Regional Passport Officer (MEA), Govt. of India",
    authorityTe: "ప్రాంతీయ పాస్‌పోర్ట్ అధికారి, భారత ప్రభుత్వం",
    email: "cpv.grievance@mea.gov.in",
    keywords: ["passport", "visa", "embassy", "psk", "పాస్‌పోర్ట్", "వీసా"]
  },
  {
    id: "central_finance",
    level: "Central Government (India)",
    nameEn: "Ministry of Finance (Income Tax / GST / Banking), India",
    nameTe: "ఆర్థిక మంత్రిత్వ శాఖ (ఆదాయపు పన్ను / GST / బ్యాంకింగ్)",
    authorityEn: "Secretary, Department of Financial Services / CBDT / RBI Ombudsman",
    authorityTe: "ఆర్థిక సేవల విభాగం కార్యదర్శి, భారత ప్రభుత్వం",
    email: "cpgrams@finance.gov.in",
    keywords: ["income tax", "gst", "pan card", "bank", "atm", "upi", "loan", "epfo", "pf", "pf withdrawal", "ఆదాయపు పన్ను", "బ్యాంకు", "రుణం", "పాన్"]
  },
  {
    id: "central_telecom",
    level: "Central Government (India)",
    nameEn: "Ministry of Communications (Telecom / BSNL / India Post), India",
    nameTe: "సమాచార & తపాలా మంత్రిత్వ శాఖ (టెలికాం / పోస్ట్ ఆఫీస్)",
    authorityEn: "Hon'ble Union Minister of Communications / CPGRAMS",
    authorityTe: "గౌరవ కేంద్ర కమ్యూనికేషన్ల మంత్రి / తపాలా శాఖ",
    email: "pgportal@gov.in",
    keywords: ["post office", "postal", "speed post", "bsnl", "mobile network", "signal", "spam call", "telecom", "పోస్ట్ ఆఫీస్", "సిగ్నల్", "నెట్‌వర్క్"]
  },
  {
    id: "central_uidai",
    level: "Central Government (India)",
    nameEn: "UIDAI (Aadhaar) & MeitY, Government of India",
    nameTe: "ఆధార్ (UIDAI) & MeitY, భారత ప్రభుత్వం",
    authorityEn: "Chief Executive Officer, UIDAI, Govt. of India",
    authorityTe: "సీఈఓ, UIDAI (ఆధార్), భారత ప్రభుత్వం",
    email: "help@uidai.gov.in",
    keywords: ["aadhaar issue", "aadhar correction", "uidai", "ekyc problem", "biometric fail", "ఆధార్ సమస్య", "బయోమెట్రిక్"]
  }
];

window.OGOR.DISTRICTS = [
  "Visakhapatnam", "Vijayawada (NTR)", "Guntur", "Tirupati", "Kakinada",
  "Kurnool", "Anantapur", "Nellore", "Rajahmundry (East Godavari)", "Amaravati (Capital Region)",
  "Kadapa (YSR)", "Srikakulam", "Vizianagaram", "Chittoor", "Ongole (Prakasam)"
];

window.OGOR.getSampleProofSvgDataUrl = function (label, coords, id) {
  const safeLabel = String(label || "Civic Proof").replace(/[<>&]/g, "");
  const safeCoords = String(coords || "GPS pending").replace(/[<>&]/g, "");
  const safeId = String(id || "PRF-NEW").replace(/[<>&]/g, "");
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1E3A5F"/>
          <stop offset="100%" stop-color="#475569"/>
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#sky)"/>
      <rect x="20" y="20" width="250" height="36" rx="8" fill="#0B2545" opacity="0.9"/>
      <text x="34" y="43" fill="#FBBF24" font-family="Segoe UI, sans-serif" font-size="14" font-weight="700">PROOF ID • ${safeId}</text>
      <circle cx="320" cy="155" r="46" fill="rgba(255,255,255,0.12)" stroke="#93C5FD" stroke-width="2" stroke-dasharray="6,4"/>
      <text x="320" y="162" text-anchor="middle" fill="#E2E8F0" font-family="Segoe UI, sans-serif" font-size="16" font-weight="700">ATTACH PHOTO</text>
      <rect x="0" y="298" width="640" height="62" fill="#09192D" opacity="0.92"/>
      <text x="20" y="324" fill="#FFFFFF" font-family="Segoe UI, sans-serif" font-size="15" font-weight="700">${safeLabel}</text>
      <text x="20" y="346" fill="#93C5FD" font-family="Segoe UI, sans-serif" font-size="12">GPS: ${safeCoords} • Upload real photo or capture from camera</text>
    </svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.trim());
};

window.OGOR.buildInitialSeed = function () {
  const now = Date.now();
  const daysAgo = (d) => new Date(now - d * 86400000).toISOString();

  // Current Year FY 2026-27 Andhra Pradesh Finance Budget (₹ Crores)
  const budgetDepartments = [
    { id: "BDG-WEL", dept: "Welfare & DBT Schemes", deptTe: "సంక్షేమం & DBT పథకాలు", allocatedCr: 74500, releasedCr: 62800, utilizedCr: 58420, rtiRef: "RTI-AP-FIN-2026/014", color: "#0F766E" },
    { id: "BDG-EDU", dept: "School & Higher Education", deptTe: "పాఠశాల & ఉన్నత విద్య", allocatedCr: 31800, releasedCr: 27100, utilizedCr: 24950, rtiRef: "RTI-AP-FIN-2026/022", color: "#1D4ED8" },
    { id: "BDG-HLT", dept: "Health & Family Welfare", deptTe: "ఆరోగ్య & కుటుంబ సంక్షేమం", allocatedCr: 19250, releasedCr: 16400, utilizedCr: 14890, rtiRef: "RTI-AP-FIN-2026/031", color: "#DC2626" },
    { id: "BDG-IRR", dept: "Water Resources & Polavaram", deptTe: "నీటి వనరులు & పోలవరం", allocatedCr: 18100, releasedCr: 14200, utilizedCr: 11960, rtiRef: "RTI-AP-FIN-2026/045", color: "#0284C7" },
    { id: "BDG-AGRI", dept: "Agriculture & Farmers Support", deptTe: "వ్యవసాయం & రైతు సహాయం", allocatedCr: 14200, releasedCr: 12100, utilizedCr: 11250, rtiRef: "RTI-AP-FIN-2026/071", color: "#16A34A" },
    { id: "BDG-ENG", dept: "Energy & Rural Electrification", deptTe: "విద్యుత్ & గ్రామీణ విద్యుద్దీకరణ", allocatedCr: 13600, releasedCr: 11200, utilizedCr: 10420, rtiRef: "RTI-AP-FIN-2026/089", color: "#CA8A04" },
    { id: "BDG-ROADS", dept: "Roads, Buildings & Palle Panduga", deptTe: "రోడ్లు, భవనాలు & పల్లె పండుగ", allocatedCr: 12400, releasedCr: 10300, utilizedCr: 8940, rtiRef: "RTI-AP-FIN-2026/058", color: "#E07A16" },
    { id: "BDG-MUN", dept: "Municipal & Urban Infrastructure", deptTe: "పురపాలక & పట్టణ మౌలిక వసతులు", allocatedCr: 11650, releasedCr: 9400, utilizedCr: 7820, rtiRef: "RTI-AP-FIN-2026/063", color: "#7C3AED" }
  ];

  const workExpenditures = [
    { id: "WRK-AP-401", title: "Palle Panduga — Rural CC Roads & Pothole Repairs (Phase II)", titleTe: "పల్లె పండుగ — గ్రామీణ CC రోడ్లు & గుంతల మరమ్మతులు", department: "Roads & Buildings (R&B)", district: "Visakhapatnam", sanctionedCr: 42.5, spentCr: 36.8, progress: 87, status: "In Progress", contractor: "AP State R&B Infra Corp", rtiRef: "RTI/AP/RB/2026/401", updatedAt: daysAgo(2) },
    { id: "WRK-AP-402", title: "NH-16 Service Road Resurfacing & Drainage Culverts", titleTe: "NH-16 సర్వీస్ రోడ్డు పునరుద్ధరణ & డ్రైనేజీ నిర్మాణం", department: "Roads & Buildings (R&B)", district: "Vijayawada (NTR)", sanctionedCr: 28.0, spentCr: 27.4, progress: 98, status: "Completed", contractor: "Deccan Civic Builders", rtiRef: "RTI/AP/RB/2026/402", updatedAt: daysAgo(5) },
    { id: "WRK-AP-403", title: "24×7 Drinking Water Pipeline & Overhead Tank Modernization", titleTe: "24×7 త్రాగునీటి పైపులైన్ & ఓవర్‌హెడ్ ట్యాంక్ ఆధునీకరణ", department: "Municipal & Water Supply", district: "Guntur", sanctionedCr: 64.0, spentCr: 49.2, progress: 77, status: "In Progress", contractor: "AP Urban Water Mission", rtiRef: "RTI/AP/MUN/2026/403", updatedAt: daysAgo(1) },
    { id: "WRK-AP-404", title: "Government High School Smart Classrooms & Sanitation Blocks", titleTe: "ప్రభుత్వ ఉన్నత పాఠశాలల స్మార్ట్ తరగతులు & మరుగుదొడ్లు", department: "School Education", district: "Tirupati", sanctionedCr: 18.6, spentCr: 18.6, progress: 100, status: "Completed", contractor: "APSSDC Works Division", rtiRef: "RTI/AP/EDU/2026/404", updatedAt: daysAgo(9) },
    { id: "WRK-AP-405", title: "Storm Water Drain Desilting & LED Streetlight Upgrade", titleTe: "వర్షపు నీటి కాలువల పూడికతీత & LED వీధి దీపాల అప్‌గ్రేడ్", department: "Municipal Administration", district: "Visakhapatnam", sanctionedCr: 15.2, spentCr: 9.8, progress: 64, status: "In Progress", contractor: "GVMC Engineering Wing", rtiRef: "RTI/AP/MUN/2026/405", updatedAt: daysAgo(3) },
    { id: "WRK-AP-406", title: "Polavaram Left Main Canal Strengthening Works", titleTe: "పోలవరం ఎడమ ప్రధాన కాలువ బలోపేత పనులు", department: "Water Resources", district: "Rajahmundry (East Godavari)", sanctionedCr: 215.0, spentCr: 158.4, progress: 74, status: "In Progress", contractor: "Water Resources Dept AP", rtiRef: "RTI/AP/WRD/2026/406", updatedAt: daysAgo(1) }
  ];

  // Clean database: ZERO hardcoded demo names or fake citizen records!
  return {
    meta: { version: "2.0.0", seededAt: new Date().toISOString(), team: "HackPulse Core (VIIT)", fiscalYear: "2026-27" },
    users: [],
    complaints: [],
    notifications: [],
    budgetDepartments,
    workExpenditures,
    schemes: window.OGOR.GOVT_SCHEMES || [],
    abuseLogs: [],
    auditLogs: [
      {
        id: "AUD-INIT",
        actor: "SYSTEM",
        action: "CLEAN_DATABASE_READY",
        details: "Initialized clean JS database with FY 2026-27 budgets, State & Central departments, and 12 schemes (zero default demo user names).",
        createdAt: new Date().toISOString()
      }
    ]
  };
};
