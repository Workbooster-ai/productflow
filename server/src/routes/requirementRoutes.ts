import { Router } from 'express';
import { createRequirement, getRequirementsByProduct } from '../controllers/requirementController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.post('/requirements', authenticateToken, createRequirement);
router.get('/products/:productId/requirements', authenticateToken, getRequirementsByProduct);

export default router;
