"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMyAssignmentsByDate = exports.getAvailableTasks = exports.deleteAssignment = exports.upsertAssignment = exports.getAssignments = void 0;
const db_1 = require("../db");
// Get assignments for a specific user (optional) and date range
const getAssignments = async (req, res) => {
    const { userId, startDate, endDate } = req.query;
    try {
        let sql = `SELECT ta.*, 
             t.id as task_id, t.title as task_title, t.status as task_status, 
             t.task_type, t.story_points as task_story_points, t.requirement, t.assigned_to,
             f.name as feature_name, p.name as product_name,
             u.name as assignee_name
             FROM task_assignments ta
             LEFT JOIN tasks t ON ta.task_id = t.id
             LEFT JOIN features f ON t.feature_id = f.id
             LEFT JOIN products p ON f.product_id = p.id
             LEFT JOIN users u ON ta.user_id = u.id
             WHERE ta.assigned_date BETWEEN $1 AND $2`;
        const params = [startDate, endDate];
        if (userId) {
            sql += ` AND ta.user_id = $3`;
            params.push(userId);
        }
        sql += ` ORDER BY ta.assigned_date ASC`;
        const result = await (0, db_1.query)(sql, params);
        res.json(result.rows);
    }
    catch (err) {
        console.error('getAssignments error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getAssignments = getAssignments;
// Create or update an assignment
const upsertAssignment = async (req, res) => {
    const { task_id, user_id, assigned_date, hours } = req.body;
    try {
        const result = await (0, db_1.query)(`INSERT INTO task_assignments (task_id, user_id, assigned_date, hours)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (task_id, user_id, assigned_date) 
             DO UPDATE SET hours = EXCLUDED.hours
             RETURNING *`, [task_id, user_id, assigned_date, hours]);
        // Also update the task's assigned_to so it shows in the person's task list
        await (0, db_1.query)(`UPDATE tasks SET assigned_to = $1 WHERE id = $2`, [user_id, task_id]);
        res.status(201).json(result.rows[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.upsertAssignment = upsertAssignment;
// Delete an assignment
const deleteAssignment = async (req, res) => {
    const { id } = req.params;
    try {
        await (0, db_1.query)('DELETE FROM task_assignments WHERE id = $1', [id]);
        res.json({ message: 'Assignment deleted' });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.deleteAssignment = deleteAssignment;
// Get all tasks available for assignment (not closed and not already scheduled for a date)
const getAvailableTasks = async (req, res) => {
    const { userId } = req.query;
    try {
        let sql = `SELECT t.*, f.name as feature_name, p.name as product_name
             FROM tasks t
             LEFT JOIN features f ON t.feature_id = f.id
             LEFT JOIN products p ON f.product_id = p.id
             WHERE t.status != 'completed' AND t.status != 'closed'
             AND t.id NOT IN (SELECT task_id FROM task_assignments)`;
        const params = [];
        if (userId && userId !== 'null' && userId !== 'undefined') {
            sql += ` AND t.assigned_to = $1`;
            params.push(userId);
        }
        else {
            // If no user selected, show strictly unassigned tasks
            sql += ` AND t.assigned_to IS NULL`;
        }
        sql += ` ORDER BY p.name NULLS LAST, f.name NULLS LAST, t.title ASC`;
        const result = await (0, db_1.query)(sql, params);
        res.json(result.rows);
    }
    catch (err) {
        console.error('getAvailableTasks error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getAvailableTasks = getAvailableTasks;
// Get my assignments for a specific date (used by My Tasks page)
const getMyAssignmentsByDate = async (req, res) => {
    const userId = req.user?.id;
    const { date } = req.query; // expects yyyy-MM-dd
    try {
        const result = await (0, db_1.query)(`SELECT ta.id as assignment_id, ta.assigned_date, ta.hours as story_points,
                    t.id as task_id, t.title, t.status, t.task_type, t.requirement, t.story_points as task_story_points,
                    f.name as feature_name, p.name as product_name, p.id as product_id
             FROM task_assignments ta
             LEFT JOIN tasks t ON ta.task_id = t.id
             LEFT JOIN features f ON t.feature_id = f.id
             LEFT JOIN products p ON f.product_id = p.id
             WHERE ta.user_id = $1 AND ta.assigned_date = $2
             ORDER BY t.title ASC`, [userId, date]);
        res.json(result.rows);
    }
    catch (err) {
        console.error('getMyAssignmentsByDate error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getMyAssignmentsByDate = getMyAssignmentsByDate;
