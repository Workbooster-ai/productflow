import { Router } from 'express';
import { getGithubLinks, createGithubLink } from '../controllers/githubLinkController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.get('/github-links', authenticateToken, getGithubLinks);
router.post('/github-links', authenticateToken, createGithubLink);

export default router;
