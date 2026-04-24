const Team = require('../models/Team');
const { fetchProfile, fetchProfiles } = require('../services/userService');
const { validateUserIds } = require('../utils/session');
const { AppError } = require('../utils/errors');

/**
 * GET /teams/:id/members
 * Returns hydrated member objects (not just IDs).
 */
async function getTeamMembers(req, res, next) {
  try {
    const team = await Team.findById(req.params.id).lean();
    if (!team) throw new AppError('Team not found', 404);

    const members = await fetchProfiles(team.memberIds);
    res.json({ team: { ...team, members } });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /teams/:id/members
 * Add one or more members to a team.
 */
async function addTeamMembers(req, res, next) {
  try {
    const { userIds } = req.body;
    if (!Array.isArray(userIds) || userIds.length === 0) {
      throw new AppError('userIds must be a non-empty array', 400);
    }

    // Validate all exist before mutating anything
    await validateUserIds(userIds);

    const team = await Team.findById(req.params.id);
    if (!team) throw new AppError('Team not found', 404);

    const incoming = new Set(userIds);
    const existing = new Set(team.memberIds.map(String));
    const toAdd = [...incoming].filter(id => !existing.has(id));

    team.memberIds.push(...toAdd);
    await team.save();

    const members = await fetchProfiles(team.memberIds);
    res.json({ team: { ...team.toObject(), members }, added: toAdd.length });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /teams/:id/members/:userId
 */
async function removeTeamMember(req, res, next) {
  try {
    const target = await fetchProfile(req.params.userId, { lean: true });

    const team = await Team.findById(req.params.id);
    if (!team) throw new AppError('Team not found', 404);

    // Team owner cannot be removed
    if (team.ownerId.equals(target._id)) {
      throw new AppError('Cannot remove the team owner', 403);
    }

    team.memberIds = team.memberIds.filter(id => !id.equals(target._id));
    await team.save();

    res.json({ message: `${target.displayName} removed from team` });
  } catch (err) {
    next(err);
  }
}

module.exports = { getTeamMembers, addTeamMembers, removeTeamMember };
