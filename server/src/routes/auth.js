import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import User from '../models/User.js';
import { signToken, requireAuth, requireRole } from '../middleware/auth.js';
const router = Router();

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false,
  message: { message: 'Too many sign-in attempts. Try again in 15 minutes.' } });

router.post('/login', loginLimiter, async (req, res) => {
  try {
    const email = String(req.body.email || '').toLowerCase().trim();
    const password = String(req.body.password || '');
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Incorrect email or password.' });
    }
    res.json({ token: signToken(user), user: { name: user.name, email: user.email, role: user.role } });
  } catch (e) { res.status(500).json({ message: 'Sign-in failed.' }); }
});

router.get('/me', requireAuth, (req, res) => res.json({ user: req.user }));

// Admins can add staff accounts.
router.post('/users', requireRole('admin'), async (req, res) => {
  try {
    const { name, email, password, role = 'staff' } = req.body;
    if (!name || !email || !password || password.length < 10) {
      return res.status(400).json({ message: 'Name, email and a password of at least 10 characters are required.' });
    }
    const user = await User.create({ name, email, role: role === 'admin' ? 'admin' : 'staff', passwordHash: await bcrypt.hash(password, 12) });
    res.status(201).json({ name: user.name, email: user.email, role: user.role });
  } catch (e) {
    res.status(400).json({ message: e.code === 11000 ? 'An account with that email already exists.' : e.message });
  }
});

router.get('/users', requireRole('admin'), async (_req, res) => {
  const users = await User.find({}, { name: 1, email: 1, role: 1, createdAt: 1 }).sort({ createdAt: 1 }).lean();
  res.json(users);
});

export async function ensureAdminUser() {
  const email = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || !password) { console.warn('ADMIN_EMAIL / ADMIN_PASSWORD not set: no admin account was created.'); return; }
  if (await User.exists({ email })) return;
  await User.create({ name: process.env.ADMIN_NAME || 'Administrator', email, role: 'admin', passwordHash: await bcrypt.hash(password, 12) });
  console.log(`Created admin account ${email}`);
}

export default router;
