"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRequirementsByProduct = exports.createRequirement = void 0;
const db_1 = require("../db");
const createRequirement = async (req, res) => {
    // All team members can create requirements
    if (!['architect', 'lead', 'developer', 'tester'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized to create requirements' });
    }
    const { product_id, description, source, clarification_notes } = req.body;
    try {
        const result = await (0, db_1.query)('INSERT INTO requirements (product_id, description, source, clarification_notes, status) VALUES ($1, $2, $3, $4, $5) RETURNING *', [product_id, description, source || 'architect', clarification_notes, 'draft']);
        res.status(201).json(result.rows[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.createRequirement = createRequirement;
const getRequirementsByProduct = async (req, res) => {
    const { productId } = req.params;
    try {
        const result = await (0, db_1.query)('SELECT * FROM requirements WHERE product_id = $1 ORDER BY created_at DESC', [productId]);
        res.json(result.rows);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getRequirementsByProduct = getRequirementsByProduct;
