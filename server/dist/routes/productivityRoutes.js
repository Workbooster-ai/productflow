"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const productivityController_1 = require("../controllers/productivityController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Individual productivity
// If userId not provided in route, controller will use current user from token
router.get('/productivity/individual/:userId', auth_1.authenticateToken, productivityController_1.getIndividualProductivity);
router.get('/productivity/individual', auth_1.authenticateToken, productivityController_1.getIndividualProductivity);
// Team productivity - Architects and Leads only
router.get('/productivity/team', auth_1.authenticateToken, productivityController_1.getTeamProductivity);
// Product productivity - Architects and Leads only
router.get('/productivity/product/:productId', auth_1.authenticateToken, productivityController_1.getProductProductivity);
exports.default = router;
