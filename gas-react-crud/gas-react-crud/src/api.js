// Semua request lewat proxy Vercel (/api/gas) -> tidak ada masalah CORS,
// dan URL + secret GAS tidak pernah ada di browser.
export async function api(action, payload = {}) {
  const res = await fetch('/api/gas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...payload }),
  });

  let json;
  try {
    json = await res.json();
  } catch {
    throw new Error(`Server mengembalikan respons tidak valid (HTTP ${res.status})`);
  }
  if (!json.ok) throw new Error(json.error || 'Terjadi kesalahan');
  return json.data;
}
