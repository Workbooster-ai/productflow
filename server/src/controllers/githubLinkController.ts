import { Request, Response } from 'express';
import { query } from '../db';

export const getGithubLinks = async (req: Request, res: Response) => {
    try {
        const userId = req.user?.id;
        const role = req.user?.role;

        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        let result;
        if (role === 'lead' || role === 'architect') {
            // Team lead and architect see all links with user name
            result = await query(`
                SELECT gl.*, u.name as user_name 
                FROM github_links gl 
                JOIN users u ON gl.user_id = u.id 
                ORDER BY gl.created_at DESC
            `);
        } else {
            // Others only see their own links
            result = await query(`
                SELECT gl.*, u.name as user_name 
                FROM github_links gl 
                JOIN users u ON gl.user_id = u.id 
                WHERE gl.user_id = $1 
                ORDER BY gl.created_at DESC
            `, [userId]);
        }

        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const createGithubLink = async (req: Request, res: Response) => {
    try {
        const userId = req.user?.id;
        const {
            project_name,
            github_link,
            uat_frontend_port,
            uat_backend_port,
            prod_frontend_port,
            prod_backend_port,
            uat_start_cmd,
            uat_stop_cmd,
            prod_start_cmd,
            prod_stop_cmd,
            notes,
            uat_ip,
            prod_ip,
            uat_label,
            prod_label,
            port_configs,
            documents
        } = req.body;

        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        if (!project_name || !github_link) {
            return res.status(400).json({ message: 'Project name and GitHub link are required' });
        }

        const result = await query(
            'INSERT INTO github_links (user_id, project_name, github_link, uat_frontend_port, uat_backend_port, prod_frontend_port, prod_backend_port, uat_start_cmd, uat_stop_cmd, prod_start_cmd, prod_stop_cmd, notes, uat_ip, prod_ip, uat_label, prod_label, port_configs, documents) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18) RETURNING *',
            [userId, project_name, github_link, uat_frontend_port, uat_backend_port, prod_frontend_port, prod_backend_port, uat_start_cmd, uat_stop_cmd, prod_start_cmd, prod_stop_cmd, notes, uat_ip || '103.14.121.15', prod_ip || '103.14.123.44', uat_label || 'UAT', prod_label || 'PROD', JSON.stringify(port_configs || []), JSON.stringify(documents || [])]
        );

        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const updateGithubLink = async (req: Request, res: Response) => {
    try {
        const userId = req.user?.id;
        const { id } = req.params;
        const {
            project_name,
            github_link,
            uat_frontend_port,
            uat_backend_port,
            prod_frontend_port,
            prod_backend_port,
            uat_start_cmd,
            uat_stop_cmd,
            prod_start_cmd,
            prod_stop_cmd,
            notes,
            uat_ip,
            prod_ip,
            uat_label,
            prod_label,
            port_configs,
            documents
        } = req.body;

        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        // Check if link exists and belongs to user (or user is lead/architect)
        const role = req.user?.role;
        const checkResult = await query('SELECT * FROM github_links WHERE id = $1', [id]);

        if (checkResult.rows.length === 0) {
            return res.status(404).json({ message: 'Link not found' });
        }

        if (role !== 'lead' && role !== 'architect' && checkResult.rows[0].user_id !== userId) {
            return res.status(403).json({ message: 'Forbidden' });
        }

        const result = await query(
            `UPDATE github_links 
             SET project_name = $1, 
                 github_link = $2, 
                 uat_frontend_port = $3, 
                 uat_backend_port = $4, 
                 prod_frontend_port = $5, 
                 prod_backend_port = $6,
                 uat_start_cmd = $7,
                 uat_stop_cmd = $8,
                 prod_start_cmd = $9,
                 prod_stop_cmd = $10,
                 notes = $11,
                 uat_ip = $12,
                 prod_ip = $13,
                 uat_label = $14,
                 prod_label = $15,
                 port_configs = $16,
                 documents = $17
             WHERE id = $18 RETURNING *`,
            [project_name, github_link, uat_frontend_port, uat_backend_port, prod_frontend_port, prod_backend_port, uat_start_cmd, uat_stop_cmd, prod_start_cmd, prod_stop_cmd, notes, uat_ip, prod_ip, uat_label, prod_label, JSON.stringify(port_configs || []), JSON.stringify(documents || []), id]
        );

        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const getGithubLinkById = async (req: Request, res: Response) => {
    try {
        const userId = req.user?.id;
        const { id } = req.params;
        const role = req.user?.role;

        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const result = await query(`
            SELECT gl.*, u.name as user_name 
            FROM github_links gl 
            JOIN users u ON gl.user_id = u.id 
            WHERE gl.id = $1
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Link not found' });
        }

        const link = result.rows[0];

        if (role !== 'lead' && role !== 'architect' && link.user_id !== userId) {
            return res.status(403).json({ message: 'Forbidden' });
        }

        res.json(link);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const handleDocumentUpload = async (req: Request, res: Response) => {
    try {
        const files = req.files as Express.Multer.File[];
        if (!files || files.length === 0) {
            return res.status(400).json({ message: 'No documents uploaded' });
        }

        const documents = files.map(file => ({
            name: file.originalname,
            url: `/uploads/github/${file.filename}`,
            size: file.size,
            type: file.mimetype,
            uploaded_at: new Date().toISOString()
        }));

        res.json(documents);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
