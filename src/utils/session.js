const { fetchProfile } = require('../services/userService');

/**
 * Reconstruct a session context from a raw JWT payload.
 * Used in background jobs and webhook handlers that receive a user ID
 * but need the full profile to do their work.
 */
async function buildSessionContext(userId) {
  const user = await fetchProfile(userId, { lean: true });
  return {
    userId: user._id.toString(),
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    timezone: user.timezone || 'UTC',
    notificationPrefs: user.notificationPrefs || {},
    createdAt: new Date(),
  };
}

/**
 * Validate that all user IDs in a list refer to active (non-deleted) accounts.
 * Throws on the first invalid ID.
 */
async function validateUserIds(userIds) {
  for (const id of userIds) {
    await fetchProfile(id); // will throw AppError if not found or deleted
  }
  return true;
}

module.exports = { buildSessionContext, validateUserIds };
