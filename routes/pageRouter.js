import express from 'express';
import db from '../config/database.js';
import { requirePageSession } from '../middleware/auth.js';
const router = express.Router();

router.get('/', (req, res) => {
  return req.user ? res.render('index', { page: 'home' }) : res.render('landing', { page: 'landing' });
});

router.get('/analisis', requirePageSession, (req, res) => {
  res.render('analitik', { page: 'analisis' });
});

router.get('/transaksi', requirePageSession, async (req, res) => {
  res.render('transaksi', { page: 'transaksi' });
});

router.get('/transaksi/:id', requirePageSession, async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) {
    return res.status(404).render('transaksiDetail', {
      page: 'transaksi',
      transaction: null,
      errorMessage: 'Transaksi tidak ditemukan.',
    });
  }

  try {
    const rows = await db.query(
      `SELECT id, name, type, category, amount, description, savings_goal_id,
        attachment_path, attachment_name, attachment_type,
        DATE_FORMAT(created_at, '%Y-%m-%d') AS transaction_date
      FROM transactions WHERE id = ? AND user_id = ?`,
      [req.params.id, req.user.id],
    );

    return res.status(rows.length ? 200 : 404).render('transaksiDetail', {
      page: 'transaksi',
      transaction: rows[0] || null,
      errorMessage: rows.length ? null : 'Transaksi tidak ditemukan.',
    });
  } catch (err) {
    console.error('Transaction detail error:', err);
    return res.status(500).render('transaksiDetail', {
      page: 'transaksi',
      transaction: null,
      errorMessage: 'Gagal memuat detail transaksi.',
    });
  }
});

router.get('/target', requirePageSession, (req, res) => {
  res.render('targetTabungan', { page: 'target' });
});

router.get('/profil', requirePageSession, (req, res) => {
  res.redirect('/pengaturan');
});

router.get('/insight', requirePageSession, (req, res) => {
  res.render('insight', { page: 'insight' });
});

router.get('/laporan', requirePageSession, (req, res) => res.redirect('/analisis'));

router.get('/pengaturan', requirePageSession, (req, res) => {
  res.render('pengaturan', {
    page: 'pengaturan',
    user: req.user || {
      firstname: "Guest",
      lastname: "",
      username: "guest"
    }
  });
});

router.get("/login", (req, res) => {
  if (req.user) return res.redirect('/');
  res.render("auth/login", { page: "login" });
});

router.get("/register", (req, res) => {
  if (req.user) return res.redirect('/');
  res.render("auth/register", { page: "register" });
});

router.get("/landing", (req, res) => {
  res.render('landing', { page: 'landing' });
})

export default router;
