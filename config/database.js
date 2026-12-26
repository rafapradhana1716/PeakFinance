import * as mariadb from 'mariadb';
import 'dotenv/config';

const connectionLimit = Number(process.env.DB_CONNECTION_LIMIT || 4);
if (!Number.isSafeInteger(connectionLimit) || connectionLimit < 1) {
    throw new Error('DB_CONNECTION_LIMIT harus bilangan bulat positif.');
}

const pool = mariadb.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    connectionLimit,
    idleTimeout: 1000,
    acquireTimeout: 10000
});

export default pool;