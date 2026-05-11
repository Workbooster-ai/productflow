import { Request, Response } from 'express';
import { query } from '../db';

// Get daily story points report for a given month
// Query: ?month=2026-02 (yyyy-MM format) &userId= (optional)
export const getDailyReport = async (req: Request, res: Response) => {
    const { month, userId } = req.query;

    if (!month) {
        return res.status(400).json({ message: 'month parameter is required (yyyy-MM format)' });
    }

    try {
        const startDate = `${month}-01`;
        // Get last day of month
        const [year, mon] = (month as string).split('-').map(Number);
        const lastDay = new Date(year, mon, 0).getDate();
        const endDate = `${month}-${String(lastDay).padStart(2, '0')}`;

        let sql = `
            SELECT 
                ta.assigned_date,
                COUNT(DISTINCT ta.task_id) as task_count,
                COALESCE(SUM(t.story_points), 0) as total_story_points
            FROM task_assignments ta
            JOIN tasks t ON ta.task_id = t.id
            WHERE ta.assigned_date BETWEEN $1 AND $2
            AND t.status = 'completed'
        `;
        const params: any[] = [startDate, endDate];

        if (userId) {
            sql += ` AND ta.user_id = $3`;
            params.push(userId);
        }

        sql += ` GROUP BY ta.assigned_date ORDER BY ta.assigned_date ASC`;

        const result = await query(sql, params);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Get monthly summary (totals for the month)
export const getMonthlySummary = async (req: Request, res: Response) => {
    const { month, userId } = req.query;

    if (!month) {
        return res.status(400).json({ message: 'month parameter is required (yyyy-MM format)' });
    }

    try {
        const startDate = `${month}-01`;
        const [year, mon] = (month as string).split('-').map(Number);
        const lastDay = new Date(year, mon, 0).getDate();
        const endDate = `${month}-${String(lastDay).padStart(2, '0')}`;

        let sql = `
            SELECT 
                COUNT(DISTINCT ta.task_id) as total_tasks,
                COALESCE(SUM(t.story_points), 0) as total_story_points,
                COUNT(DISTINCT ta.assigned_date) as working_days,
                COUNT(DISTINCT CASE WHEN t.task_type = 'dev' THEN ta.task_id END) as dev_tasks,
                COUNT(DISTINCT CASE WHEN t.task_type = 'bug' THEN ta.task_id END) as bug_tasks,
                COUNT(DISTINCT CASE WHEN t.task_type = 'design' THEN ta.task_id END) as design_tasks,
                COUNT(DISTINCT CASE WHEN t.task_type = 'requirement' THEN ta.task_id END) as requirement_tasks,
                COUNT(DISTINCT CASE WHEN t.task_type = 'change' THEN ta.task_id END) as change_tasks
            FROM task_assignments ta
            JOIN tasks t ON ta.task_id = t.id
            WHERE ta.assigned_date BETWEEN $1 AND $2
            AND t.status = 'completed'
        `;
        const params: any[] = [startDate, endDate];

        if (userId) {
            sql += ` AND ta.user_id = $3`;
            params.push(userId);
        }

        const result = await query(sql, params);
        res.json(result.rows[0] || {
            total_tasks: 0,
            total_story_points: 0,
            working_days: 0,
            completed_tasks: 0,
            dev_tasks: 0,
            bug_tasks: 0,
            design_tasks: 0,
            requirement_tasks: 0,
            change_tasks: 0
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Get task details for a specific date
export const getDailyTaskDetails = async (req: Request, res: Response) => {
    const { date, userId } = req.query;

    if (!date) {
        return res.status(400).json({ message: 'date parameter is required (yyyy-MM-dd format)' });
    }

    try {
        let sql = `
            SELECT 
                ta.assigned_date, ta.hours,
                t.id as task_id, t.title, t.status, t.task_type, t.story_points, t.requirement,
                f.name as feature_name, p.name as product_name,
                u.name as assignee_name
            FROM task_assignments ta
            JOIN tasks t ON ta.task_id = t.id
            JOIN features f ON t.feature_id = f.id
            JOIN products p ON f.product_id = p.id
            LEFT JOIN users u ON ta.user_id = u.id
            WHERE ta.assigned_date = $1
            AND t.status = 'completed'
        `;
        const params: any[] = [date];

        if (userId) {
            sql += ` AND ta.user_id = $2`;
            params.push(userId);
        }

        sql += ` ORDER BY t.title ASC`;

        const result = await query(sql, params);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
