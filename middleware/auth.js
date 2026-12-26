import jwt from 'jsonwebtoken';
import { sessionSecret } from '../config/session.js';

export function loadSession(req, res, next) {
    const token = req.cookies.token;
    if (token) {
        try {
            req.user = jwt.verify(token, sessionSecret, { algorithms: ['HS256'] });
            res.locals.user = req.user;
        } catch {
            res.clearCookie('token');
        }
    }
    next();
}

export function verifyToken(req, res, next) {
    if (req.user) return next();
    return res.status(401).json({ success: false, message: 'Silakan masuk kembali.' });
}

export function requirePageSession(req, res, next) {
    if (req.user) return next();
    return res.redirect('/login');
}
