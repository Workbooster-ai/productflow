import { Router } from 'express';
import { getAssignments, upsertAssignment, deleteAssignment, getAvailableTasks, getMyAssignmentsByDate } from '../controllers/assignmentController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.get('/assignments', authenticateToken, getAssignments);
router.get('/assignments/my', authenticateToken, getMyAssignmentsByDate);
router.post('/assignments', authenticateToken, upsertAssignment);
router.delete('/assignments/:id', authenticateToken, deleteAssignment);
router.get('/assignments/tasks', authenticateToken, getAvailableTasks);

export default router;
