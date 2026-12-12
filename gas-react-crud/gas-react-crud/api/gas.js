// Vercel Serverless Function: meneruskan request dari React ke Google Apps Script.
// GAS_URL dan GAS_SECRET hanya ada di server, tidak pernah masuk ke bundle React.

const ALLOWED_ACTIONS = new Set([
  'items.list',
  'items.create',
  'items.update',
  'items.delete',
]);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const { GAS_URL, GAS_SECRET } = process.env;
  if (!GAS_URL || !GAS_SECRET) {
    return res
      .status(500)
      .json({ ok: false, error: 'Environment variable GAS_URL / GAS_SECRET belum diisi' });
  }

  const body = typeof req.body === 'string' ? safeParse(req.body) : req.body || {};
  if (!ALLOWED_ACTIONS.has(body.action)) {
    return res.status(400).json({ ok: false, error: 'Action tidak diizinkan' });
  }

  try {
    const upstream = await fetch(GAS_URL, {
      method: 'POST',
      // text/plain agar GAS tidak butuh preflight; secret ditambahkan di sini (server-side)
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...body, secret: GAS_SECRET }),
      redirect: 'follow',
    });

    const text = await upstream.text();
    const json = safeParse(text);
    if (!json) {
      return res.status(502).json({
        ok: false,
        error:
          'Respons dari Apps Script bukan JSON. Pastikan deployment Web App diset "Anyone" dan URL berakhiran /exec.',
      });
    }
    return res.status(200).json(json);
  } catch (err) {
    return res.status(502).json({ ok: false, error: 'Gagal menghubungi Apps Script: ' + err.message });
  }
}

function safeParse(s) {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}
