import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { query } from '../db';

export const login = async (req: Request, res: Response) => {
    const { email, password } = req.body;
    console.log(`Login attempt for: ${email}`);

    try {
        const result = await query('SELECT * FROM users WHERE email = $1', [email]);
        const user = result.rows[0];

        if (!user) {
            console.log('User not found');
            return res.status(400).json({ message: 'User not found' });
        }

        const match = await bcrypt.compare(password, user.password);
        if (!match) {
            console.log('Invalid credentials / Password mismatch');
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET as string, { expiresIn: '7d' });
        console.log('Login successful');

        res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const register = async (req: Request, res: Response) => {
    const { name, email, password, role } = req.body;

    // Only Admin/Architect can create new users in this MVP logic or maybe anyone can register?
    // Requirement says "Founder ... Create products", "Team Lead ... Assign tasks".
    // Usually SaaS has an invitation flow or admin creation.
    // For now, let's allow open registration but maybe restrict role?
    // Or implementing a simple register for now.

    // Validating roles
    const validRoles = ['architect', 'lead', 'developer', 'client', 'tester'];
    if (!validRoles.includes(role)) {
        return res.status(400).json({ message: 'Invalid role' });
    }

    try {
        const existing = await query('SELECT * FROM users WHERE email = $1', [email]);
        if (existing.rows.length > 0) return res.status(400).json({ message: 'User already exists' });

        const hashedPassword = await bcrypt.hash(password, 10);
        const result = await query(
            'INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role',
            [name, email, hashedPassword, role]
        );

        const user = result.rows[0];
        const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET as string, { expiresIn: '7d' });

        res.status(201).json({ token, user });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
