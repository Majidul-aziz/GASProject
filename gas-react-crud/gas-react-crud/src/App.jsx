import { useEffect, useState } from 'react';
import { api } from './api.js';

const EMPTY = { nama: '', kategori: '', harga: '' };

const rupiah = (n) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(n) || 0);

export default function App() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      setItems(await api('items.list'));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function resetForm() {
    setForm(EMPTY);
    setEditId(null);
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (editId) {
        const saved = await api('items.update', { id: editId, data: form });
        setItems((list) => list.map((it) => (it.id === saved.id ? saved : it)));
      } else {
        const saved = await api('items.create', { data: form });
        setItems((list) => [...list, saved]);
      }
      resetForm();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(item) {
    if (!window.confirm(`Hapus "${item.nama}"?`)) return;
    setBusy(true);
    setError('');
    try {
      await api('items.delete', { id: item.id });
      setItems((list) => list.filter((it) => it.id !== item.id));
      if (editId === item.id) resetForm();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function startEdit(item) {
    setEditId(item.id);
    setForm({ nama: item.nama, kategori: item.kategori, harga: item.harga });
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <main className="page">
      <header className="head">
        <h1>Daftar barang</h1>
        <p>Data tersimpan di Google Sheets, lewat Apps Script.</p>
      </header>

      <form className="form" onSubmit={submit}>
        <label>
          Nama
          <input value={form.nama} onChange={set('nama')} maxLength={100} required />
        </label>
        <label>
          Kategori
          <input value={form.kategori} onChange={set('kategori')} maxLength={50} />
        </label>
        <label>
          Harga (Rp)
          <input type="number" min="0" step="any" value={form.harga} onChange={set('harga')} required />
        </label>
        <div className="actions">
          <button type="submit" className="primary" disabled={busy}>
            {busy ? 'Menyimpan…' : editId ? 'Simpan perubahan' : 'Tambah barang'}
          </button>
          {editId && (
            <button type="button" onClick={resetForm} disabled={busy}>
              Batal
            </button>
          )}
        </div>
      </form>

      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}

      <div className="bar">
        <span>{loading ? 'Memuat…' : `${items.length} barang`}</span>
        <button onClick={load} disabled={loading || busy}>
          Muat ulang
        </button>
      </div>

      <div className="sheet">
        <table>
          <thead>
            <tr>
              <th className="rowhead" />
              <th>Nama</th>
              <th>Kategori</th>
              <th className="num">Harga</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {!loading && items.length === 0 && (
              <tr>
                <td colSpan={5} className="empty">
                  Belum ada barang. Isi formulir di atas untuk menambahkan yang pertama.
                </td>
              </tr>
            )}
            {items.map((it, i) => (
              <tr key={it.id} className={it.id === editId ? 'editing' : ''}>
                <td className="rowhead">{i + 1}</td>
                <td>{it.nama}</td>
                <td>{it.kategori}</td>
                <td className="num">{rupiah(it.harga)}</td>
                <td className="row-actions">
                  <button onClick={() => startEdit(it)} disabled={busy}>
                    Ubah
                  </button>
                  <button className="danger" onClick={() => remove(it)} disabled={busy}>
                    Hapus
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
