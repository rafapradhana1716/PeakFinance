import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import { execFileSync } from 'node:child_process';
import * as mariadb from 'mariadb';

test('HTTP dan MariaDB pada skema uji terisolasi', { skip: !process.env.PEAK_TEST_DB_PORT }, async t => {
    const database = 'peak_test_' + randomBytes(8).toString('hex');
    const port = Number(process.env.PEAK_TEST_DB_PORT);
    const password = process.env.PEAK_TEST_DB_PASSWORD || '';
    const user = process.env.PEAK_TEST_DB_USER || 'root';
    const admin = await mariadb.createConnection({ host: '127.0.0.1', port, user, password, multipleStatements: true });
    await admin.query('CREATE DATABASE ' + database);
    t.after(async () => {
        try { await admin.query('DROP DATABASE ' + database); }
        finally { await admin.end(); }
    });
    await admin.query('USE ' + database);
    await admin.query(await readFile(new URL('../db-dump.sql', import.meta.url), 'utf8'));
    Object.assign(process.env, {
        DB_HOST: '127.0.0.1', DB_PORT: String(port), DB_USER: user, DB_PASS: password, DB_NAME: database,
        NODE_ENV: 'production', DB_CONNECTION_LIMIT: '4', JWT_SECRET: randomBytes(48).toString('base64url')
    });
    // Simulate the pre-migration schema, including a prematurely completed goal.
    await admin.query('ALTER TABLE users DROP INDEX uq_users_username');
    await admin.query("INSERT INTO users (email, username, firstname, lastname, pass) VALUES ('old@example.test','old','A','B','unused')");
    await admin.query("INSERT INTO savings_goals (user_id,title,target_amount,current_amount,status) SELECT id,'Legacy',100,80,'achieved' FROM users");
    for (let i = 0; i < 2; i++) execFileSync(process.execPath, ['lib/migrate.js'], { stdio: 'pipe' });
    const [legacy] = await admin.query("SELECT status FROM savings_goals WHERE title = 'Legacy'");
    assert.equal(legacy.status, 'active');
    const { default: app } = await import('../server.js');
    const { default: pool } = await import('../config/database.js');
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;
    async function request(path, method = 'GET', body, cookie = '') {
        return fetch(base + path, {
            method, redirect: 'manual', headers: { 'Content-Type': 'application/json', cookie },
            body: body === undefined ? undefined : JSON.stringify(body)
        });
    }
    const profile = name => ({ username: name, email: name + '@example.test', firstname: name, lastname: 'Test', password: 'sample-pass-123' });
    try {
        const first = await request('/auth/register', 'POST', profile('first'));
        const second = await request('/auth/register', 'POST', profile('second'));
        assert.equal(first.status, 200);
        assert.equal(second.status, 200);
        const mine = first.headers.get('set-cookie').split(';')[0];
        const other = second.headers.get('set-cookie').split(';')[0];

        await t.test('sesi, username unik, remember me, dan rute lama', async () => {
            assert.equal((await request('/auth/register', 'POST', { ...profile('third'), username: 'first' })).status, 409);
            const login = await request('/auth/login', 'POST', { username: 'first@example.test', password: profile('first').password, rememberMe: true });
            assert.match(login.headers.get('set-cookie'), /Max-Age=604800/i);
            assert.equal((await request('/auth/profile', 'GET', undefined, 'token=expired')).status, 401);
            assert.equal((await request('/transaksi')).headers.get('location'), '/login');
            assert.equal((await request('/login', 'GET', undefined, 'token=expired')).status, 200);
            for (const [from, to] of [['/profil', '/pengaturan'], ['/laporan', '/analisis']]) {
                assert.equal((await request(from, 'GET', undefined, mine)).headers.get('location'), to);
                assert.equal((await request(to, 'GET', undefined, mine)).status, 200);
            }
        });

        const title = 'Tujuan <2026> & keluarga';
        const goal = body => request('/savings/goals', 'POST', body, mine);
        assert.equal((await goal({ title, target: '100000', current: '60000' })).status, 201);
        const [created] = await admin.query('SELECT id FROM savings_goals WHERE title = ?', [title]);
        const goalPath = '/savings/goals/' + created.id;
        const deposit = (amount, cookie = mine) => request(goalPath + '/invest', 'POST', { amount }, cookie);
        const state = async () => {
            const [row] = await admin.query('SELECT current_amount, status FROM savings_goals WHERE id = ?', [created.id]);
            return [Number(row.current_amount), row.status];
        };

        await t.test('kepemilikan, nominal valid, dan rollback bila INSERT gagal', async () => {
            assert.equal((await request(goalPath, 'PATCH', undefined, other)).status, 404);
            assert.equal((await deposit(1000, other)).status, 404);
            assert.equal((await goal({ title, target: 50, current: -1 })).status, 400);
            assert.equal((await deposit(1.5)).status, 400);
            await admin.query("CREATE TRIGGER fail_test BEFORE INSERT ON transactions FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='test rollback'");
            try { assert.equal((await deposit(1000)).status, 500); }
            finally { await admin.query('DROP TRIGGER fail_test'); }
            assert.deepEqual(await state(), [60000, 'active']);
            const [row] = await admin.query('SELECT COUNT(*) AS n FROM transactions');
            assert.equal(Number(row.n), 0);
        });

        await t.test('setoran paralel dan koreksi yang membuka kembali target', async () => {
            assert.equal((await deposit(20000)).status, 200);
            assert.deepEqual(await state(), [80000, 'active']);
            const deposits = await Promise.all([deposit(10000), deposit(10000)]);
            assert.deepEqual(deposits.map(r => r.status), [200, 200]);
            assert.deepEqual(await state(), [100000, 'achieved']);
            assert.equal((await deposit(1)).status, 409);
            const [txn] = await admin.query('SELECT id FROM transactions WHERE amount = 20000');
            assert.equal((await request('/trx/transactions/' + txn.id, 'PATCH', {
                name: title, amount: 5000, type: 'saving', date: '2026-01-01'
            }, mine)).status, 200);
            assert.deepEqual(await state(), [85000, 'active']);
        });

        await t.test('grafik memakai saldo awal, mengisi hari kosong, dan membatasi periode', async () => {
            await admin.query(`INSERT INTO transactions (user_id,name,type,amount,created_at)
                SELECT id,'Awal','income',1000000,CURDATE() - INTERVAL 10 DAY FROM users WHERE username='first'
                UNION ALL SELECT id,'Belanja','expense',100000,CURDATE() FROM users WHERE username='first'
                UNION ALL SELECT id,'Besok','income',50000,CURDATE() + INTERVAL 1 DAY FROM users WHERE username='first'`);
            const balance = await (await request('/finance/balance', 'GET', undefined, mine)).json();
            assert.equal(balance.balance, 900000);
            const chart = await (await request('/finance/statistics?days=7', 'GET', undefined, mine)).json();
            assert.equal(chart.labels.length, 7);
            assert.deepEqual(chart.data, [1000000,1000000,1000000,1000000,1000000,1000000,900000]);
            assert.equal((await request('/finance/statistics?days=999', 'GET', undefined, mine)).status, 400);
        });

        await t.test('insight merangkum dua periode dan memisahkan data antar akun', async () => {
            const report = await request('/insight', 'GET', undefined, mine);
            assert.equal(report.status, 200);
            const html = await report.text();
            assert.match(html, /Komposisi pengeluaran/);
            assert.match(html, /100\.000/);
            const empty = await request('/insight', 'GET', undefined, other);
            assert.match(await empty.text(), /Belum ada catatan/);
        });

        await t.test('melepas koneksi sebelum storage selesai dan mencoba ulang penghapusan', async () => {
            const [txn] = await admin.query("SELECT id, user_id FROM transactions WHERE name='Awal'");
            const path = txn.user_id + '/550e8400-e29b-41d4-a716-446655440000.png';
            await admin.query("UPDATE transactions SET attachment_path=?, attachment_name='nota.png', attachment_type='image/png' WHERE id=?", [path, txn.id]);
            process.env.SUPABASE_URL = 'https://storage.example.test';
            process.env.SUPABASE_SERVICE_ROLE_KEY = 'fixture';
            const original = globalThis.fetch;
            let attempts = 0;
            let activeDuringDelete;
            globalThis.fetch = async (url, options) => {
                if (!String(url).startsWith(process.env.SUPABASE_URL)) return original(url, options);
                activeDuringDelete = pool.activeConnections();
                return new Response(null, { status: ++attempts === 1 ? 503 : 200 });
            };
            try {
                const result = await request('/trx/transactions/' + txn.id, 'PATCH', {
                    name: 'Awal', type: 'income', amount: 1000000, date: '2026-01-01', removeAttachment: true
                }, mine);
                assert.equal(result.status, 200);
                assert.equal(attempts, 2);
                assert.equal(activeDuringDelete, 0);
            } finally {
                globalThis.fetch = original;
            }
        });

        await t.test('kegagalan query ringkasan menghasilkan HTTP 500', async () => {
            await admin.query('RENAME TABLE transactions TO unavailable_transactions');
            try { assert.equal((await request('/finance/balance', 'GET', undefined, mine)).status, 500); }
            finally { await admin.query('RENAME TABLE unavailable_transactions TO transactions'); }
        });
    } finally {
        await new Promise(resolve => server.close(resolve));
        await pool.end();
    }
});
