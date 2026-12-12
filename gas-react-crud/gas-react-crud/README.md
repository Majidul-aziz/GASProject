# CRUD sederhana: React + Google Apps Script + Google Sheets (deploy di Vercel)

```
Browser (React) ──► Vercel  /api/gas  ──► Apps Script Web App ──► Google Sheets
                    (proxy + secret)       (doPost, validasi)       (sheet "Items")
     ▲
  GitHub (Vercel auto-deploy setiap push)
```

| Folder / file | Fungsi |
|---|---|
| `apps-script/Code.gs` | Backend: router `action`, CRUD, validasi, lock |
| `apps-script/appsscript.json` | Manifest (opsional, untuk `clasp`) |
| `api/gas.js` | Proxy Vercel: menambahkan `secret`, meneruskan ke GAS |
| `src/` | Frontend React (Vite): form + tabel |
| `vite.config.js` | Menjalankan `api/gas.js` juga saat `npm run dev` |

Data yang dikelola: **Items** dengan kolom `id, nama, kategori, harga, createdAt, updatedAt`.

---

## Prasyarat

- Akun Google (Gmail biasa sudah cukup)
- Akun GitHub dan akun Vercel (login Vercel dengan GitHub)
- Node.js 18 atau lebih baru dan Git terpasang di komputer

---

## Bagian A. Backend: Google Sheets + Apps Script

### A1. Buat spreadsheet dan buka editor Apps Script
1. Buka <https://sheets.new>, beri nama misalnya `DB Items`.
2. Menu **Extensions → Apps Script**. Script ini otomatis terikat ke spreadsheet tersebut.

### A2. Tempel kode
1. Hapus isi `Code.gs` bawaan, lalu tempel seluruh isi `apps-script/Code.gs`.
2. Klik **Save** (ikon disket).

### A3. Jalankan `setup()` sekali
1. Di dropdown fungsi (atas editor) pilih **`setup`**, klik **Run**.
2. Muncul "Authorization required" → **Review permissions** → pilih akun Google.
3. Jika muncul peringatan *"Google hasn't verified this app"*: klik **Advanced → Go to (nama project) (unsafe) → Allow**. Ini normal karena script buatanmu sendiri.
4. Buka **Execution log** (bawah editor). Salin nilai **API_SECRET** dari baris `Setup selesai. API_SECRET kamu: ...`.

`setup()` membuat sheet `Items` + header, mengatur format kolom, dan membuat `API_SECRET` acak.
Kamu juga bisa melihat/mengubahnya di **Project Settings (ikon gear) → Script Properties**.

> Jika script dibuat standalone (bukan dari Extensions), tambahkan Script Property `SS_ID` berisi ID spreadsheet (bagian antara `/d/` dan `/edit` pada URL sheet).

### A4. Deploy sebagai Web App
1. Klik **Deploy → New deployment**.
2. Ikon gear di samping "Select type" → **Web app**.
3. Isi:
   - **Description**: `v1`
   - **Execute as**: **Me**
   - **Who has access**: **Anyone**
4. Klik **Deploy**, lalu **salin Web app URL** (berakhiran `/exec`).

> Pakai akun Google Workspace (kantor/sekolah)? Admin kadang membatasi opsi "Anyone". Jika opsi itu tidak muncul, proxy Vercel tidak akan bisa mengakses GAS. Pakai akun Gmail pribadi atau minta admin melonggarkan.

### A5. Tes backend
Buka URL `/exec` di browser. Harus tampil:
```json
{"ok":true,"message":"API aktif. Gunakan POST."}
```
Tes POST dari terminal (ganti URL dan secret):
```bash
curl -L -X POST "https://script.google.com/macros/s/XXXX/exec" \
  -H "Content-Type: text/plain" \
  -d '{"action":"items.list","secret":"API_SECRET_KAMU"}'
# -> {"ok":true,"data":[]}
```

### A6. Memperbarui kode backend nanti
Jangan buat *New deployment* (URL akan berganti). Lakukan:
**Deploy → Manage deployments → ikon pensil → Version: New version → Deploy.**
Tanpa langkah ini, perubahan kode tidak berlaku di URL `/exec`.

---

## Bagian B. Jalankan lokal

```bash
npm install
cp .env.example .env        # Windows: copy .env.example .env
```
Edit `.env`:
```
GAS_URL=https://script.google.com/macros/s/XXXX/exec
GAS_SECRET=API_SECRET_KAMU
```
```bash
npm run dev
```
Buka <http://localhost:5173>, tambah satu barang, lalu cek sheet `Items`: barisnya harus muncul.

---

## Bagian C. Push ke GitHub

1. Buat repo kosong di <https://github.com/new> (misalnya `gas-react-crud`). Jangan centang README/.gitignore.
2. Di folder project:
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/USERNAME/gas-react-crud.git
git push -u origin main
```
Pastikan file `.env` **tidak** ikut ter-commit (sudah ada di `.gitignore`; cek dengan `git status`).

---

## Bagian D. Deploy di Vercel

1. Buka <https://vercel.com/new>, login dengan GitHub.
2. Pilih repo `gas-react-crud` (jika belum terlihat: **Adjust GitHub App Permissions** lalu izinkan repo tersebut) → **Import**.
3. Konfigurasi:
   - **Framework Preset**: Vite (terdeteksi otomatis)
   - Build Command `npm run build`, Output Directory `dist` (default)
4. Buka **Environment Variables**, tambahkan dua variabel (untuk Production, Preview, dan Development):

   | Name | Value |
   |---|---|
   | `GAS_URL` | Web app URL `/exec` dari langkah A4 |
   | `GAS_SECRET` | `API_SECRET` dari langkah A3 |

5. Klik **Deploy**. Setelah selesai, buka URL `https://nama-project.vercel.app`.

Setelah ini, setiap `git push` ke `main` otomatis deploy ke production. Branch lain mendapat preview URL sendiri.

Catatan:
- Mengubah Environment Variables **tidak** berlaku ke deployment lama. Buka **Deployments → ⋯ → Redeploy**.
- Alternatif lewat CLI: `npm i -g vercel`, lalu `vercel` (preview) dan `vercel --prod`. Tambah env dengan `vercel env add GAS_URL`.

---

## Kontrak API

Semua request: `POST /api/gas`, body JSON `{ "action": "...", ... }`. Respons: `{ "ok": true, "data": ... }` atau `{ "ok": false, "error": "..." }`.

| action | body tambahan | hasil |
|---|---|---|
| `items.list` | - | array item |
| `items.create` | `data: { nama, kategori, harga }` | item baru (dengan `id`) |
| `items.update` | `id`, `data: { nama, kategori, harga }` | item terbaru |
| `items.delete` | `id` | `{ id }` |

Menambah resource baru (misalnya `Customers`): salin pola `Items` di `Code.gs` (konstanta sheet, header, fungsi CRUD, entri `ROUTES`), tambahkan action di `ALLOWED_ACTIONS` pada `api/gas.js`, lalu buat komponen React yang memanggil `api('customers.list')`.

---

## Keamanan: baca sebelum dipakai publik

- `GAS_SECRET` melindungi **Apps Script** dari akses langsung, tetapi **`/api/gas` di Vercel sendiri terbuka**. Siapa pun yang tahu URL situs bisa menambah/mengubah/menghapus data lewat aplikasi ini.
- Untuk pemakaian nyata, tambahkan login (misalnya Google Sign-In dengan verifikasi ID token di GAS, daftar email di sheet `Users`) atau aktifkan Password Protection Vercel (fitur berbayar).
- Jangan commit `.env`. Jika `API_SECRET` bocor: ubah nilainya di Script Properties, update `GAS_SECRET` di Vercel, lalu Redeploy.
- Validasi sudah ada di `clean_()` pada GAS (nama wajib, harga angka, batas panjang). Kolom teks diformat plain text agar isi seperti `=IMPORTXML(...)` tidak dieksekusi sebagai formula.
- Batas Sheets sebagai database: lambat (sekitar 1-3 detik per request) dan nyaman sampai puluhan ribu baris.

---

## Troubleshooting

| Gejala | Penyebab dan solusi |
|---|---|
| `Respons dari Apps Script bukan JSON` | Deployment bukan **Anyone**, URL bukan `/exec`, atau script error. Buka URL `/exec` di jendela incognito; harus tampil JSON, bukan halaman login Google. |
| `Unauthorized` | `GAS_SECRET` tidak sama dengan Script Property `API_SECRET`. Periksa spasi di awal/akhir, lalu Redeploy di Vercel. |
| `Sheet "Items" belum ada` | Jalankan `setup()` dari editor Apps Script. |
| Perubahan `Code.gs` tidak berlaku | Belum membuat versi baru: Deploy → Manage deployments → Edit → New version. |
| `Action tidak diizinkan` | Action belum ada di `ALLOWED_ACTIONS` pada `api/gas.js`. |
| `GAS_URL / GAS_SECRET belum diisi` | Lokal: cek `.env`. Vercel: isi env var lalu Redeploy. |
| `/api/gas` 404 di lokal | Gunakan `npm run dev`, bukan membuka `dist/` atau `npm run preview`. |
| Muncul permintaan izin lagi | Normal jika menambah layanan Google baru di kode; jalankan fungsi sekali dari editor untuk menyetujui, lalu deploy versi baru. |
| Timeout | Request GAS pertama setelah lama idle bisa lambat (cold start). `vercel.json` sudah mengatur batas 30 detik. |

---

## Opsional: kelola kode GAS dengan `clasp`

```bash
npm i -g @google/clasp
clasp login
cd apps-script
clasp clone SCRIPT_ID        # Script ID: Project Settings di editor Apps Script
clasp push                   # kirim kode lokal ke Apps Script
clasp deploy -i DEPLOYMENT_ID -d "v2"   # perbarui deployment yang sama
```
Aktifkan dulu Apps Script API di <https://script.google.com/home/usersettings>.
`.clasp.json` sudah masuk `.gitignore`.
