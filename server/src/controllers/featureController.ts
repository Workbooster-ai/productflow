import { Request, Response } from 'express';
import { query } from '../db';

export const createFeature = async (req: Request, res: Response) => {
    if (!['architect', 'lead', 'developer', 'tester'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized' });
    }

    const { product_id, requirement_id, name, business_goal, requires_client_demo, module_id } = req.body;
    try {
        const result = await query(
            'INSERT INTO features (product_id, requirement_id, name, business_goal, requires_client_demo, module_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
            [product_id, requirement_id, name, business_goal, requires_client_demo, module_id || null]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const getAllFeatures = async (req: Request, res: Response) => {
    try {
        const result = await query(
            'SELECT f.*, p.name as product_name, m.name as module_name FROM features f LEFT JOIN products p ON f.product_id = p.id LEFT JOIN modules m ON f.module_id = m.id ORDER BY f.created_at DESC'
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const getFeaturesByProduct = async (req: Request, res: Response) => {
    const { productId } = req.params;
    try {
        const result = await query(
            'SELECT f.*, m.name as module_name FROM features f LEFT JOIN modules m ON f.module_id = m.id WHERE f.product_id = $1 ORDER BY f.created_at DESC',
            [productId]
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const getFeaturesByModule = async (req: Request, res: Response) => {
    const { moduleId } = req.params;
    try {
        const result = await query(
            'SELECT f.*, p.name as product_name FROM features f JOIN products p ON f.product_id = p.id WHERE f.module_id = $1 ORDER BY f.created_at DESC',
            [moduleId]
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const getFeatureById = async (req: Request, res: Response) => {
    const { id } = req.params;
    try {
        const result = await query(
            'SELECT f.*, p.name as product_name, m.name as module_name FROM features f LEFT JOIN products p ON f.product_id = p.id LEFT JOIN modules m ON f.module_id = m.id WHERE f.id = $1',
            [id]
        );
        if (result.rows.length === 0) return res.status(404).json({ message: 'Feature not found' });
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const updateFeature = async (req: Request, res: Response) => {
    if (!['architect', 'lead', 'developer', 'tester'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized' });
    }

    const { id } = req.params;
    const { name, business_goal, requires_client_demo, status, module_id } = req.body;
    try {
        const result = await query(
            'UPDATE features SET name = $1, business_goal = $2, requires_client_demo = $3, status = $4, module_id = $5 WHERE id = $6 RETURNING *',
            [name, business_goal, requires_client_demo, status, module_id || null, id]
        );
        if (result.rows.length === 0) return res.status(404).json({ message: 'Feature not found' });
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const deleteFeature = async (req: Request, res: Response) => {
    if (!['architect', 'lead', 'developer', 'tester'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized' });
    }

    const { id } = req.params;
    try {
        const result = await query('DELETE FROM features WHERE id = $1 RETURNING *', [id]);
        if (result.rows.length === 0) return res.status(404).json({ message: 'Feature not found' });
        res.json({ message: 'Feature deleted successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
