import { Router } from 'express';
import { getDailyReport, getMonthlySummary, getDailyTaskDetails } from '../controllers/reportController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.get('/reports/daily', authenticateToken, getDailyReport);
router.get('/reports/summary', authenticateToken, getMonthlySummary);
router.get('/reports/tasks', authenticateToken, getDailyTaskDetails);

export default router;
