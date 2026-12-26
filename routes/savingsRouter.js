import express from 'express';
import db from '../config/database.js';
import { verifyToken } from '../middleware/auth.js';
import { inTransaction, invest, lockGoal, parseAmount, RequestError } from '../lib/savings.js';
const router = express.Router();

router.get("/goals", verifyToken, async (req, res) => {
    try {
        const rows = await db.query(
            'SELECT id, title, target_amount, current_amount FROM savings_goals WHERE user_id = ? AND status = "active"',
            [req.user.id]
        );
        res.json({ success: true, goals: rows });
    } catch (err) {
        res.status(500).json({ success: false });
    }
});

router.get("/transactions", verifyToken, async (req, res) => {
    try {
        const rows = await db.query(
            `SELECT
            DATE_FORMAT(created_at, '%Y-%m-%d') AS date,
            DAY(created_at) AS day,
            SUM(amount) AS total_amount
            FROM transactions
            WHERE user_id = ? AND type = 'saving'
            AND created_at >= DATE_FORMAT(CURRENT_DATE(), '%Y-%m-01')
            AND created_at < DATE_FORMAT(CURRENT_DATE(), '%Y-%m-01') + INTERVAL 1 MONTH
            GROUP BY date, day`,
            [req.user.id]
        );
        res.json({ success: true, history: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: "Gagal memuat riwayat." });
    }
});

router.post("/goals/:id/invest", verifyToken, async (req, res) => {
    await invest(db, req.user.id, req.params.id, req.body?.amount);
    res.json({ success: true, message: 'Tabungan berhasil ditambahkan!' });
});

router.post('/goals', verifyToken, async (req, res) => {
    const { title, target, current = 0 } = req.body || {};
    if (typeof title !== 'string' || !title.trim() || Array.from(title.trim()).length > 100) {
        throw new RequestError(400, 'Judul wajib diisi dan maksimal 100 karakter.');
    }
    const targetAmount = parseAmount(target);
    const currentAmount = parseAmount(current, 0);
    await db.query(
        'INSERT INTO savings_goals (user_id, title, target_amount, current_amount, status) VALUES (?, ?, ?, ?, ?)',
        [req.user.id, title.trim(), targetAmount, currentAmount, currentAmount >= targetAmount ? 'achieved' : 'active']
    );
    res.status(201).json({ success: true, message: 'Target tabungan berhasil dibuat!' });
});

router.patch('/goals/:id', verifyToken, async (req, res) => {
    await inTransaction(db, async connection => {
        const goal = await lockGoal(connection, req.user.id, req.params.id, true);
        await connection.query('UPDATE users SET selected_goal = ? WHERE id = ?', [goal.id, req.user.id]);
    });
    res.json({ success: true, message: 'Target tabungan berhasil diperbarui!' });
});

router.use((error, req, res, next) => {
    if (error instanceof RequestError) return res.status(error.status).json({ success: false, message: error.message });
    console.error('Savings error:', error.code || error.name);
    res.status(500).json({ success: false, message: 'Gagal menyimpan tabungan.' });
});

export default router;
