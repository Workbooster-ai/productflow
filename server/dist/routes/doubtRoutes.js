"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const doubtController_1 = require("../controllers/doubtController");
const router = (0, express_1.Router)();
// All routes require authentication
router.use(auth_1.authenticateToken);
// Create a new doubt
router.post('/doubts', doubtController_1.createDoubt);
// Get all doubts (with optional query filters: status, entity_type, doubt_type)
router.get('/doubts', doubtController_1.getAllDoubts);
// Get doubts assigned to current user
router.get('/doubts/my', doubtController_1.getMyAssignedDoubts);
// Get doubts for a specific entity (feature or task)
router.get('/doubts/entity/:type/:id', doubtController_1.getDoubtsByEntity);
// Get single doubt by ID
router.get('/doubts/:id', doubtController_1.getDoubtById);
// Update doubt
router.put('/doubts/:id', doubtController_1.updateDoubt);
exports.default = router;
