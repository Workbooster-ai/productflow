"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const githubLinkController_1 = require("../controllers/githubLinkController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.get('/github-links', auth_1.authenticateToken, githubLinkController_1.getGithubLinks);
router.post('/github-links', auth_1.authenticateToken, githubLinkController_1.createGithubLink);
exports.default = router;
