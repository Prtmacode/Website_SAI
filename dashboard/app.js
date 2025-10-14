// ================= Sidebar toggle (mobile) =================
const sidebar = document.getElementById("sidebar");
const hamburger = document.getElementById("hamburger");
hamburger?.addEventListener("click", () => sidebar.classList.toggle("open"));

// ================= Routing sederhana antar page =================
const menu = document.getElementById("menu");
const pageTitle = document.getElementById("pageTitle");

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
  };
  if (pageTitle) pageTitle.textContent = titleMap[name] ?? "Dashboard";

  localStorage.setItem("sai_last_page", name);
  sidebar?.classList.remove("open");
}

menu?.addEventListener("click", (e) => {
  const btn = e.target.closest(".item");
  if (!btn) return;
  showPage(btn.dataset.page);
});

// restore last page
showPage(localStorage.getItem("sai_last_page") || "home");

// ================= Nama admin & tombol stat =================
const storedName = sessionStorage.getItem("sai_admin_name") || "Admin 1";
const adminNameEl = document.getElementById("adminName");
if (adminNameEl) adminNameEl.textContent = storedName;

document.querySelectorAll(".stat[data-go]").forEach((btn) => {
  btn.addEventListener("click", () => showPage(btn.dataset.go));
});

// ================== Teknisi: data, render, search & filter ==================
const techList = document.getElementById("techList");
const techSearch = document.getElementById("techSearch");
const techSort = document.getElementById("techSort");

// Data teknisi (lengkap) — bisa kamu ganti dari API nanti
const TECHS = [
  {
    nama: "Fajar Pratama",
    jabatan: "Teknisi",
    status: "available",
    dob: "12 Mei 1996",
    history: ["Pasang AC 1PK • 10/10/2025", "Service berkala • 08/10/2025"],
  },
  {
    nama: "Rizky Saputra",
    jabatan: "Teknisi Senior",
    status: "busy",
    dob: "03 Mar 1992",
    history: [
      "Cek kebocoran freon • 07/10/2025",
      "Ganti kapasitor • 05/10/2025",
    ],
  },
  {
    nama: "Ahmad Rafi",
    jabatan: "Teknisi",
    status: "available",
    dob: "22 Feb 1998",
    history: ["Pemasangan ducting • 06/10/2025"],
  },
  {
    nama: "Bagus Wirawan",
    jabatan: "Teknisi Lapangan",
    status: "busy",
    dob: "14 Jul 1995",
    history: ["Perbaikan PCB • 04/10/2025"],
  },
  {
    nama: "Dewi Rahma",
    jabatan: "Teknisi AC Split",
    status: "available",
    dob: "11 Nov 1997",
    history: ["Inspeksi unit kantor • 03/10/2025"],
  },
  {
    nama: "Sari Putri",
    jabatan: "Asisten Teknisi",
    status: "available",
    dob: "28 Agu 2000",
    history: ["Bantu instalasi pipa tembaga • 02/10/2025"],
  },
];

const statusLabel = (s) => (s === "available" ? "Available" : "On Job");

/**
 * filterKey:
 *  ""           -> semua
 *  "teknisi"    -> jabatan mengandung "teknisi" tapi bukan "asisten"
 *  "asisten"    -> jabatan mengandung "asisten"
 *  "available"  -> status available
 *  "onjob"      -> status busy
 */
function renderTechs({ q = "", filterKey = "" } = {}) {
  if (!techList) return;
  const keyword = q.trim().toLowerCase();

  let rows = TECHS.filter((t) => {
    const matchName = !keyword || t.nama.toLowerCase().includes(keyword);

    let matchFilter = true;
    const jab = t.jabatan.toLowerCase();
    if (filterKey === "teknisi") {
      matchFilter = jab.includes("teknisi") && !jab.includes("asisten");
    } else if (filterKey === "asisten") {
      matchFilter = jab.includes("asisten");
    } else if (filterKey === "available") {
      matchFilter = t.status === "available";
    } else if (filterKey === "onjob") {
      matchFilter = t.status === "busy";
    }

    return matchName && matchFilter;
  });

  rows.sort((a, b) => a.nama.localeCompare(b.nama, "id"));

  techList.innerHTML = rows
    .map((t) => {
      const idx = TECHS.indexOf(t);
      return `
        <div class="tech-card" data-idx="${idx}" tabindex="0" role="button" aria-label="Lihat detail ${
        t.nama
      }">
          <div class="tech-left">
            <div class="avatar-lg" aria-hidden="true"></div>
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

// Render awal & bind kontrol
renderTechs();
techSearch?.addEventListener("input", (e) => {
  renderTechs({ q: e.target.value, filterKey: techSort?.value || "" });
});
techSort?.addEventListener("change", (e) => {
  renderTechs({ q: techSearch?.value || "", filterKey: e.target.value });
});

// ====== Detail Teknisi ======
function renderTechDetail(t) {
  // header
  const nameEl = document.getElementById("tdName");
  const roleEl = document.getElementById("tdRole");
  const badge = document.getElementById("tdStatus");
  nameEl && (nameEl.textContent = t.nama);
  roleEl && (roleEl.textContent = t.jabatan);
  if (badge) {
    badge.textContent = statusLabel(t.status);
    badge.className =
      "availability " + (t.status === "available" ? "available" : "busy");
  }

  // biodata
  const nm = document.getElementById("tdNamaValue");
  const dob = document.getElementById("tdDob");
  const jab = document.getElementById("tdJabatan");
  nm && (nm.textContent = t.nama);
  dob && (dob.textContent = t.dob || "-");
  jab && (jab.textContent = t.jabatan);

  // history
  const ul = document.getElementById("tdHistory");
  if (ul) {
    ul.innerHTML = t.history?.length
      ? t.history.map((h) => `<li>${h}</li>`).join("")
      : "<li>Belum ada riwayat.</li>";
  }
}

// Delegasi event: klik/Enter/Space pada kartu => buka detail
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

// Tombol kembali di halaman detail
document
  .querySelector("#page-tech .back-btn")
  ?.addEventListener("click", (e) => {
    showPage(e.currentTarget.dataset.go || "home");
  });

// ================= Inventory: Excel-like + Search =================
const inventoryRows = document.getElementById("inventoryRows");
const invSearch = document.getElementById("invSearch");
const invCount = document.getElementById("invCount");

const inventoryData = [
  { nama: "Freon R32 3kg", jumlah: 12, qty: "Tabung", lokasi: "Gudang Pusat" },
  { nama: "Kapasitor 35µF", jumlah: 2, qty: "Pcs", lokasi: "Gudang Pusat" },
  { nama: "Thermistor", jumlah: 14, qty: "Pcs", lokasi: "Workshop A" },
  { nama: "PCB Indoor AC", jumlah: 3, qty: "Unit", lokasi: "Gudang Cabang" },
  { nama: "Fan Motor 1/4HP", jumlah: 7, qty: "Unit", lokasi: "Workshop A" },
  {
    nama: "Pipa Tembaga 1/4",
    jumlah: 45,
    qty: "Meter",
    lokasi: "Gudang Pusat",
  },
  {
    nama: "Pipa Tembaga 3/8",
    jumlah: 30,
    qty: "Meter",
    lokasi: "Gudang Pusat",
  },
  {
    nama: "Refrigerant R410",
    jumlah: 5,
    qty: "Tabung",
    lokasi: "Gudang Cabang",
  },
  {
    nama: "Kabel NYM 2x1.5mm",
    jumlah: 120,
    qty: "Meter",
    lokasi: "Gudang Pusat",
  },
  { nama: 'Drain Hose 3/4"', jumlah: 60, qty: "Meter", lokasi: "Gudang Pusat" },
];

function renderInventory(filterText = "") {
  if (!inventoryRows) return;
  const q = filterText.trim().toLowerCase();

  const rows = inventoryData.filter(
    (it) =>
      !q ||
      it.nama.toLowerCase().includes(q) ||
      String(it.jumlah).includes(q) ||
      it.qty.toLowerCase().includes(q) ||
      it.lokasi.toLowerCase().includes(q)
  );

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

renderInventory();
invSearch?.addEventListener("input", (e) => renderInventory(e.target.value));

// ================= Data dummy lain (Transaksi, Voucher, History) =================
const trxList = document.getElementById("trxList");
const voucherRows = document.getElementById("voucherRows");
const historyList = document.getElementById("historyList");

const trxData = [
  { id: "#TRX-1021", pelanggan: "CV Mawar", total: 920000, waktu: "09:22" },
  { id: "#TRX-1020", pelanggan: "Bpk Rudi", total: 380000, waktu: "08:10" },
  { id: "#TRX-1019", pelanggan: "Ibu Tika", total: 510000, waktu: "Kemarin" },
];

const voucherData = [
  { kode: "HEMAT10", diskon: "10%", berlaku: "2025-12-31", status: "Aktif" },
  {
    kode: "ANNUAL25",
    diskon: "25%",
    berlaku: "2025-10-31",
    status: "Akan habis",
  },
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

voucherRows &&
  (voucherRows.innerHTML = voucherData
    .map(
      (v) =>
        `<tr><td>${v.kode}</td><td>${v.diskon}</td><td>${v.berlaku}</td><td>${v.status}</td></tr>`
    )
    .join(""));

historyList &&
  (historyList.innerHTML = historyData.map((h) => `<li>${h}</li>`).join(""));
