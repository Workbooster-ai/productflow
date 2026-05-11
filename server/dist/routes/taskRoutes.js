"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const taskController_1 = require("../controllers/taskController");
const demoController_1 = require("../controllers/demoController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Tasks
router.post('/tasks', auth_1.authenticateToken, taskController_1.createTask);
router.get('/tasks/all', auth_1.authenticateToken, taskController_1.getAllTasks); // All tasks for architects/leads
router.get('/tasks/my-tasks', auth_1.authenticateToken, taskController_1.getMyTasks); // Move before :id or specific paths to avoid conflict if any
router.get('/features/:featureId/tasks', auth_1.authenticateToken, taskController_1.getTasksByFeature);
router.patch('/tasks/:id/status', auth_1.authenticateToken, taskController_1.updateTaskStatus);
router.put('/tasks/:id', auth_1.authenticateToken, taskController_1.updateTask);
// Demos
router.post('/demos', auth_1.authenticateToken, demoController_1.createDemo);
router.get('/demos/pending', auth_1.authenticateToken, demoController_1.getPendingDemos);
router.patch('/demos/:id/review', auth_1.authenticateToken, demoController_1.reviewDemo);
exports.default = router;
