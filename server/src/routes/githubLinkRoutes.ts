import { Router } from 'express';
import { getGithubLinks, createGithubLink, updateGithubLink, getGithubLinkById, handleDocumentUpload } from '../controllers/githubLinkController';
import { authenticateToken } from '../middleware/auth';
import { uploadGithubDocs } from '../middleware/upload';

const router = Router();

router.get('/github-links', authenticateToken, getGithubLinks);
router.get('/github-links/:id', authenticateToken, getGithubLinkById);
router.post('/github-links', authenticateToken, createGithubLink);
router.post('/github-links/upload-documents', authenticateToken, uploadGithubDocs, handleDocumentUpload);
router.put('/github-links/:id', authenticateToken, updateGithubLink);

export default router;
