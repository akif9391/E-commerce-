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
      stack.className = "fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm";
      document.body.appendChild(stack);
    }
    const div = document.createElement("div");
    div.className = `${type === "error" ? "bg-[#6E2620]" : "bg-[#11100F]"} text-[#F7F4EF] px-4 py-3 text-xs tracking-wide shadow-xl border border-white/10`;
    div.textContent = msg;
    stack.appendChild(div);
    setTimeout(() => div.remove(), 3400);
  }

  function renderProductCard(p) {
    const disc = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
    return `
      <article class="editorial-card group flex flex-col">
        <div class="relative aspect-[3/4] bg-[#EFEAE2] overflow-hidden">
          <a href="/product.html?id=${encodeURIComponent(p.id)}" class="block w-full h-full">
            <img src="${p.image}" alt="${escapeHtml(p.name)}" class="editorial-img w-full h-full object-cover" />
          </a>
          ${p.badge ? `<span class="absolute top-3 left-3 bg-[#F7F4EF]/95 text-[#11100F] px-2.5 py-1 text-[9px] uppercase tracking-[0.2em] font-medium">${escapeHtml(p.badge)}</span>` : ""}
          <a href="/tryon.html?id=${encodeURIComponent(p.id)}" title="Open Camera Suit Filter" class="absolute bottom-3 right-3 w-9 h-9 bg-[#11100F]/90 hover:bg-[#6E2620] text-[#F7F4EF] flex items-center justify-center transition">
            <i data-lucide="camera" class="w-4 h-4"></i>
          </a>
        </div>
        <div class="pt-3.5 flex-1 flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-[#6B655E]">
              <span>${escapeHtml(p.category)}</span>
              <span>${escapeHtml(p.deliveryDays || "2–3 Days")}</span>
            </div>
            <a href="/product.html?id=${encodeURIComponent(p.id)}" class="block font-editorial text-lg sm:text-[19px] font-medium text-[#11100F] hover:text-[#6E2620] leading-snug mt-1 transition">${escapeHtml(p.name)}</a>
          </div>
          <div class="flex items-baseline gap-2.5 mt-2">
            <span class="text-sm font-medium">${formatINR(p.price)}</span>
            ${p.mrp > p.price ? `<span class="text-xs text-[#6B655E] line-through">${formatINR(p.mrp)}</span>` : ""}
            ${disc > 0 ? `<span class="text-[10px] uppercase tracking-wider text-[#6E2620] font-semibold ml-auto">${disc}% Off</span>` : ""}
          </div>
        </div>
      </article>
    `;
  }

  async function mountHeaderAndFooter(activePage) {
    let user = null;
    try {
      const me = await apiFetch("/api/auth/me");
      if (me.authenticated) user = me.user;
    } catch (e) {}

    const headerEl = document.getElementById("site-header");
    if (headerEl) {
      headerEl.innerHTML = `
        <div class="bg-[#11100F] text-[#F7F4EF] py-2 px-4 text-center text-[10px] tracking-[0.16em] uppercase">
          Complimentary Express Delivery Above ₹1,999 · Real Direct UPI &amp; Bank Checkout · Code: WELCOME10
        </div>
        <header class="sticky top-0 z-40 bg-[#F7F4EF]/95 backdrop-blur-md border-b border-[#E2DBD0]">
          <div class="max-w-[1400px] mx-auto px-4 sm:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4">
            <nav class="hidden md:flex items-center gap-6 flex-1">
              <a href="/index.html" class="text-[11px] uppercase tracking-[0.2em] pb-0.5 border-b ${activePage === "home" ? "border-[#11100F] font-semibold" : "border-transparent text-[#6B655E] hover:text-[#11100F]"}">Home</a>
              <a href="/collections.html" class="text-[11px] uppercase tracking-[0.2em] pb-0.5 border-b ${activePage === "collections" ? "border-[#11100F] font-semibold" : "border-transparent text-[#6B655E] hover:text-[#11100F]"}">Collections</a>
              <a href="/ethnic.html" class="text-[11px] uppercase tracking-[0.2em] pb-0.5 border-b ${activePage === "ethnic" ? "border-[#11100F] font-semibold" : "border-transparent text-[#6B655E] hover:text-[#11100F]"}">Ethnic</a>
              <a href="/sarees.html" class="text-[11px] uppercase tracking-[0.2em] pb-0.5 border-b ${activePage === "sarees" ? "border-[#11100F] font-semibold" : "border-transparent text-[#6B655E] hover:text-[#11100F]"}">Sarees</a>
              <a href="/western.html" class="text-[11px] uppercase tracking-[0.2em] pb-0.5 border-b ${activePage === "western" ? "border-[#11100F] font-semibold" : "border-transparent text-[#6B655E] hover:text-[#11100F]"}">Western</a>
            </nav>

            <a href="/index.html" class="text-center shrink-0">
              <span class="font-editorial text-2xl sm:text-3xl font-medium tracking-[0.22em] uppercase block leading-none">VANYA</span>
              <span class="text-[9px] uppercase tracking-[0.38em] text-[#6B655E] block mt-1">Atelier</span>
            </a>

            <div class="flex items-center justify-end gap-4 flex-1">
              ${user
                ? `<a href="/account.html" class="text-[11px] uppercase tracking-[0.16em] text-[#11100F] hover:text-[#6E2620] inline-flex items-center gap-1.5"><i data-lucide="user" class="w-4 h-4"></i><span class="hidden sm:inline">${escapeHtml(user.name.split(" ")[0])}</span></a>`
                : `<a href="/signin.html" class="text-[11px] uppercase tracking-[0.16em] text-[#11100F] hover:text-[#6E2620]">Sign In</a>
                   <a href="/signup.html" class="hidden sm:inline text-[11px] uppercase tracking-[0.16em] px-3 py-1.5 border border-[#11100F] hover:bg-[#11100F] hover:text-[#F7F4EF] transition">Sign Up</a>`
              }
              <a href="/checkout.html" class="relative inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] hover:text-[#6E2620]">
                <i data-lucide="shopping-bag" class="w-4 h-4"></i>
                <span class="hidden sm:inline">Bag</span>
                <span data-cart-count class="hidden min-w-[18px] h-[18px] px-1 bg-[#11100F] text-[#F7F4EF] text-[10px] flex items-center justify-center">0</span>
              </a>
            </div>
          </div>
          <!-- Mobile Page Links Strip -->
          <div class="md:hidden flex items-center gap-5 overflow-x-auto no-scrollbar px-4 py-2 border-t border-[#E2DBD0] text-[10px] uppercase tracking-[0.18em]">
            <a href="/index.html">Home</a>
            <a href="/collections.html">All</a>
            <a href="/ethnic.html">Ethnic</a>
            <a href="/sarees.html">Sarees</a>
            <a href="/western.html">Western</a>
            <a href="/tryon.html?id=VN-101">AR Try-On</a>
          </div>
        </header>
      `;
    }

    const footerEl = document.getElementById("site-footer");
    if (footerEl) {
      footerEl.innerHTML = `
        <footer class="bg-[#11100F] text-[#F7F4EF]/90 mt-20">
          <div class="max-w-[1400px] mx-auto px-4 sm:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10 border-b border-white/10">
            <div>
              <div class="font-editorial text-3xl tracking-[0.22em] uppercase">VANYA</div>
              <p class="text-xs text-stone-400 mt-3 leading-relaxed">Handloom Indian &amp; contemporary womenswear with real-time MediaPipe AR Camera Fitting and encrypted direct UPI checkout.</p>
            </div>
            <div>
              <h3 class="micro-label text-stone-400 mb-3">Shop Pages</h3>
              <ul class="space-y-2 text-xs text-stone-300">
                <li><a href="/collections.html" class="hover:text-white">All Collections</a></li>
                <li><a href="/ethnic.html" class="hover:text-white">Ethnic &amp; Kurtas</a></li>
                <li><a href="/sarees.html" class="hover:text-white">Sarees &amp; Drapes</a></li>
                <li><a href="/western.html" class="hover:text-white">Western &amp; Co-ords</a></li>
              </ul>
            </div>
            <div>
              <h3 class="micro-label text-stone-400 mb-3">Account &amp; Auth</h3>
              <ul class="space-y-2 text-xs text-stone-300">
                <li><a href="/signin.html" class="hover:text-white">Sign In (Cookie / JWT / OPID)</a></li>
                <li><a href="/signup.html" class="hover:text-white">Create Account</a></li>
                <li><a href="/account.html" class="hover:text-white">My Orders &amp; Sessions</a></li>
                <li><a href="/checkout.html" class="hover:text-white">Bag &amp; UPI Checkout</a></li>
              </ul>
            </div>
            <div>
              <h3 class="micro-label text-stone-400 mb-3">Atelier Studio</h3>
              <p class="text-xs text-stone-400 leading-relaxed">Road No. 12, Banjara Hills<br/>Hyderabad, Telangana 500034<br/>+91 40 2335 8810</p>
            </div>
          </div>
          <div class="max-w-[1400px] mx-auto px-4 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-stone-500">
            <span>© 2026 Vanya Atelier Pvt. Ltd. · Progressive Web App</span>
            <a href="/admin/login.html" class="text-stone-500 hover:text-stone-300 text-[10px] uppercase tracking-[0.18em]">Merchant / Admin Portal</a>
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
