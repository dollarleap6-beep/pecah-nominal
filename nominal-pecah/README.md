# ⬡ PecahNominal

Aplikasi web untuk memecah nominal besar menjadi bagian-bagian ganjil otomatis.

## Fitur
- Generate pecahan nominal acak di bawah batas tertentu
- Semua bagian tengah **ganjil**, bagian terakhir menutup genap agar total tepat
- **Export Excel** (.xlsx)
- **Export PDF** (via print dialog)
- **Simpan Riwayat** di browser (localStorage)

## Cara Deploy ke Netlify via GitHub

### 1. Upload ke GitHub
1. Buka [github.com](https://github.com) → klik **New repository**
2. Beri nama repo, misal: `pecah-nominal`
3. Upload semua file dari folder ini (drag & drop atau via GitHub Desktop)

### 2. Deploy ke Netlify
1. Buka [netlify.com](https://netlify.com) → Login
2. Klik **Add new site** → **Import an existing project**
3. Pilih **GitHub** → pilih repo `pecah-nominal`
4. Pengaturan build:
   - **Build command**: *(kosongkan)*
   - **Publish directory**: `.` (titik)
5. Klik **Deploy site**

Selesai! Netlify akan memberi URL gratis seperti:
`https://pecah-nominal-xyz.netlify.app`

## Struktur File
```
pecah-nominal/
├── index.html
├── netlify.toml
├── css/
│   └── style.css
└── js/
    └── app.js
```
