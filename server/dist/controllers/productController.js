"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateProduct = exports.getProductById = exports.getProducts = exports.createProduct = void 0;
const db_1 = require("../db");
const createProduct = async (req, res) => {
    // All team members can manage products
    if (!['architect', 'lead', 'developer', 'tester'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized to manage products' });
    }
    const { name, description, start_date, category, client_id } = req.body;
    // Internal naming for robustness (as seen in summary)
    const productCategory = category || 'saas_standard';
    const finalClientId = client_id || null;
    try {
        const result = await (0, db_1.query)('INSERT INTO products (name, description, start_date, category, client_id, created_by) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *', [name, description, start_date, productCategory, finalClientId, req.user.id]);
        res.status(201).json(result.rows[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.createProduct = createProduct;
const getProducts = async (req, res) => {
    try {
        const result = await (0, db_1.query)('SELECT p.*, c.name as client_name FROM products p LEFT JOIN clients c ON p.client_id = c.id ORDER BY p.created_at DESC');
        res.json(result.rows);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getProducts = getProducts;
const getProductById = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await (0, db_1.query)('SELECT p.*, c.name as client_name FROM products p LEFT JOIN clients c ON p.client_id = c.id WHERE p.id = $1', [id]);
        if (result.rows.length === 0)
            return res.status(404).json({ message: 'Product not found' });
        res.json(result.rows[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getProductById = getProductById;
const updateProduct = async (req, res) => {
    if (!['architect', 'lead', 'developer', 'tester'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized to manage products' });
    }
    const { id } = req.params;
    const { name, description, start_date, category, client_id, status } = req.body;
    try {
        const result = await (0, db_1.query)('UPDATE products SET name = $1, description = $2, start_date = $3, category = $4, client_id = $5, status = $6 WHERE id = $7 RETURNING *', [name, description, start_date, category || 'saas_standard', client_id || null, status, id]);
        if (result.rows.length === 0)
            return res.status(404).json({ message: 'Product not found' });
        res.json(result.rows[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.updateProduct = updateProduct;
