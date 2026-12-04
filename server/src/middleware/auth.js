import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';

const JWT_SECRET = process.env.JWT_SECRET || 'change-me-in-env';
const JWT_EXPIRES = '7d';

/* ---------- Token helpers ---------- */
export function signToken(admin) {
  return jwt.sign(
    { sub: admin._id.toString(), role: admin.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES }
  );
}

/* ---------- Auth guard ---------- */
export async function requireAdmin(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ')
      ? header.slice(7).trim()
      : null;

    if (!token) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    let payload;
    try {
      payload = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return res
        .status(401)
        .json({ message: 'Invalid or expired token. Please log in again.' });
    }

    const admin = await Admin.findById(payload.sub);
    if (!admin || !admin.isActive) {
      return res
        .status(403)
        .json({ message: 'Account inactive or not found.' });
    }

    req.admin = admin;
    next();
  } catch (err) {
    next(err);
  }
}

/* ---------- Role check (optional) ---------- */
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.admin || !roles.includes(req.admin.role)) {
      return res
        .status(403)
        .json({ message: 'You do not have permission for this action.' });
    }
    next();
  };
}