import express from "express";
import db from "../config/database.js";
import { verifyToken } from "../middleware/auth.js";
const router = express.Router();

export async function getBalance(userId) {
    const [row] = await db.query(
        `SELECT COALESCE(SUM(CASE WHEN type = 'income' THEN amount END), 0) AS income,
                COALESCE(SUM(CASE WHEN type = 'expense' THEN amount END), 0) AS expense,
                (SELECT g.current_amount FROM users u JOIN savings_goals g
                 ON g.id = u.selected_goal AND g.user_id = u.id WHERE u.id = ?) AS target
         FROM transactions WHERE user_id = ? AND created_at < CURDATE() + INTERVAL 1 DAY`,
        [userId, userId]
    );
    const income = Number(row.income);
    const expense = Number(row.expense);
    return { income, expense, balance: income - expense, target: Number(row.target || 0) };
}

export async function getChartData(userId, days, type) {
    const rows = await db.query(
        `WITH RECURSIVE dates(day) AS (
             SELECT CURDATE() - INTERVAL ? DAY
             UNION ALL SELECT day + INTERVAL 1 DAY FROM dates WHERE day < CURDATE()
         ), daily AS (
             SELECT DATE(created_at) AS day,
                 SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) AS income,
                 SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS expense
             FROM transactions WHERE user_id = ?
                 AND created_at >= CURDATE() - INTERVAL ? DAY AND created_at < CURDATE() + INTERVAL 1 DAY
             GROUP BY DATE(created_at)
         ), opening AS (
             SELECT COALESCE(SUM(CASE type WHEN 'income' THEN amount WHEN 'expense' THEN -amount ELSE 0 END), 0) AS balance
             FROM transactions WHERE ? = 'balance' AND user_id = ? AND created_at < CURDATE() - INTERVAL ? DAY
         )
         SELECT DATE_FORMAT(dates.day, '%Y-%m-%d') AS label, opening.balance,
             COALESCE(daily.income, 0) AS income, COALESCE(daily.expense, 0) AS expense
         FROM dates CROSS JOIN opening LEFT JOIN daily ON daily.day = dates.day ORDER BY dates.day`,
        [days - 1, userId, days - 1, type, userId, days - 1]
    );
    let total = Number(rows[0].balance);
    const data = rows.map(row => {
        total += type === 'balance' ? Number(row.income) - Number(row.expense) : Number(row[type]);
        return total;
    });
    return { labels: rows.map(row => row.label), data };
}

export const getCategoryData = async (userId) => {
    const rows = await db.query(
        `SELECT category, SUM(amount) AS total_amount
        FROM transactions
        WHERE user_id = ? AND type = 'expense'
        GROUP BY category
        ORDER BY total_amount DESC`,
        [userId]
    );

    const totalAll = rows.reduce((total, row) => total + Number(row.total_amount), 0);

    return {
        categories: rows.map(r => ({
            name: r.category || "Lainnya",
            amount: Number(r.total_amount),
            percentage: totalAll > 0 ? Math.round((Number(r.total_amount) / totalAll) * 100) : 0
        })),
        totalAll
    };
};

router.get("/balance", verifyToken, async (req, res) => {
    try {
        res.json(await getBalance(req.user.id));
    } catch {
        res.status(500).json({ error: "Gagal mengambil data keuangan" })
    }
});

router.get("/statistics", verifyToken, async (req, res) => {
    try {
        const days = Number(req.query.days ?? 30);
        const type = req.query.type || "balance";
        if (![7, 30, 90].includes(days) || !['balance', 'income', 'expense'].includes(type)) {
            return res.status(400).json({ error: 'Filter grafik tidak valid.' });
        }
        const chartData = await getChartData(req.user.id, days, type);
        res.json(chartData);
    } catch {
        res.status(500).json({ error: "Gagal mengambil data grafik" });
    }
});

router.get("/category", verifyToken, async (req, res) => {
    try {
        const data = await getCategoryData(req.user.id);
        res.json(data);
    } catch (err) {
        res.status(500).json({ error: "Gagal mengambil data kategori" });
    }
});

export default router;