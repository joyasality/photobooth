# Panduan Kontribusi (Contributing Guide) 🤝

Terima kasih atas ketertarikan Anda untuk berkontribusi pada pengembangan **SnapBooth Kiosk**! Kami menyambut baik kontribusi berupa perbaikan bug, penambahan fitur layout/filter baru, optimalisasi performa, maupun penyempurnaan dokumentasi.

---

## 🚀 Alur Berkontribusi (Contribution Workflow)

### 1. Fork Repository
Klik tombol **Fork** di pojok kanan atas halaman repository GitHub ini untuk membuat salinan di akun Anda.

### 2. Clone Repository Fork Anda
```bash
git clone https://github.com/USERNAME_ANDA/photobooth-kiosk.git
cd photobooth-kiosk
```

### 3. Buat Branch Baru
Gunakan nama branch yang deskriptif:
```bash
git checkout -b feature/tambah-filter-baru
# atau
git checkout -b fix/perbaikan-kamera-mobile
```

### 4. Install Dependensi & Jalankan Project
```bash
npm install
npm run dev
```

### 5. Lakukan Perubahan & Uji Coba
Pastikan aplikasi berjalan tanpa error dan lulus uji build produksi:
```bash
npm run build
```

### 6. Commit Perubahan
Gunakan pesan commit yang jelas:
```bash
git add .
git commit -m "feat: tambah opsi filter neon cyberpunk dan perbaiki respon mobile"
```

### 7. Push ke Branch Anda
```bash
git push origin feature/tambah-filter-baru
```

### 8. Ajukan Pull Request (PR)
Buka repository asli di GitHub, klik tombol **Compare & pull request**, lalu jelaskan ringkasan perubahan yang telah Anda buat.

---

## 💡 Ide Kontribusi yang Diharapkan
- Desain bingkai (*frame theme*) baru yang kreatif.
- Penambahan filter warna estetik lainnya.
- Peningkatan integrasi printer foto hardware (WebUSB / Web Bluetooth / IP Printing).
- Dukungan multi-bahasa (i18n).

---

## 📜 Kode Etik
Harap menjaga komunikasi yang ramah, santun, dan saling menghargai sesama kontributor.

