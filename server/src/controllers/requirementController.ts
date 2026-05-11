import { Request, Response } from 'express';
import { query } from '../db';

export const createRequirement = async (req: Request, res: Response) => {
    // All team members can create requirements
    if (!['architect', 'lead', 'developer', 'tester'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized to create requirements' });
    }

    const { product_id, description, source, clarification_notes } = req.body;
    try {
        const result = await query(
            'INSERT INTO requirements (product_id, description, source, clarification_notes, status) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [product_id, description, source || 'architect', clarification_notes, 'draft']
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const getRequirementsByProduct = async (req: Request, res: Response) => {
    const { productId } = req.params;
    try {
        const result = await query('SELECT * FROM requirements WHERE product_id = $1 ORDER BY created_at DESC', [productId]);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
