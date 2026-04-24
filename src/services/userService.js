const User = require('../models/User');
const { AppError } = require('../utils/errors');

/**
 * Fetch a single user by ID.
 * Used throughout the app wherever we need to hydrate a user object
 * from a raw ID (e.g. from a JWT payload or a task's assignee field).
 */
async function fetchProfile(userId, { lean = false } = {}) {
  if (!userId) throw new AppError('fetchProfile: userId is required', 400);

  const query = User.findById(userId).select('-password -refreshTokens');
  const user = lean ? await query.lean() : await query.exec();

  if (!user) throw new AppError(`User ${userId} not found`, 404);
  return user;
}

/**
 * Fetch multiple users by an array of IDs.
 * Preserves insertion order.
 */
async function fetchUsers(userIds) {
  if (!Array.isArray(userIds) || userIds.length === 0) return [];

  const users = await User.find({ _id: { $in: userIds } })
    .select('-password -refreshTokens')
    .lean();

  // re-order to match input order
  const map = new Map(users.map(u => [u._id.toString(), u]));
  return userIds.map(id => map.get(id.toString())).filter(Boolean);
}

/**
 * Update a user's profile fields.
 */
async function updateUser(userId, updates) {
  const user = await fetchProfile(userId);
  const allowed = ['displayName', 'avatarUrl', 'timezone', 'notificationPrefs'];
  allowed.forEach(field => {
    if (updates[field] !== undefined) user[field] = updates[field];
  });
  return user.save();
}

/**
 * Soft-delete a user (sets deletedAt, doesn't remove document).
 */
async function deactivateUser(userId, requestingUserId) {
  const user = await fetchProfile(userId);
  if (user._id.equals(requestingUserId)) {
    throw new AppError('Cannot deactivate your own account', 403);
  }
  user.deletedAt = new Date();
  return user.save();
}

module.exports = { fetchProfile, fetchUsers, updateUser, deactivateUser };
