/* ════════════════════════════════════════════════════════
   SYARIAH GROUP – script.js
   Fitur: Katalog produk, Keranjang, Checkout, Google Sheets
   ════════════════════════════════════════════════════════

   ╔══════════════════════════════════════════════════════╗
   ║  KONFIGURASI – Edit bagian ini sesuai kebutuhan Anda ║
   ╚══════════════════════════════════════════════════════╝
*/

const CONFIG = {
  // ── WhatsApp (gunakan format internasional tanpa +)
  waNumber: "6281234567890",           // ← Ganti nomor WhatsApp Anda

  // ── Google Sheets via Apps Script Web App
  // Cara setup: lihat README di bawah ini ↓
  sheetsWebAppUrl: "PASTE_APPS_SCRIPT_URL_DISINI",

  // ── Info pembayaran per metode
  payment: {
    QRIS:  { label: "QRIS",  account: "Scan QR di atas",              instruction: "Scan QRIS di bawah ini:" },
    GoPay: { label: "GoPay", account: "0812-3456-7890 (Syariah Group)", instruction: "Transfer GoPay ke nomor:" },
    OVO:   { label: "OVO",   account: "0812-3456-7890 (Syariah Group)", instruction: "Transfer OVO ke nomor:" },
  },
};

/* ════════════════════════════════════════════════════════
   DATA PRODUK
   – Ganti gambar dengan URL foto produk asli Anda
   – Tambah / hapus produk sesuai stok
   ════════════════════════════════════════════════════════ */
const PRODUCTS = [
  {
    id: 1,
    name: "Gamis Athena",
    category: "gamis",
    badge: "Terlaris",
    desc: "Bahan crinkle airflow, anti kusut, adem. Cocok untuk aktivitas harian & kondangan.",
    price: 185000,
    sizes: ["S","M","L","XL","XXL"],
    img: "https://images.unsplash.com/photo-1594938298603-c8148c4b4f8e?w=400&q=80",
  },
  {
    id: 2,
    name: "Gamis Medina",
    category: "gamis",
    badge: "Baru",
    desc: "Bahan wolfis premium, jatuh elegan. Tersedia warna earth tone pilihan.",
    price: 210000,
    sizes: ["M","L","XL","XXL"],
    img: "https://images.unsplash.com/photo-1607013407627-6ee814329547?w=400&q=80",
  },
  {
    id: 3,
    name: "Tunik Rania",
    category: "tunik",
    badge: "",
    desc: "Tunik polos bahan linen premium, nyaman dipakai seharian. Cocok dipadukan celana atau rok.",
    price: 120000,
    sizes: ["S","M","L","XL"],
    img: "https://images.unsplash.com/photo-1632149877166-f75d49000351?w=400&q=80",
  },
  {
    id: 4,
    name: "Set Twinset Baiti",
    category: "set",
    badge: "Eksklusif",
    desc: "Satu paket: atasan + rok panjang matching. Tampil rapi & syar'i sekaligus.",
    price: 275000,
    sizes: ["M","L","XL"],
    img: "https://images.unsplash.com/photo-1585487000160-6ebcfceb0d03?w=400&q=80",
  },
  {
    id: 5,
    name: "Hijab Pashmina Silk",
    category: "hijab",
    badge: "",
    desc: "Bahan satin silk anti kusut. Lembut di kulit, mudah dibentuk. Tersedia 12 warna.",
    price: 65000,
    sizes: ["OneSize"],
    img: "https://images.unsplash.com/photo-1583623025817-d180a2221d0a?w=400&q=80",
  },
  {
    id: 6,
    name: "Gamis Zahra Bordir",
    category: "gamis",
    badge: "Premium",
    desc: "Gamis bordir tangan detail halus. Tampil mewah untuk acara spesial & lamaran.",
    price: 350000,
    sizes: ["M","L","XL"],
    img: "https://images.unsplash.com/photo-1584302179602-e4c3d3fd629d?w=400&q=80",
  },
  {
    id: 7,
    name: "Tunik Batik Nusantara",
    category: "tunik",
    badge: "Lokal",
    desc: "Tunik batik cap motif khas Jawa Timur. Bangga memakai produk lokal berkualitas.",
    price: 145000,
    sizes: ["S","M","L","XL","XXL"],
    img: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=400&q=80",
  },
  {
    id: 8,
    name: "Hijab Segiempat Voal",
    category: "hijab",
    badge: "",
    desc: "Voal laser cut motif, ringan & berkarakter. Cocok untuk kerja & aktivitas formal.",
    price: 85000,
    sizes: ["OneSize"],
    img: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=400&q=80",
  },
];

/* ════════════════════════════════════════════════════════
   STATE
   ════════════════════════════════════════════════════════ */
let cart = [];
let activeFilter = "all";

/* ════════════════════════════════════════════════════════
   HELPER FUNCTIONS
   ════════════════════════════════════════════════════════ */
function formatRupiah(num) {
  return "Rp " + num.toLocaleString("id-ID");
}

function generateOrderId() {
  const ts  = Date.now().toString(36).toUpperCase();
  const rnd = Math.random().toString(36).slice(2,5).toUpperCase();
  return `SG-${ts}-${rnd}`;
}

function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2800);
}

/* ════════════════════════════════════════════════════════
   RENDER PRODUK
   ════════════════════════════════════════════════════════ */
function renderProducts(filter = "all") {
  const grid = document.getElementById("productGrid");
  const list = filter === "all" ? PRODUCTS : PRODUCTS.filter(p => p.category === filter);

  grid.innerHTML = list.map(p => `
    <div class="product-card" data-id="${p.id}">
      <div class="product-img-wrap">
        <img src="${p.img}" alt="${p.name}" loading="lazy" />
        ${p.badge ? `<span class="product-badge">${p.badge}</span>` : ""}
      </div>
      <div class="product-info">
        <span class="product-category">${p.category}</span>
        <h3 class="product-name">${p.name}</h3>
        <p class="product-desc">${p.desc}</p>
        <div class="product-sizes" data-pid="${p.id}">
          ${p.sizes.map((s,i) => `
            <span class="size-badge${i===0?" selected":""}" data-size="${s}">${s}</span>
          `).join("")}
        </div>
        <div class="product-footer">
          <span class="product-price">${formatRupiah(p.price)}</span>
          <button class="add-cart-btn" data-id="${p.id}">+ Keranjang</button>
        </div>
      </div>
    </div>
  `).join("");

  // Size selection
  grid.querySelectorAll(".product-sizes").forEach(wrap => {
    wrap.querySelectorAll(".size-badge").forEach(badge => {
      badge.addEventListener("click", () => {
        wrap.querySelectorAll(".size-badge").forEach(b => b.classList.remove("selected"));
        badge.classList.add("selected");
      });
    });
  });

  // Add to cart buttons
  grid.querySelectorAll(".add-cart-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const id   = parseInt(btn.dataset.id);
      const card = grid.querySelector(`.product-card[data-id="${id}"]`);
      const sel  = card.querySelector(".size-badge.selected");
      const size = sel ? sel.dataset.size : "M";
      addToCart(id, size);
    });
  });
}

/* ════════════════════════════════════════════════════════
   CART LOGIC
   ════════════════════════════════════════════════════════ */
function addToCart(productId, size) {
  const product = PRODUCTS.find(p => p.id === productId);
  if (!product) return;

  const key   = `${productId}-${size}`;
  const exist = cart.find(c => c.key === key);

  if (exist) {
    exist.qty += 1;
    showToast(`${product.name} (${size}) ditambahkan ✓`);
  } else {
    cart.push({ key, product, size, qty: 1 });
    showToast(`${product.name} (${size}) masuk keranjang ✓`);
  }
  updateCartUI();
}

function removeFromCart(key) {
  cart = cart.filter(c => c.key !== key);
  updateCartUI();
}

function getTotal() {
  return cart.reduce((sum, c) => sum + c.product.price * c.qty, 0);
}

function updateCartUI() {
  // Count badge
  const count = cart.reduce((sum, c) => sum + c.qty, 0);
  document.getElementById("cartCount").textContent = count;

  // Cart items
  const itemsEl = document.getElementById("cartItems");
  if (cart.length === 0) {
    itemsEl.innerHTML = `<p class="cart-empty">Keranjang masih kosong.</p>`;
  } else {
    itemsEl.innerHTML = cart.map(c => `
      <div class="cart-item">
        <img class="cart-item-img" src="${c.product.img}" alt="${c.product.name}" />
        <div class="cart-item-info">
          <div class="cart-item-name">${c.product.name}</div>
          <div class="cart-item-size">Ukuran: ${c.size} | Qty: ${c.qty}</div>
          <div class="cart-item-price">${formatRupiah(c.product.price * c.qty)}</div>
        </div>
        <button class="cart-item-remove" data-key="${c.key}">✕</button>
      </div>
    `).join("");

    itemsEl.querySelectorAll(".cart-item-remove").forEach(btn => {
      btn.addEventListener("click", () => removeFromCart(btn.dataset.key));
    });
  }

  document.getElementById("cartTotal").textContent = formatRupiah(getTotal());
}

/* ════════════════════════════════════════════════════════
   CHECKOUT MODAL
   ════════════════════════════════════════════════════════ */
function openCheckout() {
  if (cart.length === 0) { showToast("Keranjang masih kosong!"); return; }

  // Order Summary
  const summary = document.getElementById("orderSummary");
  summary.innerHTML = cart.map(c => `
    <div class="order-summary-item">
      <span>${c.product.name} (${c.size}) ×${c.qty}</span>
      <span>${formatRupiah(c.product.price * c.qty)}</span>
    </div>
  `).join("") + `
    <div class="order-summary-total">
      <span>Total Pembayaran</span>
      <span>${formatRupiah(getTotal())}</span>
    </div>
  `;

  closeCart();
  document.getElementById("checkoutOverlay").classList.add("open");
}

function closeCheckout() {
  document.getElementById("checkoutOverlay").classList.remove("open");
}

/* ════════════════════════════════════════════════════════
   PAYMENT METHOD SWITCH
   ════════════════════════════════════════════════════════ */
function updatePaymentInfo(method) {
  const info = CONFIG.payment[method];
  document.getElementById("paymentInstruction").textContent = info.instruction;
  document.getElementById("paymentAccount").textContent     = info.account;

  const qrisBox = document.getElementById("qrisBox");
  if (method === "QRIS") {
    qrisBox.style.display = "block";
  } else {
    qrisBox.style.display = "none";
  }
}

document.querySelectorAll('input[name="payment"]').forEach(radio => {
  radio.addEventListener("change", () => updatePaymentInfo(radio.value));
});

/* ════════════════════════════════════════════════════════
   SUBMIT ORDER
   ════════════════════════════════════════════════════════ */
async function submitOrder() {
  const name    = document.getElementById("custName").value.trim();
  const phone   = document.getElementById("custPhone").value.trim();
  const address = document.getElementById("custAddress").value.trim();
  const note    = document.getElementById("custNote").value.trim();
  const method  = document.querySelector('input[name="payment"]:checked').value;

  // Validasi
  if (!name || !phone || !address) {
    showToast("⚠️ Harap lengkapi semua field wajib!");
    return;
  }
  if (!/^08\d{8,11}$/.test(phone)) {
    showToast("⚠️ Nomor WhatsApp tidak valid!");
    return;
  }

  const orderId = generateOrderId();
  const total   = getTotal();
  const now     = new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" });

  const orderData = {
    orderId,
    timestamp   : now,
    name,
    phone,
    address,
    note,
    paymentMethod: method,
    items       : cart.map(c => `${c.product.name} (${c.size}) x${c.qty}`).join("; "),
    total,
  };

  // ── UI Loading
  const btn = document.getElementById("submitOrderBtn");
  btn.innerHTML = `<span class="spinner"></span>Memproses...`;
  btn.disabled = true;

  // ── Kirim ke Google Sheets
  await saveToSheets(orderData);

  // ── Buka WhatsApp konfirmasi
  const waMsg = buildWAMessage(orderData);
  document.getElementById("waConfirmBtn").href =
    `https://wa.me/${CONFIG.waNumber}?text=${encodeURIComponent(waMsg)}`;

  // ── Tampilkan sukses
  document.getElementById("successName").textContent    = name;
  document.getElementById("successOrderId").textContent = orderId;

  btn.innerHTML = "Konfirmasi Pesanan";
  btn.disabled  = false;

  closeCheckout();
  document.getElementById("successOverlay").classList.add("open");

  // Reset
  cart = [];
  updateCartUI();
  document.getElementById("custName").value    = "";
  document.getElementById("custPhone").value   = "";
  document.getElementById("custAddress").value = "";
  document.getElementById("custNote").value    = "";
}

function buildWAMessage(order) {
  return `Assalamualaikum, Syariah Group 🌿

Saya ingin konfirmasi pesanan:

🧾 ID Pesanan: ${order.orderId}
👤 Nama     : ${order.name}
📱 WhatsApp : ${order.phone}
📦 Produk   : ${order.items}
💰 Total    : ${formatRupiah(order.total)}
💳 Bayar via: ${order.paymentMethod}
📍 Alamat   : ${order.address}
${order.note ? `📝 Catatan  : ${order.note}` : ""}

Bukti bayar saya lampirkan di sini.
Terima kasih 🙏`;
}

/* ════════════════════════════════════════════════════════
   GOOGLE SHEETS INTEGRATION
   ════════════════════════════════════════════════════════

   CARA SETUP (5 menit):
   1. Buka Google Sheets → buat spreadsheet baru
   2. Buat header di baris 1:
      Timestamp | ID Pesanan | Nama | WhatsApp | Alamat | Catatan |
      Metode Bayar | Produk | Total | Status
   3. Klik Extensions → Apps Script
   4. Hapus kode lama, paste kode Apps Script di bawah:
   ─────────────────────────────────────────────────────────
   function doPost(e) {
     try {
       var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
       var data  = JSON.parse(e.postData.contents);
       sheet.appendRow([
         data.timestamp, data.orderId, data.name, data.phone,
         data.address, data.note || "-", data.paymentMethod,
         data.items, "Rp " + data.total.toLocaleString(), "Baru"
       ]);
       return ContentService
         .createTextOutput(JSON.stringify({status:"ok"}))
         .setMimeType(ContentService.MimeType.JSON);
     } catch(err) {
       return ContentService
         .createTextOutput(JSON.stringify({status:"error", msg:err.toString()}))
         .setMimeType(ContentService.MimeType.JSON);
     }
   }
   ─────────────────────────────────────────────────────────
   5. Deploy → New Deployment → Web App
      - Execute as: Me
      - Who can access: Anyone
   6. Copy URL deployment-nya
   7. Paste URL tersebut di CONFIG.sheetsWebAppUrl di atas
   ════════════════════════════════════════════════════════ */
async function saveToSheets(orderData) {
  if (CONFIG.sheetsWebAppUrl === "PASTE_APPS_SCRIPT_URL_DISINI") {
    console.warn("Google Sheets belum dikonfigurasi. Lihat instruksi di script.js");
    return; // Lanjut tanpa error
  }
  try {
    await fetch(CONFIG.sheetsWebAppUrl, {
      method : "POST",
      mode   : "no-cors",               // Apps Script memerlukan no-cors
      headers: { "Content-Type": "application/json" },
      body   : JSON.stringify(orderData),
    });
    console.log("✅ Order tersimpan ke Google Sheets:", orderData.orderId);
  } catch (err) {
    console.error("❌ Gagal simpan ke Sheets:", err);
    // Tidak memblokir proses order
  }
}

/* ════════════════════════════════════════════════════════
   CART PANEL TOGGLE
   ════════════════════════════════════════════════════════ */
function openCart() {
  document.getElementById("cartPanel").classList.add("open");
  document.getElementById("cartOverlay").classList.add("open");
  document.body.style.overflow = "hidden";
}
function closeCart() {
  document.getElementById("cartPanel").classList.remove("open");
  document.getElementById("cartOverlay").classList.remove("open");
  document.body.style.overflow = "";
}

/* ════════════════════════════════════════════════════════
   NAVBAR SCROLL EFFECT
   ════════════════════════════════════════════════════════ */
window.addEventListener("scroll", () => {
  const nav = document.getElementById("navbar");
  if (window.scrollY > 60) {
    nav.style.boxShadow = "0 4px 30px rgba(0,0,0,.35)";
  } else {
    nav.style.boxShadow = "0 2px 20px rgba(0,0,0,.25)";
  }
});

/* ════════════════════════════════════════════════════════
   INIT & EVENT LISTENERS
   ════════════════════════════════════════════════════════ */
document.addEventListener("DOMContentLoaded", () => {

  // Render produk
  renderProducts();

  // Toast container
  const toast = document.createElement("div");
  toast.id = "toast";
  document.body.appendChild(toast);

  // Filter
  document.querySelectorAll(".filter-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.dataset.filter;
      renderProducts(activeFilter);
    });
  });

  // Cart
  document.getElementById("cartBtn").addEventListener("click",   openCart);
  document.getElementById("cartClose").addEventListener("click", closeCart);
  document.getElementById("cartOverlay").addEventListener("click", closeCart);
  document.getElementById("checkoutBtn").addEventListener("click", openCheckout);

  // Checkout Modal
  document.getElementById("modalClose").addEventListener("click", closeCheckout);
  document.getElementById("checkoutOverlay").addEventListener("click", e => {
    if (e.target === document.getElementById("checkoutOverlay")) closeCheckout();
  });
  document.getElementById("submitOrderBtn").addEventListener("click", submitOrder);

  // Success Modal
  document.getElementById("closeSuccessBtn").addEventListener("click", () => {
    document.getElementById("successOverlay").classList.remove("open");
  });

  // Hamburger
  const hamburger = document.getElementById("hamburger");
  const navMobile = document.getElementById("navMobile");
  hamburger.addEventListener("click", () => navMobile.classList.toggle("open"));

  // Mobile nav links close menu
  navMobile.querySelectorAll("a").forEach(a => {
    a.addEventListener("click", () => navMobile.classList.remove("open"));
  });

  // Init payment display
  updatePaymentInfo("QRIS");

  // Payment radio change
  document.querySelectorAll('input[name="payment"]').forEach(r => {
    r.addEventListener("change", () => updatePaymentInfo(r.value));
  });
});
