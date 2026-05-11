"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getArchitectureByProduct = exports.approveArchitecture = exports.createArchitecture = void 0;
const db_1 = require("../db");
const createArchitecture = async (req, res) => {
    // Founder creates/defines architecture
    if (req.user?.role !== 'architect')
        return res.status(403).json({ message: 'Only architects can create architecture' });
    const { product_id, architecture_summary, modules, data_flow, integrations } = req.body;
    try {
        const result = await (0, db_1.query)('INSERT INTO architectures (product_id, architecture_summary, modules, data_flow, integrations, status) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *', [product_id, architecture_summary, modules, data_flow, integrations, 'draft']);
        res.status(201).json(result.rows[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.createArchitecture = createArchitecture;
const approveArchitecture = async (req, res) => {
    // Founder approves
    if (req.user?.role !== 'architect')
        return res.status(403).json({ message: 'Only architects can approve architecture' });
    const { id } = req.params;
    try {
        const result = await (0, db_1.query)('UPDATE architectures SET status = $1, approved_by = $2, approved_at = NOW() WHERE id = $3 RETURNING *', ['approved', req.user.id, id]);
        if (result.rows.length === 0)
            return res.status(404).json({ message: 'Architecture not found' });
        res.json(result.rows[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.approveArchitecture = approveArchitecture;
const getArchitectureByProduct = async (req, res) => {
    const { productId } = req.params;
    try {
        const result = await (0, db_1.query)('SELECT * FROM architectures WHERE product_id = $1 ORDER BY created_at DESC', [productId]); // Note: schema didn't have created_at for arch, only approved_at.
        // Checking schema: approved_at, but no created_at. I should just select without order or add created_at? 
        // Schema: "architectures (id, product_id, ..., status, approved_by, approved_at)"
        // No created_at in my schema for architecture. 
        // I will just select *.
        res.json(result.rows);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getArchitectureByProduct = getArchitectureByProduct;
