"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const requirementController_1 = require("../controllers/requirementController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.post('/requirements', auth_1.authenticateToken, requirementController_1.createRequirement);
router.get('/products/:productId/requirements', auth_1.authenticateToken, requirementController_1.getRequirementsByProduct);
exports.default = router;
