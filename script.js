/* ===========================
   SAI Global Setup & API Base
   =========================== */
window.SAI = window.SAI || {};
// Sesuaikan path dengan struktur baru
SAI.API_BASE = "/saiweb/api";

/* ===========================
   API Client (dipakai di dashboard)
   =========================== */
SAI.api = {
  async technicians() {
    const r = await fetch(`${SAI.API_BASE}/technicians.php`);
    return r.json();
  },
  async inventorySearch(q = "") {
    const r = await fetch(
      `${SAI.API_BASE}/inventory_search.php?q=` + encodeURIComponent(q)
    );
    return r.json();
  },
  async voucherAdd(payload) {
    const r = await fetch(`${SAI.API_BASE}/vouchers_add.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return r.json();
  },
  async voucherDelete(code) {
    const r = await fetch(`${SAI.API_BASE}/vouchers_delete.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    return r.json();
  },
  async history(limit = 50) {
    const r = await fetch(`${SAI.API_BASE}/history.php?limit=${limit}`);
    return r.json();
  },
  async transactions() {
    const r = await fetch(`${SAI.API_BASE}/transactions.php`);
    return r.json();
  },
  // (opsional) login lewat API jika kamu nanti menambahkan api/login.php
  async login(email, password) {
    try {
      const r = await fetch(`${SAI.API_BASE}/login.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!r.ok) return { ok: false, error: "HTTP " + r.status };
      return await r.json();
    } catch (e) {
      return { ok: false, error: e.message || "network" };
    }
  },
};

/* ===========================
   LOGIN PAGE LOGIC (index.html)
   =========================== */
const form = document.getElementById("loginForm");
const email = document.getElementById("email");
const password = document.getElementById("password");
const formMsg = document.getElementById("formMsg");
const loginBtn = document.getElementById("loginBtn");

// Utilitas validasi & UI
function showError(input, message) {
  const small = document.querySelector(`.error[data-for="${input?.id}"]`);
  if (small) small.textContent = message || "";
  if (input) input.setAttribute("aria-invalid", message ? "true" : "false");
}
function clearErrors() {
  document.querySelectorAll(".error").forEach((e) => (e.textContent = ""));
  if (formMsg) formMsg.textContent = "";
}
function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
function setLoading(state) {
  if (!loginBtn) return;
  loginBtn.disabled = state;
  loginBtn.style.opacity = state ? "0.7" : "1";
  loginBtn.textContent = state ? "Memproses..." : "Login";
}

// Kredensial demo (fallback jika API login belum dibuat)
const DEMO_USER = "admin@solusiac.co.id";
const DEMO_PASS = "admin123";

// Handler hanya di halaman yang ada form login
if (form && email && password) {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearErrors();

    const emailVal = (email.value || "").trim().toLowerCase();
    const passVal = (password.value || "").toString();

    // Validasi form
    let ok = true;
    if (!emailVal) {
      showError(email, "Email wajib diisi.");
      ok = false;
    } else if (!isEmail(emailVal)) {
      showError(email, "Format email tidak valid.");
      ok = false;
    }
    if (!passVal) {
      showError(password, "Password wajib diisi.");
      ok = false;
    } else if (passVal.length < 6) {
      showError(password, "Minimal 6 karakter.");
      ok = false;
    }
    if (!ok) return;

    setLoading(true);
    if (formMsg) formMsg.textContent = "";

    // 1) Coba login via API kalau tersedia
    let authed = false;
    try {
      const apiRes = await SAI.api.login(emailVal, passVal);
      if (apiRes && apiRes.ok) {
        authed = true;
      }
    } catch (_) {
      // abaikan error API, akan fallback ke demo
    }

    // 2) Fallback demo (jika API login belum ada)
    if (!authed) {
      authed = emailVal === DEMO_USER && passVal === DEMO_PASS;
    }

    if (authed) {
      sessionStorage.setItem("sai_auth", "true");
      if (formMsg)
        formMsg.textContent = "Login berhasil. Mengalihkan ke Dashboard...";
      // Arahkan ke dashboard
      window.location.href = "./dashboard/dashboard.html";
    } else {
      if (formMsg) formMsg.textContent = "Email atau password salah.";
      setLoading(false);
    }
  });

  // Enter di password = klik login
  password.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && loginBtn) loginBtn.click();
  });

  // Peringatan CapsLock
  password.addEventListener("keyup", (e) => {
    const hint = document.querySelector(`.error[data-for="password"]`);
    if (!hint) return;
    hint.textContent =
      e.getModifierState && e.getModifierState("CapsLock")
        ? "⚠️ CapsLock aktif"
        : "";
  });
}

/* ===========================
   (Opsional) Guard di Dashboard
   =========================== */
window.SAI.requireAuth = function requireAuth() {
  if (sessionStorage.getItem("sai_auth") !== "true") {
    window.location.href = "../index.html";
  }
};
