import { Request, Response } from 'express';
import { query } from '../db';

export const createClient = async (req: Request, res: Response) => {
    // Only Founder and Lead can create clients
    if (!['architect', 'lead'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Only architects and leads can create clients' });
    }

    const { name, contact_email, contact_phone, notes } = req.body;

    if (!name) {
        return res.status(400).json({ message: 'Client name is required' });
    }

    try {
        const result = await query(
            'INSERT INTO clients (name, contact_email, contact_phone, notes, created_by) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [name, contact_email, contact_phone, notes, req.user!.id]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const getClients = async (req: Request, res: Response) => {
    try {
        const result = await query('SELECT * FROM clients ORDER BY name ASC');
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const getClientById = async (req: Request, res: Response) => {
    const { id } = req.params;
    try {
        const result = await query('SELECT * FROM clients WHERE id = $1', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Client not found' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const updateClient = async (req: Request, res: Response) => {
    if (!['architect', 'lead'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Only architects and leads can update clients' });
    }

    const { id } = req.params;
    const { name, contact_email, contact_phone, notes } = req.body;

    try {
        const existingClient = await query('SELECT * FROM clients WHERE id = $1', [id]);
        if (existingClient.rows.length === 0) {
            return res.status(404).json({ message: 'Client not found' });
        }

        const result = await query(
            `UPDATE clients 
             SET name = COALESCE($1, name), 
                 contact_email = COALESCE($2, contact_email), 
                 contact_phone = COALESCE($3, contact_phone), 
                 notes = COALESCE($4, notes)
             WHERE id = $5 
             RETURNING *`,
            [name, contact_email, contact_phone, notes, id]
        );
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const deleteClient = async (req: Request, res: Response) => {
    if (!['architect', 'lead'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Only architects and leads can delete clients' });
    }

    const { id } = req.params;

    try {
        // Check if client is used by any product
        const productsUsingClient = await query('SELECT id FROM products WHERE client_id = $1', [id]);
        if (productsUsingClient.rows.length > 0) {
            return res.status(400).json({ message: 'Cannot delete client that is assigned to products' });
        }

        const result = await query('DELETE FROM clients WHERE id = $1 RETURNING *', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Client not found' });
        }
        res.json({ message: 'Client deleted successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
