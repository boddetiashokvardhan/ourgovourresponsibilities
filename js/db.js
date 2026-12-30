/* =====================================================================
 * Our Government Our Responsibility (మన ప్రభుత్వం - మన బాధ్యత)
 * Powered by HackPulse Core (VIIT)
 * Local JavaScript Database Engine V2 (Clean Start — Zero Demo Names)
 * Supports Phone + Password / OTP Registration, IndexedDB Proof Media & MySQL Export
 * ===================================================================== */
window.OGOR = window.OGOR || {};

(function () {
  const DB_KEY = "OGOR_AP_DATABASE_V2";
  const IDB_NAME = "OGOR_AP_MEDIA_DB_V2";
  const IDB_STORE = "proof_images";

  let memoryDb = null;
  let idbPromise = null;

  function simpleHash(str) {
    let h1 = 0xdeadbeef ^ str.length;
    let h2 = 0x41c6ce57 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return "ogor$" + (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
  }

  async function hashPassword(plain) {
    if (!plain) return "";
    try {
      if (window.crypto && window.crypto.subtle) {
        const enc = new TextEncoder().encode("OGOR_VIIT_" + plain);
        const buf = await window.crypto.subtle.digest("SHA-256", enc);
        return "sha256$" + Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
      }
    } catch (_) {}
    return simpleHash("OGOR_VIIT_" + plain);
  }

  function openMediaDb() {
    if (idbPromise) return idbPromise;
    idbPromise = new Promise((resolve) => {
      if (!window.indexedDB) return resolve(null);
      try {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = (e) => {
          const idb = e.target.result;
          if (!idb.objectStoreNames.contains(IDB_STORE)) idb.createObjectStore(IDB_STORE);
        };
        req.onsuccess = (e) => resolve(e.target.result);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
    return idbPromise;
  }

  async function saveProofImage(id, dataUrl) {
    const idb = await openMediaDb();
    if (!idb || !id || !dataUrl) return;
    return new Promise((resolve) => {
      try {
        const tx = idb.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put(dataUrl, id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  function persist() {
    if (!memoryDb) return;
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(memoryDb));
    } catch (_) {
      try {
        const clone = JSON.parse(JSON.stringify(memoryDb));
        (clone.complaints || []).forEach((c) => {
          if (c.proofImage && c.proofImage.length > 40000) c.proofImage = "IDB:" + c.proofId;
          if (c.resolutionProofImage && c.resolutionProofImage.length > 40000) c.resolutionProofImage = "IDB:RES_" + c.id;
        });
        localStorage.setItem(DB_KEY, JSON.stringify(clone));
      } catch (_) {}
    }
  }

  async function init() {
    // Also clean old V1 key so no stale demo names survive!
    try { localStorage.removeItem("OGOR_AP_DATABASE_V1"); } catch (_) {}

    let loaded = null;
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) loaded = JSON.parse(raw);
    } catch (_) {}

    if (loaded && Array.isArray(loaded.users) && Array.isArray(loaded.complaints)) {
      memoryDb = loaded;
      // Keep schemes synced with latest knowledge.js updates
      if (window.OGOR.GOVT_SCHEMES) memoryDb.schemes = window.OGOR.GOVT_SCHEMES;
    } else {
      memoryDb = window.OGOR.buildInitialSeed();
      persist();
    }
    return memoryDb;
  }

  async function resetDatabase() {
    localStorage.removeItem(DB_KEY);
    memoryDb = window.OGOR.buildInitialSeed();
    persist();
    return memoryDb;
  }

  function logAudit(actor, action, details) {
    memoryDb.auditLogs.unshift({
      id: "AUD-" + Date.now().toString(36).toUpperCase(),
      actor: actor || "SYSTEM",
      action,
      details,
      createdAt: new Date().toISOString()
    });
    if (memoryDb.auditLogs.length > 100) memoryDb.auditLogs.length = 100;
  }

  function calculateAge(dobString) {
    if (!dobString) return null;
    const dob = new Date(dobString);
    if (isNaN(dob.getTime())) return null;
    return Math.max(0, Math.floor((Date.now() - dob.getTime()) / (365.25 * 86400000)));
  }

  function maskAadhaar(aadhaar) {
    const clean = String(aadhaar || "").replace(/\D/g, "");
    if (clean.length < 4) return "Not Provided";
    return "XXXX-XXXX-" + clean.slice(-4);
  }

  function normalizePhone(phone) {
    return String(phone || "").replace(/\D/g, "").slice(-10);
  }

  function isUserBlocked(user) {
    if (!user || !user.blockedUntil) return false;
    if (new Date(user.blockedUntil).getTime() > Date.now()) return true;
    user.blockedUntil = null;
    user.warnings = 0;
    persist();
    return false;
  }

  function getBlockRemaining(user) {
    if (!user || !user.blockedUntil) return null;
    const diffMs = new Date(user.blockedUntil).getTime() - Date.now();
    if (diffMs <= 0) return null;
    const hours = Math.floor(diffMs / 3600000);
    const mins = Math.floor((diffMs % 3600000) / 60000);
    const secs = Math.floor((diffMs % 60000) / 1000);
    return { diffMs, hours, mins, secs, formatted: `${hours}h ${mins}m ${secs}s` };
  }

  function sqlEsc(val) {
    if (val === null || val === undefined) return "NULL";
    if (typeof val === "number") return String(val);
    return "'" + String(val).replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\n/g, "\\n") + "'";
  }

  function exportMySQLDump() {
    const lines = [
      "-- =====================================================================",
      "-- Our Government Our Responsibility (State & Central Civic Portal)",
      "-- Live MySQL Data Export generated by HackPulse Core (VIIT)",
      `-- Exported At: ${new Date().toISOString()}`,
      "-- =====================================================================",
      "USE `our_govt_our_responsibility`;",
      ""
    ];
    memoryDb.users.forEach((u) => {
      lines.push(
        `REPLACE INTO users (id, login_id, phone, aadhaar_number, full_name, role, dob, age, district, ward, assigned_dept, password_hash, warnings_count, blocked_until, created_at) VALUES (${sqlEsc(u.id)}, ${sqlEsc(u.phone)}, ${sqlEsc(u.phone)}, ${sqlEsc(u.aadhaar || null)}, ${sqlEsc(u.name)}, ${sqlEsc(u.role)}, ${sqlEsc(u.dob || null)}, ${u.age == null ? "NULL" : u.age}, ${sqlEsc(u.district)}, ${sqlEsc(u.ward)}, ${sqlEsc(u.assignedDept || null)}, ${sqlEsc(u.passwordHash)}, ${u.warnings || 0}, ${sqlEsc(u.blockedUntil)}, ${sqlEsc(u.createdAt)});`
      );
    });
    memoryDb.complaints.forEach((c) => {
      lines.push(
        `REPLACE INTO complaints (id, citizen_id, citizen_name, govt_level, dept_id, dept_name, subject, formal_letter, proof_id, geotag, status, reminder_count, resolution_note, resolved_by, created_at, resolved_at) VALUES (${sqlEsc(c.id)}, ${sqlEsc(c.citizenId)}, ${sqlEsc(c.citizenName)}, ${sqlEsc(c.govtLevel || "State")}, ${sqlEsc(c.deptId)}, ${sqlEsc(c.deptName)}, ${sqlEsc(c.subject)}, ${sqlEsc(c.formalLetter)}, ${sqlEsc(c.proofId)}, ${sqlEsc(c.geotag)}, ${sqlEsc(c.status)}, ${c.reminderCount || 0}, ${sqlEsc(c.resolutionNote)}, ${sqlEsc(c.resolvedBy)}, ${sqlEsc(c.createdAt)}, ${sqlEsc(c.resolvedAt)});`
      );
    });
    return lines.join("\n");
  }

  window.OGOR.DB = {
    init,
    resetDatabase,
    hashPassword,
    calculateAge,
    maskAadhaar,
    normalizePhone,
    isUserBlocked,
    getBlockRemaining,
    exportMySQLDump,
    getData: () => memoryDb,
    getUsers: () => [...(memoryDb.users || [])],
    findUserByPhone: (phone) => {
      const clean = normalizePhone(phone);
      if (clean.length !== 10) return null;
      return memoryDb.users.find((u) => u.phone === clean) || null;
    },
    findUserById: (id) => memoryDb.users.find((u) => u.id === id) || null,

    async verifyPhonePassword(phone, password) {
      const user = this.findUserByPhone(phone);
      if (!user) return { ok: false, reason: "Account not found for this phone number. Please Register first." };
      const hash = await hashPassword(password);
      if (user.passwordHash !== hash) return { ok: false, reason: "Incorrect password. Please try again." };
      return { ok: true, user };
    },

    async registerUser(payload) {
      const phone = normalizePhone(payload.phone);
      const name = String(payload.name || "").trim();
      const password = String(payload.password || "");
      if (!name) return { ok: false, error: "Please enter your full name." };
      if (phone.length !== 10) return { ok: false, error: "Please enter a valid 10-digit mobile number." };
      if (password.length < 4) return { ok: false, error: "Password must be at least 4 characters." };
      if (this.findUserByPhone(phone)) return { ok: false, error: "This phone number is already registered. Please sign in." };

      const age = payload.dob ? calculateAge(payload.dob) : null;
      const cleanAadhaar = String(payload.aadhaar || "").replace(/\D/g, "");
      const role = payload.role || "citizen";
      const user = {
        id: `USR-${role.slice(0, 3).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`,
        loginId: phone,
        phone,
        aadhaar: cleanAadhaar.length === 12 ? cleanAadhaar : "",
        name,
        role,
        dob: payload.dob || "",
        age,
        district: payload.district || "Visakhapatnam",
        ward: payload.ward || "Local Ward / Grama Sachivalayam",
        assignedDept: payload.assignedDept || (role === "minister" ? "roads" : role === "sachivalayam" ? "all" : null),
        passwordHash: await hashPassword(password),
        warnings: 0,
        blockedUntil: null,
        createdAt: new Date().toISOString()
      };
      memoryDb.users.push(user);
      logAudit(user.id, "USER_REGISTERED", `New ${role} registered with phone +91-XXXXXX${phone.slice(-4)}`);
      persist();
      return { ok: true, user };
    },

    recordAbuseAttempt(userId, offendingText) {
      const user = this.findUserById(userId);
      if (!user) return { blocked: false, warnings: 0 };
      user.warnings = (user.warnings || 0) + 1;
      let blocked = false;
      let action = "WARNING_ISSUED";
      if (user.warnings > 3) {
        user.blockedUntil = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
        blocked = true;
        action = "ACCOUNT_BLOCKED_48H";
      }
      memoryDb.abuseLogs.unshift({
        id: "ABU-" + Date.now().toString(36).toUpperCase(),
        userId: user.id,
        userName: user.name,
        text: String(offendingText || "").slice(0, 200),
        warningNumber: user.warnings,
        action,
        createdAt: new Date().toISOString()
      });
      logAudit(user.id, action, blocked ? "Account blocked for 48 hours." : `Warning #${user.warnings} of 3 issued.`);
      persist();
      return { blocked, warnings: user.warnings, blockedUntil: user.blockedUntil, user };
    },

    clearUserBlock(userId) {
      const user = this.findUserById(userId);
      if (!user) return false;
      user.warnings = 0;
      user.blockedUntil = null;
      logAudit("ADMIN", "BLOCK_CLEARED", `Reset warnings/block for ${user.name}`);
      persist();
      return true;
    },

    getComplaints: () => [...(memoryDb.complaints || [])],
    getComplaintsForUser(user) {
      if (!user) return [];
      if (user.role === "citizen") return memoryDb.complaints.filter((c) => c.citizenId === user.id);
      if (user.role === "minister") {
        if (!user.assignedDept || user.assignedDept === "all") return [...memoryDb.complaints];
        return memoryDb.complaints.filter((c) => c.deptId === user.assignedDept);
      }
      // Sachivalayam sees all local/submitted complaints so none are missed
      return [...memoryDb.complaints];
    },

    async addComplaint(payload) {
      const id = `OGOR-${payload.dept.level.startsWith("Central") ? "IN" : "AP"}-2026-${1001 + memoryDb.complaints.length}`;
      const proofId = payload.proofId || "PRF-" + Math.floor(100000 + Math.random() * 899999);
      if (payload.proofImage && payload.proofImage.length > 35000) {
        await saveProofImage(proofId, payload.proofImage);
      }
      const nowIso = new Date().toISOString();
      const complaint = {
        id,
        citizenId: payload.citizen.id,
        citizenName: payload.citizen.name,
        citizenPhone: payload.citizen.phone,
        citizenAadhaarMasked: maskAadhaar(payload.citizen.aadhaar),
        citizenAge: payload.citizen.age,
        district: payload.citizen.district,
        ward: payload.citizen.ward,
        language: payload.language || "en",
        govtLevel: payload.dept.level,
        deptId: payload.dept.id,
        deptName: payload.dept.nameEn,
        deptEmail: payload.dept.email,
        rawTranscript: payload.rawTranscript,
        subject: payload.subject,
        formalLetter: payload.formalLetter.replace(/__PETITION_ID__/g, id).replace(/__PROOF_ID__/g, proofId),
        proofId,
        geotag: payload.geotag || "GPS pending",
        geotagLat: payload.geotagLat || 17.738,
        geotagLng: payload.geotagLng || 83.331,
        proofImage: payload.proofImage || window.OGOR.getSampleProofSvgDataUrl(payload.dept.nameEn, payload.geotag || "GPS pending", proofId),
        priority: "High",
        status: "Submitted",
        reminderCount: 1,
        lastRemindedAt: nowIso,
        resolutionNote: "",
        resolutionProofImage: null,
        resolvedBy: null,
        resolvedAt: null,
        createdAt: nowIso,
        updatedAt: nowIso
      };
      memoryDb.complaints.unshift(complaint);

      // Notify every registered minister/sachivalayam officer matching this department
      memoryDb.users
        .filter((u) => u.role === "sachivalayam" || (u.role === "minister" && (!u.assignedDept || u.assignedDept === "all" || u.assignedDept === complaint.deptId)))
        .forEach((officer) => {
          this.addNotification({
            userId: officer.id,
            complaintId: complaint.id,
            titleEn: `NEW ${complaint.govtLevel.startsWith("Central") ? "CENTRAL" : "STATE"} PETITION: ${complaint.id}`,
            titleTe: `కొత్త ఫిర్యాదు: ${complaint.id}`,
            messageEn: `${complaint.citizenName} submitted "${complaint.subject}" (Proof: ${proofId}). Pending rectification.`,
            messageTe: `${complaint.citizenName} "${complaint.subject}" ఫిర్యాదు పంపారు (ప్రూఫ్: ${proofId}).`
          });
        });

      logAudit(payload.citizen.id, "COMPLAINT_FILED", `Routed ${complaint.id} to ${complaint.deptName} (${complaint.govtLevel})`);
      persist();
      return complaint;
    },

    updateComplaintStatus(id, status, actorUser, note, resProofImg) {
      const c = memoryDb.complaints.find((x) => x.id === id);
      if (!c) return null;
      c.status = status;
      c.updatedAt = new Date().toISOString();
      if (note) c.resolutionNote = note;
      if (resProofImg) {
        c.resolutionProofImage = resProofImg;
        if (resProofImg.length > 35000) saveProofImage("RES_" + id, resProofImg);
      }
      if (status === "Rectified") {
        c.resolvedBy = `${actorUser.name} (${actorUser.role})`;
        c.resolvedAt = new Date().toISOString();
        this.addNotification({
          userId: c.citizenId,
          complaintId: c.id,
          titleEn: `PROBLEM RECTIFIED: ${c.id}`,
          titleTe: `మీ సమస్య పరిష్కారమైంది: ${c.id}`,
          messageEn: `${c.resolvedBy} resolved your problem: "${note || "Rectified successfully."}"`,
          messageTe: `${c.resolvedBy} మీ ఫిర్యాదును పరిష్కరించారు: "${note || "విజయవంతంగా పరిష్కరించబడింది."}"`
        });
      } else {
        this.addNotification({
          userId: c.citizenId,
          complaintId: c.id,
          titleEn: `Update (${status}): ${c.id}`,
          titleTe: `స్థితి నవీకరణ (${status}): ${c.id}`,
          messageEn: `${actorUser.name}: ${note || "Your petition is being worked on."}`,
          messageTe: `${actorUser.name}: ${note || "మీ ఫిర్యాదుపై చర్యలు జరుగుతున్నాయి."}`
        });
      }
      logAudit(actorUser.id, "COMPLAINT_STATUS", `${id} -> ${status}`);
      persist();
      return c;
    },

    triggerReminder(id, actorUser) {
      const c = memoryDb.complaints.find((x) => x.id === id);
      if (!c || c.status === "Rectified") return null;
      c.reminderCount = (c.reminderCount || 0) + 1;
      c.lastRemindedAt = new Date().toISOString();
      memoryDb.users
        .filter((u) => u.role === "sachivalayam" || u.role === "minister")
        .forEach((off) => {
          this.addNotification({
            userId: off.id,
            complaintId: c.id,
            titleEn: `REMINDER #${c.reminderCount}: ${c.id}`,
            titleTe: `రిమైండర్ #${c.reminderCount}: ${c.id}`,
            messageEn: `Pending rectification for "${c.subject}".`,
            messageTe: `"${c.subject}" ఇంకా పరిష్కారం కాలేదు.`
          });
        });
      logAudit(actorUser ? actorUser.id : "SYSTEM", "REMINDER_SENT", `Reminder #${c.reminderCount} for ${c.id}`);
      persist();
      return c;
    },

    getNotificationsForUser: (userId) => (memoryDb.notifications || []).filter((n) => n.userId === userId),
    addNotification(payload) {
      const n = {
        id: "NTF-" + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 99),
        userId: payload.userId,
        complaintId: payload.complaintId || null,
        titleEn: payload.titleEn,
        titleTe: payload.titleTe || payload.titleEn,
        messageEn: payload.messageEn,
        messageTe: payload.messageTe || payload.messageEn,
        read: false,
        createdAt: new Date().toISOString()
      };
      memoryDb.notifications.unshift(n);
      persist();
      return n;
    },
    markAllNotificationsRead(userId) {
      (memoryDb.notifications || []).forEach((n) => { if (n.userId === userId) n.read = true; });
      persist();
    },

    getBudget: () => [...(memoryDb.budgetDepartments || [])],
    getWorks: () => [...(memoryDb.workExpenditures || [])],
    getSchemes: () => [...(window.OGOR.GOVT_SCHEMES || memoryDb.schemes || [])],
    getAbuseLogs: () => [...(memoryDb.abuseLogs || [])],
    getAuditLogs: () => [...(memoryDb.auditLogs || [])]
  };
})();
