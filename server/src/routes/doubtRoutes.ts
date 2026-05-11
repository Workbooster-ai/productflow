import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import {
    createDoubt,
    getAllDoubts,
    getDoubtsByEntity,
    getMyAssignedDoubts,
    getDoubtById,
    updateDoubt
} from '../controllers/doubtController';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

// Create a new doubt
router.post('/doubts', createDoubt);

// Get all doubts (with optional query filters: status, entity_type, doubt_type)
router.get('/doubts', getAllDoubts);

// Get doubts assigned to current user
router.get('/doubts/my', getMyAssignedDoubts);

// Get doubts for a specific entity (feature or task)
router.get('/doubts/entity/:type/:id', getDoubtsByEntity);

// Get single doubt by ID
router.get('/doubts/:id', getDoubtById);

// Update doubt
router.put('/doubts/:id', updateDoubt);

export default router;
