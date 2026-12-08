// Shared Storefront Client Library — Real API calls, Dual Auth (Cookie + PWA JWT), Cart, Header/Footer
(function () {
  const CART_KEY = "vanya_cart_v2";
  const JWT_KEY = "vanya_pwa_jwt_v2";

  function isPwaStandalone() {
    return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  }

  function getPwaJwt() {
    try { return localStorage.getItem(JWT_KEY) || ""; } catch (e) { return ""; }
  }
  function setPwaJwt(token) {
    try {
      if (token) localStorage.setItem(JWT_KEY, token);
      else localStorage.removeItem(JWT_KEY);
    } catch (e) {}
  }

  async function apiFetch(url, options = {}) {
    const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
    const jwt = getPwaJwt();
    // In PWA standalone mode (or when Bearer JWT is stored), send Authorization header alongside HttpOnly cookies
    if (jwt) headers["Authorization"] = "Bearer " + jwt;
    const res = await fetch(url, { ...options, headers, credentials: "same-origin" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    return data;
  }

  function getCart() {
    try { return JSON.parse(localStorage.getItem(CART_KEY) || "[]"); } catch (e) { return []; }
  }
  function saveCart(items) {
    try { localStorage.setItem(CART_KEY, JSON.stringify(items)); } catch (e) {}
    updateCartBadge();
  }

  function addToCart(product, size) {
    const cart = getCart();
    const sz = size || (product.sizes && product.sizes[0]) || "Free Size";
    const existing = cart.find((i) => i.productId === product.id && i.size === sz);
    if (existing) existing.qty += 1;
    else cart.push({ productId: product.id, name: product.name, price: product.price, image: product.image, size: sz, qty: 1 });
    saveCart(cart);
    showToast(`Added ${product.name} (${sz}) to bag`);
  }

  function updateCartBadge() {
    const count = getCart().reduce((s, i) => s + i.qty, 0);
    document.querySelectorAll("[data-cart-count]").forEach((el) => {
      el.textContent = count;
      el.classList.toggle("hidden", count === 0);
    });
  }

  function formatINR(n) {
    return "₹" + (Number(n) || 0).toLocaleString("en-IN");
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function showToast(msg, type = "info") {
    let stack = document.getElementById("vanya-toast-stack");
    if (!stack) {
      stack = document.createElement("div");
      stack.id = "vanya-toast-stack";
      stack.className = "vn-toast-stack";
      document.body.appendChild(stack);
    }
    const div = document.createElement("div");
    div.className = "vn-toast" + (type === "error" ? " vn-toast--error" : "");
    div.textContent = msg;
    stack.appendChild(div);
    setTimeout(() => div.remove(), 3400);
  }

  function renderRating(p) {
    const r = Number(p.rating);
    if (!r) return "";
    return `<span class="vn-rating">★ ${r.toFixed(1)}</span>`;
  }

  function renderProductCard(p) {
    const disc = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
    return `
      <article class="vn-card">
        <div class="vn-card-media">
          <a href="/product.html?id=${encodeURIComponent(p.id)}" >
            <img src="${p.image}" alt="${escapeHtml(p.name)}" loading="lazy" />
          </a>
          ${p.badge ? `<span class="vn-card-badge">${escapeHtml(p.badge)}</span>` : ""}
          <a href="/tryon.html?id=${encodeURIComponent(p.id)}" title="Open Camera Try-On" class="vn-card-tryon">
            <i data-lucide="camera" class="w-4 h-4"></i>
          </a>
        </div>
        <div class="vn-card-body">
          <div class="vn-card-brand">${escapeHtml(p.brand || "Vanya Atelier")}</div>
          <a href="/product.html?id=${encodeURIComponent(p.id)}" class="vn-card-name">${escapeHtml(p.name)}</a>
          <div class="vn-card-meta">
            ${renderRating(p)}
            <span class="vn-card-delivery">${escapeHtml(p.deliveryDays || "2-3 days")}</span>
          </div>
          <div class="vn-price-row">
            <span class="vn-price">${formatINR(p.price)}</span>
            ${p.mrp > p.price ? `<span class="vn-mrp">${formatINR(p.mrp)}</span>` : ""}
            ${disc > 0 ? `<span class="vn-off">(${disc}% OFF)</span>` : ""}
          </div>
        </div>
      </article>
    `;
  }

  const NAV_LINKS = [
    ["home", "Home", "/index.html"],
    ["collections", "Collections", "/collections.html"],
    ["ethnic", "Ethnic", "/ethnic.html"],
    ["sarees", "Sarees", "/sarees.html"],
    ["western", "Western", "/western.html"],
    ["tryon", "AR Try-On", "/tryon.html?id=VN-101"]
  ];

  async function mountHeaderAndFooter(activePage) {
    let user = null;
    try {
      const me = await apiFetch("/api/auth/me");
      if (me.authenticated) user = me.user;
    } catch (e) {}

    const searchQ = new URLSearchParams(location.search).get("search") || "";

    const headerEl = document.getElementById("site-header");
    if (headerEl) {
      headerEl.innerHTML = `
        <div class="vn-topstrip">Free express delivery above ₹1,999 · Direct UPI checkout · Code WELCOME10</div>
        <header class="vn-header">
          <div class="vn-container vn-header-bar">
            <a href="/index.html" class="vn-logo">
              <span class="vn-logo-name">VANYA</span>
              <span class="vn-logo-sub">Atelier</span>
            </a>
            <form class="vn-search" action="/collections.html" method="get" role="search">
              <input type="search" name="search" value="${escapeHtml(searchQ)}" placeholder="Search kurtas, sarees, fabrics..." aria-label="Search products" />
              <button type="submit" aria-label="Search"><i data-lucide="search" class="w-4 h-4"></i></button>
            </form>
            <div class="vn-header-actions">
              ${user
                ? `<a href="/account.html" class="vn-header-action"><i data-lucide="user" class="w-4 h-4"></i><span class="vn-hide-mobile">${escapeHtml(user.name.split(" ")[0])}</span></a>`
                : `<a href="/signin.html" class="vn-header-action"><i data-lucide="user" class="w-4 h-4"></i>Sign In</a>`
              }
              <a href="/checkout.html" class="vn-header-action">
                <i data-lucide="shopping-bag" class="w-4 h-4"></i>
                <span class="vn-hide-mobile">Bag</span>
                <span data-cart-count class="vn-cart-badge hidden">0</span>
              </a>
            </div>
          </div>
          <nav class="vn-container vn-nav no-scrollbar">
            ${NAV_LINKS.map(([key, label, href]) => `<a href="${href}" class="${activePage === key ? "active" : ""}">${label}</a>`).join("")}
          </nav>
        </header>
      `;
    }

    const footerEl = document.getElementById("site-footer");
    if (footerEl) {
      footerEl.innerHTML = `
        <footer class="vn-footer">
          <div class="vn-container vn-footer-grid">
            <div>
              <div class="vn-footer-brand">VANYA</div>
              <p class="vn-small" style="max-width:280px;margin-top:10px">Handloom Indian and contemporary womenswear with live AR camera try-on and encrypted direct UPI checkout.</p>
            </div>
            <div>
              <h3>Shop</h3>
              <ul>
                <li><a href="/collections.html">All Collections</a></li>
                <li><a href="/ethnic.html">Ethnic &amp; Kurtas</a></li>
                <li><a href="/sarees.html">Sarees &amp; Drapes</a></li>
                <li><a href="/western.html">Western &amp; Co-ords</a></li>
              </ul>
            </div>
            <div>
              <h3>Account</h3>
              <ul>
                <li><a href="/signin.html">Sign In</a></li>
                <li><a href="/signup.html">Create Account</a></li>
                <li><a href="/account.html">My Orders</a></li>
                <li><a href="/checkout.html">Bag &amp; Checkout</a></li>
              </ul>
            </div>
            <div>
              <h3>Atelier Studio</h3>
              <ul>
                <li>Road No. 12, Banjara Hills</li>
                <li>Hyderabad, Telangana 500034</li>
                <li>+91 40 2335 8810</li>
              </ul>
            </div>
          </div>
          <div class="vn-container vn-footer-bottom">
            <span>© 2026 Vanya Atelier Pvt. Ltd. · Progressive Web App</span>
            <a href="/admin/login.html">Merchant / Admin Portal</a>
          </div>
        </footer>
      `;
    }

    updateCartBadge();
    if (window.lucide) window.lucide.createIcons();

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }

  window.Vanya = {
    apiFetch,
    getCart,
    saveCart,
    addToCart,
    updateCartBadge,
    formatINR,
    escapeHtml,
    showToast,
    renderProductCard,
    mountHeaderAndFooter,
    getPwaJwt,
    setPwaJwt,
    isPwaStandalone
  };
})();
