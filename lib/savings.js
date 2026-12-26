export class RequestError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

const maxAmount = 999999999999999;

export function parseAmount(value, minimum = 1) {
    if (typeof value !== 'number' && !(typeof value === 'string' && /^\d+$/.test(value))) {
        throw new RequestError(400, 'Nominal harus berupa bilangan bulat.');
    }
    const amount = Number(value);
    if (!Number.isSafeInteger(amount) || amount < minimum || amount > maxAmount) {
        throw new RequestError(400, 'Nominal di luar batas yang diizinkan.');
    }
    return amount;
}

export async function inTransaction(pool, work) {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const result = await work(connection);
        await connection.commit();
        return result;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

export async function lockGoal(connection, userId, goalId, activeOnly = false) {
    if (!/^\d+$/.test(goalId)) throw new RequestError(400, 'ID target tidak valid.');
    const [goal] = await connection.query(
        'SELECT id, title, current_amount, target_amount, status FROM savings_goals WHERE id = ? AND user_id = ? FOR UPDATE',
        [goalId, userId]
    );
    if (!goal) throw new RequestError(404, 'Target tabungan tidak ditemukan.');
    if (activeOnly && goal.status !== 'active') throw new RequestError(409, 'Target ini sudah tercapai.');
    return goal;
}

export async function changeProgress(connection, goal, delta) {
    const amount = parseAmount(Number(goal.current_amount) + delta, 0);
    const status = amount >= Number(goal.target_amount) ? 'achieved' : 'active';
    await connection.query('UPDATE savings_goals SET current_amount = ?, status = ? WHERE id = ?', [amount, status, goal.id]);
}

export async function invest(pool, userId, goalId, value) {
    const amount = parseAmount(value);
    await inTransaction(pool, async connection => {
        const goal = await lockGoal(connection, userId, goalId, true);
        await changeProgress(connection, goal, amount);
        const name = Array.from('Tabungan: ' + goal.title).slice(0, 50).join('');
        await connection.query(
            "INSERT INTO transactions (user_id, name, type, amount, savings_goal_id) VALUES (?, ?, 'saving', ?, ?)",
            [userId, name, amount, goal.id]
        );
    });
}
