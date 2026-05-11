import { Router } from 'express';
import { createArchitecture, approveArchitecture, getArchitectureByProduct } from '../controllers/architectureController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.post('/architectures', authenticateToken, createArchitecture);
router.patch('/architectures/:id/approve', authenticateToken, approveArchitecture);
router.get('/products/:productId/architectures', authenticateToken, getArchitectureByProduct);

export default router;
