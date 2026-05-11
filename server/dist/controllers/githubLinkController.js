"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateGithubLink = exports.createGithubLink = exports.getGithubLinks = void 0;
const db_1 = require("../db");
const getGithubLinks = async (req, res) => {
    try {
        const userId = req.user?.id;
        const role = req.user?.role;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        let result;
        if (role === 'lead' || role === 'architect') {
            // Team lead and architect see all links with user name
            result = await (0, db_1.query)(`
                SELECT gl.*, u.name as user_name 
                FROM github_links gl 
                JOIN users u ON gl.user_id = u.id 
                ORDER BY gl.created_at DESC
            `);
        }
        else {
            // Others only see their own links
            result = await (0, db_1.query)(`
                SELECT gl.*, u.name as user_name 
                FROM github_links gl 
                JOIN users u ON gl.user_id = u.id 
                WHERE gl.user_id = $1 
                ORDER BY gl.created_at DESC
            `, [userId]);
        }
        res.json(result.rows);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getGithubLinks = getGithubLinks;
const createGithubLink = async (req, res) => {
    try {
        const userId = req.user?.id;
        const { project_name, github_link, uat_frontend_port, uat_backend_port, prod_frontend_port, prod_backend_port } = req.body;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        if (!project_name || !github_link) {
            return res.status(400).json({ message: 'Project name and GitHub link are required' });
        }
        const result = await (0, db_1.query)('INSERT INTO github_links (user_id, project_name, github_link, uat_frontend_port, uat_backend_port, prod_frontend_port, prod_backend_port) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *', [userId, project_name, github_link, uat_frontend_port, uat_backend_port, prod_frontend_port, prod_backend_port]);
        res.status(201).json(result.rows[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.createGithubLink = createGithubLink;
const updateGithubLink = async (req, res) => {
    try {
        const userId = req.user?.id;
        const { id } = req.params;
        const { project_name, github_link, uat_frontend_port, uat_backend_port, prod_frontend_port, prod_backend_port } = req.body;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        // Check if link exists and belongs to user (or user is lead/architect)
        const role = req.user?.role;
        const checkResult = await (0, db_1.query)('SELECT * FROM github_links WHERE id = $1', [id]);
        if (checkResult.rows.length === 0) {
            return res.status(404).json({ message: 'Link not found' });
        }
        if (role !== 'lead' && role !== 'architect' && checkResult.rows[0].user_id !== userId) {
            return res.status(403).json({ message: 'Forbidden' });
        }
        const result = await (0, db_1.query)(`UPDATE github_links 
             SET project_name = $1, 
                 github_link = $2, 
                 uat_frontend_port = $3, 
                 uat_backend_port = $4, 
                 prod_frontend_port = $5, 
                 prod_backend_port = $6 
             WHERE id = $7 RETURNING *`, [project_name, github_link, uat_frontend_port, uat_backend_port, prod_frontend_port, prod_backend_port, id]);
        res.json(result.rows[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.updateGithubLink = updateGithubLink;
