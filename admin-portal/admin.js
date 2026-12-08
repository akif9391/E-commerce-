(function () {
  const JWT_KEY = "vanya_pwa_jwt_v2";
  function getJwt() { try { return localStorage.getItem(JWT_KEY) || ""; } catch (e) { return ""; } }
  function setJwt(t) { try { if (t) localStorage.setItem(JWT_KEY, t); else localStorage.removeItem(JWT_KEY); } catch (e) {} }

  async function api(url, opts = {}) {
    const headers = { "Content-Type": "application/json", ...(opts.headers || {}) };
    const jwt = getJwt();
    if (jwt) headers["Authorization"] = "Bearer " + jwt;
    const res = await fetch(url, { ...opts, headers, credentials: "same-origin" });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 || res.status === 403) {
      if (!location.pathname.endsWith("/login.html")) location.href = "/admin/login.html";
      throw new Error(data.error || "Unauthorized");
    }
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  function formatINR(n) { return "₹" + (Number(n) || 0).toLocaleString("en-IN"); }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  function toast(msg, isErr = false) {
    const d = document.createElement("div");
    d.className = "vn-toast" + (isErr ? " vn-toast--error" : "");
    d.style.cssText = "position:fixed;bottom:24px;right:24px;z-index:60";
    d.textContent = msg;
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 3400);
  }

  async function mountSidebar(active) {
    const me = await api("/api/auth/me");
    if (!me.authenticated || me.user.role !== "admin") {
      location.href = "/admin/login.html";
      return null;
    }
    const navEl = document.getElementById("admin-sidebar");
    if (navEl) {
      const links = [
        { id: "dashboard", href: "/admin/dashboard.html", label: "Overview", icon: "bar-chart-3" },
        { id: "upi", href: "/admin/upi-gateway.html", label: "UPI & Payment Vault", icon: "shield-check" },
        { id: "upload", href: "/admin/upload.html", label: "Shopkeeper Upload", icon: "upload-cloud" },
        { id: "orders", href: "/admin/orders.html", label: "Orders & UTR Verify", icon: "credit-card" }
      ];
      navEl.innerHTML = `
        <aside class="vn-admin-side">
          <a href="/admin/dashboard.html" class="vn-logo">
            <span class="vn-logo-name">VANYA</span>
            <span class="vn-logo-sub" style="color:var(--gold)">Admin OS</span>
          </a>
          <div class="vn-small" style="color:rgba(246,246,244,.45);margin-top:10px">${esc(me.user.email)} (${esc(me.authMethod)})</div>
          <nav class="vn-admin-nav">
            ${links.map((l) => `
              <a href="${l.href}" class="${active === l.id ? "active" : ""}">
                <i data-lucide="${l.icon}" class="w-4 h-4" style="display:inline-block;vertical-align:-3px;margin-right:8px"></i>${l.label}
              </a>
            `).join("")}
          </nav>
          <div style="margin-top:28px;padding-top:18px;border-top:1px solid var(--line-dark);display:flex;flex-direction:column;gap:8px">
            <a href="/index.html" target="_blank" class="vn-btn vn-btn--outline vn-btn--sm" style="border-color:rgba(255,255,255,.3);color:var(--on-dark);background:transparent">View Public Store ↗</a>
            <button id="admin-logout-btn" type="button" class="vn-btn vn-btn--sm" style="background:transparent;color:rgba(246,246,244,.6);border:1px solid transparent">Sign Out &amp; Lock</button>
          </div>
        </aside>
      `;
      const btn = document.getElementById("admin-logout-btn");
      if (btn) btn.addEventListener("click", async () => {
        await api("/api/auth/signout", { method: "POST" });
        setJwt("");
        location.href = "/admin/login.html";
      });
      if (window.lucide) window.lucide.createIcons();
    }
    return me;
  }

  window.AdminApp = { api, setJwt, formatINR, esc, toast, mountSidebar };
})();
