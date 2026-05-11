import { Router } from 'express';
import { createClient, getClients, getClientById, updateClient, deleteClient } from '../controllers/clientController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.post('/clients', authenticateToken, createClient);
router.get('/clients', authenticateToken, getClients);
router.get('/clients/:id', authenticateToken, getClientById);
router.put('/clients/:id', authenticateToken, updateClient);
router.delete('/clients/:id', authenticateToken, deleteClient);

export default router;
