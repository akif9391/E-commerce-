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
    d.className = `fixed bottom-6 right-6 z-50 px-4 py-3 text-xs border shadow-xl ${isErr ? "bg-red-900 border-red-500 text-white" : "bg-[#1B1918] border-[#9E7B4F] text-[#F7F4EF]"}`;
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
        <div class="lg:w-64 bg-[#0B0A0A] border-b lg:border-b-0 lg:border-r border-white/10 p-5 flex flex-col justify-between min-h-full">
          <div>
            <div class="pb-5 border-b border-white/10 mb-5">
              <div class="font-editorial text-2xl tracking-[0.2em] uppercase text-[#F7F4EF]">VANYA</div>
              <div class="text-[9px] uppercase tracking-[0.25em] text-[#9E7B4F] mt-0.5">Private Admin OS</div>
              <div class="text-[10px] text-stone-500 mt-1">${esc(me.user.email)} (${esc(me.authMethod)})</div>
            </div>
            <nav class="flex lg:flex-col gap-1 overflow-x-auto">
              ${links.map((l) => `
                <a href="${l.href}" class="px-3.5 py-2.5 text-xs whitespace-nowrap flex items-center gap-2.5 transition ${active === l.id ? "bg-white/10 text-[#F7F4EF] font-medium border-l-2 border-[#9E7B4F]" : "text-stone-400 hover:text-white hover:bg-white/5"}">
                  <i data-lucide="${l.icon}" class="w-4 h-4 shrink-0"></i> ${l.label}
                </a>
              `).join("")}
            </nav>
          </div>
          <div class="hidden lg:block pt-5 border-t border-white/10 space-y-2">
            <a href="/index.html" target="_blank" class="block text-center py-2.5 border border-white/20 hover:border-white text-[10px] uppercase tracking-[0.18em] text-[#F7F4EF]">View Public Store ↗</a>
            <button id="admin-logout-btn" type="button" class="w-full py-2 text-[10px] uppercase tracking-[0.18em] text-stone-400 hover:text-red-400">Sign Out &amp; Lock</button>
          </div>
        </div>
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
