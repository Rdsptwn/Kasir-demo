'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rp = n => 'Rp ' + Math.round(n).toLocaleString('id-ID');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const num = v => Math.max(0, Number(v) || 0);
const dt = t => new Date(t).toLocaleString('id-ID', {dateStyle:'short', timeStyle:'short'});
const localInput = (d, len) => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, len);

// nama: [samping, aksen, latar]
const THEMES = {
  'Kopi':   ['#2b211b', '#1f6f54', '#f6f3ee'],
  'Laut':   ['#10273f', '#1565c0', '#f1f5f9'],
  'Daun':   ['#17301f', '#2e7d32', '#f3f7f1'],
  'Merah':  ['#3a1414', '#b3261e', '#fbf3f1'],
  'Ungu':   ['#261a40', '#6a3fb5', '#f5f2ff'],
  'Jingga': ['#3b2410', '#b45309', '#fdf6ec'],
  'Gelap':  ['#111418', '#0f766e', '#e8eaed'],
};

const DEFAULTS = {name:'Kopi Senja', type:'Kafe', address:'Jl. Contoh No. 1', note:'Terima kasih, mampir lagi!', logo:'', qris:'',
  tax:0, service:0, paper:58, theme:'Kopi', colors:null, layout:'Foto besar', mine:[], pinOwner:'1234', pinCashier:'0000'};

let db, S = {set:{...DEFAULTS}, products:[], trx:[], open:[], closes:[]};
let role = null, page = 'Kasir', cat = 'Semua', cart = newCart(), pin = '';
// mode pelanggan bertahan walau halaman dimuat ulang, supaya layar kasir tidak terbuka ke pelanggan
let kiosk = (() => { try { return localStorage.getItem('kasir-kiosk') === '1'; } catch { return false; } })();
function setKiosk(v) { kiosk = v; try { localStorage.setItem('kasir-kiosk', v ? '1' : ''); } catch {} }
let rep = {mode:'harian', date:localInput(new Date(), 10), from:'', to:''};

function newCart() { return {id:null, table:'', note:'', disc:0, items:[]}; }

/* ---------- penyimpanan ---------- */
// shortcut: tiap koleksi disimpan utuh per kunci; pecah per transaksi kalau sudah puluhan ribu baris.
const idb = () => new Promise((ok, no) => {
  const r = indexedDB.open('kasir-demo', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const get = k => new Promise((ok, no) => { const r = db.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
function save(...keys) {
  return new Promise((ok, no) => {
    const t = db.transaction('kv', 'readwrite');
    keys.forEach(k => t.objectStore('kv').put(S[k], k));
    t.oncomplete = ok; t.onabort = () => { toast('Gagal menyimpan. Penyimpanan browser mungkin penuh.'); no(t.error); };
  });
}

/* ---------- hitung ---------- */
function totals(items, disc, set) {
  const sub = items.reduce((a, i) => a + i.price * i.qty, 0);
  const discount = Math.min(num(disc), sub);
  const service = Math.round((sub - discount) * num(set.service) / 100);
  const tax = Math.round((sub - discount + service) * num(set.tax) / 100);
  return {sub, discount, service, tax, total: sub - discount + service + tax};
}
const profit = t => t.sub - t.discount - t.items.reduce((a, i) => a + (i.cost || 0) * i.qty, 0);
console.assert(totals([{price:10000, qty:2}], 5000, {service:10, tax:10}).total === 18150, 'totals salah');

function range() {
  if (rep.mode === 'rentang') {
    return [rep.from ? +new Date(rep.from) : 0, rep.to ? +new Date(rep.to) + 59999 : Infinity];
  }
  const a = new Date((rep.date || localInput(new Date(), 10)) + 'T00:00'), b = new Date(a);
  if (rep.mode === 'mingguan') { a.setDate(a.getDate() - (a.getDay() + 6) % 7); b.setTime(+a); b.setDate(a.getDate() + 7); }
  else if (rep.mode === 'bulanan') { a.setDate(1); b.setTime(+a); b.setMonth(a.getMonth() + 1); }
  else if (rep.mode === 'tahunan') { a.setMonth(0, 1); b.setTime(+a); b.setFullYear(a.getFullYear() + 1); }
  else b.setDate(b.getDate() + 1);
  return [+a, b - 1];
}

/* ---------- data contoh ---------- */
// [nama, kategori, harga, modal, gambar]
const USAHA = {
  'Kafe': [['Es Kopi Susu','Kopi',18000,8000,'kopi susu'],['Americano','Kopi',15000,5000,'kopi hitam'],['Matcha Latte','Non-kopi',22000,10000,'matcha'],['Teh Manis','Non-kopi',6000,2000,'teh'],
    ['Nasi Goreng','Makanan',20000,11000,'nasi goreng'],['Mie Rebus','Makanan',14000,7000,'mie'],['Roti Bakar','Camilan',16000,7000,'roti'],['Pisang Goreng','Camilan',12000,6000,'pisang'],['Air Mineral','Minuman',5000,3000,'air']],
  'Warung makan': [['Nasi Ayam Goreng','Makanan',18000,11000,'ayam'],['Nasi Goreng','Makanan',15000,8000,'nasi goreng'],['Mie Goreng','Makanan',13000,7000,'mie'],['Bakso Kuah','Makanan',15000,8000,'bakso'],
    ['Kentang Goreng','Camilan',10000,5000,'kentang'],['Es Teh','Minuman',5000,1500,'teh'],['Es Jeruk','Minuman',7000,3000,'jeruk'],['Kopi Hitam','Minuman',5000,2000,'kopi hitam']],
  'Toko kelontong': [['Beras 5 kg','Sembako',75000,68000,'beras'],['Minyak Goreng 1 L','Sembako',19000,16500,'minyak'],['Gula 1 kg','Sembako',18000,15500,'gula'],['Telur 1 kg','Sembako',30000,27000,'telur'],
    ['Mie Instan','Makanan',3500,2800,'mie instan'],['Sabun Mandi','Kebersihan',5000,3800,'sabun'],['Air Mineral','Minuman',4000,2500,'air']],
};
const menu = n => (USAHA[n] || []).map(([name, c, price, cost, art], i) => ({id:uid() + i, name, cat:c, price, cost, stock:60, img:'', art}));
function sample() {
  const p = menu('Kafe').map((x, i) => ({...x, id:'p' + i, stock: i === 7 ? 3 : 60}));
  const trx = [], now = Date.now();
  for (let i = 90; i > 0; i--) {
    const items = [0, 1].map(k => { const x = p[(i * 7 + k * 4) % p.length]; return {id:x.id, name:x.name, price:x.price, cost:x.cost, qty:1 + (i + k) % 3}; });
    const t = totals(items, 0, S.set), at = now - i * 8 * 36e5;
    trx.push({no:'CONTOH-' + String(91 - i).padStart(3, '0'), at, items, ...t, method: i % 3 ? 'Tunai' : 'QRIS', paid:t.total, change:0, table:'', note:'', by:'Kasir', sample:true});
  }
  S.products = p; S.trx = trx; S.open = []; S.closes = [];
}

/* ---------- tampilan ---------- */
const colors = () => S.set.colors || [...(THEMES[S.set.theme] || THEMES.Kopi), '#ffffff'];
function theme() {
  const [side, accent, bg, card = '#ffffff'] = colors();
  // teks hitam/putih mengikuti terang-gelap warna pilihan pemilik
  const on = h => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(h.substr(i, 2), 16) / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126*r + .7152*g + .0722*b > .179 ? '#000000' : '#ffffff'; };
  const s = document.documentElement.style;
  s.setProperty('--side', side); s.setProperty('--on-side', on(side));
  s.setProperty('--accent', accent); s.setProperty('--on-accent', on(accent));
  s.setProperty('--bg', bg); s.setProperty('--card', card); s.setProperty('--card-ink', on(card) === '#000000' ? '#231c17' : '#f4f4f4'); s.setProperty('--ink', on(bg) === '#000000' ? '#231c17' : '#f4f4f4');
}
let toastTimer;
function toast(m) { ($('#dlg').open ? $('#dlg') : document.body).appendChild($('#toast') || Object.assign(document.createElement('div'), {id:'toast'})); $('#toast').textContent = m; clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').textContent = '', 3500); }
function modal(html) { const d = $('#dlg'); if (d.contains($('#toast'))) document.body.appendChild($('#toast')); d.innerHTML = html; if (!d.open) d.showModal(); }
const close = () => $('#dlg').close();
const logo = () => S.set.logo ? `<img class="logo" src="${esc(S.set.logo)}" alt="">` : `<span class="logo">${esc(S.set.name.slice(0, 2).toUpperCase())}</span>`;
const artOf = p => p.img || ART[p.art || ART_NAME[p.name.toLowerCase()]] || ART.umum;
const pic = (p, cls = '') => `<img class="pic ${cls}" src="${esc(artOf(p))}" alt="">`;
const btn = (act, label, cls = '', arg = '') => `<button type="button" class="btn ${cls}" data-act="${act}" data-arg="${esc(arg)}">${label}</button>`;
const chip = (act, v, cur) => `<button type="button" class="chip ${v === cur ? 'on' : ''}" aria-pressed="${v === cur}" data-act="${act}" data-arg="${esc(v)}">${esc(v)}</button>`;
const field = (name, label, value, attr = '') => `<label>${label}<input name="${name}" value="${esc(value)}" ${attr}></label>`;

function render() {
  theme(); document.title = S.set.name + ' · Kasir';
  if (kiosk) { $('#app').innerHTML = kioskView(); return; }
  if (!role) {
    const hint = S.set.pinOwner === '1234' && S.set.pinCashier === '0000' ? '<p class="mute">Demo: Pemilik 1234 · Kasir 0000</p>' : '';
    $('#app').innerHTML = `<div class="login"><div class="card">${logo()}<h1>${esc(S.set.name)}</h1><p>Masukkan PIN</p>
      <p class="big" aria-live="polite">${'●'.repeat(pin.length) || '&nbsp;'}</p><div class="pad">${[1,2,3,4,5,6,7,8,9].map(n => btn('key', n, '', n)).join('')}
      ${btn('key', 'Hapus', '', 'x')}${btn('key', 0, '', 0)}${btn('login', 'Masuk', 'pri')}</div>${hint}</div></div>`;
    return;
  }
  const pages = role === 'Pemilik' ? ['Kasir','Riwayat','Tutup kasir','Produk','Tampilan','Laporan','Pengaturan'] : ['Kasir','Riwayat','Tutup kasir'];
  if (!pages.includes(page)) page = 'Kasir';
  $('#app').innerHTML = `<div class="shell"><nav><div class="brand">${logo()}<span>${esc(S.set.name)}</span></div>
    ${pages.map(p => `<button type="button" class="${p === page ? 'on' : ''}" data-act="go" data-arg="${p}">${p}</button>`).join('')}
    <button type="button" data-act="kiosk">Mode pelanggan</button>
    <button type="button" data-act="logout">Keluar (${role})</button></nav><main>${VIEWS[page]()}</main></div>`;
}

const VIEWS = {
  'Kasir'() {
    const cats = ['Semua', ...new Set(S.products.map(p => p.cat))];
    if (!cats.includes(cat)) cat = 'Semua';
    const t = totals(cart.items, cart.disc, S.set);
    return `<div class="row">${cats.map(c => chip('cat', c, cat)).join('')}${role === 'Pemilik' ? btn('edit', '+ Tambah produk') : ''}</div><div class="pos"><div class="grid ${S.set.layout === 'Foto kecil' ? 'kecil' : S.set.layout === 'Daftar' ? 'daftar' : ''}">
    ${S.products.filter(p => cat === 'Semua' || p.cat === cat).map(p => `<button type="button" class="item" data-act="add" data-arg="${p.id}" ${p.stock === 0 ? 'disabled' : ''}>
      ${pic(p)}<b>${esc(p.name)}</b><br>${rp(p.price)}<br><span class="mute">${p.stock === null ? '' : p.stock === 0 ? 'Habis' : 'Stok ' + p.stock}</span></button>`).join('') || '<p>Belum ada produk. Tambahkan di menu Produk.</p>'}
    </div><div class="card" id="cart"><h2>Pesanan</h2>${S.open.length ? btn('openlist', `Open bill (${S.open.length})`) : ''}
      <label>Meja / nama<input data-cart="table" value="${esc(cart.table)}"></label>
      ${cart.items.map((i, k) => `<div class="sp"><span>${esc(i.name)}<br><span class="mute">${rp(i.price * i.qty)}</span></span><span class="qty">
        <button type="button" data-act="qty" data-arg="${k},-1" aria-label="Kurangi">−</button> ${i.qty} <button type="button" data-act="qty" data-arg="${k},1" aria-label="Tambah">+</button></span></div>`).join('') || '<p class="mute">Ketuk menu untuk menambah pesanan.</p>'}
      <label>Catatan<input data-cart="note" value="${esc(cart.note)}"></label>
      <label>Diskon (Rp)<input type="number" min="0" data-cart="disc" value="${cart.disc || ''}"></label>
      <div class="sp"><span>Subtotal</span><span>${rp(t.sub)}</span></div>
      ${t.discount ? `<div class="sp"><span>Diskon</span><span>-${rp(t.discount)}</span></div>` : ''}
      ${t.service ? `<div class="sp"><span>Service</span><span>${rp(t.service)}</span></div>` : ''}
      ${t.tax ? `<div class="sp"><span>Pajak</span><span>${rp(t.tax)}</span></div>` : ''}
      <div class="sp big"><span>Total</span><span>${rp(t.total)}</span></div>
      <div class="row">${btn('pay', 'Bayar', 'pri', cart.pay || 'Tunai')}${btn('hold', 'Simpan bill')}${btn('clear', 'Kosongkan')}</div></div></div>
    ${cart.items.length ? btn('tocart', `Lihat pesanan · ${rp(t.total)}`, 'pri tocart') : ''}`;
  },
  'Riwayat'() {
    const list = S.trx.slice(-200).reverse();
    return `<h1>Riwayat</h1><p class="mute">200 transaksi terakhir. Semua transaksi ada di unduhan Laporan.</p><div class="card scroll"><table><tr><th>Nomor</th><th>Waktu</th><th>Bayar</th><th class="n">Total</th><th></th></tr>
    ${list.map(t => `<tr class="${t.void ? 'void' : ''}"><td>${esc(t.no)}${t.void ? `<br>Batal: ${esc(t.void)}` : ''}</td><td>${dt(t.at)}</td><td>${esc(t.method)}</td><td class="n">${rp(t.total)}</td>
      <td class="n">${btn('receipt', 'Struk', '', t.no)} ${role === 'Pemilik' && !t.void ? btn('voidask', 'Batalkan', 'danger', t.no) : ''}</td></tr>`).join('')}</table></div>`;
  },
  'Tutup kasir'() {
    const since = S.closes.at(-1)?.at || 0;
    // contoh tidak dihitung: uangnya tidak pernah ada di laci
    const cash = S.trx.filter(t => t.at > since && !t.void && !t.sample && t.method === 'Tunai').reduce((a, t) => a + t.total, 0);
    return `<h1>Tutup kasir</h1><div class="card"><div class="sp"><span>Penjualan tunai sejak ${since ? dt(since) : 'awal'}</span><b>${rp(cash)}</b></div>
    <form data-form="close">${field('start', 'Modal awal di laci', '', 'type="number" min="0" required')}${field('count', 'Uang di laci sekarang', '', 'type="number" min="0" required')}
    <input type="hidden" name="cash" value="${cash}"><button class="btn pri">Cocokkan dan tutup</button></form></div>
    <div class="card scroll"><table><tr><th>Waktu</th><th>Oleh</th><th class="n">Seharusnya</th><th class="n">Dihitung</th><th class="n">Selisih</th></tr>
    ${S.closes.slice().reverse().map(c => `<tr><td>${dt(c.at)}</td><td>${esc(c.by)}</td><td class="n">${rp(c.expect)}</td><td class="n">${rp(c.count)}</td><td class="n">${rp(c.count - c.expect)}</td></tr>`).join('')}</table></div>`;
  },
  'Produk'() {
    return `<div class="row"><h1>Produk</h1>${btn('edit', 'Tambah produk', 'pri')}</div><div class="card scroll"><table><tr><th>Foto</th><th>Nama</th><th>Kategori</th><th class="n">Harga</th><th class="n">Modal</th><th class="n">Stok</th><th></th></tr>
    ${S.products.map(p => `<tr><td><label class="ganti" title="Ganti foto">${pic(p, 'thumb')}<span>Ganti</span><input type="file" accept="image/*" data-photo="${p.id}" aria-label="Ganti foto ${esc(p.name)}"></label></td><td>${esc(p.name)}</td><td>${esc(p.cat)}</td><td class="n">${rp(p.price)}</td><td class="n">${rp(p.cost)}</td>
      <td class="n">${p.stock === null ? '∞' : p.stock <= 5 ? 'Menipis: ' + p.stock : p.stock}</td><td class="n">${btn('edit', 'Ubah', '', p.id)}</td></tr>`).join('')}</table></div>`;
  },
  'Laporan'() {
    const d = report();
    const modes = ['harian','mingguan','bulanan','tahunan','rentang'];
    const max = Math.max(1, ...d.series.map(s => s[1]));
    return `<h1>Laporan</h1><div class="row">${modes.map(m => chip('mode', m, rep.mode)).join('')}</div><div class="row">
    ${rep.mode === 'rentang' ? `<label>Dari<input type="datetime-local" data-rep="from" value="${rep.from}"></label><label>Sampai<input type="datetime-local" data-rep="to" value="${rep.to}"></label>`
      : `<label>Tanggal acuan<input type="date" data-rep="date" value="${rep.date}"></label>`}</div>
    ${d.list.some(t => t.sample) ? '<p class="mute">Termasuk data contoh.</p>' : ''}
    <div class="row">${[['Omzet', rp(d.omzet)], ['Transaksi', d.list.length], ['Laba kotor', rp(d.laba)], ['Tunai', rp(d.by.Tunai || 0)], ['QRIS', rp(d.by.QRIS || 0)], ['Transfer', rp(d.by.Transfer || 0)]]
      .map(([a, b]) => `<div class="card"><span class="mute">${a}</span><div class="big">${b}</div></div>`).join('')}</div>
    <div class="card"><div class="bars">${d.series.map(([l, v]) => `<div title="${esc(l)}: ${rp(v)}"><i style="height:${Math.round(v / max * 140)}px"></i>${esc(l)}</div>`).join('') || 'Belum ada transaksi.'}</div></div>
    <div class="card"><h2>Terlaris</h2>${d.top.slice(0, 5).map(([n, q]) => `<div class="sp"><span>${esc(n)}</span><span>${q}</span></div>`).join('') || '-'}</div>
    <div class="row">${btn('xlsx', 'Unduh Excel', 'pri')}${btn('pdf', 'Unduh PDF')}</div>`;
  },
  'Tampilan'() {
    const s = S.set, cols = colors();
    return `<h1>Tampilan dan template</h1><p class="mute">Perubahan langsung tersimpan.</p>
    <div class="card"><h2>1. Template warna</h2><div class="row themes">${Object.entries(THEMES).map(([n, c]) =>
      `<button type="button" class="chip ${!s.colors && s.theme === n ? 'on' : ''}" data-act="theme" data-arg="${n}"><i style="background:${c[1]}"></i>${n}</button>`).join('')}</div></div>
    <div class="card"><h2>2. Warna sendiri</h2><div class="row">${['Menu samping','Tombol','Latar','Kartu'].map((l, i) => `<label>${l}<input type="color" data-color="${i}" value="${cols[i] || '#ffffff'}"></label>`).join('')}</div>
      <form class="row" data-form="mine">${field('name', 'Simpan sebagai template saya', '', 'required maxlength="30" placeholder="Contoh: Ramadan"')}<button class="btn pri">Simpan template</button></form>
      <div class="row themes">${s.mine.map((m, i) => `<span><button type="button" class="chip" data-act="usemine" data-arg="${i}"><i style="background:${esc(m.colors[1])}"></i>${esc(m.name)}</button> ${btn('delmine', 'Hapus', '', i)}</span>`).join('')}</div></div>
    <div class="card"><h2>3. Susunan menu di Kasir</h2><div class="row">${['Foto besar','Foto kecil','Daftar'].map(v => chip('layout', v, s.layout)).join('')}</div></div>
    <div class="card"><h2>4. Produk</h2><p>Mulai dari contoh menu, lalu ubah sesuai usahamu. Riwayat penjualan tidak terhapus.</p>
      <div class="row">${Object.keys(USAHA).map(n => btn('usahaask', n, '', n)).join('')}${btn('usahaask', 'Kosong, isi sendiri', 'danger', 'Kosong')}</div>
      <div class="row">${btn('edit', '+ Tambah produk', 'pri')}${btn('go', 'Atur produk dan foto', '', 'Produk')}</div></div>`;
  },
  'Pengaturan'() {
    const s = S.set;
    const image = (k, label) => `<label>${label}<input type="file" accept="image/*" data-img="${k}"></label>${s[k] ? `<div class="row"><img src="${esc(s[k])}" alt="${label}" style="max-height:90px">${btn('delimg', 'Hapus', '', k)}</div>` : ''}`;
    return `<h1>Pengaturan</h1><form class="card" data-form="set"><h2>Toko</h2>${field('name', 'Nama toko', s.name, 'required maxlength="40"')}
    <label>Peruntukan<select name="type">${['Kafe','Warung','Resto','Toko','Lainnya'].map(v => `<option ${v === s.type ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    ${field('address', 'Alamat dan telepon', s.address)}${field('note', 'Catatan bawah struk', s.note)}
    ${field('service', 'Service (%)', s.service, 'type="number" min="0" max="100" step="any"')}${field('tax', 'Pajak (%)', s.tax, 'type="number" min="0" max="100" step="any"')}
    ${field('pinOwner', 'PIN pemilik (4-6 angka)', s.pinOwner, 'inputmode="numeric" pattern="\\d{4,6}" required')}${field('pinCashier', 'PIN kasir (4-6 angka)', s.pinCashier, 'inputmode="numeric" pattern="\\d{4,6}" required')}
    <button class="btn pri">Simpan</button></form>
    <div class="card">${image('logo', 'Logo toko')}${image('qris', 'Gambar QRIS toko (dari GoPay Merchant, DANA Bisnis, bank, dll.)')}</div>
    <div class="card"><h2>Data</h2><div class="row">${btn('backup', 'Cadangkan')}<label>Pulihkan dari file<input type="file" accept=".json" data-restore></label></div>
    <div class="row">${btn('wipeask', 'Muat ulang data contoh', '', 'sample')}${btn('wipeask', 'Mulai toko kosong', 'danger', 'empty')}</div></div>`;
  },
};

/* ---------- mode pelanggan (tablet di meja kasir) ---------- */
function kioskView() {
  const cats = ['Semua', ...new Set(S.products.map(p => p.cat))];
  if (!cats.includes(cat)) cat = 'Semua';
  const t = totals(cart.items, 0, S.set);
  return `<main class="kiosk"><div class="row">${logo()}<h1 style="margin:0;flex:1">${esc(S.set.name)}</h1>${btn('unlockask', 'Khusus kasir')}</div>
  <div class="row">${cats.map(c => chip('cat', c, cat)).join('')}</div><div class="pos"><div class="grid">
  ${S.products.filter(p => cat === 'Semua' || p.cat === cat).map(p => `<button type="button" class="item" data-act="add" data-arg="${p.id}" ${p.stock === 0 ? 'disabled' : ''}>
    ${pic(p)}<b>${esc(p.name)}</b><br>${rp(p.price)}<br><span class="mute">${p.stock === 0 ? 'Habis' : ''}</span></button>`).join('') || '<p>Menu belum tersedia.</p>'}
  </div><div class="card" id="cart"><h2>Pesananmu</h2>
    ${cart.items.map((i, k) => `<div class="sp"><span>${esc(i.name)}<br><span class="mute">${rp(i.price * i.qty)}</span></span><span class="qty">
      <button type="button" data-act="qty" data-arg="${k},-1" aria-label="Kurangi">−</button> ${i.qty} <button type="button" data-act="qty" data-arg="${k},1" aria-label="Tambah">+</button></span></div>`).join('') || '<p class="mute">Pencet menu yang mau dipesan.</p>'}
    <label>Nama kamu<input data-cart="table" maxlength="30" value="${esc(cart.table)}"></label>
    <label>Catatan (misal: less sugar)<input data-cart="note" maxlength="100" value="${esc(cart.note)}"></label>
    ${t.service ? `<div class="sp"><span>Service</span><span>${rp(t.service)}</span></div>` : ''}${t.tax ? `<div class="sp"><span>Pajak</span><span>${rp(t.tax)}</span></div>` : ''}
    <div class="sp big"><span>Total</span><span>${rp(t.total)}</span></div>
    <div class="row">${btn('order', 'Bayar tunai di kasir', 'pri', 'Tunai')}${btn('order', 'Bayar QRIS', 'pri', 'QRIS')}${cart.items.length ? btn('clear', 'Batal') : ''}</div></div></div>
  ${cart.items.length ? btn('tocart', `Lihat pesanan · ${rp(t.total)}`, 'pri tocart') : ''}</main>`;
}

/* ---------- laporan ---------- */
function report() {
  const [a, b] = range();
  const all = S.trx.filter(t => t.at >= a && t.at <= b), list = all.filter(t => !t.void);
  const by = {}, top = {}, series = new Map();
  const label = t => { const d = new Date(t.at);
    return rep.mode === 'harian' ? String(d.getHours()).padStart(2, '0') + ':00'
      : rep.mode === 'tahunan' ? d.toLocaleDateString('id-ID', {month:'short'})
      : d.toLocaleDateString('id-ID', {day:'numeric', month:'short'}); };
  [...list].sort((x, y) => x.at - y.at).forEach(t => {
    by[t.method] = (by[t.method] || 0) + t.total;
    series.set(label(t), (series.get(label(t)) || 0) + t.total);
    t.items.forEach(i => top[i.name] = (top[i.name] || 0) + i.qty);
  });
  return {a, b, all, list, by, series:[...series], top:Object.entries(top).sort((x, y) => y[1] - x[1]),
    omzet:list.reduce((s, t) => s + t.total, 0), laba:list.reduce((s, t) => s + profit(t), 0)};
}
const period = d => `${d.a ? dt(d.a) : 'awal'} - ${d.b === Infinity ? 'sekarang' : dt(d.b)}`;
const rows = d => d.all.map(t => [t.no, dt(t.at), t.items.map(i => `${i.name} x${i.qty}`).join(', '), t.method, t.total, t.void ? 'Batal: ' + t.void : t.sample ? 'Contoh' : 'Selesai']);
const HEAD = ['Nomor','Waktu','Item','Bayar','Total','Status'];

function xlsx() {
  const d = report(), wb = XLSX.utils.book_new();
  const sheet = (n, data) => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(data), n);
  sheet('Ringkasan', [[S.set.name], ['Periode', period(d)], ['Omzet', d.omzet], ['Transaksi', d.list.length], ['Laba kotor', d.laba], ...Object.entries(d.by)]);
  sheet('Transaksi', [HEAD, ...rows(d)]);
  sheet('Terlaris', [['Produk','Terjual'], ...d.top]);
  XLSX.writeFile(wb, `laporan-${rep.mode}-${localInput(new Date(), 10)}.xlsx`);
}
function pdf() {
  const d = report(), doc = new jspdf.jsPDF();
  doc.setFontSize(15); doc.text(S.set.name, 14, 16); doc.setFontSize(10);
  doc.text([`Periode: ${period(d)}`, `Omzet: ${rp(d.omzet)}   Transaksi: ${d.list.length}   Laba kotor: ${rp(d.laba)}`], 14, 23);
  doc.autoTable({startY:34, head:[HEAD], body:rows(d).map(r => [...r.slice(0, 4), rp(r[4]), r[5]]), styles:{fontSize:8}});
  doc.save(`laporan-${rep.mode}-${localInput(new Date(), 10)}.pdf`);
}

/* ---------- struk & bayar ---------- */
function receiptHtml(t) {
  const line = (a, b) => `<div class="sp"><span>${a}</span><span>${b}</span></div>`;
  return `<div class="receipt ${S.set.paper === 80 ? 'w80' : ''}">${S.set.logo ? `<img src="${esc(S.set.logo)}" alt="">` : ''}<br><b>${esc(S.set.name)}</b><br>${esc(S.set.address)}<hr>
  ${esc(t.no)}<br>${dt(t.at)} · ${esc(t.by)}${t.table ? '<br>Meja/nama: ' + esc(t.table) : ''}${t.void ? '<br><b>*** BATAL ***</b>' : ''}<hr>
  ${t.items.map(i => line(`${esc(i.name)} x${i.qty}`, rp(i.price * i.qty))).join('')}<hr>${line('Subtotal', rp(t.sub))}
  ${t.discount ? line('Diskon', '-' + rp(t.discount)) : ''}${t.service ? line('Service', rp(t.service)) : ''}${t.tax ? line('Pajak', rp(t.tax)) : ''}
  <b>${line('TOTAL', rp(t.total))}</b>${line(esc(t.method), rp(t.paid))}${t.method === 'Tunai' ? line('Kembali', rp(t.change)) : ''}${t.note ? '<hr>' + esc(t.note) : ''}<hr>${esc(S.set.note)}</div>`;
}
function showReceipt(no) {
  const t = S.trx.find(x => x.no === no);
  modal(`<div class="row">${[58, 80].map(w => btn('paper', w + ' mm', S.set.paper === w ? 'pri' : '', w + ',' + no)).join('')}</div>${receiptHtml(t)}
    <div class="row">${btn('print', 'Cetak struk', 'pri', no)}${btn('close', 'Tutup')}</div>`);
}
function payDialog(method) {
  const t = totals(cart.items, cart.disc, S.set);
  const body = method === 'Tunai'
    ? `${field('paid', 'Uang diterima', t.total, `type="number" min="${t.total}" required`)}<div class="row">${[t.total, 50000, 100000].filter(v => v >= t.total).map(v => btn('cash', rp(v), '', v)).join('')}</div><p class="big" id="change">Kembalian: ${rp(0)}</p>`
    : method === 'QRIS'
    ? `${S.set.qris ? `<img class="qris" src="${esc(S.set.qris)}" alt="QRIS toko">` : '<p>Belum ada gambar QRIS. Pemilik bisa mengunggahnya di Pengaturan. Mode ini simulasi.</p>'}<label><input type="checkbox" required style="width:auto;display:inline;min-height:0"> Dana sudah masuk (cek di aplikasi merchant)</label>`
    : '<label><input type="checkbox" required style="width:auto;display:inline;min-height:0"> Transfer sudah masuk (cek mutasi)</label>';
  modal(`<h2>Bayar ${rp(t.total)}</h2><div class="row">${['Tunai','QRIS','Transfer'].map(m => chip('pay', m, method)).join('')}</div>
    <form data-form="pay"><input type="hidden" name="method" value="${method}">${body}<div class="row"><button class="btn pri">Selesaikan</button>${btn('close', 'Batal')}</div></form>`);
}

async function finish(method, paidInput) {
  if (!cart.items.length) return;
  for (const i of cart.items) {
    const p = S.products.find(x => x.id === i.id);
    if (p && p.stock !== null && p.stock < i.qty) return toast(`Stok ${p.name} tinggal ${p.stock}.`);
  }
  const t = totals(cart.items, cart.disc, S.set);
  const paid = method === 'Tunai' ? num(paidInput) : t.total;
  if (paid < t.total) return toast('Uang diterima kurang.');
  const day = localInput(new Date(), 10).replace(/-/g, '');
  const no = `TRX-${day}-${String(S.trx.filter(x => x.no.startsWith('TRX-' + day)).length + 1).padStart(3, '0')}`;
  cart.items.forEach(i => { const p = S.products.find(x => x.id === i.id); if (p && p.stock !== null) p.stock -= i.qty; });
  S.trx.push({no, at:Date.now(), items:cart.items, ...t, method, paid, change:paid - t.total, table:cart.table, note:cart.note, by:role});
  S.open = S.open.filter(o => o.id !== cart.id);
  cart = newCart();
  await save('trx', 'products', 'open');
  render(); showReceipt(no);
}

/* ---------- aksi ---------- */
const ACT = {
  key(v) { pin = v === 'x' ? pin.slice(0, -1) : (pin + v).slice(0, 6); render(); },
  login() {
    role = pin === S.set.pinOwner ? 'Pemilik' : pin === S.set.pinCashier ? 'Kasir' : null;
    if (!role) toast('PIN salah.');
    pin = ''; render();
  },
  kiosk() {
    if (cart.items.length) return toast('Simpan atau kosongkan pesanan yang sekarang dulu.');
    cart = newCart(); cat = 'Semua'; role = null; setKiosk(true); render();
  },
  unlockask() { modal(`<h2>Khusus kasir</h2><form data-form="unlock">${field('pin', 'PIN', '', 'type="password" inputmode="numeric" autocomplete="off" required')}<div class="row"><button class="btn pri">Buka</button>${btn('close', 'Kembali')}</div></form>`); },
  async order(method) {
    if (!cart.items.length) return toast('Pilih menu dulu.');
    const day = localInput(new Date(), 10), n = (S.set.queue?.day === day ? S.set.queue.n : 0) + 1;
    const no = 'A-' + String(n).padStart(2, '0'), t = totals(cart.items, 0, S.set);
    S.set.queue = {day, n};
    S.open = [...S.open, {...cart, id:uid(), table:cart.table.trim() ? `${no} · ${cart.table.trim()}` : no, pay:method}];
    cart = newCart(); await save('set', 'open'); render();
    modal(`<div style="text-align:center"><p>Nomor pesananmu</p><p style="font-size:48px;font-weight:700">${no}</p><p class="big">${rp(t.total)}</p>
      ${method === 'QRIS' && S.set.qris ? `<img class="qris" src="${esc(S.set.qris)}" alt="QRIS toko"><p>Scan lalu tunjukkan bukti bayar ke kasir.</p>` : `<p>Silakan bayar ${method === 'QRIS' ? 'QRIS ' : ''}di kasir.</p>`}
      ${btn('close', 'Selesai', 'pri')}</div>`);
  },
  logout() { role = null; cart = newCart(); close(); render(); },
  go(p) { page = p; render(); },
  cat(c) { cat = c; render(); },
  add(id) {
    const p = S.products.find(x => x.id === id), i = cart.items.find(x => x.id === id);
    if (p.stock !== null && (i?.qty || 0) >= p.stock) return toast('Stok tidak cukup.');
    i ? i.qty++ : cart.items.push({id, name:p.name, price:p.price, cost:p.cost, qty:1});
    render();
  },
  qty(v) {
    const [k, d] = v.split(',').map(Number), i = cart.items[k];
    if (d > 0) return ACT.add(i.id) ;
    if (--i.qty < 1) cart.items.splice(k, 1);
    render();
  },
  tocart() { $('#cart').scrollIntoView({behavior:'smooth'}); },
  clear() { cart = newCart(); render(); },
  async hold() {
    if (!cart.items.length) return toast('Pesanan masih kosong.');
    cart.id ||= uid();
    S.open = [...S.open.filter(o => o.id !== cart.id), cart];
    cart = newCart(); await save('open'); render(); toast('Bill disimpan.');
  },
  openlist() { modal(`<h2>Open bill</h2>${S.open.map(o => `<div class="sp"><span>${esc(o.table || 'Tanpa nama')}${o.pay ? ' · ' + esc(o.pay) : ''} · ${rp(totals(o.items, o.disc, S.set).total)}</span>${btn('resume', 'Buka', '', o.id)}</div>`).join('')}${btn('close', 'Tutup')}`); },
  resume(id) {
    if (cart.items.length && cart.id !== id) { close(); return toast('Simpan atau kosongkan pesanan yang sekarang dulu.'); }
    cart = structuredClone(S.open.find(o => o.id === id)); close(); render();
  },
  pay(m) { if (!cart.items.length) return toast('Pesanan masih kosong.'); payDialog(m); },
  cash(v) { const el = $('#dlg [name=paid]'); el.value = v; el.dispatchEvent(new Event('input', {bubbles:true})); },
  close,
  receipt:showReceipt,
  async paper(v) { const [w, no] = v.split(','); S.set.paper = Number(w); await save('set'); showReceipt(no); },
  print(no) { $('#print').innerHTML = receiptHtml(S.trx.find(x => x.no === no)); window.print(); },
  voidask(no) { modal(`<h2>Batalkan ${esc(no)}</h2><form data-form="void"><input type="hidden" name="no" value="${esc(no)}">${field('reason', 'Alasan', '', 'required')}<button class="btn danger">Batalkan transaksi</button> ${btn('close', 'Kembali')}</form>`); },
  edit(id) {
    const p = S.products.find(x => x.id === id) || {id:'', name:'', cat:'', price:'', cost:'', stock:'', img:''};
    modal(`<h2>${p.id ? 'Ubah' : 'Tambah'} produk</h2><form data-form="product"><input type="hidden" name="id" value="${p.id}">
    ${field('name', 'Nama', p.name, 'required maxlength="60"')}${field('cat', 'Kategori', p.cat, 'required maxlength="30"')}
    ${field('price', 'Harga jual', p.price, 'type="number" min="0" required')}${field('cost', 'Modal', p.cost, 'type="number" min="0"')}
    ${field('stock', 'Stok (kosongkan kalau tidak dihitung)', p.stock ?? '', 'type="number" min="0" step="1"')}
    ${p.img ? `<img src="${esc(p.img)}" alt="" style="max-height:90px"><label><input type="checkbox" name="noimg" style="width:auto;display:inline;min-height:0"> Hapus foto</label>` : ''}
    <label>Gambar bawaan (dipakai kalau tidak ada foto)<select name="art"><option value="">Otomatis</option>${Object.keys(ART).map(k => `<option ${k === p.art ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
    <label>Foto produk<input type="file" name="photo" accept="image/*"></label>
    <div class="row"><button class="btn pri">Simpan</button>${p.id ? btn('delask', 'Hapus produk', 'danger', p.id) : ''}${btn('close', 'Batal')}</div></form>`);
  },
  delask(id) { modal(`<p>Hapus produk ini? Riwayat penjualannya tetap ada.</p><div class="row">${btn('del', 'Hapus', 'danger', id)}${btn('close', 'Batal')}</div>`); },
  async del(id) { S.products = S.products.filter(p => p.id !== id); cart.items = cart.items.filter(i => i.id !== id); await save('products'); close(); render(); },
  mode(m) { rep.mode = m; render(); },
  xlsx, pdf,
  async theme(n) { S.set.theme = n; S.set.colors = null; await save('set'); render(); },
  async usemine(i) { const m = S.set.mine[i]; S.set.colors = [...m.colors]; S.set.layout = m.layout; await save('set'); render(); },
  async delmine(i) { S.set.mine.splice(i, 1); await save('set'); render(); },
  async layout(v) { S.set.layout = v; await save('set'); render(); },
  usahaask(n) { modal(`<p>Daftar produk sekarang (termasuk fotonya) akan diganti dengan template ${esc(n)}.</p><div class="row">${btn('usaha', 'Ganti produk', 'danger', n)}${btn('close', 'Batal')}</div>`); },
  async usaha(n) { S.products = menu(n); S.open = []; cart = newCart(); cat = 'Semua'; await save('products', 'open'); close(); page = n === 'Kosong' ? 'Produk' : 'Kasir'; render(); },
  async delimg(k) { S.set[k] = ''; await save('set'); render(); },
  backup() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], {type:'application/json'}));
    a.download = `cadangan-kasir-${localInput(new Date(), 10)}.json`; a.click(); URL.revokeObjectURL(a.href);
  },
  wipeask(kind) { modal(`<p>Semua produk, transaksi, dan bill di perangkat ini akan diganti. Cadangkan dulu kalau masih perlu.</p><div class="row">${btn('wipe', 'Lanjutkan', 'danger', kind)}${btn('close', 'Batal')}</div>`); },
  async wipe(kind) {
    if (kind === 'sample') sample(); else Object.assign(S, {products:[], trx:[], open:[], closes:[]});
    cart = newCart(); await save('products', 'trx', 'open', 'closes'); close(); render();
  },
};

// kecilkan foto supaya penyimpanan browser tidak cepat penuh
async function shrink(file, max, type = 'image/jpeg') {
  const bmp = await createImageBitmap(file), k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const g = c.getContext('2d');
  if (type === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
  g.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL(type, .82);
}

const FORMS = {
  unlock(f) {
    role = f.pin === S.set.pinOwner ? 'Pemilik' : f.pin === S.set.pinCashier ? 'Kasir' : null;
    if (!role) return toast('PIN salah.');
    setKiosk(false); cart = newCart(); page = 'Kasir'; close(); render();
  },
  async mine(f) {
    S.set.mine = [...S.set.mine, {name:f.name.trim(), colors:[...colors()], layout:S.set.layout}];
    await save('set'); render(); toast('Template disimpan.');
  },
  pay: f => finish(f.method, f.paid),
  async product(f) {
    const old = S.products.find(x => x.id === f.id);
    let img = f.noimg ? '' : old?.img || '';
    if (f.photo.size) img = await shrink(f.photo, 480);
    const p = {id:f.id || uid(), name:f.name.trim(), cat:f.cat.trim(), price:num(f.price), cost:num(f.cost), stock:f.stock === '' ? null : Math.floor(num(f.stock)), img, art:f.art};
    old ? Object.assign(old, p) : S.products.push(p);
    await save('products'); close(); render();
  },
  async set(f) {
    if (f.pinOwner === f.pinCashier) return toast('PIN pemilik dan kasir harus beda.');
    Object.assign(S.set, f, {tax:num(f.tax), service:num(f.service)});
    await save('set'); render(); toast('Tersimpan.');
  },
  async close(f) {
    S.closes.push({at:Date.now(), by:role, expect:num(f.start) + num(f.cash), count:num(f.count)});
    await save('closes'); render();
  },
  async void(f) {
    const t = S.trx.find(x => x.no === f.no);
    if (!t || t.void) return;
    t.void = f.reason.trim() || '-';
    if (!t.sample) t.items.forEach(i => { const p = S.products.find(x => x.id === i.id); if (p && p.stock !== null) p.stock += i.qty; });
    await save('trx', 'products'); close(); render();
  },
};

document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) ACT[b.dataset.act](b.dataset.arg); });
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.dataset.busy) return; // cegah transaksi dobel
  e.target.dataset.busy = 1;
  Promise.resolve(FORMS[e.target.dataset.form](Object.fromEntries(new FormData(e.target))))
    .catch(err => { console.error(err); toast('Gagal: ' + (err?.message || 'coba lagi')); })
    .finally(() => delete e.target.dataset.busy);
});
document.addEventListener('input', e => {
  const k = e.target.dataset.cart;
  if (k) cart[k] = k === 'disc' ? num(e.target.value) : e.target.value;
  if (e.target.name === 'paid') $('#change').textContent = 'Kembalian: ' + rp(Math.max(0, e.target.value - totals(cart.items, cart.disc, S.set).total));
});
document.addEventListener('change', async e => {
  const el = e.target, d = el.dataset;
  try {
    if (d.cart === 'disc') render();
    else if (d.rep) { rep[d.rep] = el.value; render(); }
    else if (d.color) { S.set.colors = [...colors()]; S.set.colors[d.color] = el.value; await save('set'); render(); }
    else if (d.photo && el.files[0]) { S.products.find(p => p.id === d.photo).img = await shrink(el.files[0], 480); await save('products'); render(); }
    else if (d.img && el.files[0]) { S.set[d.img] = await shrink(el.files[0], d.img === 'qris' ? 900 : 300, 'image/png'); await save('set'); render(); }
    else if ('restore' in d && el.files[0]) await restore(el.files[0]);
  } catch (err) { console.error(err); toast('File tidak bisa dibaca.'); }
});

async function restore(file) {
  // angka dipakai langsung di tampilan, jadi tolak file yang menyelipkan teks di situ
  const x = JSON.parse(await file.text(), (k, v) => {
    if (['price','cost','qty','stock'].includes(k) && v !== null && !Number.isFinite(v)) throw new Error('angka rusak');
    return v;
  });
  const hex = c => /^#[0-9a-f]{6}$/i.test(c);
  const ok = x?.set && typeof x.set.name === 'string' && ['products','trx','open','closes'].every(k => Array.isArray(x[k]))
    && x.products.every(p => /^\w+$/.test(p.id) && typeof p.name === 'string') && x.trx.every(t => typeof t.no === 'string' && Array.isArray(t.items))
    && [x.set.colors || [], ...(x.set.mine || []).map(m => m.colors)].every(c => Array.isArray(c) && c.length <= 4 && c.every(hex));
  if (!ok) return toast('Itu bukan file cadangan kasir.');
  S = {set:{...DEFAULTS, ...x.set}, products:x.products, trx:x.trx, open:x.open, closes:x.closes};
  cart = newCart(); await save('set', 'products', 'trx', 'open', 'closes'); render(); toast('Data dipulihkan.');
}

(async () => {
  try {
    db = await idb();
    const set = await get('set');
    if (set) {
      S.set = {...DEFAULTS, ...set};
      for (const k of ['products','trx','open','closes']) S[k] = await get(k) || [];
    } else { sample(); await save('set', 'products', 'trx', 'open', 'closes'); }
    render();
  } catch (err) {
    console.error(err);
    $('#app').textContent = 'Penyimpanan browser tidak bisa dibuka. Coba di luar mode privat.';
  }
})();
