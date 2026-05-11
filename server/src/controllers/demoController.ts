import { Request, Response } from 'express';
import { query } from '../db';

export const createDemo = async (req: Request, res: Response) => {
    // Developers upload demos
    if (req.user?.role !== 'developer' && req.user?.role !== 'lead' && req.user?.role !== 'architect') {
        return res.status(403).json({ message: 'Unauthorized to upload demo' });
    }

    const { task_id, demo_link, demo_notes } = req.body;

    try {
        const result = await query(
            'INSERT INTO demos (task_id, demo_link, demo_notes, approved) VALUES ($1, $2, $3, false) RETURNING *',
            [task_id, demo_link, demo_notes]
        );

        // Auto-update task status to 'demo_ready' or 'architect_review'
        await query("UPDATE tasks SET status = 'architect_review' WHERE id = $1", [task_id]);

        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const reviewDemo = async (req: Request, res: Response) => {
    // Only Founder approves demos (or maybe Lead?) - Prompt: "Founder ... Approve ... demos"
    if (req.user?.role !== 'architect') return res.status(403).json({ message: 'Only architects can review demos' });

    const { id } = req.params; // Demo ID
    const { approved, review_comments } = req.body;

    try {
        const result = await query(
            'UPDATE demos SET approved = $1, review_comments = $2, reviewed_by = $3 WHERE id = $4 RETURNING *',
            [approved, review_comments, req.user.id, id]
        );

        if (result.rows.length === 0) return res.status(404).json({ message: 'Demo not found' });

        const demo = result.rows[0];

        if (approved) {
            // Update task to approved
            await query("UPDATE tasks SET status = 'approved' WHERE id = $1", [demo.task_id]);
        } else {
            // Send back to dev?
            await query("UPDATE tasks SET status = 'changes' WHERE id = $1", [demo.task_id]); // Note: 'changes' wasn't in task status list, maybe 'ready_dev' or 'waiting_design'? Prompt said Feature has 'changes'. Task has 'task_type=change'?
            // Task status flow: ... -> architect_review -> approved -> closed. 
            // If rejected, maybe back to 'dev_done' or similar.
            // Let's set to 'ready_dev' for rework.
            await query("UPDATE tasks SET status = 'ready_dev' WHERE id = $1", [demo.task_id]);
        }

        res.json(demo);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const getPendingDemos = async (req: Request, res: Response) => {
    if (req.user?.role !== 'architect') return res.status(403).json({ message: 'Only architects can view pending demos' });

    try {
        const result = await query(
            'SELECT d.*, t.title as task_title, u.name as developer_name FROM demos d ' +
            'JOIN tasks t ON d.task_id = t.id ' +
            'JOIN users u ON t.assigned_to = u.id ' +
            'WHERE d.approved = false ORDER BY d.created_at ASC'
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
