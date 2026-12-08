const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const KEY_FILE = path.join(__dirname, "..", "data", ".master_keys.json");

function loadOrCreateMasterKeys() {
  const dir = path.dirname(KEY_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (fs.existsSync(KEY_FILE)) {
    return JSON.parse(fs.readFileSync(KEY_FILE, "utf8"));
  }
  const keys = {
    encKeyHex: process.env.VANYA_ENC_KEY || crypto.randomBytes(32).toString("hex"),
    jwtSecret: process.env.VANYA_JWT_SECRET || crypto.randomBytes(48).toString("hex"),
    cookieSecret: process.env.VANYA_COOKIE_SECRET || crypto.randomBytes(32).toString("hex"),
    hmacSecret: process.env.VANYA_HMAC_SECRET || crypto.randomBytes(32).toString("hex"),
    createdAt: new Date().toISOString()
  };
  fs.writeFileSync(KEY_FILE, JSON.stringify(keys, null, 2), { mode: 0o600 });
  return keys;
}

const KEYS = loadOrCreateMasterKeys();
const ENC_KEY = Buffer.from(KEYS.encKeyHex, "hex");

// AES-256-GCM Encryption for Merchant UPI ID, QR Image & Gateway Secrets
function encryptObject(obj) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", ENC_KEY, iv);
  const plaintext = Buffer.from(JSON.stringify(obj), "utf8");
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    alg: "AES-256-GCM",
    iv: iv.toString("base64"),
    tag: authTag.toString("base64"),
    data: ciphertext.toString("base64"),
    encryptedAt: new Date().toISOString()
  };
}

function decryptObject(envelope) {
  if (!envelope || !envelope.iv || !envelope.tag || !envelope.data) return null;
  const iv = Buffer.from(envelope.iv, "base64");
  const tag = Buffer.from(envelope.tag, "base64");
  const data = Buffer.from(envelope.data, "base64");
  const decipher = crypto.createDecipheriv("aes-256-gcm", ENC_KEY, iv);
  decipher.setAuthTag(tag);
  const plain = Buffer.concat([decipher.update(data), decipher.final()]);
  return JSON.parse(plain.toString("utf8"));
}

// Scrypt Password Hashing
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(password, stored) {
  const parts = String(stored || "").split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hashHex] = parts;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(hashHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

// Base64URL helpers
function b64uEncode(input) {
  return Buffer.from(input).toString("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function b64uDecode(str) {
  let s = str.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return Buffer.from(s, "base64").toString("utf8");
}

// RFC 7519 HS256 JWT (for PWA Bearer Auth & OIDC ID Tokens)
function signJwt(payload, expiresInSec = 60 * 60 * 24 * 7) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64uEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = b64uEncode(JSON.stringify({ ...payload, iat: now, exp: now + expiresInSec }));
  const sig = crypto
    .createHmac("sha256", KEYS.jwtSecret)
    .update(`${header}.${body}`)
    .digest("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
  return `${header}.${body}.${sig}`;
}

function verifyJwt(token) {
  try {
    const parts = String(token || "").split(".");
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expectedSig = crypto
      .createHmac("sha256", KEYS.jwtSecret)
      .update(`${header}.${body}`)
      .digest("base64")
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const payload = JSON.parse(b64uDecode(body));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch (e) {
    return null;
  }
}

// Signed Session Cookie (HttpOnly for Website)
function signSessionId(sid) {
  const mac = crypto.createHmac("sha256", KEYS.cookieSecret).update(sid).digest("hex").slice(0, 32);
  return `${sid}.${mac}`;
}

function verifySessionCookie(raw) {
  if (!raw || !raw.includes(".")) return null;
  const [sid, mac] = raw.split(".");
  const expected = crypto.createHmac("sha256", KEYS.cookieSecret).update(sid).digest("hex").slice(0, 32);
  const a = Buffer.from(mac || "");
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return sid;
}

// HMAC-SHA256 for Payment Intent & Razorpay/Cashfree Webhook Verification
function signPaymentHmac(message, secret = KEYS.hmacSecret) {
  return crypto.createHmac("sha256", secret).update(String(message)).digest("hex");
}

function verifyPaymentHmac(message, signature, secret = KEYS.hmacSecret) {
  const expected = signPaymentHmac(message, secret);
  const a = Buffer.from(String(signature || ""));
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// PKCE S256 check for OpenID Connect (OPID)
function verifyPkceS256(verifier, challenge) {
  const hash = crypto.createHash("sha256").update(String(verifier || "")).digest("base64")
    .replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  return hash === challenge;
}

// NPCI UPI VPA validation (real format check)
function isValidUpiId(vpa) {
  return /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(String(vpa || "").trim());
}

function maskUpiId(vpa) {
  const s = String(vpa || "");
  const [user, handle] = s.split("@");
  if (!user || !handle) return "";
  const visible = user.slice(0, Math.min(3, user.length));
  return `${visible}${"•".repeat(Math.max(2, user.length - visible.length))}@${handle}`;
}

module.exports = {
  encryptObject,
  decryptObject,
  hashPassword,
  verifyPassword,
  signJwt,
  verifyJwt,
  signSessionId,
  verifySessionCookie,
  signPaymentHmac,
  verifyPaymentHmac,
  verifyPkceS256,
  isValidUpiId,
  maskUpiId
};
