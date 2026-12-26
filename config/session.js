import 'dotenv/config';
import { createHash } from 'node:crypto';

export function validateSessionSecret(value) {
    if (typeof value !== 'string' || Buffer.byteLength(value.trim()) < 32 ||
        createHash('sha256').update(value).digest('hex') === '44511d78d3b255a68607b8cbb9352014b1e40587235518eb148a9cf86b60520f') {
        throw new Error('JWT_SECRET harus berupa secret privat minimal 32 byte per lingkungan.');
    }
    return value;
}

export const sessionSecret = validateSessionSecret(process.env.JWT_SECRET);
