import { adminAuth } from '../lib/firebase-admin.js';
import { getOrCreateUser } from '../db/queries.js';

export const ADMIN_EMAIL = (
  process.env.ADMIN_EMAIL || 'pmsrija21@gmail.com'
).trim().toLowerCase();

export const requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'Authentication token missing.' });
  }

  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.authToken = decodedToken;

    const email = (decodedToken.email || '').trim().toLowerCase();
    const displayName =
      (decodedToken.name || '').trim() || email.split('@')[0] || 'Portal User';

    const dbUser = await getOrCreateUser(
      decodedToken.uid,
      email,
      displayName,
      email === ADMIN_EMAIL
    );
    req.dbUser = dbUser;
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
  }
};

export const requireAdmin = (req, res, next) => {
  if (!req.dbUser || req.dbUser.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator access required.' });
  }
  next();
};
