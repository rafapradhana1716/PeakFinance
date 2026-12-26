import 'dotenv/config';
import * as mariadb from 'mariadb';
import { readdir, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import '../config/session.js';

const directory = new URL('../migrations/', import.meta.url);
const connection = await mariadb.createConnection({
    host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER, password: process.env.DB_PASS,
    database: process.env.DB_NAME, multipleStatements: true
});

try {
    const [lock] = await connection.query("SELECT GET_LOCK(CONCAT('peakfinance:', DATABASE()), 30) AS acquired");
    if (Number(lock.acquired) !== 1) throw new Error('Migrasi lain sedang berjalan.');
    await connection.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
        name VARCHAR(255) PRIMARY KEY, checksum CHAR(64) NOT NULL,
        applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`);
    const files = (await readdir(directory)).filter(name => name.endsWith('.sql')).sort();
    for (const name of files) {
        const sql = (await readFile(new URL(name, directory), 'utf8')).replace(/\r\n/g, '\n');
        const checksum = createHash('sha256').update(sql).digest('hex');
        const [record] = await connection.query('SELECT checksum FROM schema_migrations WHERE name = ?', [name]);
        if (record) {
            if (record.checksum !== checksum) throw new Error('Migrasi yang sudah diterapkan berubah: ' + name);
            continue;
        }
        console.log('Applying', name);
        await connection.query(sql);
        await connection.query('INSERT INTO schema_migrations (name, checksum) VALUES (?, ?)', [name, checksum]);
    }
} finally {
    await connection.end();
}
