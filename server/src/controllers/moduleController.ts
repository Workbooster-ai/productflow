import { Request, Response } from 'express';
import { query } from '../db';

export const createModule = async (req: Request, res: Response) => {
    if (!['architect', 'lead', 'developer', 'tester'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized to manage modules' });
    }

    const { product_id, name, description } = req.body;
    try {
        const result = await query(
            'INSERT INTO modules (product_id, name, description) VALUES ($1, $2, $3) RETURNING *',
            [product_id, name, description]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const getModulesByProduct = async (req: Request, res: Response) => {
    const { productId } = req.params;
    try {
        const result = await query(
            'SELECT * FROM modules WHERE product_id = $1 ORDER BY created_at DESC',
            [productId]
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const getModuleById = async (req: Request, res: Response) => {
    const { id } = req.params;
    try {
        const result = await query('SELECT * FROM modules WHERE id = $1', [id]);
        if (result.rows.length === 0) return res.status(404).json({ message: 'Module not found' });
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const updateModule = async (req: Request, res: Response) => {
    if (!['architect', 'lead', 'developer', 'tester'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized to manage modules' });
    }

    const { id } = req.params;
    const { name, description } = req.body;
    try {
        const result = await query(
            'UPDATE modules SET name = $1, description = $2 WHERE id = $3 RETURNING *',
            [name, description, id]
        );
        if (result.rows.length === 0) return res.status(404).json({ message: 'Module not found' });
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const deleteModule = async (req: Request, res: Response) => {
    if (!['architect', 'lead', 'developer', 'tester'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized to manage modules' });
    }

    const { id } = req.params;
    try {
        const result = await query('DELETE FROM modules WHERE id = $1 RETURNING *', [id]);
        if (result.rows.length === 0) return res.status(404).json({ message: 'Module not found' });
        res.json({ message: 'Module deleted successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
