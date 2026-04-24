const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { fetchProfile } = require('../services/userService');
const { AppError } = require('../utils/errors');
const { ACCESS_TOKEN_TTL, REFRESH_TOKEN_TTL } = require('../config/constants');

function signAccess(userId) {
  return jwt.sign({ sub: userId }, process.env.JWT_SECRET, { expiresIn: ACCESS_TOKEN_TTL });
}

function signRefresh(userId) {
  return jwt.sign({ sub: userId }, process.env.JWT_REFRESH_SECRET, { expiresIn: REFRESH_TOKEN_TTL });
}

/**
 * POST /auth/login
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) throw new AppError('Email and password required', 400);

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new AppError('Invalid credentials', 401);
    }
    if (user.deletedAt) throw new AppError('Account deactivated', 403);

    const accessToken = signAccess(user._id);
    const refreshToken = signRefresh(user._id);

    user.refreshTokens.push(refreshToken);
    await user.save();

    // Return the full user profile (minus sensitive fields)
    const profile = await fetchProfile(user._id, { lean: true });

    res.json({ accessToken, refreshToken, user: profile });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /auth/refresh
 */
async function refresh(req, res, next) {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) throw new AppError('Refresh token required', 400);

    let payload;
    try {
      payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch {
      throw new AppError('Invalid refresh token', 401);
    }

    const user = await User.findById(payload.sub).select('+refreshTokens');
    if (!user || !user.refreshTokens.includes(refreshToken)) {
      throw new AppError('Refresh token revoked', 401);
    }

    // Rotate token
    user.refreshTokens = user.refreshTokens.filter(t => t !== refreshToken);
    const newRefresh = signRefresh(user._id);
    user.refreshTokens.push(newRefresh);
    await user.save();

    const newAccess = signAccess(user._id);
    const profile = await fetchProfile(user._id, { lean: true });

    res.json({ accessToken: newAccess, refreshToken: newRefresh, user: profile });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /auth/logout
 */
async function logout(req, res, next) {
  try {
    const { refreshToken } = req.body;
    const userId = req.user.sub;

    const user = await fetchProfile(userId);
    user.refreshTokens = user.refreshTokens.filter(t => t !== refreshToken);
    await user.save();

    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /auth/me
 * Returns the currently authenticated user's full profile.
 */
async function me(req, res, next) {
  try {
    const user = await fetchProfile(req.user.sub);
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

module.exports = { login, refresh, logout, me };
