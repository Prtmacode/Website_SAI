// ====== Elemen ======
const form = document.getElementById("loginForm");
const email = document.getElementById("email");
const password = document.getElementById("password");
const formMsg = document.getElementById("formMsg");
const loginBtn = document.getElementById("loginBtn");

// ====== Utilitas ======
const DEMO_USER = "admin@solusiac.co.id";
const DEMO_PASS = "admin123";

function showError(input, message) {
  const small = document.querySelector(`.error[data-for="${input.id}"]`);
  if (small) small.textContent = message || "";
  input.setAttribute("aria-invalid", message ? "true" : "false");
}

function clearErrors() {
  document.querySelectorAll(".error").forEach((e) => (e.textContent = ""));
  formMsg.textContent = "";
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function setLoading(state) {
  loginBtn.disabled = state;
  loginBtn.style.opacity = state ? "0.7" : "1";
  loginBtn.textContent = state ? "Memproses..." : "Login";
}

// ====== Proses Login ======
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearErrors();

  const emailVal = email.value.trim().toLowerCase();
  const passVal = password.value;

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

  // Simulasi proses login
  setLoading(true);
  formMsg.textContent = "";
  await new Promise((r) => setTimeout(r, 600)); // simulasi loading

  const success = emailVal === DEMO_USER && passVal === DEMO_PASS;

  if (success) {
    sessionStorage.setItem("sai_auth", "true");
    formMsg.textContent = "Login berhasil. Mengalihkan ke Dashboard...";
    // ✅ arahkan ke dashboard/dashboard.html
    window.location.href = "./dashboard/dashboard.html";
  } else {
    formMsg.textContent = "Email atau password salah.";
    setLoading(false);
  }
});

// Enter di password = klik login
password.addEventListener("keydown", (e) => {
  if (e.key === "Enter") loginBtn.click();
});

// Opsional: beri tahu user jika CapsLock aktif
password.addEventListener("keyup", (e) => {
  const hint = document.querySelector(`.error[data-for="password"]`);
  if (!hint) return;
  hint.textContent =
    e.getModifierState && e.getModifierState("CapsLock")
      ? "⚠️ CapsLock aktif"
      : "";
});
