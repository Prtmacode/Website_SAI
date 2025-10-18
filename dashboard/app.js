// ================= Sidebar toggle (mobile) =================
const sidebar = document.getElementById("sidebar");
const hamburger = document.getElementById("hamburger");
hamburger?.addEventListener("click", () => sidebar.classList.toggle("open"));

// ================= Routing sederhana antar page =================
const menu = document.getElementById("menu");
const pageTitle = document.getElementById("pageTitle");

// === API Base & helper ===
window.SAI = window.SAI || {};
// dashboard.html berada di /saiweb/dashboard/ → API di /saiweb/api
// dashboard.html berada di /Website SAI/dashboard/
SAI.API_BASE = "../api";

// (opsional) guard login — kalau belum login, lempar balik ke index.html
try {
  window.SAI.requireAuth?.();
} catch (_) {}

async function api(path, { method = "GET", body, headers } = {}) {
  const url = `${SAI.API_BASE}${path}`;
  const res = await fetch(url, {
    method,
    headers: body
      ? { "Content-Type": "application/json", ...(headers || {}) }
      : headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const ct = res.headers.get("content-type") || "";
  const data = ct.includes("application/json") ? await res.json() : null;
  if (!res.ok || (data && (data.ok === false || data.success === false))) {
    throw new Error(data?.error || data?.message || `HTTP ${res.status}`);
  }
  return data ?? {};
}

// === Helper: samakan sumber foto teknisi (Home & Detail) ===
function resolveTechPhoto(raw) {
  if (!raw) return "";
  const s = String(raw).trim();

  // Jika sudah absolute URL / root path / data URL → pakai langsung
  if (
    /^(https?:)?\/\//i.test(s) ||
    s.startsWith("/") ||
    s.startsWith("data:")
  ) {
    return s;
  }
  // Jika hanya filename → ../api/uploads/tech/<file>
  return `${SAI.API_BASE}/uploads/tech/${encodeURIComponent(s)}`;
}

// ——— helper khusus voucher (sembunyikan/lihat panel kanan)
function setVoucherPanels(mode = "none") {
  // mode: 'none' | 'detail' | 'add'
  const right = document.getElementById("voucherRight");
  const det = document.getElementById("voucherDetailPanel");
  const add = document.getElementById("voucherAddPanel");
  if (right) right.classList.toggle("hidden", mode === "none");
  if (det) det.classList.toggle("hidden", mode !== "detail");
  if (add) add.classList.toggle("hidden", mode !== "add");
}

function showPage(name) {
  document.querySelectorAll(".menu .item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.page === name);
  });
  document.querySelectorAll(".page").forEach((p) => p.classList.add("hidden"));
  document.getElementById(`page-${name}`)?.classList.remove("hidden");

  const titleMap = {
    home: "Home",
    inventory: "Inventory",
    transaksi: "Transaksi",
    voucher: "Voucher",
    history: "History",
    tech: "Detail Teknisi",
    "tech-add": "Tambah Teknisi",
  };
  if (pageTitle) pageTitle.textContent = titleMap[name] ?? "Dashboard";

  if (name === "voucher") setVoucherPanels("none");

  localStorage.setItem("sai_last_page", name);
  sidebar?.classList.remove("open");
}

// Handler klik menu (dengan dukungan submenu Transaksi + buka modal)
menu?.addEventListener("click", (e) => {
  const btn = e.target.closest(".item");
  if (!btn) return;

  // Submenu?
  if (btn.dataset.sub) {
    if (btn.dataset.sub === "trx-main") {
      if (typeof window.openTrxModal === "function") window.openTrxModal();
      return;
    }
    if (btn.dataset.sub === "trx-history") {
      showPage("history");
      goToHistoryFolder("Transaksi");
      return;
    }
    if (btn.dataset.sub === "trx-delete") {
      showPage("history");
      goToHistoryFolder("Transaksi");
      return;
    }
  }

  // Item utama
  const page = btn.dataset.page;

  // Khusus Transaksi: langsung buka modal
  if (page === "transaksi") {
    if (typeof window.openTrxModal === "function") window.openTrxModal();
    toggleTrxSubmenu(true); // opsional: tetap membukakan submenu
    return;
  }

  // Halaman biasa
  showPage(page);
});

// restore last page
showPage(localStorage.getItem("sai_last_page") || "home");

// ================= Nama admin & tombol stat =================
const storedName = sessionStorage.getItem("sai_admin_name") || "Admin 1";
const adminNameEl = document.getElementById("adminName");
if (adminNameEl) adminNameEl.textContent = storedName;

// Kartu stat: kalau target transaksi, buka modal
document.querySelectorAll(".stat[data-go]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const go = btn.dataset.go;
    if (go === "transaksi" && typeof window.openTrxModal === "function") {
      window.openTrxModal();
    } else {
      showPage(go);
    }
  });
});

// ================== Teknisi: data, render, search & filter ==================
const techList = document.getElementById("techList");
const techSearch = document.getElementById("techSearch");
const techSort = document.getElementById("techSort");

// === STATE teknisi (diisi dari DB) ===
let TECHS = [];

const statusLabel = (s) => (s === "available" ? "Available" : "On Job");

// map respons API (kolom DB) -> shape UI lama
function mapTeknisiFromApi(t) {
  const rawFoto = t.photo_url || t.foto || "";
  return {
    id: t.id,
    nama: t.name || t.nama || "-",
    jabatan: t.role_title || t.jabatan || "-",
    status:
      (t.status || "available").toLowerCase() === "busy" ? "busy" : "available",
    dob: t.dob || t.tanggal_lahir || "-",
    edu: t.education || t.edu || "-",
    foto: resolveTechPhoto(rawFoto), // normalisasi ke URL siap pakai
    asal: t.origin_city || t.asal || "",
    alamatAsal: t.origin_address || t.alamat_asal || "",
    domisili: t.domicile_city || t.domisili || "",
    alamatDom: t.domicile_address || t.alamat_dom || "",
    history: Array.isArray(t.history) ? t.history : [],
  };
}

async function fetchTechnicians(q = "") {
  try {
    techList.innerHTML = `<div class="hc-sub" style="padding:16px">Memuat data teknisi...</div>`;
    const qs = q ? `?q=${encodeURIComponent(q)}` : "";
    const r = await api(`/technicians.php${qs}`);
    const arr = Array.isArray(r) ? r : r.data || [];
    TECHS = (arr || []).map(mapTeknisiFromApi);
  } catch (err) {
    console.error("Gagal load teknisi:", err.message);
    TECHS = [];
  }
  renderTechs({ q: techSearch?.value || "", filterKey: techSort?.value || "" });
}

function renderTechs({ q = "", filterKey = "" } = {}) {
  if (!techList) return;
  const keyword = q.trim().toLowerCase();

  let rows = TECHS.filter((t) => {
    const matchName =
      !keyword || (t.nama || "").toLowerCase().includes(keyword);
    let matchFilter = true;
    const jab = (t.jabatan || "").toLowerCase();
    if (filterKey === "teknisi")
      matchFilter = jab.includes("teknisi") && !jab.includes("asisten");
    else if (filterKey === "asisten") matchFilter = jab.includes("asisten");
    else if (filterKey === "available") matchFilter = t.status === "available";
    else if (filterKey === "onjob") matchFilter = t.status === "busy";
    return matchName && matchFilter;
  });

  rows.sort((a, b) => (a.nama || "").localeCompare(b.nama || "", "id"));

  if (!rows.length) {
    techList.innerHTML = `<div class="hc-sub" style="padding:16px">Tidak ada teknisi.</div>`;
    return;
  }

  techList.innerHTML = rows
    .map((t) => {
      const idx = TECHS.indexOf(t);
      const avatarStyle = t.foto
        ? `style="background-image:url('${t.foto}');background-size:cover;background-position:center"`
        : "";
      return `
        <div class="tech-card" data-idx="${idx}" tabindex="0" role="button" aria-label="Lihat detail ${
        t.nama
      }">
          <div class="tech-left">
            <div class="avatar-lg" ${avatarStyle} aria-hidden="true"></div>
            <div class="tech-meta">
              <div class="tech-name">${t.nama}</div>
              <small class="tech-role">${t.jabatan}</small>
            </div>
          </div>
          <span class="availability ${
            t.status === "available" ? "available" : "busy"
          }">
            ${statusLabel(t.status)}
          </span>
        </div>`;
    })
    .join("");
}

// initial load teknisi dari DB
fetchTechnicians();

techSearch?.addEventListener("input", (e) => {
  const v = e.target.value;
  renderTechs({ q: v, filterKey: techSort?.value || "" });
});
techSort?.addEventListener("change", (e) => {
  renderTechs({ q: techSearch?.value || "", filterKey: e.target.value });
});

// ====== Detail Teknisi ======
let currentTechIndex = null; // index teknisi yang sedang dilihat
let editMode = false; // true saat klik Update

function normalizeHistory(arr = []) {
  return arr.map((h) => {
    if (typeof h === "string") {
      const [job, date] = h.split("•").map((s) => s.trim());
      return { job: job || "-", date: date || "-", note: "" };
    }
    return { job: h.job || "-", date: h.date || "-", note: h.note || "" };
  });
}

function renderHistoryCards(history = []) {
  const grid = document.getElementById("tdHistory");
  if (!grid) return;

  const items = normalizeHistory(history);
  if (!items.length) {
    grid.innerHTML = `<div class="hc-sub">Belum ada riwayat.</div>`;
    return;
  }

  grid.innerHTML = items
    .map(
      (h, i) => `
      <button class="history-card" data-hidx="${i}" type="button" aria-label="Lihat ${h.job} pada ${h.date}">
        <div class="hc-title">${h.job}</div>
        <div class="hc-sub">${h.date}</div>
      </button>`
    )
    .join("");

  grid.dataset.items = JSON.stringify(items);
}

function renderTechDetail(t) {
  currentTechIndex = TECHS.indexOf(t);

  const nameEl = document.getElementById("tdName");
  const roleEl = document.getElementById("tdRole");
  const badge = document.getElementById("tdStatus");
  nameEl && (nameEl.textContent = t.nama);
  roleEl && (roleEl.textContent = t.jabatan);
  if (badge) {
    badge.textContent = t.status === "available" ? "Available" : "On Job";
    badge.className =
      "availability " + (t.status === "available" ? "available" : "busy");
  }

  // FOTO Detail: pakai <img id="tdPhoto"> (bukan elemen #tdAvatar)
  const photoEl = document.getElementById("tdPhoto");
  if (photoEl) {
    if (t.foto) {
      const base = resolveTechPhoto(t.foto);
      const src = `${base}${base.includes("?") ? "&" : "?"}v=${Date.now()}`; // bust cache
      photoEl.src = src;
      photoEl.alt = `Foto ${t.nama}`;
      photoEl.onerror = () => (photoEl.src = "assets/tech/default-avatar.png");
    } else {
      photoEl.src = "assets/tech/default-avatar.png";
    }
  }

  const nm = document.getElementById("tdNamaValue");
  const dob = document.getElementById("tdDob");
  const jab = document.getElementById("tdJabatan");
  nm && (nm.textContent = t.nama);
  dob && (dob.textContent = t.dob || "-");
  jab && (jab.textContent = t.jabatan);

  renderHistoryCards(t.history || []);
}

techList?.addEventListener("click", (e) => {
  const card = e.target.closest(".tech-card");
  if (!card) return;
  const t = TECHS[Number(card.dataset.idx)];
  if (!t) return;
  renderTechDetail(t);
  showPage("tech");
});
techList?.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const card = e.target.closest(".tech-card");
  if (!card) return;
  e.preventDefault();
  const t = TECHS[Number(card.dataset.idx)];
  if (!t) return;
  renderTechDetail(t);
  showPage("tech");
});

document
  .querySelector("#page-tech .back-btn")
  ?.addEventListener("click", (e) => {
    showPage(e.currentTarget.dataset.go || "home");
  });

// ===== Modal History =====
const historyGrid = document.getElementById("tdHistory");
const modal = document.getElementById("historyModal");
const modalBackdrop = modal?.querySelector(".modal__backdrop");
const modalClose = document.getElementById("hmClose");
const modalOk = document.getElementById("hmOk");

function openModal(data) {
  if (!modal) return;
  document.getElementById("hmJob").textContent = data.job || "-";
  document.getElementById("hmDate").textContent = data.date || "-";
  document.getElementById("hmNote").textContent = data.note || "-";
  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden", "false");
}
function closeModal() {
  if (!modal) return;
  modal.classList.add("hidden");
  modal.setAttribute("aria-hidden", "true");
}

historyGrid?.addEventListener("click", (e) => {
  const btn = e.target.closest(".history-card");
  if (!btn) return;
  const idx = Number(btn.dataset.hidx);
  const items = JSON.parse(historyGrid.dataset.items || "[]");
  const item = items[idx];
  if (item) openModal(item);
});
historyGrid?.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const btn = e.target.closest(".history-card");
  if (!btn) return;
  e.preventDefault();
  const idx = Number(btn.dataset.hidx);
  const items = JSON.parse(historyGrid.dataset.items || "[]");
  const item = items[idx];
  if (item) openModal(item);
});
modalBackdrop?.addEventListener("click", closeModal);
modalClose?.addEventListener("click", closeModal);
modalOk?.addEventListener("click", closeModal);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !modal?.classList.contains("hidden")) closeModal();
});

// ================= INVENTORY =================
const inventoryRows = document.getElementById("inventoryRows");
const invSearch = document.getElementById("invSearch");
const invCount = document.getElementById("invCount");

// ===== API-based Inventory (tanpa dummy) =====
let INVENTORY_CACHE = [];

// ambil data inventory dari DB
async function fetchInventoryFromDb(q = "") {
  const url = `${SAI.API_BASE}/inventory_search.php${
    q ? `?q=${encodeURIComponent(q)}` : ""
  }`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const arr = await res.json();
  // dukung format: array langsung atau {ok:true,data:[...]}
  const data = Array.isArray(arr) ? arr : arr.data || [];
  return (data || []).map((it) => ({
    id: it.id,
    nama: it.name || it.nama,
    jumlah: Number(it.quantity ?? it.jumlah ?? 0),
    qty: it.qty_unit || it.qty || "-",
    lokasi: it.location || it.lokasi || "-",
  }));
}

function renderInventoryTable(rows = []) {
  if (!inventoryRows) return;
  inventoryRows.innerHTML = rows
    .map(
      (r) => `
        <tr>
          <td>${r.nama}</td>
          <td>${r.jumlah}</td>
          <td>${r.qty}</td>
          <td>${r.lokasi}</td>
        </tr>`
    )
    .join("");
  invCount && (invCount.textContent = `${rows.length} item`);
}

async function renderInventory(filterText = "") {
  const keyword = (filterText || "").trim().toLowerCase();
  // ambil dari server bila cache kosong atau saat pencarian direset
  if (!INVENTORY_CACHE.length || filterText === "") {
    try {
      INVENTORY_CACHE = await fetchInventoryFromDb(invSearch?.value || "");
    } catch (e) {
      console.error("Gagal load inventory:", e.message);
      INVENTORY_CACHE = [];
    }
  }
  const rows = INVENTORY_CACHE.filter(
    (it) =>
      !keyword ||
      it.nama.toLowerCase().includes(keyword) ||
      String(it.jumlah).includes(keyword) ||
      it.qty.toLowerCase().includes(keyword) ||
      it.lokasi.toLowerCase().includes(keyword)
  );
  renderInventoryTable(rows);
}

// initial load dari DB
renderInventory();
invSearch?.addEventListener("input", async (e) => {
  // supaya hasil selalu fresh, kosongkan cache dan ambil ulang
  INVENTORY_CACHE = [];
  await renderInventory(e.target.value);
});

// ====== Tambah Barang (modal) — elemen ======
const btnInvAdd = document.getElementById("btnInvAdd");
const invAddModal = document.getElementById("invAddModal");
const invAddForm = document.getElementById("invAddForm");
const invAddClose = document.getElementById("invAddClose");
const iaNama = document.getElementById("iaNama");
const iaJumlah = document.getElementById("iaJumlah");
const iaQty = document.getElementById("iaQty");
const iaLokasi = document.getElementById("iaLokasi");

// Modal helpers
function openInvModal() {
  invAddModal?.classList.remove("hidden");
  invAddModal?.setAttribute("aria-hidden", "false");
  setTimeout(() => iaNama?.focus(), 0);
}
function closeInvModal() {
  invAddModal?.classList.add("hidden");
  invAddModal?.setAttribute("aria-hidden", "true");
}
btnInvAdd?.addEventListener("click", openInvModal);
invAddClose?.addEventListener("click", closeInvModal);
invAddModal?.addEventListener("click", (e) => {
  if (e.target.dataset.close === "true") closeInvModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !invAddModal?.classList.contains("hidden")) {
    closeInvModal();
  }
});

// ===== Submit Tambah Barang → simpan ke DB =====
invAddForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const nama = (iaNama?.value || "").trim();
  const jumlah = parseInt(iaJumlah?.value || "0", 10);
  const qty = (iaQty?.value || "").trim();
  const lokasi = (iaLokasi?.value || "").trim();

  if (!nama || !qty || !lokasi || Number.isNaN(jumlah) || jumlah < 0) {
    alert("Mohon isi semua field dengan benar.");
    return;
  }

  try {
    const res = await fetch(`${SAI.API_BASE}/inventory_add.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: nama,
        qty_unit: qty,
        quantity: jumlah,
        location: lokasi,
      }),
    });

    // coba parse JSON; kalau gagal, ambil raw text biar bisa dibaca
    let out, raw;
    try {
      out = await res.json();
    } catch (_) {
      raw = await res.text();
    }

    if (!res.ok || (out && out.ok === false)) {
      throw new Error(out?.error || `HTTP ${res.status} ${raw || ""}`.trim());
    }

    INVENTORY_CACHE = [];
    await renderInventory(invSearch?.value || "");
    invAddForm.reset();
    closeInvModal();
  } catch (err) {
    alert("Gagal menyimpan ke database: " + err.message);
  }
});

// ================= VOUCHER (detail + tambah + edit waktu) =================
const voucherRows = document.getElementById("voucherRows");
const voucherCount = document.getElementById("voucherCount");
const btnAddVoucher = document.getElementById("btnAddVoucher");
const voucherDetailPanel = document.getElementById("voucherDetailPanel");
const voucherAddPanel = document.getElementById("voucherAddPanel");

const vDetailKode = document.getElementById("vDetailKode");
const vDetailDiskon = document.getElementById("vDetailDiskon");
const vDetailStatus = document.getElementById("vDetailStatus");
const vDetailExpText = document.getElementById("vDetailExpText");
const vDetailDesc = document.getElementById("vDetailDesc");

const vEditTime = document.getElementById("vEditTime");
const btnSaveTime = document.getElementById("btnSaveTime");
const btnCancelTime = document.getElementById("btnCancelTime");
const vTimeMsg = document.getElementById("vTimeMsg");

const voucherAddForm = document.getElementById("voucherAddForm");
const addKode = document.getElementById("addKode");
const addDiskon = document.getElementById("addDiskon");
const addDiskonType = document.getElementById("addDiskonType");
const addExpired = document.getElementById("addExpired");
const addQuota = document.getElementById("addQuota");
const addDesc = document.getElementById("addDesc");
const btnCancelAdd = document.getElementById("btnCancelAdd");
const vAddMsg = document.getElementById("vAddMsg");

// --- elemen untuk HAPUS voucher (sesuai patch HTML) ---
const btnDeleteVoucher = document.getElementById("btnDeleteVoucher");
const modalDelete = document.getElementById("modalDelete");
const mdCode = document.getElementById("mdCode");
const mdConfirm = document.getElementById("mdConfirm");

// sementara masih dummy lokal (boleh nanti dihubungkan ke DB)
let VOUCHERS = [
  {
    kode: "HEMAT10",
    diskon: 10,
    tipe: "percent",
    exp: "2025-12-31T00:00",
    status: "Aktif",
    deskripsi: "Diskon 10% semua jasa",
  },
  {
    kode: "ANNUAL25",
    diskon: 25,
    tipe: "percent",
    exp: "2025-10-31T00:00",
    status: "Akan habis",
    deskripsi: "Diskon 25% langganan tahunan",
  },
];
let currentVoucherIndex = null;

const fmtDate = (iso) => {
  if (!iso) return "-";
  const [d, t] = iso.split("T");
  return t ? `${d} ${t}` : d;
};
const fmtDiskon = (v) =>
  v.tipe === "percent"
    ? `${v.diskon}%`
    : `Rp ${Number(v.diskon).toLocaleString("id-ID")}`;

function renderVoucherTable() {
  if (!voucherRows) return;
  voucherRows.innerHTML = VOUCHERS.map(
    (v, i) => `
    <tr data-idx="${i}" class="row-voucher" style="cursor:pointer">
      <td>${v.kode}</td>
      <td>${fmtDiskon(v)}</td>
      <td>${fmtDate(v.exp).split(" ")[0]}</td>
      <td>${v.status || "-"}</td>
      <td><button type="button" class="back-btn btn-detail" data-idx="${i}">Detail</button></td>
    </tr>`
  ).join("");
  voucherCount && (voucherCount.textContent = `${VOUCHERS.length} voucher`);
}
renderVoucherTable();

function showVoucherDetail(idx) {
  const v = VOUCHERS[idx];
  if (!v) return;
  currentVoucherIndex = idx;
  vDetailKode && (vDetailKode.textContent = v.kode);
  vDetailDiskon && (vDetailDiskon.textContent = fmtDiskon(v));
  vDetailStatus && (vDetailStatus.textContent = v.status || "-");
  vDetailExpText && (vDetailExpText.textContent = fmtDate(v.exp));
  vDetailDesc && (vDetailDesc.textContent = v.deskripsi || "-");
  vEditTime && (vEditTime.value = v.exp || "");
  setVoucherPanels("detail");
  vTimeMsg && (vTimeMsg.textContent = "");
}

// klik tombol detail / baris
voucherRows?.addEventListener("click", (e) => {
  const row = e.target.closest("[data-idx]");
  if (!row) return;
  showVoucherDetail(Number(row.dataset.idx));
});

// tombol tambah → tampil form
btnAddVoucher?.addEventListener("click", () => {
  voucherAddForm?.reset();
  addDiskonType && (addDiskonType.value = "percent");
  vAddMsg && (vAddMsg.textContent = "");
  setVoucherPanels("add");
});

// batal tambah → kembali ke kondisi kosong
btnCancelAdd?.addEventListener("click", () => setVoucherPanels("none"));

// simpan voucher baru (client-side)
voucherAddForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const data = {
    kode: (addKode?.value || "").trim().toUpperCase(),
    diskon: Number(addDiskon?.value || 0),
    tipe: addDiskonType?.value || "percent",
    exp: addExpired?.value || "",
    status: "Aktif",
    deskripsi: addDesc?.value || "",
    quota: addQuota?.value ? Number(addQuota.value) : null,
  };
  if (!data.kode || !data.diskon || !data.exp) {
    vAddMsg &&
      (vAddMsg.textContent = "Lengkapi kode, diskon, dan tanggal berlaku.");
    return;
  }
  if (VOUCHERS.some((v) => v.kode === data.kode)) {
    vAddMsg && (vAddMsg.textContent = "Kode voucher sudah ada.");
    return;
  }
  VOUCHERS.unshift(data);
  renderVoucherTable();
  vAddMsg && (vAddMsg.textContent = "Voucher ditambahkan.");
  showVoucherDetail(0);

  // catat ke History/Voucher (UI)
  addHistory("Voucher", {
    name: `${new Date().toISOString().slice(0, 10)} • Buat voucher ${
      data.kode
    }`,
    time: new Date().toISOString().slice(0, 16).replace("T", " "),
    desc: `${fmtDiskon(data)} • Exp ${fmtDate(data.exp)}`,
  });
});

// simpan perubahan waktu berlaku
btnSaveTime?.addEventListener("click", () => {
  if (currentVoucherIndex == null) return;
  const val = vEditTime?.value;
  if (!val) {
    vTimeMsg && (vTimeMsg.textContent = "Pilih tanggal & waktu berlaku.");
    return;
  }
  VOUCHERS[currentVoucherIndex].exp = val;
  vDetailExpText && (vDetailExpText.textContent = fmtDate(val));
  vTimeMsg && (vTimeMsg.textContent = "Tersimpan.");
  renderVoucherTable();
  setVoucherPanels("detail");
});

btnCancelTime?.addEventListener("click", () => {
  if (currentVoucherIndex == null) return;
  vEditTime && (vEditTime.value = VOUCHERS[currentVoucherIndex].exp || "");
  vTimeMsg && (vTimeMsg.textContent = "Dibatalkan.");
  setVoucherPanels("detail");
});

// ====== HAPUS VOUCHER (modal konfirmasi) ======
function openDeleteModal(code) {
  if (!modalDelete) return;
  mdCode && (mdCode.textContent = code || "-");
  modalDelete.classList.remove("hidden");
  modalDelete.setAttribute("aria-hidden", "false");
}
function closeDeleteModal() {
  if (!modalDelete) return;
  modalDelete.classList.add("hidden");
  modalDelete.setAttribute("aria-hidden", "true");
}

// tombol 🗑 di panel detail
btnDeleteVoucher?.addEventListener("click", () => {
  if (currentVoucherIndex == null) return;
  const code = VOUCHERS[currentVoucherIndex]?.kode || "-";
  openDeleteModal(code);
});

// tutup modal (backdrop / tombol X / tombol Batal dengan data-close="true")
modalDelete?.addEventListener("click", (e) => {
  if (e.target.dataset.close === "true") closeDeleteModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !modalDelete?.classList.contains("hidden")) {
    closeDeleteModal();
  }
});

// konfirmasi hapus
mdConfirm?.addEventListener("click", () => {
  if (currentVoucherIndex == null) return;
  const deleted = VOUCHERS[currentVoucherIndex]?.kode || "-";
  VOUCHERS.splice(currentVoucherIndex, 1);
  renderVoucherTable();
  setVoucherPanels("none");
  currentVoucherIndex = null;
  closeDeleteModal();

  addHistory("Voucher", {
    name: `${new Date().toISOString().slice(0, 10)} • Hapus voucher ${deleted}`,
    time: new Date().toISOString().slice(0, 16).replace("T", " "),
    desc: `Voucher ${deleted} dihapus`,
  });
});

// ================= TAMBAH/EDIT TEKNISI =================
document.addEventListener("click", (e) => {
  const addBtn = e.target.closest("#btnAddTech");
  if (!addBtn) return;

  const addTechForm = document.getElementById("addTechForm");
  const atPreview = document.getElementById("atPreview");
  editMode = false; // mode tambah baru
  addTechForm?.reset();
  if (atPreview) {
    atPreview.src = "";
    atPreview.style.background = "#e5e7eb";
  }
  showPage("tech-add");
});

const addTechForm = document.getElementById("addTechForm");
const atNama = document.getElementById("atNama");
const atDob = document.getElementById("atDob");
const atJabatan = document.getElementById("atJabatan");
const atEdu = document.getElementById("atEdu");
const atFoto = document.getElementById("atFoto");
const atPreview = document.getElementById("atPreview");
const atCancel = document.getElementById("atCancel");
const addTechBack = document.getElementById("addTechBack");

// field asal/domisili + alamat
const atAsal = document.getElementById("atAsal");
const atAlamatAsal = document.getElementById("atAlamatAsal");
const atDomisili = document.getElementById("atDomisili");
const atAlamatDom = document.getElementById("atAlamatDom");
const atCopyDom = document.getElementById("atCopyDom");

// foto preview
atFoto?.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) {
    atPreview && (atPreview.src = "");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    if (atPreview) atPreview.src = reader.result;
  };
  reader.readAsDataURL(file);
});

// tombol "Sama dengan Tempat Asal"
atCopyDom?.addEventListener("click", () => {
  if (atDomisili && atAsal) atDomisili.value = atAsal.value;
  if (atAlamatDom && atAlamatAsal) atAlamatDom.value = atAlamatAsal.value;
});

// batal / kembali
atCancel?.addEventListener("click", () => showPage("home"));
addTechBack?.addEventListener("click", () => showPage("home"));

// Prefill form saat Edit
function fillTechForm(tech = {}) {
  atNama && (atNama.value = tech.nama || "");
  atJabatan && (atJabatan.value = tech.jabatan || "");
  atEdu && (atEdu.value = tech.edu || "");

  if (atDob) {
    const isISO = /^\d{4}-\d{2}-\d{2}$/.test(tech.dob || "");
    atDob.value = isISO ? tech.dob : "";
  }

  atAsal && (atAsal.value = tech.asal || "");
  atAlamatAsal && (atAlamatAsal.value = tech.alamatAsal || "");
  atDomisili && (atDomisili.value = tech.domisili || "");
  atAlamatDom && (atAlamatDom.value = tech.alamatDom || "");

  if (atPreview) {
    atPreview.src = tech.foto || "";
    if (!tech.foto) atPreview.style.background = "#e5e7eb";
  }
}

// klik tombol Update di detail teknisi
document.getElementById("btnEditTech")?.addEventListener("click", () => {
  if (currentTechIndex == null) return;
  const tech = TECHS[currentTechIndex];
  editMode = true;
  fillTechForm(tech);
  showPage("tech-add");
});

// submit tambah teknisi -> API (create-only)
addTechForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    nama: (atNama?.value || "").trim(),
    jabatan: (atJabatan?.value || "").trim(),
    status: "available",
    dob: atDob?.value || "",
    edu: atEdu?.value || "",
    foto_base64:
      atPreview?.src && atPreview.src.startsWith("data:")
        ? atPreview.src
        : null,
    asal: (atAsal?.value || "").trim(),
    alamat_asal: (atAlamatAsal?.value || "").trim(),
    domisili: (atDomisili?.value || "").trim(),
    alamat_dom: (atAlamatDom?.value || "").trim(),
  };

  if (!payload.nama || !payload.jabatan || !payload.dob) {
    alert("Nama, Tanggal Lahir, dan Jabatan wajib diisi.");
    return;
  }

  try {
    await api(`/technicians_add.php`, { method: "POST", body: payload });
    await fetchTechnicians(); // sync ulang
    const item = TECHS.find((t) => t.nama === payload.nama) || TECHS[0];
    if (item) renderTechDetail(item);
    showPage("tech");
  } catch (err) {
    alert("Gagal menyimpan teknisi: " + err.message);
  }
});

// ================= HISTORY AS FOLDER =================
const fsGrid = document.getElementById("fsGrid");
const fsUp = document.getElementById("fsUp");
const fsBreadcrumb = document.getElementById("fsBreadcrumb");

// Root: 3 folder utama (Inventory, Transaksi, Voucher)
const HISTORY_FS = {
  type: "folder",
  name: "root",
  children: [
    {
      type: "folder",
      name: "Inventory",
      children: [
        {
          type: "folder",
          name: "Stok",
          children: [
            {
              type: "file",
              name: "2025-10-11 • Update stok Thermistor +10",
              time: "2025-10-11 15:12",
              desc: "Gudang Pusat • Thermistor +10",
            },
            {
              type: "file",
              name: "2025-10-08 • Koreksi stok Fan Motor -1",
              time: "2025-10-08 11:04",
              desc: "Workshop A • Fan Motor 1/4HP -1",
            },
          ],
        },
        {
          type: "folder",
          name: "Barang Masuk/Keluar",
          children: [
            {
              type: "file",
              name: "2025-10-07 • Barang masuk Pipa 3/8 20m",
              time: "2025-10-07 09:30",
              desc: "Gudang Pusat • Pipa Tembaga 3/8 +20m",
            },
          ],
        },
      ],
    },
    {
      type: "folder",
      name: "Transaksi",
      children: [
        {
          type: "file",
          name: "2025-10-12 • #TRX-1021 • CV Mawar",
          time: "2025-10-12 09:22",
          desc: "Total Rp 920.000",
        },
        {
          type: "file",
          name: "2025-10-12 • #TRX-1020 • Bpk Rudi",
          time: "2025-10-12 08:10",
          desc: "Total Rp 380.000",
        },
        {
          type: "file",
          name: "2025-10-09 • Hapus transaksi #TRX-1018",
          time: "2025-10-09 17:41",
          desc: "Dihapus oleh Admin 1 • Alasan: duplikat",
        },
      ],
    },
    {
      type: "folder",
      name: "Voucher",
      children: [
        {
          type: "file",
          name: "2025-10-11 • Buat voucher ANNUAL25",
          time: "2025-10-11 14:55",
          desc: "Diskon 25% • Exp 2025-10-31 00:00",
        },
        {
          type: "file",
          name: "2025-10-10 • Pengaturan waktu HEMAT10",
          time: "2025-10-10 16:03",
          desc: "Exp 2025-12-31 00:00",
        },
      ],
    },
  ],
};

let fsPath = []; // contoh [1] = root/Transaksi

function getNode(path) {
  let node = HISTORY_FS;
  for (const idx of path) {
    node = (node.children || [])[idx];
  }
  return node;
}
function buildBreadcrumb(path) {
  const parts = [];
  let node = HISTORY_FS;
  parts.push(`<span class="crumb">History</span>`);
  path.forEach((idx) => {
    node = node.children[idx];
    parts.push(
      `<span class="sep">/</span><span class="crumb">${node.name}</span>`
    );
  });
  fsBreadcrumb && (fsBreadcrumb.innerHTML = parts.join(""));
}
function renderFs() {
  if (!fsGrid) return;
  const here = getNode(fsPath);
  buildBreadcrumb(fsPath);

  const items = here.children || [];
  if (!items.length) {
    fsGrid.innerHTML = `<div class="fs-item" style="pointer-events:none">
      <div class="fs-icon">📭</div>
      <div class="fs-name">Kosong</div>
      <div class="fs-meta">Tidak ada item</div>
    </div>`;
    return;
  }
  fsGrid.innerHTML = items
    .map((it, i) => {
      const isFolder = it.type === "folder";
      const icon = isFolder ? "📁" : "📄";
      const meta = isFolder
        ? `${(it.children || []).length} item`
        : it.time || "";
      return `
      <div class="fs-item ${it.type}" data-idx="${i}" tabindex="0" role="button" aria-label="${it.type} ${it.name}">
        <div class="fs-icon">${icon}</div>
        <div class="fs-name" title="${it.name}">${it.name}</div>
        <div class="fs-meta">${meta}</div>
      </div>`;
    })
    .join("");
}
function openFsItem(idx) {
  const here = getNode(fsPath);
  const it = (here.children || [])[idx];
  if (!it) return;
  if (it.type === "folder") {
    fsPath.push(idx);
    renderFs();
  } else {
    const m = document.getElementById("fsPreview");
    const close = () => {
      if (!m) return;
      m.classList.add("hidden");
      m.setAttribute("aria-hidden", "true");
    };
    document.getElementById("fsPrevTitle").textContent = "Detail History";
    document.getElementById("fsPrevName").textContent = it.name || "-";
    document.getElementById("fsPrevTime").textContent = it.time || "-";
    document.getElementById("fsPrevDesc").textContent = it.desc || "-";
    m.classList.remove("hidden");
    m.setAttribute("aria-hidden", "false");
    m.addEventListener("click", (e) => {
      if (e.target.dataset.close === "true") close();
    });
    document.addEventListener("keydown", function esc(e) {
      if (e.key === "Escape") {
        close();
        document.removeEventListener("keydown", esc);
      }
    });
  }
}
function getRootFolderByName(name) {
  return (HISTORY_FS.children || []).find(
    (c) => c.type === "folder" && c.name === name
  );
}
function addHistory(folderName, { name, time, desc }) {
  const folder = getRootFolderByName(folderName);
  if (!folder) return;
  (folder.children ||= []).unshift({ type: "file", name, time, desc });
  const here = getNode(fsPath);
  if (here === folder) renderFs();
}
function goToHistoryFolder(folderName) {
  fsPath = [];
  const idx = (HISTORY_FS.children || []).findIndex(
    (c) => c.type === "folder" && c.name === folderName
  );
  if (idx >= 0) {
    fsPath.push(idx);
  }
  renderFs();
}
fsGrid?.addEventListener("click", (e) => {
  const card = e.target.closest(".fs-item");
  if (!card) return;
  openFsItem(Number(card.dataset.idx));
});
fsGrid?.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const card = e.target.closest(".fs-item");
  if (!card) return;
  e.preventDefault();
  openFsItem(Number(card.dataset.idx));
});
fsUp?.addEventListener("click", () => {
  if (!fsPath.length) return;
  fsPath.pop();
  renderFs();
});
if (document.getElementById("page-history")) renderFs();

// ================= Data dummy lain =================
const trxList = document.getElementById("trxList");
const historyList = document.getElementById("historyList");

const trxData = [
  { id: "#TRX-1021", pelanggan: "CV Mawar", total: 920000, waktu: "09:22" },
  { id: "#TRX-1020", pelanggan: "Bpk Rudi", total: 380000, waktu: "08:10" },
  { id: "#TRX-1019", pelanggan: "Ibu Tika", total: 510000, waktu: "Kemarin" },
];

const historyData = [
  "User admin login (16:03)",
  "Update stok Thermistor +10 (15:12)",
  "Buat transaksi #TRX-1020 (14:55)",
];

trxList &&
  (trxList.innerHTML = trxData
    .map(
      (t) =>
        `<li>${t.id} • ${t.pelanggan} • <strong>Rp ${t.total.toLocaleString(
          "id-ID"
        )}</strong> • ${t.waktu}</li>`
    )
    .join(""));

historyList &&
  (historyList.innerHTML = historyData.map((h) => `<li>${h}</li>`).join(""));

// =============== Submenu Transaksi (inject dinamis) ===============
(function buildTrxSubmenu() {
  if (!menu) return;
  const trxBtn = menu.querySelector('.item[data-page="transaksi"]');
  if (!trxBtn) return;

  if (document.getElementById("submenu-transaksi")) return;

  const wrap = document.createElement("div");
  wrap.id = "submenu-transaksi";
  wrap.style.display = "none";
  wrap.style.marginLeft = "32px";

  const mkBtn = (label, sub) => {
    const b = document.createElement("button");
    b.className = "item";
    b.dataset.sub = sub;
    b.type = "button";
    b.innerHTML = `<span class="icon">↳</span> <span>${label}</span>`;
    return b;
  };

  wrap.appendChild(mkBtn("Transaksi", "trx-main"));
  wrap.appendChild(mkBtn("History", "trx-history"));
  wrap.appendChild(mkBtn("Penghapusan Transaksi", "trx-delete"));

  trxBtn.insertAdjacentElement("afterend", wrap);

  function onKeydown(e) {
    if (e.key === "ArrowRight" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleTrxSubmenu(true);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      toggleTrxSubmenu(false);
    }
  }
  trxBtn.addEventListener("keydown", onKeydown);
})();

function toggleTrxSubmenu(forceOpen) {
  const sm = document.getElementById("submenu-transaksi");
  if (!sm) return;
  if (typeof forceOpen === "boolean") {
    sm.style.display = forceOpen ? "block" : "none";
    return;
  }
  sm.style.display = sm.style.display === "none" ? "block" : "none";
}

// ====== Transaksi Baru (Invoice) ======
(function () {
  const openBtn = document.getElementById("btnTrxNew");
  const m = document.getElementById("trxNewModal");
  if (!m) return;

  const backdrop = m.querySelector(".modal__backdrop");
  const btnClose = document.getElementById("trxNewClose");
  const btnSave = document.getElementById("trxNewSave");
  const addRowBtn = document.getElementById("trxAddRow");
  const tbody = document.getElementById("trxItemsBody");
  const elTotal = document.getElementById("t_total");
  const elGrand = document.getElementById("t_grand");
  const elDiskon = document.getElementById("t_diskon");

  const currency = (n) => "Rp " + (Number(n) || 0).toLocaleString("id-ID");

  function open() {
    tbody.innerHTML = "";
    for (let i = 0; i < 6; i++) addRow();
    elDiskon.value = 0;
    calc();
    m.classList.remove("hidden");
    m.setAttribute("aria-hidden", "false");
  }
  function close() {
    m.classList.add("hidden");
    m.setAttribute("aria-hidden", "true");
  }

  window.openTrxModal = open;
  window.closeTrxModal = close;

  function addRow(data = {}) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><input type="text" class="t-name" placeholder="Nama barang / jasa" style="width:100%"></td>
      <td><input type="number" class="t-qty" min="0" value="${
        data.qty ?? ""
      }" style="width:100%"></td>
      <td><input type="number" class="t-price" min="0" value="${
        data.price ?? ""
      }" style="width:100%"></td>
      <td class="t-line">Rp 0</td>
      <td style="text-align:center">
        <button type="button" class="back-btn icon-only t-del" aria-label="Hapus">🗑</button>
      </td>
    `;
    tbody.appendChild(tr);
    tr.querySelector(".t-qty").addEventListener("input", calc);
    tr.querySelector(".t-price").addEventListener("input", calc);
    tr.querySelector(".t-del").addEventListener("click", () => {
      tr.remove();
      calc();
    });
  }

  function calc() {
    let total = 0;
    tbody.querySelectorAll("tr").forEach((tr) => {
      const qty = Number(tr.querySelector(".t-qty")?.value || 0);
      const price = Number(tr.querySelector(".t-price")?.value || 0);
      const line = qty * price;
      tr.querySelector(".t-line").textContent = currency(line);
      total += line;
    });
    elTotal.textContent = currency(total);
    const diskon = Number(elDiskon.value || 0);
    elGrand.textContent = currency(Math.max(total - diskon, 0));
  }

  openBtn?.addEventListener("click", open);
  backdrop?.addEventListener("click", close);
  btnClose?.addEventListener("click", close);
  m.addEventListener("click", (e) => {
    if (e.target.dataset.close === "true") close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !m.classList.contains("hidden")) close();
  });
  addRowBtn.addEventListener("click", () => addRow());
  elDiskon.addEventListener("input", calc);

  btnSave.addEventListener("click", () => {
    const tanggal =
      document.getElementById("t_tanggal")?.value ||
      new Date().toISOString().slice(0, 10);
    const noinv = document.getElementById("t_noinv")?.value || "(tanpa no)";
    addHistory("Transaksi", {
      name: `${tanggal} • ${noinv}`,
      time: new Date().toISOString().slice(0, 16).replace("T", " "),
      desc: `Grand Total ${elGrand.textContent}`,
    });
    close();
    showPage("history");
    goToHistoryFolder?.("Transaksi");
  });
})();
