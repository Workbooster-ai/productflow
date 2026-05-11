import { Request, Response } from 'express';
import { query } from '../db';
import bcrypt from 'bcrypt';

export const getUsers = async (req: Request, res: Response) => {
    try {
        const result = await query('SELECT id, name, email, role FROM users ORDER BY name ASC');
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const createUser = async (req: Request, res: Response) => {
    // All team members can create users
    if (!['architect', 'lead', 'developer', 'tester'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized to create users' });
    }

    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
        return res.status(400).json({ message: 'All fields are required' });
    }

    if (!['architect', 'lead', 'developer', 'client', 'tester'].includes(role)) {
        return res.status(400).json({ message: 'Invalid role' });
    }

    try {
        // Check if email already exists
        const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
        if (existing.rows.length > 0) {
            return res.status(400).json({ message: 'Email already exists' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        const result = await query(
            'INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role',
            [name, email, hashedPassword, role]
        );

        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const updateUser = async (req: Request, res: Response) => {
    // All team members can update users
    if (!['architect', 'lead', 'developer', 'tester'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized to update users' });
    }

    const { id } = req.params;
    const { name, email, password, role } = req.body;

    if (!name || !email || !role) {
        return res.status(400).json({ message: 'Name, email and role are required' });
    }

    if (!['architect', 'lead', 'developer', 'client', 'tester'].includes(role)) {
        return res.status(400).json({ message: 'Invalid role' });
    }

    try {
        // Check if email belongs to another user
        const existing = await query('SELECT id FROM users WHERE email = $1 AND id != $2', [email, id]);
        if (existing.rows.length > 0) {
            return res.status(400).json({ message: 'Email already exists' });
        }

        let queryText = 'UPDATE users SET name = $1, email = $2, role = $3';
        const queryParams = [name, email, role];
        let paramIndex = 4;

        if (password) {
            const hashedPassword = await bcrypt.hash(password, 10);
            queryText += `, password = $${paramIndex}`;
            queryParams.push(hashedPassword);
            paramIndex++;
        }

        queryText += ` WHERE id = $${paramIndex} RETURNING id, name, email, role`;
        queryParams.push(id);

        const result = await query(queryText, queryParams);

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
