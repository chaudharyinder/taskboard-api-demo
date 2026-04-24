const jwt = require('jsonwebtoken');
const { fetchProfile } = require('../services/userService');
const { AppError } = require('../utils/errors');

/**
 * Verifies the Bearer token and attaches req.user.
 * Calls fetchProfile to confirm the account still exists and is active.
 */
async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new AppError('Missing or malformed Authorization header', 401);
    }

    const token = header.slice(7);
    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      throw new AppError(
        err.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token',
        401
      );
    }

    // Always re-fetch the user so deactivated accounts are blocked immediately
    const user = await fetchProfile(payload.sub, { lean: true });
    if (user.deletedAt) throw new AppError('Account deactivated', 403);

    req.user = { sub: user._id.toString(), role: user.role, email: user.email };
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Soft auth — attaches req.user if a valid token is present,
 * but does not reject the request if it's missing.
 * Used on public endpoints that return richer data for logged-in users.
 */
async function softAuthenticate(req, _res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return next();

  try {
    const token = header.slice(7);
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await fetchProfile(payload.sub, { lean: true });
    if (!user.deletedAt) {
      req.user = { sub: user._id.toString(), role: user.role };
    }
  } catch {
    // swallow — soft auth never rejects
  }
  next();
}

module.exports = { authenticate, softAuthenticate };
