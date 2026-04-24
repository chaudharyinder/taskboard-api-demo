const { fetchProfile } = require('./userService');

const NOTIFICATION_TEMPLATES = {
  'task.assigned': (from, taskId) =>
    `${from.displayName} assigned you to task #${taskId}`,
  'task.commented': (from, taskId) =>
    `${from.displayName} commented on task #${taskId}`,
  'task.completed': (from, taskId) =>
    `${from.displayName} completed task #${taskId}`,
  'team.invited': (from) =>
    `${from.displayName} invited you to join a team`,
};

/**
 * Create and dispatch an in-app notification.
 * Fetches the sender's profile so we can include their display name.
 */
async function notify(recipientId, { type, taskId, fromUserId }) {
  const from = await fetchProfile(fromUserId, { lean: true });

  const templateFn = NOTIFICATION_TEMPLATES[type];
  if (!templateFn) {
    console.warn(`Unknown notification type: ${type}`);
    return;
  }

  const message = templateFn(from, taskId);

  // In production this would push to a WebSocket channel and/or email queue.
  // For now, log to the audit trail and return the notification payload.
  console.log(`[notify] → ${recipientId}: ${message}`);

  return {
    recipientId,
    fromUserId,
    type,
    taskId,
    message,
    createdAt: new Date(),
    read: false,
  };
}

/**
 * Bulk notify — used when a task is completed and all watchers should hear about it.
 */
async function notifyMany(recipientIds, options) {
  return Promise.all(recipientIds.map(id => notify(id, options)));
}

module.exports = { notify, notifyMany };
