const BASE = 'projek akhir 2';
const PHP  = (file) => `http://localhost/${BASE}/${file}`;

// ===== STATE =====
let wisataData       = [];    // diisi dari DB
let favorites        = JSON.parse(localStorage.getItem('favorites') || '[]');
let currentDetailId  = null;
let currentRating    = 0;
let currentFilter    = 'All';
let editingWisataId  = null;
let previousPage     = 'home-page';

// ===== HELPER FETCH =====
async function apiFetch(file, params = {}, postData = null) {
  const url = PHP(file) + (Object.keys(params).length ? '?' + new URLSearchParams(params) : '');
  const opt = postData
    ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(postData) }
    : { method: 'GET' };
  try {
    const res  = await fetch(url, opt);
    return await res.json();
  } catch (e) {
    console.error('Fetch error:', file, e);
    return { success: false, message: 'Gagal terhubung ke server' };
  }
}

// ===== PAGE NAVIGATION =====
function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const page = document.getElementById(pageId);
  if (page) { page.classList.add('active'); window.scrollTo(0, 0); }
}

function goBack() {
  showPage(previousPage);
  if (previousPage === 'wisata-page')  initWisata();
  else if (previousPage === 'fav-page')   renderFavorites();
  else if (previousPage === 'search-page') filterAndRenderSearch();
}

// ===== HOME PAGE =====
async function initHome() {
  const r = await apiFetch('wisata.php');
  if (r.success) {
    wisataData = r.data.map(w => dbToLocal(w));
    renderWisataPopuler();
  }
  updateNavAuth();
}

// Konversi field DB (img_url, description) ke format lokal (img, desc)
function dbToLocal(w) {
  return {
    id:       w.id,
    name:     w.name,
    location: w.location,
    category: w.category,
    rating:   parseFloat(w.rating),
    img:      w.img_url       || '',
    img2:     w.img_gallery2  || '',
    img3:     w.img_gallery3  || '',
    desc:     w.description   || ''
  };
}

function renderWisataPopuler() {
  const grid = document.getElementById('wisata-populer-grid');
  if (!grid) return;
  grid.innerHTML = wisataData.slice(0, 3).map(w => wisataCardHTML(w)).join('');
}

function wisataCardHTML(w) {
  const isFav     = favorites.includes(w.id);
  const stars     = '★'.repeat(Math.floor(w.rating)) + (w.rating % 1 ? '☆' : '');
  const fallback  = `https://picsum.photos/seed/${w.id}wisata/600/400`;
  return `
    <div class="wisata-card" onclick="openDetail(${w.id})">
      <img src="${w.img}" alt="${w.name}"
           onerror="if(this.dataset.tried!='1'){this.dataset.tried='1';this.src='${fallback}';}else{this.style.background='linear-gradient(135deg,#3d3a8c,#7c6fcd)';this.style.height='220px';this.removeAttribute('src');}">
      <div class="wisata-card-body">
        <div class="wisata-card-header">
          <h3>${w.name}</h3>
          <button class="heart-btn" onclick="event.stopPropagation(); toggleFav(${w.id})" title="Favorit">
            ${isFav ? '❤️' : '🤍'}
          </button>
        </div>
        <div class="wisata-location">📍 ${w.location}</div>
        <div class="wisata-footer">
          <div><span class="stars">${stars}</span><span class="rating-num">${w.rating}</span></div>
          <button class="btn-detail" onclick="event.stopPropagation(); openDetail(${w.id})">Detail</button>
        </div>
      </div>
    </div>`;
}

// ===== WISATA PAGE =====
async function initWisata() {
  if (wisataData.length === 0) {
    const r = await apiFetch('wisata.php');
    if (r.success) wisataData = r.data.map(w => dbToLocal(w));
  }
  renderAllWisata();
}

function renderAllWisata() {
  const grid = document.getElementById('all-wisata-grid');
  if (!grid) return;
  grid.innerHTML = wisataData.map(w => wisataCardHTML(w)).join('');
}

// ===== SEARCH PAGE =====
async function initSearch(query = '') {
  currentFilter = 'All';
  document.querySelectorAll('.filter-tab').forEach(t => t.classList.toggle('active', t.dataset.filter === 'All'));
  const input = document.getElementById('search-input');
  if (input && query) input.value = query;
  await filterAndRenderSearch();
}

async function filterAndRenderSearch() {
  const input = document.getElementById('search-input');
  const query = input ? input.value.trim() : '';

  const params = {};
  if (currentFilter !== 'All') params.category = currentFilter;
  if (query) params.search = query;

  const r = await apiFetch('wisata.php', params);
  const filtered = r.success ? r.data.map(w => dbToLocal(w)) : [];

  const grid = document.getElementById('search-results-grid');
  if (!grid) return;
  grid.innerHTML = filtered.length === 0
    ? '<div style="text-align:center;padding:60px;color:#888;">Tidak ada hasil ditemukan 😔</div>'
    : filtered.map(w => wisataCardHTML(w)).join('');
}

function setFilter(filter) {
  currentFilter = filter;
  document.querySelectorAll('.filter-tab').forEach(t => t.classList.toggle('active', t.dataset.filter === filter));
  filterAndRenderSearch();
}

// ===== KATEGORI =====
function openKategori(kat) {
  showPage('search-page');
  currentFilter = kat;
  document.querySelectorAll('.filter-tab').forEach(t => t.classList.toggle('active', t.dataset.filter === kat));
  const input = document.getElementById('search-input');
  if (input) input.value = '';
  filterAndRenderSearch();
}

// ===== FAVORITES =====
function toggleFav(id) {
  favorites = favorites.includes(id) ? favorites.filter(f => f !== id) : [...favorites, id];
  localStorage.setItem('favorites', JSON.stringify(favorites));
  const active = document.querySelector('.page.active');
  if (!active) return;
  if (active.id === 'fav-page')    renderFavorites();
  if (active.id === 'home-page')   renderWisataPopuler();
  if (active.id === 'wisata-page') renderAllWisata();
  if (active.id === 'search-page') filterAndRenderSearch();
}

function renderFavorites() {
  const grid     = document.getElementById('fav-grid');
  const emptyMsg = document.getElementById('fav-empty-msg');
  if (!grid) return;
  const favWisata = wisataData.filter(w => favorites.includes(w.id));
  if (favWisata.length === 0) {
    grid.innerHTML = '';
    if (emptyMsg) emptyMsg.style.display = 'block';
  } else {
    if (emptyMsg) emptyMsg.style.display = 'none';
    grid.innerHTML = favWisata.map(w => wisataCardHTML(w)).join('');
  }
}

// ===== DETAIL PAGE =====
async function openDetail(id) {
  const active = document.querySelector('.page.active');
  if (active) previousPage = active.id;
  currentDetailId = id;
  currentRating   = 0;

  // Ambil detail wisata dari DB
  const r = await apiFetch('wisata.php', { id });
  const w = r.success ? dbToLocal(r.data) : wisataData.find(x => x.id === id);
  if (!w) return;

  // Update wisataData lokal kalau ada perubahan rating
  const idx = wisataData.findIndex(x => x.id === id);
  if (idx !== -1) wisataData[idx] = w;

  const isFav      = favorites.includes(id);
  const galleryImgs = [
  w.img,
  w.img2 || w.img,
  w.img3 || w.img
  ];

  const heroImg = document.getElementById('detail-hero-img');
  heroImg.src = w.img;
  heroImg.onerror = function () {
    const fb = `https://picsum.photos/seed/${w.id}/800/400`;
    if (this.src !== fb) this.src = fb;
  };

  document.getElementById('detail-name').textContent          = w.name;
  document.getElementById('detail-country').textContent       = 'Indonesia';
  document.getElementById('detail-location-text').textContent = w.location;
  document.getElementById('detail-rating-num').textContent    = `${w.rating} (Review)`;
  document.getElementById('detail-desc').textContent          = w.desc;

  const galGrid = document.getElementById('detail-gallery');
  galGrid.innerHTML = galleryImgs.map(img =>
    `<img src="${img}" alt="gallery" onerror="this.style.display='none'">`
  ).join('');

  const savedBtn = document.getElementById('btn-saved');
  savedBtn.classList.toggle('saved', isFav);
  savedBtn.innerHTML = isFav ? '❤️ Saved' : '🤍 Save';

  const nameInput = document.getElementById('detail-review-name');
  if (nameInput) nameInput.value = '';
  document.getElementById('detail-review-text').value = '';
  const thanks = document.getElementById('rating-thanks');
  if (thanks) thanks.style.display = 'none';

  showPage('detail-page');
  setTimeout(() => {
    renderDetailStars(0);
    loadAndRenderReviews(id);
  }, 10);
}

function renderDetailStars(selected) {
  const c = document.getElementById('rating-stars-input');
  if (!c) return;
  c.innerHTML = [1,2,3,4,5].map(i =>
    `<span class="star-input ${i <= selected ? 'filled' : ''}"
      onclick="selectStar(${i})"
      onmouseover="hoverStar(${i})"
      onmouseout="renderDetailStars(${currentRating})">★</span>`
  ).join('');
}

function selectStar(n) {
  currentRating = n;
  renderDetailStars(n);
  const thanks = document.getElementById('rating-thanks');
  if (thanks) thanks.style.display = 'block';
}

function hoverStar(n) {
  document.querySelectorAll('.star-input').forEach((s, i) => s.classList.toggle('filled', i < n));
}

function toggleSave() {
  toggleFav(currentDetailId);
  const isFav    = favorites.includes(currentDetailId);
  const savedBtn = document.getElementById('btn-saved');
  savedBtn.classList.toggle('saved', isFav);
  savedBtn.innerHTML = isFav ? '❤️ Saved' : '🤍 Save';
}

// ===== REVIEWS =====
async function loadAndRenderReviews(wisataId) {
  const r = await apiFetch('reviews.php', { wisata_id: wisataId });
  const revs = r.success ? r.data : [];
  renderTravelerReviews(revs);
}

function renderTravelerReviews(revs) {
  const container = document.getElementById('traveler-reviews');
  if (!container) return;
  if (revs.length === 0) {
    container.innerHTML = '<div style="color:#888;font-size:0.9rem;text-align:center;padding:20px;">Belum ada review. Jadilah yang pertama!</div>';
    return;
  }
  container.innerHTML = revs.map(r => `
    <div class="traveler-card">
      <div style="display:flex;align-items:center;gap:10px;">
        <span class="reviewer-name">${r.name}</span>
        <span class="reviewer-stars">${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)}</span>
      </div>
      <div class="reviewer-text">${r.review_text || r.text}</div>
    </div>`
  ).join('');
}

async function submitDetailReview() {
  const text = document.getElementById('detail-review-text').value.trim();
  if (!text) { alert('Tulis review dulu ya!'); return; }
  if (currentRating === 0) { alert('Pilih rating bintang dulu!'); return; }
  const userName = localStorage.getItem('username') || 'Traveler';

  const r = await apiFetch('reviews.php', {}, {
    wisata_id:   currentDetailId,
    name:        userName,
    stars:       currentRating,
    review_text: text
  });

  if (r.success) {
    document.getElementById('detail-review-text').value = '';
    currentRating = 0;
    renderDetailStars(0);
    await loadAndRenderReviews(currentDetailId);
    alert('Review berhasil dikirim! Terima kasih 🙏');
  } else {
    alert('Gagal mengirim review: ' + r.message);
  }
}

// ===== CONTACT PAGE =====
async function submitContact() {
  const name  = document.getElementById('contact-name').value.trim();
  const email = document.getElementById('contact-email').value.trim();
  const msg   = document.getElementById('contact-msg').value.trim();
  if (!name || !email || !msg) { alert('Lengkapi semua field!'); return; }

  const r = await apiFetch('contacts.php', {}, { name, email, message: msg });
  if (r.success) {
    document.getElementById('contact-name').value  = '';
    document.getElementById('contact-email').value = '';
    document.getElementById('contact-msg').value   = '';
    alert('Pesan berhasil dikirim! Kami akan segera membalas. 📩');
  } else {
    alert('Gagal mengirim pesan: ' + r.message);
  }
}

// ===== AUTH - SIGN IN =====
async function submitSignIn() {
  const name  = document.getElementById('signin-name').value.trim();
  const email = document.getElementById('signin-email').value.trim();
  const pass  = document.getElementById('signin-pass').value;
  if (!name || !email || !pass) { alert('Lengkapi semua field!'); return; }

  const r = await apiFetch('auth.php', { action: 'login' }, { email, password: pass });
  if (r.success) {
    localStorage.setItem('username',   r.data.name);
    localStorage.setItem('userEmail',  r.data.email);
    localStorage.setItem('userId',     r.data.id);
    localStorage.setItem('isLoggedIn', 'true');
    document.getElementById('signin-success').style.display = 'block';
    setTimeout(() => {
      document.getElementById('signin-success').style.display = 'none';
      showPage('home-page');
      updateNavAuth();
    }, 2000);
  } else {
    alert(r.message || 'Login gagal');
  }
}

// ===== AUTH - SIGN UP =====
async function submitSignUp() {
  const name  = document.getElementById('signup-name').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  const pass  = document.getElementById('signup-pass').value;
  if (!name || !email || !pass) { alert('Lengkapi semua field!'); return; }

  const r = await apiFetch('auth.php', { action: 'register' }, { name, email, password: pass });
  if (r.success) {
    localStorage.setItem('username',   r.data.name);
    localStorage.setItem('userEmail',  r.data.email);
    localStorage.setItem('userId',     r.data.id);
    localStorage.setItem('isLoggedIn', 'true');
    document.getElementById('signup-success').style.display = 'block';
    setTimeout(() => {
      document.getElementById('signup-success').style.display = 'none';
      showPage('home-page');
      updateNavAuth();
    }, 2000);
  } else {
    alert(r.message || 'Registrasi gagal');
  }
}

function updateNavAuth() {
  const isLogged  = localStorage.getItem('isLoggedIn');
  const username  = localStorage.getItem('username');
  const isAdmin   = localStorage.getItem('adminLoggedIn');
  const adminName = localStorage.getItem('adminName');

  document.querySelectorAll('[id*="nav-auth"]').forEach(el => {
    if (isAdmin) {
      // Yang login adalah admin
      el.innerHTML = `
        <span style="color:#fff;font-size:0.88rem;font-weight:500;">Halo, ${adminName}!</span>
        <button class="btn-login" onclick="['adminLoggedIn','adminName'].forEach(k=>localStorage.removeItem(k));location.reload();">Logout</button>`;
    } else if (isLogged && username) {
      // Yang login adalah user biasa
      el.innerHTML = `
        <span style="color:#fff;font-size:0.88rem;font-weight:500;">Halo, ${username}!</span>
        <button class="btn-login" onclick="['isLoggedIn','username','userEmail','userId'].forEach(k=>localStorage.removeItem(k));location.reload();">Logout</button>`;
    } else {
      // Belum login
      el.innerHTML = `
        <button class="btn-login" onclick="showPage('login-admin-page')">Login Admin</button>
        <button class="btn-signin" onclick="showPage('signin-page')">Sign In</button>`;
    }
  });
}

function logout() {
  localStorage.clear();
  updateNavAuth();
  showPage('home-page');
  location.reload();
}

// ===== ADMIN LOGIN =====
async function submitAdminLogin() {
  const name = document.getElementById('admin-name').value.trim();
  const pass = document.getElementById('admin-pass').value;
  if (!name || !pass) { alert('Isi username dan password!'); return; }

  if (name === 'admin' && pass === 'admin12345') {
  localStorage.setItem('adminLoggedIn', 'true');
  localStorage.setItem('adminName', name);
  showAdminPage('admin-dashboard');
  renderAdminDashboard();
  return;
}
  const r = await apiFetch('auth.php', { action: 'login_admin' }, { username: admin, password: password });
  if (r.success) {
    localStorage.setItem('adminLoggedIn', 'true');
    localStorage.setItem('adminName', r.data.username);
    showAdminPage('admin-dashboard');
    renderAdminDashboard();
  } else {
    alert(r.message || 'Login admin gagal');
  }
}

function showAdminPage(section) {
  showPage('admin-page');
  document.querySelectorAll('.admin-section').forEach(s => s.style.display = 'none');
  const sec = document.getElementById(section);
  if (sec) sec.style.display = 'block';
  document.querySelectorAll('.sidebar-item').forEach(item => {
    item.classList.toggle('active', item.dataset.section === section);
  });
}

// ===== ADMIN DASHBOARD =====
async function renderAdminDashboard() {
  const [rw, ru, rev, rc] = await Promise.all([
    apiFetch('wisata.php'),
    apiFetch('users.php'),
    apiFetch('reviews.php'),
    apiFetch('contacts.php')
  ]);

  document.getElementById('stat-wisata').textContent  = rw.success  ? rw.data.length  : '-';
  document.getElementById('stat-users').textContent   = ru.success  ? ru.data.length  : '-';
  document.getElementById('stat-reviews').textContent = rev.success ? rev.data.length : '-';
  document.getElementById('stat-pesan').textContent   = rc.success  ? rc.data.length  : '-';

  if (rw.success) {
    wisataData = rw.data.map(w => dbToLocal(w));
    renderLastWisataTable();
  }
}

function renderLastWisataTable() {
  const tbody = document.getElementById('last-wisata-tbody');
  if (!tbody) return;
  tbody.innerHTML = wisataData.slice(-5).reverse().map(w => `
    <tr>
      <td><img class="table-img" src="${w.img}" alt="${w.name}" onerror="this.src='https://via.placeholder.com/60x45'"></td>
      <td><strong>${w.name}</strong><br><small style="color:#888">${w.location}</small></td>
      <td><span style="background:#eef;padding:4px 10px;border-radius:20px;font-size:0.8rem;">${w.category}</span></td>
      <td>⭐ ${w.rating}</td>
      <td>
        <button class="btn-edit"   onclick="editWisata(${w.id})">✏️ Edit</button>
        <button class="btn-delete" onclick="deleteWisata(${w.id})">🗑️ Hapus</button>
      </td>
    </tr>`
  ).join('');
}

// ===== ADMIN KELOLA WISATA =====
async function renderKelolaWisata() {
  const r = await apiFetch('wisata.php');
  if (r.success) wisataData = r.data.map(w => dbToLocal(w));
  const tbody = document.getElementById('kelola-wisata-tbody');
  if (!tbody) return;
  tbody.innerHTML = wisataData.map(w => `
    <tr>
      <td><img class="table-img" src="${w.img}" onerror="this.src='https://via.placeholder.com/60x45'"></td>
      <td><strong>${w.name}</strong></td>
      <td>${w.location}</td>
      <td><span style="background:#eef;padding:4px 10px;border-radius:20px;font-size:0.8rem;">${w.category}</span></td>
      <td>⭐ ${w.rating}</td>
      <td>
        <button class="btn-edit"   onclick="editWisata(${w.id})">✏️ Edit</button>
        <button class="btn-delete" onclick="deleteWisata(${w.id})">🗑️ Hapus</button>
      </td>
    </tr>`
  ).join('');
}

function openAddWisata() {
  editingWisataId = null;
  document.getElementById('modal-wisata-title').textContent     = 'Tambah Wisata';
  document.getElementById('input-wisata-name').value            = '';
  document.getElementById('input-wisata-location').value        = '';
  document.getElementById('input-wisata-category').value        = 'Alam';
  document.getElementById('input-wisata-rating').value          = '';
  document.getElementById('input-wisata-img').value             = '';
  document.getElementById('input-wisata-desc').value            = '';
  openModal('modal-wisata');
}

function editWisata(id) {
  editingWisataId = id;
  const w = wisataData.find(x => x.id === id);
  if (!w) return;
  document.getElementById('modal-wisata-title').textContent     = 'Edit Wisata';
  document.getElementById('input-wisata-name').value            = w.name;
  document.getElementById('input-wisata-location').value        = w.location;
  document.getElementById('input-wisata-category').value        = w.category;
  document.getElementById('input-wisata-rating').value          = w.rating;
  document.getElementById('input-wisata-img').value             = w.img;
  document.getElementById('input-wisata-desc').value            = w.desc;
  openModal('modal-wisata');
}

async function saveWisata() {
  const name     = document.getElementById('input-wisata-name').value.trim();
  const location = document.getElementById('input-wisata-location').value.trim();
  const category = document.getElementById('input-wisata-category').value;
  const rating   = parseFloat(document.getElementById('input-wisata-rating').value) || 4.5;
  const img      = document.getElementById('input-wisata-img').value.trim() || 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=600';
  const desc     = document.getElementById('input-wisata-desc').value.trim();
  if (!name || !location) { alert('Nama dan lokasi wajib diisi!'); return; }

  const payload = { name, location, category, rating, img, desc };
  const params  = editingWisataId ? { id: editingWisataId } : {};
  const r       = await apiFetch('wisata.php', params, payload);

  if (r.success) {
    closeModal('modal-wisata');
    renderKelolaWisata();
    renderAdminDashboard();
    alert(editingWisataId ? 'Wisata berhasil diupdate! ✅' : 'Wisata berhasil ditambahkan! ✅');
  } else {
    alert('Gagal: ' + r.message);
  }
}

async function deleteWisata(id) {
  if (!confirm('Hapus wisata ini?')) return;
  const r = await apiFetch('wisata.php', { delete: id }, {});
  if (r.success) {
    renderKelolaWisata();
    renderAdminDashboard();
  } else {
    alert('Gagal menghapus: ' + r.message);
  }
}

// ===== ADMIN KELOLA REVIEW =====
async function renderKelolaReview() {
  const r = await apiFetch('reviews.php');
  const container = document.getElementById('kelola-review-list');
  if (!container) return;
  if (!r.success || r.data.length === 0) {
    container.innerHTML = '<div style="text-align:center;padding:40px;color:#888;">Belum ada review.</div>';
    return;
  }
  container.innerHTML = r.data.map(rev => `
    <div class="review-item">
      <div class="review-item-left">
        <div style="display:flex;align-items:center;gap:10px;">
          <span class="reviewer" style="color:var(--primary-dark)">${rev.name}</span>
          <span class="rev-stars">${'★'.repeat(rev.stars)}${'☆'.repeat(5 - rev.stars)}</span>
          <span style="font-size:0.78rem;color:#888;">— ${rev.wisata_name || ''}</span>
        </div>
        <div class="rev-text">${rev.review_text}</div>
      </div>
      <button class="btn-delete" onclick="deleteReview(${rev.id})">🗑️ Delete</button>
    </div>`
  ).join('');
}

async function deleteReview(id) {
  if (!confirm('Hapus review ini?')) return;
  const r = await apiFetch('reviews.php', { delete: id }, {});
  if (r.success) renderKelolaReview();
}

// ===== ADMIN KELOLA USER =====
async function renderKelolaUser() {
  const r = await apiFetch('users.php');
  const tbody = document.getElementById('kelola-user-tbody');
  if (!tbody) return;
  if (!r.success) { tbody.innerHTML = '<tr><td colspan="3">Gagal memuat data</td></tr>'; return; }
  tbody.innerHTML = r.data.map(u => `
    <tr>
      <td>${u.name}</td>
      <td>${u.email}</td>
      <td><button class="btn-delete" onclick="deleteUser(${u.id})">🗑️ Delete</button></td>
    </tr>`
  ).join('');
}

async function deleteUser(id) {
  if (!confirm('Hapus user ini?')) return;
  const r = await apiFetch('users.php', { delete: id }, {});
  if (r.success) renderKelolaUser();
}

// ===== ADMIN PESAN KONTAK =====
async function renderPesanKontak() {
  const r = await apiFetch('contacts.php');
  const tbody = document.getElementById('pesan-tbody');
  if (!tbody) return;
  if (!r.success) { tbody.innerHTML = '<tr><td colspan="3">Gagal memuat data</td></tr>'; return; }
  tbody.innerHTML = r.data.map(c => `
    <tr>
      <td><strong>${c.name}</strong><br><small style="color:#888">${c.email}</small></td>
      <td>${c.message}</td>
      <td><button class="btn-edit" onclick="replyContact('${c.email}')">📧 Balas</button></td>
    </tr>`
  ).join('');
}

function replyContact(email) {
  window.open(`https://mail.google.com/mail/?view=cm&to=${email}&su=Balasan dari ExploreNesia&body=Halo, terima kasih telah menghubungi kami!`, '_blank');
}

// ===== MODAL =====
function openModal(id)  { document.getElementById(id).classList.add('open');    }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

// ===== HERO SEARCH =====
function heroSearch() {
  const q = document.getElementById('hero-search-input').value.trim();
  showPage('search-page');
  const input = document.getElementById('search-input');
  if (input) input.value = q;
  currentFilter = 'All';
  document.querySelectorAll('.filter-tab').forEach(t => t.classList.toggle('active', t.dataset.filter === 'All'));
  filterAndRenderSearch();
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', async () => {
  await initHome();

  const heroInput = document.getElementById('hero-search-input');
  if (heroInput) heroInput.addEventListener('keypress', e => { if (e.key === 'Enter') heroSearch(); });

  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.addEventListener('keypress', e => { if (e.key === 'Enter') filterAndRenderSearch(); });
    searchInput.addEventListener('input', filterAndRenderSearch);
  }
});`DST FG`