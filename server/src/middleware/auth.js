import jwt from 'jsonwebtoken';

const JWT_SECRET = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error('JWT_SECRET must be set to a random string of at least 32 characters');
  return secret;
};

export function signToken(user) {
  return jwt.sign({ sub: user.email, role: user.role, name: user.name }, JWT_SECRET(), { expiresIn: '8h' });
}

// Verifies the Bearer token and attaches req.user. Role comes only from the signed token.
export function requireAuth(req, res, next) {
  const header = req.header('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Please sign in.' });
  try {
    const payload = jwt.verify(token, JWT_SECRET());
    req.user = { email: payload.sub, role: payload.role, name: payload.name };
    next();
  } catch {
    res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
  }
}

export function requireRole(...allowedRoles) {
  return [requireAuth, (req, res, next) => {
    if (!allowedRoles.includes(req.user.role)) return res.status(403).json({ message: 'Not authorized' });
    next();
  }];
}
