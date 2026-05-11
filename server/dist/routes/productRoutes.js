"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const productController_1 = require("../controllers/productController");
const featureController_1 = require("../controllers/featureController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Products
router.post('/products', auth_1.authenticateToken, productController_1.createProduct);
router.get('/products', auth_1.authenticateToken, productController_1.getProducts);
router.get('/products/:id', auth_1.authenticateToken, productController_1.getProductById);
router.put('/products/:id', auth_1.authenticateToken, productController_1.updateProduct);
// Features
router.post('/features', auth_1.authenticateToken, featureController_1.createFeature);
router.get('/features', auth_1.authenticateToken, featureController_1.getAllFeatures);
router.get('/products/:productId/features', auth_1.authenticateToken, featureController_1.getFeaturesByProduct);
router.get('/modules/:moduleId/features', auth_1.authenticateToken, featureController_1.getFeaturesByModule);
router.put('/features/:id', auth_1.authenticateToken, featureController_1.updateFeature);
router.delete('/features/:id', auth_1.authenticateToken, featureController_1.deleteFeature);
router.get('/features/:id', auth_1.authenticateToken, featureController_1.getFeatureById);
exports.default = router;
