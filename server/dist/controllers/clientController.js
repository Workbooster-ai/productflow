"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteClient = exports.updateClient = exports.getClientById = exports.getClients = exports.createClient = void 0;
const db_1 = require("../db");
const createClient = async (req, res) => {
    // Only Founder and Lead can create clients
    if (!['architect', 'lead'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Only architects and leads can create clients' });
    }
    const { name, contact_email, contact_phone, notes } = req.body;
    if (!name) {
        return res.status(400).json({ message: 'Client name is required' });
    }
    try {
        const result = await (0, db_1.query)('INSERT INTO clients (name, contact_email, contact_phone, notes, created_by) VALUES ($1, $2, $3, $4, $5) RETURNING *', [name, contact_email, contact_phone, notes, req.user.id]);
        res.status(201).json(result.rows[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.createClient = createClient;
const getClients = async (req, res) => {
    try {
        const result = await (0, db_1.query)('SELECT * FROM clients ORDER BY name ASC');
        res.json(result.rows);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getClients = getClients;
const getClientById = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await (0, db_1.query)('SELECT * FROM clients WHERE id = $1', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Client not found' });
        }
        res.json(result.rows[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getClientById = getClientById;
const updateClient = async (req, res) => {
    if (!['architect', 'lead'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Only architects and leads can update clients' });
    }
    const { id } = req.params;
    const { name, contact_email, contact_phone, notes } = req.body;
    try {
        const existingClient = await (0, db_1.query)('SELECT * FROM clients WHERE id = $1', [id]);
        if (existingClient.rows.length === 0) {
            return res.status(404).json({ message: 'Client not found' });
        }
        const result = await (0, db_1.query)(`UPDATE clients 
             SET name = COALESCE($1, name), 
                 contact_email = COALESCE($2, contact_email), 
                 contact_phone = COALESCE($3, contact_phone), 
                 notes = COALESCE($4, notes)
             WHERE id = $5 
             RETURNING *`, [name, contact_email, contact_phone, notes, id]);
        res.json(result.rows[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.updateClient = updateClient;
const deleteClient = async (req, res) => {
    if (!['architect', 'lead'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Only architects and leads can delete clients' });
    }
    const { id } = req.params;
    try {
        // Check if client is used by any product
        const productsUsingClient = await (0, db_1.query)('SELECT id FROM products WHERE client_id = $1', [id]);
        if (productsUsingClient.rows.length > 0) {
            return res.status(400).json({ message: 'Cannot delete client that is assigned to products' });
        }
        const result = await (0, db_1.query)('DELETE FROM clients WHERE id = $1 RETURNING *', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Client not found' });
        }
        res.json({ message: 'Client deleted successfully' });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.deleteClient = deleteClient;
