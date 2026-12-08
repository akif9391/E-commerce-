# Vanya Atelier — Full-Stack Multi-Page Ladies Fashion E-Commerce + PWA

Zero-dependency Node.js 18+ full-stack application with separate public storefront pages, a completely isolated RBAC-protected Admin/Shopkeeper portal, AES-256-GCM encrypted Merchant UPI & QR Payment Vault, Dual Website Cookie + PWA JWT + OpenID Connect (OPID PKCE) authentication, and real-time MediaPipe Pose-tracked AR Camera Dress Filter.

## Quick Start (Zero `npm install` Required)
```bash
node server.js
```
Open:
- **Public Storefront:** `http://localhost:3000/`
- **Private Admin & Shopkeeper Portal:** `http://localhost:3000/admin/login.html`
  - Seeded admin email: `admin@vanya.in`
  - Password: set `VANYA_ADMIN_PASSWORD` in `.env` before first boot. If unset, a local-development default (`Admin@Vanya2026`) is used - change it before deploying anywhere real. The login form is never prefilled.

## Connect Your Real UPI ID & QR Code
1. Sign in at `http://localhost:3000/admin/login.html`.
2. Open **UPI & Payment Vault** (`/admin/upi-gateway.html`).
3. Enter your real NPCI UPI ID (e.g. `yourname@okaxis`), registered Payee Name, and optionally upload your bank QR or Razorpay API keys.
4. Click **Verify, Encrypt (AES-256-GCM) & Connect UPI** — credentials are stored encrypted at rest in `data/merchant_upi.enc.json`.
5. Every customer checkout now generates a real scannable NPCI `upi://pay?...` QR code and mobile intent link directly to your bank account, with 12-digit UTR verification in `/admin/orders.html`.

## Architecture & Separate Pages
- **Public Storefront (`public/`):** `index.html`, `collections.html`, `ethnic.html`, `sarees.html`, `western.html`, `product.html`, `tryon.html` (MediaPipe Pose Landmarker AR filter), `checkout.html`, `signin.html`, `signup.html`, `account.html`, `manifest.json`, `sw.js`
- **Private Admin Portal (`admin-portal/`, served only at `/admin/*`):** `login.html`, `dashboard.html`, `upi-gateway.html`, `upload.html`, `orders.html`
- **Backend (`server.js`, `backend/crypto.js`, `backend/db.js`):** AES-256-GCM vault, scrypt password hashing, `HttpOnly` signed session cookies for web, HS256 JWT Bearer auth for PWA, OIDC/OPID PKCE S256 (`/.well-known/openid-configuration`, `/api/auth/oidc/authorize`, `/api/auth/oidc/token`), and HMAC-SHA256 payment/Razorpay verification.

## Design System & References
The UI was redesigned on a measured design system: see `DESIGN.md` and the extracted
Site Peel references in `design-references/` (flipkart.com, amazon.in, snitch.co.in
via Site Peel; myntra.com and meesho.com measured directly because Site Peel's
reader could not load them - details in `design-references/SOURCES.md`).
