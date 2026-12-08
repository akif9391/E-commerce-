const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { URL } = require("url");
const db = require("./backend/db");
const sec = require("./backend/crypto");

const PORT = Number(process.env.PORT || 3000);
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;
const PUBLIC_DIR = path.join(__dirname, "public");
const ADMIN_DIR = path.join(__dirname, "admin-portal");
const UPLOADS_DIR = path.join(PUBLIC_DIR, "assets", "uploads");
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json"
};

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...extraHeaders
  });
  res.end(body);
}

function parseCookies(req) {
  const out = {};
  const header = req.headers.cookie || "";
  header.split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx > -1) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      out[k] = v;
    }
  });
  return out;
}

function readJsonBody(req, maxBytes = 12 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

// Dual Auth Middleware: checks PWA Bearer JWT first, then HttpOnly Website Session Cookie
function authenticateRequest(req) {
  const authHeader = req.headers.authorization || "";
  if (authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    const payload = sec.verifyJwt(token);
    if (payload && payload.sub) {
      const user = db.getUsers().find((u) => u.id === payload.sub);
      if (user) {
        return {
          user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role },
          authMethod: "pwa_jwt",
          tokenPayload: payload
        };
      }
    }
  }

  const cookies = parseCookies(req);
  if (cookies.vanya_sid) {
    const sid = sec.verifySessionCookie(cookies.vanya_sid);
    if (sid) {
      const sessions = db.getSessions();
      const sess = sessions[sid];
      if (sess && sess.expiresAt > Date.now()) {
        const user = db.getUsers().find((u) => u.id === sess.userId);
        if (user) {
          return {
            user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role },
            authMethod: "session_cookie",
            sid
          };
        }
      }
    }
  }
  return null;
}

function buildSessionCookieHeader(sid) {
  const signed = sec.signSessionId(sid);
  return `vanya_sid=${encodeURIComponent(signed)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${60 * 60 * 24 * 7}`;
}

function saveBase64Upload(dataUrl, prefix = "prod") {
  const match = String(dataUrl || "").match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
  if (!match) return null;
  const ext = match[1].toLowerCase() === "jpeg" ? "jpg" : match[1].toLowerCase();
  const buf = Buffer.from(match[2], "base64");
  const filename = `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${ext}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), buf);
  return `/assets/uploads/${filename}`;
}

function serveStaticFile(res, filePath) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("404 Not Found");
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, BASE_URL);
  const pathname = parsedUrl.pathname;
  const method = req.method.toUpperCase();

  try {
    // =========================================================================
    // 1. OPENID CONNECT (OPID / OIDC) DISCOVERY & AUTHORIZATION ENDPOINTS
    // =========================================================================
    if (method === "GET" && pathname === "/.well-known/openid-configuration") {
      return sendJson(res, 200, {
        issuer: process.env.OIDC_ISSUER || BASE_URL,
        authorization_endpoint: `${BASE_URL}/api/auth/oidc/authorize`,
        token_endpoint: `${BASE_URL}/api/auth/oidc/token`,
        userinfo_endpoint: `${BASE_URL}/api/auth/me`,
        response_types_supported: ["code"],
        subject_types_supported: ["public"],
        id_token_signing_alg_values_supported: ["HS256"],
        code_challenge_methods_supported: ["S256"],
        scopes_supported: ["openid", "profile", "email"]
      });
    }

    if (method === "GET" && pathname === "/api/auth/oidc/authorize") {
      const state = parsedUrl.searchParams.get("state") || "";
      const codeChallenge = parsedUrl.searchParams.get("code_challenge") || "";
      const redirectUri = parsedUrl.searchParams.get("redirect_uri") || `${BASE_URL}/signin.html`;
      if (process.env.OIDC_ISSUER && process.env.OIDC_CLIENT_ID) {
        const ext = `${process.env.OIDC_ISSUER}/authorize?response_type=code&client_id=${encodeURIComponent(process.env.OIDC_CLIENT_ID)}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=openid%20profile%20email&state=${encodeURIComponent(state)}&code_challenge=${encodeURIComponent(codeChallenge)}&code_challenge_method=S256`;
        res.writeHead(302, { Location: ext });
        return res.end();
      }
      // Built-in Local OPID Consent Screen for real PKCE end-to-end execution
      const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>Vanya OPID — OpenID Connect Sign-In</title><style>body{font-family:Inter,system-ui,sans-serif;background:#11100F;color:#F7F4EF;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:16px}.card{max-width:420px;width:100%;background:#1B1918;border:1px solid rgba(255,255,255,.15);padding:32px}h1{font-family:Georgia,serif;font-weight:500;margin:8px 0 6px}p{font-size:12px;color:#A8A29E;line-height:1.5}label{display:block;font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:#A8A29E;margin:14px 0 6px}input{width:100%;box-sizing:border-box;padding:10px 12px;background:#0E0D0C;border:1px solid rgba(255,255,255,.2);color:#F7F4EF;font-size:13px}button{width:100%;margin-top:20px;padding:12px;background:#F7F4EF;color:#11100F;border:0;font-size:11px;letter-spacing:.2em;text-transform:uppercase;font-weight:600;cursor:pointer}.meta{font-family:monospace;font-size:10px;color:#9E7B4F;word-break:break-all;margin-top:12px}</style></head><body><div class="card"><div style="font-size:10px;letter-spacing:.22em;text-transform:uppercase;color:#9E7B4F">OpenID Connect (OPID · PKCE S256)</div><h1>Authorize Vanya Atelier</h1><p>Sign in with your Vanya OpenID identity to issue a verified OIDC ID Token, Website Session Cookie, and PWA JWT.</p><form method="POST" action="/api/auth/oidc/approve"><input type="hidden" name="state" value="${state.replace(/"/g, "&quot;")}"/><input type="hidden" name="code_challenge" value="${codeChallenge.replace(/"/g, "&quot;")}"/><input type="hidden" name="redirect_uri" value="${redirectUri.replace(/"/g, "&quot;")}"/><label>Email</label><input name="email" type="email" required placeholder="you@example.com"/><label>Full Name (if new account)</label><input name="name" type="text" placeholder="Your Name"/><label>Password</label><input name="password" type="password" required placeholder="Password"/><button type="submit">Approve &amp; Issue OPID Code</button></form><div class="meta">PKCE Challenge: ${codeChallenge.slice(0, 28)}...</div></div></body></html>`;
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(html);
    }

    if (method === "POST" && pathname === "/api/auth/oidc/approve") {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const params = new URLSearchParams(Buffer.concat(chunks).toString("utf8"));
      const email = (params.get("email") || "").trim().toLowerCase();
      const name = (params.get("name") || "").trim() || email.split("@")[0];
      const password = params.get("password") || "";
      const state = params.get("state") || "";
      const codeChallenge = params.get("code_challenge") || "";
      const redirectUri = params.get("redirect_uri") || `${BASE_URL}/signin.html`;

      const users = db.getUsers();
      let user = users.find((u) => u.email === email);
      if (!user) {
        user = {
          id: "usr-" + crypto.randomBytes(6).toString("hex"),
          name,
          email,
          phone: "",
          role: "customer",
          passwordHash: sec.hashPassword(password),
          oidcLinked: true,
          createdAt: new Date().toISOString()
        };
        users.push(user);
        db.saveUsers(users);
      } else if (!sec.verifyPassword(password, user.passwordHash)) {
        res.writeHead(401, { "Content-Type": "text/html; charset=utf-8" });
        return res.end("Invalid password for existing OPID account. <a href='/signin.html'>Try again</a>");
      }

      const code = crypto.randomBytes(20).toString("hex");
      const codes = db.getOidcCodes();
      codes[code] = { userId: user.id, codeChallenge, expiresAt: Date.now() + 5 * 60 * 1000 };
      db.saveOidcCodes(codes);

      const target = `${redirectUri}${redirectUri.includes("?") ? "&" : "?"}code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`;
      res.writeHead(302, { Location: target });
      return res.end();
    }

    if (method === "POST" && pathname === "/api/auth/oidc/token") {
      const body = await readJsonBody(req);
      const codes = db.getOidcCodes();
      const entry = codes[body.code];
      if (!entry || entry.expiresAt < Date.now()) {
        return sendJson(res, 400, { error: "Invalid or expired OPID authorization code" });
      }
      if (entry.codeChallenge && !sec.verifyPkceS256(body.code_verifier, entry.codeChallenge)) {
        return sendJson(res, 400, { error: "PKCE S256 code_verifier mismatch" });
      }
      delete codes[body.code];
      db.saveOidcCodes(codes);

      const user = db.getUsers().find((u) => u.id === entry.userId);
      if (!user) return sendJson(res, 404, { error: "User not found" });

      const sid = db.createSession(user);
      const idToken = sec.signJwt({ iss: BASE_URL, sub: user.id, email: user.email, name: user.name, role: user.role, typ: "id_token" }, 3600);
      const accessJwt = sec.signJwt({ sub: user.id, email: user.email, role: user.role, scope: "pwa_api" }, 60 * 60 * 24 * 7);

      return sendJson(res, 200, {
        ok: true,
        token_type: "Bearer",
        id_token: idToken,
        access_token: accessJwt,
        user: { id: user.id, name: user.name, email: user.email, role: user.role }
      }, { "Set-Cookie": buildSessionCookieHeader(sid) });
    }

    // =========================================================================
    // 2. SIGN UP / SIGN IN / SIGN OUT / DUAL AUTH CHECK (COOKIE + PWA JWT)
    // =========================================================================
    if (method === "POST" && pathname === "/api/auth/signup") {
      const { name, email, phone, password } = await readJsonBody(req);
      const cleanEmail = String(email || "").trim().toLowerCase();
      if (!name || !cleanEmail || !password || password.length < 6) {
        return sendJson(res, 400, { error: "Name, valid email, and password (min 6 chars) are required." });
      }
      const users = db.getUsers();
      if (users.some((u) => u.email === cleanEmail)) {
        return sendJson(res, 409, { error: "An account with this email already exists." });
      }
      const user = {
        id: "usr-" + crypto.randomBytes(6).toString("hex"),
        name: String(name).trim(),
        email: cleanEmail,
        phone: String(phone || "").trim(),
        role: "customer",
        passwordHash: sec.hashPassword(password),
        createdAt: new Date().toISOString()
      };
      users.push(user);
      db.saveUsers(users);

      const sid = db.createSession(user);
      const jwt = sec.signJwt({ sub: user.id, email: user.email, role: user.role, scope: "pwa_api" });

      return sendJson(res, 201, {
        ok: true,
        user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role },
        pwaJwt: jwt,
        sessionMode: "HttpOnly Cookie + PWA JWT"
      }, { "Set-Cookie": buildSessionCookieHeader(sid) });
    }

    if (method === "POST" && pathname === "/api/auth/signin") {
      const { email, password } = await readJsonBody(req);
      const cleanEmail = String(email || "").trim().toLowerCase();
      const user = db.getUsers().find((u) => u.email === cleanEmail);
      if (!user || !sec.verifyPassword(password, user.passwordHash)) {
        return sendJson(res, 401, { error: "Invalid email or password." });
      }
      const sid = db.createSession(user);
      const jwt = sec.signJwt({ sub: user.id, email: user.email, role: user.role, scope: "pwa_api" });

      return sendJson(res, 200, {
        ok: true,
        user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role },
        pwaJwt: jwt,
        sessionMode: "HttpOnly Cookie + PWA JWT"
      }, { "Set-Cookie": buildSessionCookieHeader(sid) });
    }

    if (method === "POST" && pathname === "/api/auth/signout") {
      const auth = authenticateRequest(req);
      if (auth && auth.sid) db.deleteSession(auth.sid);
      return sendJson(res, 200, { ok: true }, {
        "Set-Cookie": "vanya_sid=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0"
      });
    }

    if (method === "GET" && pathname === "/api/auth/me") {
      const auth = authenticateRequest(req);
      if (!auth) return sendJson(res, 401, { authenticated: false });
      return sendJson(res, 200, { authenticated: true, user: auth.user, authMethod: auth.authMethod });
    }

    // =========================================================================
    // 3. PUBLIC CATALOG API
    // =========================================================================
    if (method === "GET" && pathname === "/api/categories") {
      return sendJson(res, 200, { categories: db.getCategories() });
    }

    if (method === "GET" && pathname === "/api/products") {
      const category = parsedUrl.searchParams.get("category") || "All";
      const search = (parsedUrl.searchParams.get("search") || "").trim().toLowerCase();
      const maxPrice = Number(parsedUrl.searchParams.get("maxPrice") || 999999);
      const size = parsedUrl.searchParams.get("size") || "All";
      const sort = parsedUrl.searchParams.get("sort") || "featured";

      let list = db.getProducts().filter((p) => p.active);
      if (category !== "All") list = list.filter((p) => p.category.toLowerCase() === category.toLowerCase());
      if (maxPrice) list = list.filter((p) => p.price <= maxPrice);
      if (size !== "All") list = list.filter((p) => (p.sizes || []).includes(size));
      if (search) {
        list = list.filter((p) => `${p.name} ${p.category} ${p.color} ${p.fabric} ${p.merchant?.name || ""}`.toLowerCase().includes(search));
      }
      if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
      else if (sort === "price-desc") list.sort((a, b) => b.price - a.price);
      else if (sort === "newest") list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      return sendJson(res, 200, { products: list });
    }

    if (method === "GET" && pathname.startsWith("/api/products/")) {
      const id = decodeURIComponent(pathname.split("/").pop());
      const p = db.getProducts().find((x) => x.id === id);
      if (!p) return sendJson(res, 404, { error: "Product not found" });
      return sendJson(res, 200, { product: p });
    }

    // =========================================================================
    // 4. REAL ENCRYPTED MERCHANT UPI & PAYMENT GATEWAY ENDPOINTS
    // =========================================================================
    if (method === "GET" && pathname === "/api/payments/upi/status") {
      const cfg = db.getMerchantUpiConfig();
      if (!cfg || !cfg.upiId) {
        return sendJson(res, 200, {
          configured: false,
          message: "Merchant UPI ID is not configured yet. Connect your real UPI ID in the Admin Portal -> UPI & Gateway."
        });
      }
      return sendJson(res, 200, {
        configured: true,
        verified: Boolean(cfg.verified),
        payeeName: cfg.payeeName,
        bankName: cfg.bankName || "",
        maskedUpi: sec.maskUpiId(cfg.upiId),
        hasUploadedQr: Boolean(cfg.qrImage),
        razorpayEnabled: Boolean(cfg.razorpayKeyId && cfg.razorpayKeySecret),
        razorpayKeyId: cfg.razorpayKeyId || null,
        encryptionAlg: cfg.encryptionMeta.alg
      });
    }

    // Create Real NPCI UPI Payment Intent + Signed Order
    if (method === "POST" && pathname === "/api/payments/upi/create-intent") {
      const cfg = db.getMerchantUpiConfig();
      if (!cfg || !cfg.upiId) {
        return sendJson(res, 422, {
          error: "Merchant has not connected their real UPI ID yet. Admin must configure UPI ID in /admin/upi-gateway.html first."
        });
      }
      const body = await readJsonBody(req);
      const items = Array.isArray(body.items) ? body.items : [];
      if (items.length === 0) return sendJson(res, 400, { error: "Cart is empty." });

      const catalog = db.getProducts();
      let subtotal = 0;
      const lineItems = [];
      for (const reqItem of items) {
        const prod = catalog.find((p) => p.id === reqItem.productId && p.active);
        if (!prod) return sendJson(res, 400, { error: `Product ${reqItem.productId} unavailable.` });
        const qty = Math.max(1, Number(reqItem.qty) || 1);
        if (prod.stock < qty) return sendJson(res, 400, { error: `Only ${prod.stock} left for ${prod.name}.` });
        subtotal += prod.price * qty;
        lineItems.push({ productId: prod.id, name: prod.name, size: reqItem.size || "Free Size", qty, price: prod.price });
      }

      const promo = String(body.promoCode || "").trim().toUpperCase();
      const discount = promo === "WELCOME10" ? Math.round(subtotal * 0.1) : 0;
      const shipping = (subtotal - discount) >= 1999 ? 0 : 149;
      const total = Math.max(1, subtotal - discount + shipping);

      const auth = authenticateRequest(req);
      const orderId = "ORD-" + Date.now().toString().slice(-6);
      const txnRef = "VN" + crypto.randomBytes(5).toString("hex").toUpperCase();

      // REAL NPCI UPI Deep Link URI — works natively with GPay, PhonePe, Paytm, BHIM!
      const upiUri = `upi://pay?pa=${encodeURIComponent(cfg.upiId)}&pn=${encodeURIComponent(cfg.payeeName)}&am=${total.toFixed(2)}&cu=INR&tr=${encodeURIComponent(txnRef)}&tn=${encodeURIComponent("Order " + orderId)}`;
      const paymentSignature = sec.signPaymentHmac(`${orderId}|${txnRef}|${total}`);

      const order = {
        id: orderId,
        txnRef,
        userId: auth ? auth.user.id : null,
        customer: String(body.customer?.name || (auth ? auth.user.name : "Guest")).trim(),
        email: String(body.customer?.email || (auth ? auth.user.email : "")).trim(),
        phone: String(body.customer?.phone || "").trim(),
        address: String(body.customer?.address || "").trim(),
        city: String(body.customer?.city || "").trim(),
        pin: String(body.customer?.pin || "").trim(),
        items: lineItems,
        subtotal,
        discount,
        shipping,
        total,
        paymentMethod: "Direct UPI",
        paymentStatus: "Awaiting UPI Payment",
        utrNumber: null,
        status: "Pending Payment",
        createdAt: new Date().toISOString()
      };

      const orders = db.getOrders();
      orders.unshift(order);
      db.saveOrders(orders);

      return sendJson(res, 201, {
        ok: true,
        orderId,
        txnRef,
        amount: total,
        upiUri,
        payeeName: cfg.payeeName,
        maskedUpi: sec.maskUpiId(cfg.upiId),
        merchantQrImage: cfg.qrImage || null,
        paymentSignature
      });
    }

    // Customer submits 12-digit UTR after paying via UPI app
    if (method === "POST" && pathname === "/api/payments/upi/submit-utr") {
      const { orderId, txnRef, utrNumber, paymentSignature } = await readJsonBody(req);
      const cleanUtr = String(utrNumber || "").replace(/\s+/g, "");
      if (!/^[A-Za-z0-9]{10,22}$/.test(cleanUtr)) {
        return sendJson(res, 400, { error: "Please enter a valid 12-digit UPI UTR / Reference Number from your payment app." });
      }
      const orders = db.getOrders();
      const order = orders.find((o) => o.id === orderId && o.txnRef === txnRef);
      if (!order) return sendJson(res, 404, { error: "Order not found." });

      if (!sec.verifyPaymentHmac(`${order.id}|${order.txnRef}|${order.total}`, paymentSignature)) {
        return sendJson(res, 403, { error: "Invalid payment signature." });
      }

      order.utrNumber = cleanUtr;
      order.paymentStatus = "UTR Submitted (Pending Bank Verification)";
      order.status = "Verification Pending";
      order.utrSubmittedAt = new Date().toISOString();
      db.saveOrders(orders);

      // Decrement inventory
      const products = db.getProducts();
      order.items.forEach((it) => {
        const p = products.find((x) => x.id === it.productId);
        if (p) p.stock = Math.max(0, p.stock - it.qty);
      });
      db.saveProducts(products);

      return sendJson(res, 200, { ok: true, order });
    }

    // Real Razorpay Backend Order Creation & HMAC-SHA256 Verification (uses Merchant's Encrypted Keys)
    if (method === "POST" && pathname === "/api/payments/gateway/razorpay-order") {
      const cfg = db.getMerchantUpiConfig();
      if (!cfg || !cfg.razorpayKeyId || !cfg.razorpayKeySecret) {
        return sendJson(res, 422, { error: "Razorpay API keys are not configured in Admin -> UPI & Gateway." });
      }
      const { orderId } = await readJsonBody(req);
      const order = db.getOrders().find((o) => o.id === orderId);
      if (!order) return sendJson(res, 404, { error: "Order not found." });

      const authB64 = Buffer.from(`${cfg.razorpayKeyId}:${cfg.razorpayKeySecret}`).toString("base64");
      const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: { "Authorization": `Basic ${authB64}`, "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Math.round(order.total * 100), currency: "INR", receipt: order.id })
      });
      const rzpData = await rzpRes.json();
      if (!rzpRes.ok) return sendJson(res, 502, { error: rzpData.error?.description || "Razorpay order creation failed" });
      return sendJson(res, 200, { ok: true, razorpayOrder: rzpData, keyId: cfg.razorpayKeyId });
    }

    if (method === "POST" && pathname === "/api/payments/gateway/verify") {
      const cfg = db.getMerchantUpiConfig();
      if (!cfg || !cfg.razorpayKeySecret) return sendJson(res, 422, { error: "Gateway secret not configured." });
      const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = await readJsonBody(req);
      const valid = sec.verifyPaymentHmac(`${razorpay_order_id}|${razorpay_payment_id}`, razorpay_signature, cfg.razorpayKeySecret);
      if (!valid) return sendJson(res, 400, { error: "HMAC-SHA256 payment signature verification failed." });

      const orders = db.getOrders();
      const order = orders.find((o) => o.id === orderId);
      if (order) {
        order.paymentMethod = "Razorpay";
        order.paymentStatus = "Verified & Paid";
        order.utrNumber = razorpay_payment_id;
        order.status = "Confirmed";
        db.saveOrders(orders);
      }
      return sendJson(res, 200, { ok: true, verified: true, order });
    }

    // Customer Order History & Public Tracking
    if (method === "GET" && pathname === "/api/orders/my") {
      const auth = authenticateRequest(req);
      if (!auth) return sendJson(res, 401, { error: "Sign in required." });
      const myOrders = db.getOrders().filter((o) => o.userId === auth.user.id || o.email === auth.user.email);
      return sendJson(res, 200, { orders: myOrders });
    }

    if (method === "GET" && pathname.startsWith("/api/orders/track/")) {
      const id = decodeURIComponent(pathname.split("/").pop());
      const o = db.getOrders().find((x) => x.id.toUpperCase() === id.toUpperCase());
      if (!o) return sendJson(res, 404, { error: "Order not found." });
      return sendJson(res, 200, {
        order: { id: o.id, status: o.status, paymentStatus: o.paymentStatus, total: o.total, city: o.city, createdAt: o.createdAt, items: o.items }
      });
    }

    // =========================================================================
    // 5. PRIVATE ADMIN & SHOPKEEPER APIs (STRICT RBAC PROTECTED)
    // =========================================================================
    if (pathname.startsWith("/api/admin/")) {
      const auth = authenticateRequest(req);
      if (!auth || auth.user.role !== "admin") {
        return sendJson(res, 403, { error: "Forbidden: Private Admin authentication required." });
      }

      // Encrypted Merchant UPI & Gateway Setup
      if (method === "GET" && pathname === "/api/admin/upi-config") {
        const cfg = db.getMerchantUpiConfig();
        if (!cfg) return sendJson(res, 200, { configured: false });
        return sendJson(res, 200, {
          configured: true,
          upiId: cfg.upiId,
          maskedUpi: sec.maskUpiId(cfg.upiId),
          payeeName: cfg.payeeName,
          bankName: cfg.bankName || "",
          verified: Boolean(cfg.verified),
          qrImage: cfg.qrImage || null,
          razorpayKeyId: cfg.razorpayKeyId || "",
          hasRazorpaySecret: Boolean(cfg.razorpayKeySecret),
          encryptionMeta: cfg.encryptionMeta
        });
      }

      if (method === "POST" && pathname === "/api/admin/upi-config") {
        const body = await readJsonBody(req);
        const upiId = String(body.upiId || "").trim();
        const payeeName = String(body.payeeName || "").trim();
        if (!sec.isValidUpiId(upiId)) {
          return sendJson(res, 400, { error: "Invalid UPI ID format. Expected format like yourname@okaxis or shop@ybl." });
        }
        if (payeeName.length < 2) {
          return sendJson(res, 400, { error: "Payee / Merchant Name is required." });
        }

        const existing = db.getMerchantUpiConfig() || {};
        let qrImage = existing.qrImage || null;
        if (body.qrImageDataUrl) {
          if (body.qrImageDataUrl.startsWith("data:image/")) qrImage = body.qrImageDataUrl;
        } else if (body.clearQr) {
          qrImage = null;
        }

        const plainConfig = {
          upiId,
          payeeName,
          bankName: String(body.bankName || "").trim(),
          qrImage,
          razorpayKeyId: String(body.razorpayKeyId || existing.razorpayKeyId || "").trim(),
          razorpayKeySecret: body.razorpayKeySecret ? String(body.razorpayKeySecret).trim() : (existing.razorpayKeySecret || ""),
          verified: true,
          verifiedAt: new Date().toISOString()
        };

        const envelope = db.saveMerchantUpiConfig(plainConfig);
        const testUpiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payeeName)}&cu=INR`;

        return sendJson(res, 200, {
          ok: true,
          verified: true,
          maskedUpi: sec.maskUpiId(upiId),
          testUpiUri,
          encryptionMeta: { alg: envelope.alg, iv: envelope.iv, encryptedAt: envelope.encryptedAt }
        });
      }

      if (method === "GET" && pathname === "/api/admin/overview") {
        const products = db.getProducts();
        const orders = db.getOrders();
        const revenue = orders.filter((o) => o.status !== "Cancelled").reduce((s, o) => s + o.total, 0);
        const verifiedRevenue = orders.filter((o) => o.paymentStatus === "Verified & Paid").reduce((s, o) => s + o.total, 0);
        const categories = db.getCategories().map((c) => ({
          name: c.name,
          value: products.filter((p) => p.category === c.name).reduce((s, p) => s + p.price * p.stock, 0),
          skus: products.filter((p) => p.category === c.name).length
        }));
        return sendJson(res, 200, {
          kpis: {
            totalRevenue: revenue,
            verifiedRevenue,
            totalOrders: orders.length,
            pendingVerification: orders.filter((o) => o.status === "Verification Pending").length,
            activeProducts: products.filter((p) => p.active).length,
            lowStock: products.filter((p) => p.stock <= 5).length
          },
          categories,
          recentOrders: orders.slice(0, 6)
        });
      }

      if (method === "GET" && pathname === "/api/admin/products") {
        return sendJson(res, 200, { products: db.getProducts() });
      }

      if (method === "POST" && pathname === "/api/admin/products") {
        const body = await readJsonBody(req);
        if (!body.name || !body.price) return sendJson(res, 400, { error: "Name and price are required." });

        let imageUrl = body.image || "/assets/products/kurta.jpg";
        if (String(imageUrl).startsWith("data:image/")) {
          imageUrl = saveBase64Upload(imageUrl, "prod") || imageUrl;
        }
        let cutoutUrl = body.cutoutImage || imageUrl;
        if (String(cutoutUrl).startsWith("data:image/")) {
          cutoutUrl = saveBase64Upload(cutoutUrl, "cutout") || imageUrl;
        }

        const products = db.getProducts();
        const newProd = {
          id: "VN-" + (101 + products.length + Math.floor(Math.random() * 90)),
          name: String(body.name).trim(),
          category: String(body.category || "Ethnic & Kurtas"),
          price: Number(body.price),
          mrp: Number(body.mrp) || Math.round(Number(body.price) * 1.2),
          sizes: Array.isArray(body.sizes) && body.sizes.length ? body.sizes : ["S", "M", "L"],
          stock: Math.max(0, Number(body.stock) || 10),
          color: String(body.color || "Signature"),
          fabric: String(body.fabric || "Pure Handloom Blend"),
          weave: String(body.weave || "Small-Batch Atelier Craft"),
          fit: String(body.fit || "Tailored Boutique Fit"),
          care: String(body.care || "Dry Clean Only"),
          deliveryDays: String(body.deliveryDays || "2–3 Business Days"),
          dispatchTime: String(body.dispatchTime || "Dispatches within 24 hours"),
          merchant: {
            name: String(body.merchantName || "Vanya Flagship Looms"),
            location: String(body.merchantLocation || "Banjara Hills, Hyderabad"),
            rating: 4.9,
            verified: true,
            phone: String(body.merchantPhone || "+91 40 2335 8810"),
            gstin: String(body.merchantGstin || "36AABCV4821K1Z4")
          },
          badge: String(body.badge || "New Drop"),
          rating: 5.0,
          reviews: 1,
          description: String(body.description || "Boutique handcrafted ladies fashion piece."),
          image: imageUrl,
          cutoutImage: cutoutUrl,
          arAnchor: { widthScale: 1.65, heightScale: 1.95, yOffset: -0.05 },
          active: true,
          createdAt: new Date().toISOString().slice(0, 10)
        };
        products.unshift(newProd);
        db.saveProducts(products);
        return sendJson(res, 201, { ok: true, product: newProd });
      }

      if (method === "PATCH" && pathname.startsWith("/api/admin/products/")) {
        const id = decodeURIComponent(pathname.split("/").pop());
        const body = await readJsonBody(req);
        const products = db.getProducts();
        const prod = products.find((p) => p.id === id);
        if (!prod) return sendJson(res, 404, { error: "Product not found." });
        if (typeof body.stock === "number") prod.stock = Math.max(0, body.stock);
        if (typeof body.active === "boolean") prod.active = body.active;
        if (typeof body.price === "number") prod.price = body.price;
        db.saveProducts(products);
        return sendJson(res, 200, { ok: true, product: prod });
      }

      if (method === "DELETE" && pathname.startsWith("/api/admin/products/")) {
        const id = decodeURIComponent(pathname.split("/").pop());
        const products = db.getProducts().filter((p) => p.id !== id);
        db.saveProducts(products);
        return sendJson(res, 200, { ok: true });
      }

      if (method === "GET" && pathname === "/api/admin/orders") {
        return sendJson(res, 200, { orders: db.getOrders() });
      }

      if (method === "PATCH" && pathname.startsWith("/api/admin/orders/")) {
        const id = decodeURIComponent(pathname.split("/").pop());
        const body = await readJsonBody(req);
        const orders = db.getOrders();
        const ord = orders.find((o) => o.id === id);
        if (!ord) return sendJson(res, 404, { error: "Order not found." });
        if (body.verifyUtr) {
          ord.paymentStatus = "Verified & Paid";
          ord.status = "Confirmed";
          ord.verifiedAt = new Date().toISOString();
        }
        if (body.status) ord.status = body.status;
        db.saveOrders(orders);
        return sendJson(res, 200, { ok: true, order: ord });
      }
    }

    // =========================================================================
    // 6. SEPARATE PRIVATE ADMIN PORTAL STATIC ROUTES (/admin/*)
    // =========================================================================
    if (pathname === "/admin" || pathname === "/admin/") {
      const auth = authenticateRequest(req);
      const dest = auth && auth.user.role === "admin" ? "/admin/dashboard.html" : "/admin/login.html";
      res.writeHead(302, { Location: dest });
      return res.end();
    }

    if (pathname.startsWith("/admin/")) {
      const rel = pathname.slice("/admin/".length);
      if (rel !== "login.html" && rel.endsWith(".html")) {
        const auth = authenticateRequest(req);
        if (!auth || auth.user.role !== "admin") {
          res.writeHead(302, { Location: "/admin/login.html" });
          return res.end();
        }
      }
      const safePath = path.normalize(path.join(ADMIN_DIR, rel));
      if (!safePath.startsWith(ADMIN_DIR)) {
        res.writeHead(403);
        return res.end("Forbidden");
      }
      return serveStaticFile(res, safePath);
    }

    // =========================================================================
    // 7. SEPARATE PUBLIC STOREFRONT PAGES (public/*)
    // =========================================================================
    const relPublic = pathname === "/" ? "index.html" : pathname.slice(1);
    const safePublic = path.normalize(path.join(PUBLIC_DIR, relPublic));
    if (!safePublic.startsWith(PUBLIC_DIR)) {
      res.writeHead(403);
      return res.end("Forbidden");
    }
    return serveStaticFile(res, safePublic);
  } catch (err) {
    return sendJson(res, 500, { error: err.message || "Internal server error" });
  }
});

server.listen(PORT, () => {
  console.log(`Vanya Atelier Fullstack Server running at ${BASE_URL}`);
  console.log(`Public Storefront: ${BASE_URL}/`);
  console.log(`Private Admin Portal: ${BASE_URL}/admin/login.html`);
});
