"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteModule = exports.updateModule = exports.getModuleById = exports.getModulesByProduct = exports.createModule = void 0;
const db_1 = require("../db");
const createModule = async (req, res) => {
    if (!['architect', 'lead', 'developer', 'tester'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized to manage modules' });
    }
    const { product_id, name, description } = req.body;
    try {
        const result = await (0, db_1.query)('INSERT INTO modules (product_id, name, description) VALUES ($1, $2, $3) RETURNING *', [product_id, name, description]);
        res.status(201).json(result.rows[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.createModule = createModule;
const getModulesByProduct = async (req, res) => {
    const { productId } = req.params;
    try {
        const result = await (0, db_1.query)('SELECT * FROM modules WHERE product_id = $1 ORDER BY created_at DESC', [productId]);
        res.json(result.rows);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getModulesByProduct = getModulesByProduct;
const getModuleById = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await (0, db_1.query)('SELECT * FROM modules WHERE id = $1', [id]);
        if (result.rows.length === 0)
            return res.status(404).json({ message: 'Module not found' });
        res.json(result.rows[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getModuleById = getModuleById;
const updateModule = async (req, res) => {
    if (!['architect', 'lead', 'developer', 'tester'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized to manage modules' });
    }
    const { id } = req.params;
    const { name, description } = req.body;
    try {
        const result = await (0, db_1.query)('UPDATE modules SET name = $1, description = $2 WHERE id = $3 RETURNING *', [name, description, id]);
        if (result.rows.length === 0)
            return res.status(404).json({ message: 'Module not found' });
        res.json(result.rows[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.updateModule = updateModule;
const deleteModule = async (req, res) => {
    if (!['architect', 'lead', 'developer', 'tester'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized to manage modules' });
    }
    const { id } = req.params;
    try {
        const result = await (0, db_1.query)('DELETE FROM modules WHERE id = $1 RETURNING *', [id]);
        if (result.rows.length === 0)
            return res.status(404).json({ message: 'Module not found' });
        res.json({ message: 'Module deleted successfully' });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.deleteModule = deleteModule;
