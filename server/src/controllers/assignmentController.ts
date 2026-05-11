import { Request, Response } from 'express';
import { query } from '../db';
import { UserPayload } from '../middleware/auth';

// Get assignments for a specific user (optional) and date range
export const getAssignments = async (req: Request, res: Response) => {
    const { userId, startDate, endDate } = req.query;

    try {
        let sql = `SELECT ta.*, 
             t.id as task_id, t.title as task_title, t.status as task_status, 
             t.task_type, t.story_points as task_story_points, t.requirement, t.assigned_to,
             f.name as feature_name, p.name as product_name,
             u.name as assignee_name,
             COALESCE(JSON_AGG(ti.url) FILTER (WHERE ti.url IS NOT NULL), '[]') as image_urls
             FROM task_assignments ta
             LEFT JOIN tasks t ON ta.task_id = t.id
             LEFT JOIN task_images ti ON t.id = ti.task_id
             LEFT JOIN features f ON t.feature_id = f.id
             LEFT JOIN products p ON f.product_id = p.id
             LEFT JOIN users u ON ta.user_id = u.id
             WHERE ta.assigned_date BETWEEN $1 AND $2`;
        const params: any[] = [startDate, endDate];

        let paramCount = 2;
        if (userId) {
            paramCount++;
            sql += ` AND ta.user_id = $${paramCount}`;
            params.push(userId);
        }

        sql += ` GROUP BY ta.id, t.id, f.name, p.name, u.name
                 ORDER BY ta.assigned_date ASC`;

        const result = await query(sql, params);
        res.json(result.rows);
    } catch (err) {
        console.error('getAssignments error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Create or update an assignment
export const upsertAssignment = async (req: Request, res: Response) => {
    const { task_id, user_id, assigned_date, hours } = req.body;

    try {
        const result = await query(
            `INSERT INTO task_assignments (task_id, user_id, assigned_date, hours)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (task_id, user_id, assigned_date) 
             DO UPDATE SET hours = EXCLUDED.hours
             RETURNING *`,
            [task_id, user_id, assigned_date, hours]
        );

        // Also update the task's assigned_to so it shows in the person's task list
        await query(
            `UPDATE tasks SET assigned_to = $1 WHERE id = $2`,
            [user_id, task_id]
        );

        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Delete an assignment
export const deleteAssignment = async (req: Request, res: Response) => {
    const { id } = req.params;

    try {
        await query('DELETE FROM task_assignments WHERE id = $1', [id]);
        res.json({ message: 'Assignment deleted' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Get all tasks available for assignment (not closed and not already scheduled for a date)
export const getAvailableTasks = async (req: Request, res: Response) => {
    const { userId } = req.query;

    try {
        let sql = `SELECT t.*, f.name as feature_name, p.name as product_name,
                    COALESCE(JSON_AGG(ti.url) FILTER (WHERE ti.url IS NOT NULL), '[]') as image_urls
             FROM tasks t
             LEFT JOIN task_images ti ON t.id = ti.task_id
             LEFT JOIN features f ON t.feature_id = f.id
             LEFT JOIN products p ON f.product_id = p.id
             WHERE t.status != 'completed' AND t.status != 'closed'
             AND t.id NOT IN (SELECT task_id FROM task_assignments)`;

        const params: any[] = [];
        if (userId && userId !== 'null' && userId !== 'undefined') {
            sql += ` AND t.assigned_to = $1`;
            params.push(userId);
        }

        sql += ` GROUP BY t.id, f.name, p.name
                 ORDER BY p.name NULLS LAST, f.name NULLS LAST, t.title ASC`;

        const result = await query(sql, params);
        res.json(result.rows);
    } catch (err) {
        console.error('getAvailableTasks error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Get my assignments for a specific date (used by My Tasks page)
export const getMyAssignmentsByDate = async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const { date } = req.query; // expects yyyy-MM-dd

    try {
        const result = await query(
            `SELECT ta.id as assignment_id, ta.assigned_date, ta.hours as story_points,
                    t.id as task_id, t.title, t.status, t.task_type, t.requirement, t.story_points as task_story_points,
                    f.name as feature_name, p.name as product_name, p.id as product_id,
                    COALESCE(JSON_AGG(ti.url) FILTER (WHERE ti.url IS NOT NULL), '[]') as image_urls
             FROM task_assignments ta
             LEFT JOIN tasks t ON ta.task_id = t.id
             LEFT JOIN task_images ti ON t.id = ti.task_id
             LEFT JOIN features f ON t.feature_id = f.id
             LEFT JOIN products p ON f.product_id = p.id
             WHERE ta.user_id = $1 AND ta.assigned_date = $2
             GROUP BY ta.id, t.id, f.name, p.name
             ORDER BY t.title ASC`,
            [userId, date]
        );
        res.json(result.rows);
    } catch (err) {
        console.error('getMyAssignmentsByDate error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};
