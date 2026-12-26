import express from "express";
import bcrypt from "bcrypt";
import db from "../config/database.js";
import { sessionSecret } from '../config/session.js';
import jwt from "jsonwebtoken";
import { verifyToken } from "../middleware/auth.js";
import rateLimit from "express-rate-limit";
const router = express.Router();

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    message: {
        message: "Terlalu banyak percobaan, coba lagi nanti!"
    },
    standardHeaders: true,
    legacyHeaders: false,
});

function setSessionCookie(res, id, username, seconds) {
    const token = jwt.sign({ id, username }, sessionSecret, { expiresIn: seconds, algorithm: 'HS256' });
    res.cookie('token', token, {
        httpOnly: true, secure: true, sameSite: 'strict', maxAge: seconds * 1000
    });
}

router.post("/login", authLimiter, async (req, res) => {
    const { username, password, rememberMe } = req.body || {};

    if(typeof username !== 'string' || !username.trim() || typeof password !== 'string' || !password) {
        return res.status(400).json({ message: "Email dan Password wajib diisi!" });
    }

    try {
        const identity = username.trim();
        const lookup = identity.includes('@') ? 'email' : 'username';
        const rows = await db.query(
            `SELECT id, username, pass FROM users WHERE ${lookup} = ? LIMIT 2`, [identity]
        );

        if(rows.length !== 1) {
            return res.status(400).json({ message: "Email atau Password salah!" })
        }

        const user = rows[0];

        const match = await bcrypt.compare(password, user.pass);
        if(!match) {
            return res.status(400).json({ message: "Email atau Password salah!" });
        }

        const remembered = rememberMe === true || rememberMe === 'true';
        setSessionCookie(res, user.id, user.username, remembered ? 7 * 86400 : 3600);

        return res.status(200).json({ message: 'Login berhasil' });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Terjadi kesalahan pada database!" });
    }
});

router.post("/register", authLimiter, async (req, res) => {
    const body = req.body || {};
    const fields = ['email', 'username', 'firstname', 'lastname'];
    if (fields.some(key => typeof body[key] !== 'string' || !body[key].trim())) {
        return res.status(400).json({ message: 'Semua field wajib diisi!' });
    }
    const [email, username, firstname, lastname] = fields.map(key => body[key].trim());
    const password = body.password;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255 ||
        !/^[A-Za-z0-9._-]{1,50}$/.test(username) || firstname.length > 60 || lastname.length > 60) {
        return res.status(400).json({ message: 'Periksa email, nama (maks. 60), dan username (1–50 huruf, angka, titik, garis bawah, atau tanda hubung).' });
    }
    if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
        return res.status(400).json({ message: 'Password minimal 8 karakter dan maksimal 72 byte.' });
    }
    try {
        const hashPass = await bcrypt.hash(password, 10);
        const result = await db.query(
            'INSERT INTO users (email, username, firstname, lastname, pass) VALUES (?, ?, ?, ?, ?)', [email, username, firstname, lastname, hashPass]
        );
        setSessionCookie(res, Number(result.insertId), username, 3600);

        return res.status(200).json({ message: 'Registrasi berhasil' });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'Email atau username sudah digunakan.' });
        }
        console.error(error);
        res.status(500).json({ message: "Gagal registrasi user!" });
    }
});

router.post("/logout", verifyToken, (req, res) => {
    res.clearCookie("token");
    return res.redirect("/login");
});

router.patch("/profile", verifyToken, async (req, res) => {
    const { firstname, lastname } = req.body;

    if(!firstname || !lastname) {
        return res.status(400).json({ message: "Nama depan dan belakang wajib diisi!" });
    }

    try {
        await db.query(
            'UPDATE users SET firstname = ?, lastname = ? WHERE id = ?', [firstname, lastname, req.user.id]
        );
        return res.status(200).json({ success: true, message: "Nama berhasil diperbarui!" });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Gagal memperbarui nama!" });
    }
});

router.get("/profile", verifyToken, async (req, res) => {
    try {
        const rows = await db.query(
            'SELECT email, username, firstname, lastname FROM users WHERE id = ?', [req.user.id]
        );
        if(rows.length === 0) {
            return res.status(404).json({ success: false, message: "User tidak ditemukan!" });
        }
        const user = rows[0];
        return res.status(200).json({ success: true, user });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Gagal mengambil data user!" });
    }
});

export default router;