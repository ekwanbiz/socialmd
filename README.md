# socialMd

App untuk susun bahan post Threads, TikTok dan Facebook, dan jadual bila nak post. Tiada auto post: cikgu post sendiri.

HTML biasa. Tiada build, tiada pelayan. Buka `index.html` atau GitHub Pages.

## Cara guna
1. **+ Bahan baru**: tajuk, kapsyen, platform, gambar/video (boleh banyak), tarikh dan masa.
2. Pilih gaya paparan: 1 Papan, 2 Kalendar, 3 Galeri + minggu, 4 Pratonton, 5 Senarai.
3. Bila tiba masa (gaya 5 Senarai): **Muat turun media** → **Salin kapsyen** → post sendiri → **Dah post**.

Bahan disimpan dalam pelayar peranti (IndexedDB). Bahan tidak dikongsi antara telefon dan komputer, dan akan hilang jika data laman dipadam.

## Fail
- `index.html` – rangka halaman dan borang.
- `style.css` – rupa app.
- `db.js` – semua simpanan data. Tukar fail ini sahaja untuk guna Supabase nanti.
- `app.js` – logik app: 5 gaya paparan, borang, muat turun, salin kapsyen, seret.
- `tests/` – ujian automatik (Playwright): `npm install`, kemudian `npm test`.

© 2026 socialMd · Cikgu Ikhwan · Hak cipta terpelihara
