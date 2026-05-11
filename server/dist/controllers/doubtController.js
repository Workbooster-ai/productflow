"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateDoubt = exports.getDoubtById = exports.getMyAssignedDoubts = exports.getDoubtsByEntity = exports.getAllDoubts = exports.createDoubt = void 0;
const db_1 = require("../db");
// Create a new doubt
const createDoubt = async (req, res) => {
    console.log('createDoubt req.body:', req.body);
    const { entity_type, entity_id, doubt_type, title, description, assigned_to } = req.body;
    if (!entity_type || !entity_id || !doubt_type || !title || !description) {
        return res.status(400).json({ message: 'entity_type, entity_id, doubt_type, title, and description are required' });
    }
    if (!['feature', 'task'].includes(entity_type)) {
        return res.status(400).json({ message: 'entity_type must be "feature" or "task"' });
    }
    if (!['requirement', 'technical'].includes(doubt_type)) {
        return res.status(400).json({ message: 'doubt_type must be "requirement" or "technical"' });
    }
    try {
        const result = await (0, db_1.query)(`INSERT INTO doubts (entity_type, entity_id, doubt_type, title, description, raised_by, assigned_to, status)
             VALUES ($1, $2, $3, $4, $5, $6, $7, 'open')
             RETURNING *`, [entity_type, entity_id, doubt_type, title, description, req.user?.id, assigned_to || null]);
        res.status(201).json(result.rows[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.createDoubt = createDoubt;
// Get all doubts (with optional filters)
const getAllDoubts = async (req, res) => {
    const { status, entity_type, doubt_type } = req.query;
    try {
        let queryText = `
            SELECT d.*, 
                   u1.name as raised_by_name, 
                   u2.name as assigned_to_name,
                   u3.name as resolved_by_name,
                   CASE 
                       WHEN d.entity_type = 'feature' THEN f.name
                       WHEN d.entity_type = 'task' THEN t.title
                   END as entity_name
            FROM doubts d
            LEFT JOIN users u1 ON d.raised_by = u1.id
            LEFT JOIN users u2 ON d.assigned_to = u2.id
            LEFT JOIN users u3 ON d.resolved_by = u3.id
            LEFT JOIN features f ON d.entity_type = 'feature' AND d.entity_id = f.id
            LEFT JOIN tasks t ON d.entity_type = 'task' AND d.entity_id = t.id
            WHERE 1=1
        `;
        const params = [];
        let paramIndex = 1;
        if (status) {
            queryText += ` AND d.status = $${paramIndex}`;
            params.push(status);
            paramIndex++;
        }
        if (entity_type) {
            queryText += ` AND d.entity_type = $${paramIndex}`;
            params.push(entity_type);
            paramIndex++;
        }
        if (doubt_type) {
            queryText += ` AND d.doubt_type = $${paramIndex}`;
            params.push(doubt_type);
            paramIndex++;
        }
        queryText += ' ORDER BY d.created_at DESC';
        const result = await (0, db_1.query)(queryText, params);
        res.json(result.rows);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getAllDoubts = getAllDoubts;
// Get doubts for a specific entity (feature or task)
const getDoubtsByEntity = async (req, res) => {
    const { type, id } = req.params;
    const entityType = String(type);
    if (!['feature', 'task'].includes(entityType)) {
        return res.status(400).json({ message: 'Invalid entity type' });
    }
    try {
        const result = await (0, db_1.query)(`SELECT d.*, 
                    u1.name as raised_by_name, 
                    u2.name as assigned_to_name,
                    u3.name as resolved_by_name
             FROM doubts d
             LEFT JOIN users u1 ON d.raised_by = u1.id
             LEFT JOIN users u2 ON d.assigned_to = u2.id
             LEFT JOIN users u3 ON d.resolved_by = u3.id
             WHERE d.entity_type = $1 AND d.entity_id = $2
             ORDER BY d.created_at DESC`, [entityType, id]);
        res.json(result.rows);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getDoubtsByEntity = getDoubtsByEntity;
// Get doubts assigned to current user
const getMyAssignedDoubts = async (req, res) => {
    try {
        const result = await (0, db_1.query)(`SELECT d.*, 
                    u1.name as raised_by_name,
                    CASE 
                        WHEN d.entity_type = 'feature' THEN f.name
                        WHEN d.entity_type = 'task' THEN t.title
                    END as entity_name
             FROM doubts d
             LEFT JOIN users u1 ON d.raised_by = u1.id
             LEFT JOIN features f ON d.entity_type = 'feature' AND d.entity_id = f.id
             LEFT JOIN tasks t ON d.entity_type = 'task' AND d.entity_id = t.id
             WHERE (d.assigned_to = $1 OR d.raised_by = $1) AND d.status NOT IN ('closed')
             ORDER BY d.created_at DESC`, [req.user?.id]);
        res.json(result.rows);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getMyAssignedDoubts = getMyAssignedDoubts;
// Get single doubt by ID
const getDoubtById = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await (0, db_1.query)(`SELECT d.*, 
                    u1.name as raised_by_name, 
                    u2.name as assigned_to_name,
                    u3.name as resolved_by_name
             FROM doubts d
             LEFT JOIN users u1 ON d.raised_by = u1.id
             LEFT JOIN users u2 ON d.assigned_to = u2.id
             LEFT JOIN users u3 ON d.resolved_by = u3.id
             WHERE d.id = $1`, [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Doubt not found' });
        }
        res.json(result.rows[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getDoubtById = getDoubtById;
// Update doubt (status, resolution, assigned_to)
const updateDoubt = async (req, res) => {
    const { id } = req.params;
    const { status, resolution, assigned_to } = req.body;
    try {
        // Build dynamic update query
        const updates = [];
        const params = [];
        let paramIndex = 1;
        if (status) {
            updates.push(`status = $${paramIndex}`);
            params.push(status);
            paramIndex++;
            // If resolving, set resolved_by and resolved_at
            if (['clarified', 'closed'].includes(status)) {
                updates.push(`resolved_by = $${paramIndex}`);
                params.push(req.user?.id);
                paramIndex++;
                updates.push(`resolved_at = CURRENT_TIMESTAMP`);
            }
        }
        if (resolution !== undefined) {
            updates.push(`resolution = $${paramIndex}`);
            params.push(resolution);
            paramIndex++;
        }
        if (assigned_to !== undefined) {
            updates.push(`assigned_to = $${paramIndex}`);
            params.push(assigned_to || null);
            paramIndex++;
        }
        if (updates.length === 0) {
            return res.status(400).json({ message: 'No fields to update' });
        }
        params.push(id);
        const queryText = `UPDATE doubts SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
        const result = await (0, db_1.query)(queryText, params);
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Doubt not found' });
        }
        res.json(result.rows[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.updateDoubt = updateDoubt;
