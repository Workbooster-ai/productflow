import { Router } from 'express';
import { createModule, getModulesByProduct, getModuleById, updateModule, deleteModule } from '../controllers/moduleController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.post('/modules', authenticateToken, createModule);
router.get('/products/:productId/modules', authenticateToken, getModulesByProduct);
router.get('/modules/:id', authenticateToken, getModuleById);
router.put('/modules/:id', authenticateToken, updateModule);
router.delete('/modules/:id', authenticateToken, deleteModule);

export default router;
