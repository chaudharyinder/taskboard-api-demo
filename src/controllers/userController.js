const { fetchProfile, fetchProfiles, updateUser, deactivateUser } = require('../services/userService');
const { AppError } = require('../utils/errors');
const { logAuditEvent } = require('../utils/audit');

/**
 * GET /users/:id
 */
async function getUser(req, res, next) {
  try {
    const user = await fetchProfile(req.params.id);
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /users?ids=a,b,c
 * Bulk fetch for the team members sidebar.
 */
async function getUsers(req, res, next) {
  try {
    const ids = req.query.ids ? req.query.ids.split(',') : [];
    if (ids.length > 50) throw new AppError('Cannot fetch more than 50 users at once', 400);
    const users = await fetchProfiles(ids);
    res.json({ users, total: users.length });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /users/:id
 */
async function patchUser(req, res, next) {
  try {
    // Users can only update their own profile unless they're admins
    if (req.params.id !== req.user.sub && req.user.role !== 'admin') {
      throw new AppError('Forbidden', 403);
    }

    const updated = await updateUser(req.params.id, req.body);
    await logAuditEvent({
      actor: req.user.sub,
      action: 'user.updated',
      target: req.params.id,
      changes: Object.keys(req.body),
    });

    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /users/:id  (soft delete)
 */
async function deleteUser(req, res, next) {
  try {
    if (req.user.role !== 'admin') throw new AppError('Forbidden', 403);
    await deactivateUser(req.params.id, req.user.sub);

    await logAuditEvent({
      actor: req.user.sub,
      action: 'user.deactivated',
      target: req.params.id,
    });

    res.json({ message: 'User deactivated' });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /users/:id/tasks
 * Returns tasks assigned to a user — used by the "My Work" view.
 */
async function getUserTasks(req, res, next) {
  try {
    const user = await fetchProfile(req.params.id, { lean: true });
    const Task = require('../models/Task');
    const tasks = await Task.find({ assigneeId: user._id, deletedAt: null })
      .sort({ dueDate: 1, priority: -1 })
      .lean();
    res.json({ user, tasks, total: tasks.length });
  } catch (err) {
    next(err);
  }
}

module.exports = { getUser, getUsers, patchUser, deleteUser, getUserTasks };
