/* =====================================================================
 * Our Government Our Responsibility — Optional Live Backend Server
 * Powered by HackPulse Core (VIIT)
 *
 * Provides:
 *  1. POST /api/otp/send    -> Sends REAL SMS OTP directly to user's mobile via Twilio / Fast2SMS
 *  2. POST /api/otp/verify  -> Verifies the OTP entered by the user
 *  3. POST /api/ai/chat     -> Proxies open-ended questions to Gemini AI securely
 *
 * Usage:
 *   npm init -y && npm install express cors dotenv
 *   Configure .env (see .env.example) and run: node backend/server.js
 * ===================================================================== */
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

// In-memory short-lived OTP store (use Redis/MySQL in production)
const otpStore = new Map();

app.post("/api/otp/send", async (req, res) => {
  try {
    const phone = String(req.body.phone || "").trim();
    if (!/^\+?91\d{10}$/.test(phone)) {
      return res.status(400).json({ ok: false, error: "Invalid Indian mobile number (+91XXXXXXXXXX)." });
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    otpStore.set(phone, { code, expiresAt: Date.now() + 5 * 60 * 1000 });

    // Option A: Fast2SMS (India DLT/OTP)
    if (process.env.FAST2SMS_API_KEY) {
      const mobile = phone.replace(/^\+?91/, "");
      const r = await fetch("https://www.fast2sms.com/dev/bulkV2", {
        method: "POST",
        headers: {
          authorization: process.env.FAST2SMS_API_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          route: "otp",
          variables_values: code,
          numbers: mobile
        })
      });
      if (!r.ok) {
        return res.status(502).json({ ok: false, error: "Fast2SMS gateway rejected the request." });
      }
      return res.json({ ok: true, message: `OTP sent directly to ${phone} via SMS.` });
    }

    // Option B: Twilio SMS
    if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM_NUMBER) {
      const auth = Buffer.from(`${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64");
      const body = new URLSearchParams({
        To: phone,
        From: process.env.TWILIO_FROM_NUMBER,
        Body: `Your Our Government Our Responsibility verification OTP is ${code}. Valid for 5 minutes.`
      });
      const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${process.env.TWILIO_ACCOUNT_SID}/Messages.json`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body
      });
      if (!r.ok) {
        return res.status(502).json({ ok: false, error: "Twilio SMS delivery failed." });
      }
      return res.json({ ok: true, message: `OTP sent directly to ${phone} via Twilio SMS.` });
    }

    return res.status(500).json({
      ok: false,
      error: "No SMS provider credentials set in backend/.env (configure FAST2SMS_API_KEY or TWILIO_*)."
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

app.post("/api/otp/verify", (req, res) => {
  const phone = String(req.body.phone || "").trim();
  const otp = String(req.body.otp || "").trim();
  const record = otpStore.get(phone);
  if (!record || record.expiresAt < Date.now()) {
    otpStore.delete(phone);
    return res.status(400).json({ ok: false, error: "OTP expired or not found." });
  }
  if (record.code !== otp) {
    return res.status(400).json({ ok: false, error: "Incorrect OTP." });
  }
  otpStore.delete(phone);
  return res.json({ ok: true, verified: true, phone });
});

app.post("/api/ai/chat", async (req, res) => {
  try {
    const key = process.env.GEMINI_API_KEY;
    if (!key) return res.status(400).json({ ok: false, error: "GEMINI_API_KEY not set in backend/.env" });
    const { question, systemInstruction } = req.body;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(key)}`;
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction || "You are a helpful civic voice assistant." }] },
        contents: [{ role: "user", parts: [{ text: question }] }]
      })
    });
    const data = await r.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    return res.json({ ok: Boolean(reply), reply: reply.replace(/[*#_`]/g, "").trim() });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`OGOR Live SMS/AI Backend running on http://localhost:${PORT}`));
