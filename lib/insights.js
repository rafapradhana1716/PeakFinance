import db from '../config/database.js';

export async function getInsights(userId) {
    const rows = await db.query(
        `SELECT type, COALESCE(NULLIF(category, ''), 'Lainnya') AS label,
            SUM(CASE WHEN created_at >= CURDATE() - INTERVAL 29 DAY THEN amount ELSE 0 END) AS recent,
            SUM(CASE WHEN created_at < CURDATE() - INTERVAL 29 DAY THEN amount ELSE 0 END) AS previous
         FROM transactions
         WHERE user_id = ? AND created_at >= CURDATE() - INTERVAL 59 DAY
            AND created_at < CURDATE() + INTERVAL 1 DAY
         GROUP BY type, label ORDER BY recent DESC, label`, [userId]
    );
    const totals = { income: 0, expense: 0, saving: 0 };
    let previous = 0;
    const categories = [];
    for (const row of rows) {
        const amount = Number(row.recent);
        totals[row.type] += amount;
        if (row.type === 'expense') {
            previous += Number(row.previous);
            if (amount) categories.push({ name: row.label, amount });
        }
    }
    return { ...totals, previous, categories };
}

export async function renderInsights(req, res) {
    const home = req.path === '/';
    let insights = null;
    try {
        insights = await getInsights(req.user.id);
    } catch (error) {
        console.error('Insights unavailable', error.code);
    }
    res.render(home ? 'index' : 'insight', { page: home ? 'home' : 'insight', insights });
}
