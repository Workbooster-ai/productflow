import { Router } from 'express';
import { createTask, getTasksByFeature, updateTaskStatus, updateTask, getMyTasks, getAllTasks, deleteTask, handleTaskImageUpload, removeTaskImage } from '../controllers/taskController';
import { createDemo, reviewDemo, getPendingDemos } from '../controllers/demoController';
import { authenticateToken } from '../middleware/auth';
import { uploadTaskImages } from '../middleware/upload';

const router = Router();

// Tasks
router.post('/tasks', authenticateToken, createTask);
router.post('/tasks/upload-image', authenticateToken, uploadTaskImages, handleTaskImageUpload);
router.get('/tasks/all', authenticateToken, getAllTasks); // All tasks for architects/leads
router.get('/tasks/my-tasks', authenticateToken, getMyTasks); // Move before :id or specific paths to avoid conflict if any
router.get('/features/:featureId/tasks', authenticateToken, getTasksByFeature);
router.patch('/tasks/:id/status', authenticateToken, updateTaskStatus);
router.put('/tasks/:id', authenticateToken, updateTask);
router.delete('/tasks/:id/image', authenticateToken, removeTaskImage);
router.delete('/tasks/:id', authenticateToken, deleteTask);

// Demos
router.post('/demos', authenticateToken, createDemo);
router.get('/demos/pending', authenticateToken, getPendingDemos);
router.patch('/demos/:id/review', authenticateToken, reviewDemo);

export default router;
