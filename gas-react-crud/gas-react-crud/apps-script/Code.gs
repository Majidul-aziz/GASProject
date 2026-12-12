/**
 * Backend CRUD "Items" — Google Apps Script + Google Sheets
 *
 * Alur: React -> Vercel (/api/gas) -> doPost() di file ini -> Sheet "Items"
 * Autentikasi: field `secret` di body harus sama dengan Script Property API_SECRET.
 */

const SHEET_NAME = 'Items';
const HEADERS = ['id', 'nama', 'kategori', 'harga', 'createdAt', 'updatedAt'];

// ---------- Router ----------
const ROUTES = {
  'items.list': () => listItems_(),
  'items.create': (req) => createItem_(req.data),
  'items.update': (req) => updateItem_(req.id, req.data),
  'items.delete': (req) => deleteItem_(req.id),
};

function doGet() {
  // Cek cepat di browser bahwa deployment aktif (tidak membuka data apa pun).
  return json_({ ok: true, message: 'API aktif. Gunakan POST.' });
}

function doPost(e) {
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    const secret = props_().getProperty('API_SECRET');
    if (!secret || req.secret !== secret) throw new Error('Unauthorized');

    const handler = ROUTES[req.action];
    if (!handler) throw new Error('Action tidak dikenal: ' + req.action);

    return json_({ ok: true, data: handler(req) });
  } catch (err) {
    return json_({ ok: false, error: String((err && err.message) || err) });
  }
}

// ---------- Setup (jalankan SEKALI dari editor) ----------
function setup() {
  const ss = getSpreadsheet_();
  const sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);

  sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
  sh.setFrozenRows(1);

  // Kolom teks diformat "plain text" supaya ID & tanggal ISO tidak diubah Sheets,
  // dan isi seperti "=IMPORTXML(...)" tidak dieksekusi sebagai formula.
  const rows = Math.max(sh.getMaxRows() - 1, 1);
  [1, 2, 3, 5, 6].forEach((col) => sh.getRange(2, col, rows, 1).setNumberFormat('@'));

  if (!props_().getProperty('API_SECRET')) {
    props_().setProperty('API_SECRET', Utilities.getUuid() + Utilities.getUuid());
  }
  Logger.log('Setup selesai. API_SECRET kamu: ' + props_().getProperty('API_SECRET'));
}

// ---------- Operasi CRUD ----------
function listItems_() {
  const sh = getSheet_();
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh
    .getRange(2, 1, last - 1, HEADERS.length)
    .getValues()
    .filter((r) => r[0] !== '')
    .map(rowToObj_);
}

function createItem_(data) {
  return withLock_(() => {
    const sh = getSheet_();
    const now = new Date().toISOString();
    const item = Object.assign({ id: Utilities.getUuid() }, clean_(data), {
      createdAt: now,
      updatedAt: now,
    });
    sh.appendRow(HEADERS.map((h) => item[h]));
    return item;
  });
}

function updateItem_(id, data) {
  return withLock_(() => {
    const sh = getSheet_();
    const row = findRow_(sh, id);
    if (row === -1) throw new Error('Data tidak ditemukan');

    const current = rowToObj_(sh.getRange(row, 1, 1, HEADERS.length).getValues()[0]);
    const item = Object.assign({}, current, clean_(data), {
      id: current.id,
      updatedAt: new Date().toISOString(),
    });
    sh.getRange(row, 1, 1, HEADERS.length).setValues([HEADERS.map((h) => item[h])]);
    return item;
  });
}

function deleteItem_(id) {
  return withLock_(() => {
    const sh = getSheet_();
    const row = findRow_(sh, id);
    if (row === -1) throw new Error('Data tidak ditemukan');
    sh.deleteRow(row);
    return { id: id };
  });
}

// ---------- Helper ----------
function clean_(d) {
  d = d || {};
  const nama = String(d.nama || '').trim();
  if (!nama) throw new Error('Nama wajib diisi');
  if (nama.length > 100) throw new Error('Nama maksimal 100 karakter');

  const harga = Number(d.harga);
  if (!isFinite(harga) || harga < 0) throw new Error('Harga harus berupa angka 0 atau lebih');

  return { nama: nama, kategori: String(d.kategori || '').trim().slice(0, 50), harga: harga };
}

function rowToObj_(row) {
  const obj = {};
  HEADERS.forEach((h, i) => {
    let v = row[i];
    if (v instanceof Date) v = v.toISOString();
    obj[h] = v;
  });
  return obj;
}

function findRow_(sh, id) {
  const last = sh.getLastRow();
  if (last < 2 || !id) return -1;
  const ids = sh.getRange(2, 1, last - 1, 1).getValues().map((r) => r[0]);
  const idx = ids.indexOf(id);
  return idx === -1 ? -1 : idx + 2; // +2: baris 1 = header, array mulai dari 0
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function props_() {
  return PropertiesService.getScriptProperties();
}

function getSpreadsheet_() {
  // Jika Script Property SS_ID diisi -> buka spreadsheet itu (script standalone).
  // Jika kosong -> pakai spreadsheet tempat script ini terpasang (Extensions > Apps Script).
  const id = props_().getProperty('SS_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}

function getSheet_() {
  const sh = getSpreadsheet_().getSheetByName(SHEET_NAME);
  if (!sh) throw new Error('Sheet "' + SHEET_NAME + '" belum ada. Jalankan setup() dulu.');
  return sh;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}


curl -L -X POST "https://script.google.com/macros/s/AKfycbzkchhs-MXRREd8cK8gP2gVkW8zMaWBqYkW2rpm5fm-7ry9BZG1b647B44ykcdMP-2U/exec" \
  -H "Content-Type: text/plain" \
  -d '{"action":"items.list","secret":"ed423c6c-ade7-48fc-b259-90c150aa48cfd406e983-a158-4439-90b2-201201dc6280"}'
# -> {"ok":true,"data":[]}