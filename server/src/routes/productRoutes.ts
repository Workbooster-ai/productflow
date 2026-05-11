import { Router } from 'express';
import { createProduct, getProducts, getProductById, updateProduct } from '../controllers/productController';
import { createFeature, getFeaturesByProduct, getFeatureById, getFeaturesByModule, updateFeature, deleteFeature, getAllFeatures } from '../controllers/featureController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// Products
router.post('/products', authenticateToken, createProduct);
router.get('/products', authenticateToken, getProducts);
router.get('/products/:id', authenticateToken, getProductById);
router.put('/products/:id', authenticateToken, updateProduct);

// Features
router.post('/features', authenticateToken, createFeature);
router.get('/features', authenticateToken, getAllFeatures);
router.get('/products/:productId/features', authenticateToken, getFeaturesByProduct);
router.get('/modules/:moduleId/features', authenticateToken, getFeaturesByModule);
router.put('/features/:id', authenticateToken, updateFeature);
router.delete('/features/:id', authenticateToken, deleteFeature);
router.get('/features/:id', authenticateToken, getFeatureById);

export default router;
