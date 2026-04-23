# TaskBoard API

Internal REST API for the TaskBoard project management platform. Handles authentication, task CRUD, user management, notifications, and team collaboration features.

## Stack
- **Runtime**: Node.js 18+
- **Framework**: Express 4
- **Database**: MongoDB via Mongoose
- **Auth**: JWT (access + refresh tokens)

## Getting Started

```bash
cp .env.example .env
npm install
npm run dev
```

## Project Structure

```
src/
  server.js           # Express app entry point
  config/
    db.js             # MongoDB connection
    constants.js      # Shared constants
  routes/
    tasks.js          # Task CRUD routes
    auth.js           # Login / register / refresh
    users.js          # User profile routes
    teams.js          # Team management routes
  controllers/
    taskController.js
    authController.js
    userController.js
    teamController.js
  services/
    userService.js    # Core user operations
    taskService.js
    notificationService.js
  middleware/
    authenticate.js   # JWT verification
    authorize.js      # Role-based access
    rateLimit.js
  utils/
    session.js        # Session helpers
    audit.js          # Audit log helpers
tests/
  tasks.test.js
  auth.test.js
  users.test.js
  teams.test.js
```

## API Reference

See `/docs` when running in dev mode (Swagger UI at `http://localhost:3000/docs`).
