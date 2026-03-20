// ---- Utility ----
function parseNum(str) {
  return parseInt(str.replace(/\./g, '').replace(/,/g, '')) || 0;
}

function formatIDR(n) {
  return Math.round(n).toLocaleString('id-ID');
}

function formatIDRFull(n) {
  return 'Rp ' + formatIDR(n);
}

function toWords(n) {
  if (n >= 1e9) return (n / 1e9).toFixed(1).replace('.0','') + ' miliar';
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace('.0','') + ' juta';
  if (n >= 1e3) return (n / 1e3).toFixed(0) + ' ribu';
  return n.toString();
}

function formatInput(el) {
  const raw = el.value.replace(/\./g, '');
  const num = parseInt(raw);
  if (!isNaN(num)) {
    el.value = num.toLocaleString('id-ID');
  }
  updateHints();
}

function updateHints() {
  const t = parseNum(document.getElementById('total').value);
  const m = parseNum(document.getElementById('maxval').value);
  document.getElementById('total-hint').textContent = t ? '= ' + toWords(t) : '';
  document.getElementById('maxval-hint').textContent = m ? '= ' + toWords(m) : '';
}

// ---- Generator ----
function randOdd(min, max) {
  if (min > max) return min % 2 !== 0 ? min : min + 1;
  let v = Math.floor(Math.random() * (max - min + 1)) + min;
  if (v % 2 === 0) v--;
  if (v < min) v = (min % 2 !== 0) ? min : min + 1;
  if (v > max) v -= 2;
  return v;
}

let lastParts = [];
let lastTotal = 0;

function generate() {
  const total = parseNum(document.getElementById('total').value);
  const maxval = parseNum(document.getElementById('maxval').value);
  const partsEl = document.getElementById('parts').value;

  if (!total || !maxval) { showToast('Isi total dan maks per bagian dulu!'); return; }
  if (maxval >= total) { showToast('Maks per bagian harus lebih kecil dari total!'); return; }

  let n;
  if (partsEl === 'auto') {
    n = Math.ceil(total / (maxval * 0.88));
    if (n < 2) n = 2;
  } else {
    n = parseInt(partsEl);
  }

  const minPossible = n * 1001;
  if (minPossible > total) {
    showToast('Terlalu banyak bagian untuk total ini!'); return;
  }
  if (Math.ceil(total / n) >= maxval) {
    showToast('Tidak bisa dibagi — kurangi bagian atau naikkan batas maks!'); return;
  }

  let parts = [];
  let remaining = total;
  let ok = true;

  for (let i = 0; i < n - 1; i++) {
    const left = n - 1 - i;
    const minNeeded = remaining - (maxval - 1) * left;
    const lo = Math.max(1001, minNeeded > 0 ? (minNeeded % 2 !== 0 ? minNeeded : minNeeded + 1) : 1001);
    const hi = maxval - 1;
    if (lo > hi || lo > remaining - left * 1001) { ok = false; break; }
    const hiCapped = Math.min(hi, remaining - left * 1001);
    let v = randOdd(lo, hiCapped);
    parts.push(v);
    remaining -= v;
  }

  if (!ok) { showToast('Gagal generate — coba ubah jumlah bagian.'); return; }

  parts.push(remaining); // last part = even (genap) to close exactly
  lastParts = [...parts];
  lastTotal = total;

  renderTable(parts, total, maxval);
}

function renderTable(parts, total, maxval) {
  const sum = parts.reduce((a, b) => a + b, 0);
  const selisih = total - sum;

  document.getElementById('stat-total').textContent = formatIDRFull(total);
  document.getElementById('stat-parts').textContent = parts.length;
  document.getElementById('stat-avg').textContent = formatIDRFull(sum / parts.length);

  const statusEl = document.getElementById('stat-status');
  if (selisih === 0) {
    statusEl.innerHTML = '<span class="stat-val">✓ Tepat</span>';
    statusEl.className = 'stat-pill status';
  } else {
    statusEl.innerHTML = `<span class="stat-val">⚠ Selisih ${formatIDR(Math.abs(selisih))}</span>`;
    statusEl.className = 'stat-pill status';
    statusEl.style.borderColor = '#f5a623';
    statusEl.style.background = 'rgba(245,166,35,0.08)';
  }

  const tbody = document.getElementById('result-body');
  const tfoot = document.getElementById('result-foot');
  tbody.innerHTML = '';
  tfoot.innerHTML = '';

  // START row
  const startRow = document.createElement('tr');
  startRow.className = 'row-start';
  startRow.innerHTML = `<td>START</td><td class="label-col">Saldo Awal</td><td class="num">${formatIDRFull(total)}</td><td></td>`;
  tbody.appendChild(startRow);

  parts.forEach((v, i) => {
    const tr = document.createElement('tr');
    const isLast = i === parts.length - 1;
    const isOdd = v % 2 !== 0;
    const typeTag = isOdd
      ? '<span class="type-ganjil">Ganjil</span>'
      : '<span class="type-genap">Genap</span>';
    const rowLabel = isLast ? 'Bagian Penutup (Genap)' : `Bagian ke-${i + 1}`;
    tr.innerHTML = `
      <td>${i + 1}</td>
      <td class="label-col">${rowLabel}</td>
      <td class="num">${formatIDRFull(v)}</td>
      <td>${typeTag}</td>
    `;
    if (isLast) tr.className = 'row-finish';
    tbody.appendChild(tr);
  });

  // Footer
  tfoot.innerHTML = `
    <tr><td colspan="2"><strong>TOTAL</strong></td><td class="num"><strong>${formatIDRFull(sum)}</strong></td><td></td></tr>
    <tr class="row-selisih"><td colspan="2">SELISIH</td><td class="num">${formatIDR(selisih)}</td><td></td></tr>
  `;

  document.getElementById('result-area').classList.remove('hidden');
}

// ---- Export Excel ----
function exportExcel() {
  if (!lastParts.length) { showToast('Generate dulu sebelum export!'); return; }

  const rows = [['No', 'Keterangan', 'Nominal', 'Tipe']];
  rows.push(['START', 'Saldo Awal', lastTotal, '']);
  lastParts.forEach((v, i) => {
    const isLast = i === lastParts.length - 1;
    rows.push([
      i + 1,
      isLast ? 'Bagian Penutup (Genap)' : `Bagian ke-${i + 1}`,
      v,
      v % 2 !== 0 ? 'Ganjil' : 'Genap'
    ]);
  });
  const sum = lastParts.reduce((a, b) => a + b, 0);
  rows.push(['', 'TOTAL', sum, '']);
  rows.push(['', 'SELISIH', lastTotal - sum, '']);

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 8 }, { wch: 28 }, { wch: 20 }, { wch: 10 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Pecahan');
  XLSX.writeFile(wb, `PecahNominal_${formatIDR(lastTotal)}_${dateStr()}.xlsx`);
  showToast('Excel berhasil didownload!');
}

// ---- Export PDF ----
function exportPDF() {
  if (!lastParts.length) { showToast('Generate dulu sebelum export!'); return; }

  const sum = lastParts.reduce((a, b) => a + b, 0);
  const rows = lastParts.map((v, i) => {
    const isLast = i === lastParts.length - 1;
    return `<tr>
      <td>${i + 1}</td>
      <td>${isLast ? 'Bagian Penutup (Genap)' : 'Bagian ke-' + (i + 1)}</td>
      <td style="text-align:right;font-family:monospace">${formatIDRFull(v)}</td>
      <td>${v % 2 !== 0 ? 'Ganjil' : 'Genap'}</td>
    </tr>`;
  }).join('');

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8" />
<title>PecahNominal</title>
<style>
  body { font-family: 'Segoe UI', sans-serif; padding: 32px; color: #111; font-size: 13px; }
  h1 { font-size: 22px; margin-bottom: 4px; }
  .sub { color: #666; margin-bottom: 24px; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; }
  th { background: #111; color: #fff; padding: 8px 12px; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: .05em; }
  td { padding: 8px 12px; border-bottom: 1px solid #eee; }
  .num { text-align: right; font-family: monospace; }
  tfoot td { font-weight: bold; background: #f5f5f5; }
  .tag-ganjil { background: #d1fae5; color: #065f46; padding: 2px 8px; border-radius: 12px; font-size: 11px; }
  .tag-genap { background: #dbeafe; color: #1e3a8a; padding: 2px 8px; border-radius: 12px; font-size: 11px; }
  @media print { button { display: none; } }
</style>
</head>
<body>
<h1>⬡ PecahNominal</h1>
<p class="sub">Tanggal: ${new Date().toLocaleString('id-ID')} &nbsp;|&nbsp; Total: ${formatIDRFull(lastTotal)} &nbsp;|&nbsp; ${lastParts.length} bagian</p>
<table>
  <thead><tr><th>#</th><th>Keterangan</th><th style="text-align:right">Nominal</th><th>Tipe</th></tr></thead>
  <tbody>
    <tr style="background:#f0fdf4"><td><b>START</b></td><td>Saldo Awal</td><td class="num">${formatIDRFull(lastTotal)}</td><td></td></tr>
    ${rows}
  </tbody>
  <tfoot>
    <tr><td colspan="2">TOTAL</td><td class="num">${formatIDRFull(sum)}</td><td></td></tr>
    <tr><td colspan="2" style="color:#888">SELISIH</td><td class="num" style="color:#888">${formatIDR(lastTotal - sum)}</td><td></td></tr>
  </tfoot>
</table>
<script>window.onload=()=>{window.print();}<\/script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const w = window.open(url, '_blank');
  if (!w) showToast('Aktifkan popup untuk export PDF');
  else showToast('Halaman PDF siap dicetak!');
}

// ---- History ----
function loadHistory() {
  try { return JSON.parse(localStorage.getItem('pecah_history') || '[]'); }
  catch { return []; }
}

function saveHistory() {
  if (!lastParts.length) { showToast('Generate dulu sebelum menyimpan!'); return; }
  const history = loadHistory();
  const entry = {
    id: Date.now(),
    time: new Date().toLocaleString('id-ID'),
    total: lastTotal,
    parts: [...lastParts]
  };
  history.unshift(entry);
  if (history.length > 50) history.pop();
  localStorage.setItem('pecah_history', JSON.stringify(history));
  updateHistoryBadge();
  showToast('Tersimpan ke riwayat!');
}

function clearHistory() {
  if (!confirm('Hapus semua riwayat?')) return;
  localStorage.removeItem('pecah_history');
  renderHistory();
  updateHistoryBadge();
}

function deleteHistoryItem(id) {
  const history = loadHistory().filter(h => h.id !== id);
  localStorage.setItem('pecah_history', JSON.stringify(history));
  renderHistory();
  updateHistoryBadge();
}

function loadHistoryItem(id) {
  const entry = loadHistory().find(h => h.id === id);
  if (!entry) return;
  lastParts = [...entry.parts];
  lastTotal = entry.total;
  document.getElementById('total').value = formatIDR(entry.total);
  renderTable(entry.parts, entry.total);
  showTab('generator');
  showToast('Riwayat dimuat!');
}

function renderHistory() {
  const history = loadHistory();
  const el = document.getElementById('history-list');
  if (!history.length) {
    el.innerHTML = '<div class="empty-state">Belum ada riwayat tersimpan.</div>';
    return;
  }
  el.innerHTML = history.map(h => {
    const chips = h.parts.map(v => `<span class="num-chip">${formatIDRFull(v)}</span>`).join('');
    return `<div class="history-item">
      <div class="history-meta">
        <div>
          <div class="history-title">${formatIDRFull(h.total)}</div>
          <div class="history-time">${h.time}</div>
        </div>
        <div class="history-pills">
          <span class="stat-pill"><span class="stat-label">Bagian</span><span class="stat-val">${h.parts.length}</span></span>
        </div>
      </div>
      <div class="history-nums">${chips}</div>
      <div class="history-actions">
        <button class="btn-sm" onclick="loadHistoryItem(${h.id})">Muat</button>
        <button class="btn-sm" onclick="exportHistoryExcel(${h.id})">↓ Excel</button>
        <button class="btn-sm" onclick="deleteHistoryItem(${h.id})" style="color:var(--danger)">Hapus</button>
      </div>
    </div>`;
  }).join('');
}

function exportHistoryExcel(id) {
  const entry = loadHistory().find(h => h.id === id);
  if (!entry) return;
  lastParts = entry.parts;
  lastTotal = entry.total;
  exportExcel();
}

function updateHistoryBadge() {
  const count = loadHistory().length;
  const badge = document.getElementById('history-badge');
  if (count > 0) {
    badge.textContent = count;
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

// ---- Tabs ----
function showTab(name) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('tab-' + name).classList.add('active');
  document.querySelectorAll('.nav-btn').forEach(b => {
    if (b.textContent.toLowerCase().includes(name === 'generator' ? 'generator' : 'riwayat')) {
      b.classList.add('active');
    }
  });
  if (name === 'history') renderHistory();
}

// ---- Toast ----
let toastTimer;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.classList.add('hidden'), 300);
  }, 2500);
}

// ---- Utils ----
function dateStr() {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
}

// ---- Init ----
window.addEventListener('DOMContentLoaded', () => {
  updateHints();
  updateHistoryBadge();
  generate();
});
