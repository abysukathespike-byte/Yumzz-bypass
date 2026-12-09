const express = require('express');
const cors = require('cors');
const { bypass } = require('./izen.js');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// --- KONFIGURASI ---
const DB_FILE = './database.json';
const DAILY_LIMIT = 1000;

// Helper: Ambil tanggal hari ini (UTC)
const getToday = () => new Date().toISOString().split('T')[0];

// Helper: Generate random key
const generateKey = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    const part = () => Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    return `YUM-${part()}-${part()}-${part()}`;
};

// Inisialisasi Database (Baca file kalau ada)
let db = {};
if (fs.existsSync(DB_FILE)) {
    try { db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch (e) { db = {}; }
}

// --- ENDPOINT GLOBAL KEY ---
app.get('/api/global-key', (req, res) => {
    const today = getToday();
    
    // Kalau belum ada data hari ini, bikin baru
    if (!db[today]) {
        db[today] = {
            key: generateKey(),
            used: 0,
            max: DAILY_LIMIT
        };
        fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
    }
    
    // Hitung sisa reset (jam 24:00 UTC)
    const nextReset = new Date();
    nextReset.setUTCHours(24, 0, 0, 0);

    res.json({
        status: true,
        key: db[today].key,
        used: db[today].used,
        max: db[today].max,
        reset_at: nextReset.toISOString()
    });
});

// --- ENDPOINT BYPASS IZEN ---
app.get('/api/bypass/izen', async (req, res) => {
    const { url } = req.query;
    const today = getToday();
    
    if (!url) {
        return res.status(400).json({ status: false, message: "Parameter 'url' wajib diisi" });
    }

    // Cek kuota
    if (db[today] && db[today].used >= db[today].max) {
        return res.status(403).json({ status: false, message: "Kuota global hari ini sudah habis." });
    }

    try {
        const start = Date.now();
        
        // Nembak fungsi bypass dari izen.js
        const result = await bypass(url);
        
        // Update limit harian
        if (db[today]) {
            db[today].used += 1;
            fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
        }

        res.json({
            status: true,
            creator: "Saurus x Yumzz",
            time_taken: `${Date.now() - start}ms`,
            key: result.result, // URL hasil bypass
            original_url: url
        });
    } catch (err) {
        res.status(500).json({
            status: false,
            message: err.message || "Gagal bypass link"
        });
    }
});

// Route default buat ngetes
app.get('/', (req, res) => {
    res.send('Yumzz Bypass API is Running...');
});

// Jalankan Server
app.listen(PORT, () => {
    console.log(`[IZEN BYPASS API] Berjalan di port ${PORT}`);
    console.log(`[IZEN BYPASS API] Endpoint: http://localhost:${PORT}/api/global-key`);
});