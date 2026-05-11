import { Router } from 'express';
import { getIndividualProductivity, getTeamProductivity, getProductProductivity } from '../controllers/productivityController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// Individual productivity
// If userId not provided in route, controller will use current user from token
router.get('/productivity/individual/:userId', authenticateToken, getIndividualProductivity);
router.get('/productivity/individual', authenticateToken, getIndividualProductivity);

// Team productivity - Architects and Leads only
router.get('/productivity/team', authenticateToken, getTeamProductivity);

// Product productivity - Architects and Leads only
router.get('/productivity/product/:productId', authenticateToken, getProductProductivity);

export default router;
