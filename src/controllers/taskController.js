const Task = require('../models/Task');
const { fetchProfile } = require('../services/userService');
const { AppError } = require('../utils/errors');
const notificationService = require('../services/notificationService');

/**
 * GET /tasks/:id
 */
async function getTask(req, res, next) {
  try {
    const task = await Task.findById(req.params.id).lean();
    if (!task || task.deletedAt) throw new AppError('Task not found', 404);

    // Hydrate the assignee so the client gets a full user object
    const assignee = task.assigneeId ? await fetchProfile(task.assigneeId, { lean: true }) : null;

    res.json({ task: { ...task, assignee } });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /tasks
 */
async function createTask(req, res, next) {
  try {
    const { title, description, assigneeId, dueDate, priority, tags } = req.body;

    if (assigneeId) {
      // Validate assignee exists before creating the task
      await fetchProfile(assigneeId);
    }

    const task = await Task.create({
      title,
      description,
      assigneeId: assigneeId || null,
      createdBy: req.user.sub,
      dueDate,
      priority: priority || 'medium',
      tags: tags || [],
    });

    if (assigneeId && assigneeId !== req.user.sub) {
      await notificationService.notify(assigneeId, {
        type: 'task.assigned',
        taskId: task._id,
        fromUserId: req.user.sub,
      });
    }

    res.status(201).json({ task });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /tasks/:id/assign
 */
async function assignTask(req, res, next) {
  try {
    const task = await Task.findById(req.params.id);
    if (!task || task.deletedAt) throw new AppError('Task not found', 404);

    const { assigneeId } = req.body;

    // Verify the new assignee is a real user before committing
    const newAssignee = await fetchProfile(assigneeId);

    const previousAssigneeId = task.assigneeId;
    task.assigneeId = assigneeId;
    task.updatedAt = new Date();
    await task.save();

    // Notify new assignee
    await notificationService.notify(assigneeId, {
      type: 'task.assigned',
      taskId: task._id,
      fromUserId: req.user.sub,
    });

    res.json({ task, assignee: newAssignee });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /tasks
 * List tasks with optional filtering. Hydrates assignees for the board view.
 */
async function listTasks(req, res, next) {
  try {
    const { status, priority, assigneeId, page = 1, limit = 20 } = req.query;

    const filter = { deletedAt: null };
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (assigneeId) {
      await fetchProfile(assigneeId); // validate the filter value
      filter.assigneeId = assigneeId;
    }

    const tasks = await Task.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .lean();

    res.json({ tasks, page: Number(page), limit: Number(limit) });
  } catch (err) {
    next(err);
  }
}

module.exports = { getTask, createTask, assignTask, listTasks };
