# Automata Studio — FSM Simulator

Aplikasi web interaktif untuk project Teori Bahasa dan Otomata. Dibuat menggunakan HTML, CSS, dan JavaScript murni.

## Fitur
- Input definisi formal FSM: states, alphabet, start, accept, transitions.
- Visualisasi state, state awal, state akhir (double circle), dan panah transisi.
- Mode DFA dan NFA.
- Pengujian string: Start/Reset, Step Forward, Step Backward, dan Run All.
- Highlight state aktif, token input, progress bar, execution trace, dan status ACCEPTED/REJECTED.
- Validasi definisi DFA/NFA.
- Contoh DFA dan NFA siap pakai.
- Tampilan responsif untuk desktop dan mobile.

## Menjalankan secara lokal
1. Ekstrak ZIP.
2. Buka folder `fsm-simulator-pro` di Visual Studio Code.
3. Buka `index.html` di browser, atau gunakan ekstensi Live Server.

## Format definisi
```text
states: q0,q1,q2
alphabet: a,b
start: q0
accept: q2

q0, a -> q0,q1
q0, b -> q0
q1, b -> q2
q2, a -> q2
q2, b -> q2
```

Format transisi adalah `state_asal, simbol -> state_tujuan`.
Untuk NFA, beberapa tujuan boleh dipisahkan koma. Versi ini tidak mendukung transisi epsilon (ε).

## Deploy GitHub Pages
1. Buat repository GitHub baru bernama `fsm-simulator`.
2. Upload `index.html`, `styles.css`, `app.js`, dan `README.md` ke root repository.
3. Masuk ke Settings → Pages.
4. Pada Build and deployment, pilih Deploy from a branch.
5. Pilih branch `main` dan folder `/ (root)`, lalu Save.
6. Tunggu deployment selesai dan buka URL Pages yang diberikan GitHub.

## Deploy Netlify
1. Login ke Netlify.
2. Pilih Add new site → Deploy manually.
3. Upload folder proyek ini.
4. Gunakan URL yang diberikan Netlify.
