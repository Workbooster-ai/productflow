import { Router } from 'express';
import { getUsers, createUser, updateUser } from '../controllers/userController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.get('/users', authenticateToken, getUsers);
router.post('/users', authenticateToken, createUser);
router.put('/users/:id', authenticateToken, updateUser);

export default router;
