// app.js
async function api(action, payload = {}) {
  const res = await fetch('/api/gas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...payload }),
  });
  const json = await res.json();
  if (!json.ok) throw new Error(json.error);
  return json.data;
}

async function load() {
  const items = await api('items.list');
  document.querySelector('#tbody').innerHTML = items
    .map(i => `<tr><td>${esc(i.nama)}</td><td>${esc(i.harga)}</td></tr>`)
    .join('');
}

// Selalu escape data dari Sheets sebelum dimasukkan lewat innerHTML
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

load();