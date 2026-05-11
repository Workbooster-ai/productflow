"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteTask = exports.getAllTasks = exports.getMyTasks = exports.updateTask = exports.updateTaskStatus = exports.getTasksByFeature = exports.createTask = void 0;
const db_1 = require("../db");
// Create Task
// Team Lead breaks features into one-day tasks
const createTask = async (req, res) => {
    // All team members can create tasks
    if (!['architect', 'lead', 'developer', 'tester'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized to create tasks' });
    }
    const { feature_id, title, task_type, assigned_to, requirement, story_points } = req.body;
    try {
        const result = await (0, db_1.query)('INSERT INTO tasks (feature_id, title, task_type, assigned_to, requirement, story_points) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *', [feature_id, title, task_type, assigned_to || null, requirement, story_points || 1]);
        res.status(201).json(result.rows[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.createTask = createTask;
const getTasksByFeature = async (req, res) => {
    const { featureId } = req.params;
    try {
        const result = await (0, db_1.query)('SELECT * FROM tasks WHERE feature_id = $1 ORDER BY created_at ASC', [featureId]);
        res.json(result.rows);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getTasksByFeature = getTasksByFeature;
// Update Task Status - Simplified for Kanban
// Statuses: not_started, in_progress, complete, demoed, deleted
const updateTaskStatus = async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    // Valid statuses
    const validStatuses = ['todo', 'in_dev', 'testing', 'demo', 'completed'];
    if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: 'Invalid status' });
    }
    try {
        // Get current task
        const taskResult = await (0, db_1.query)('SELECT * FROM tasks WHERE id = $1', [id]);
        if (taskResult.rows.length === 0)
            return res.status(404).json({ message: 'Task not found' });
        const currentTask = taskResult.rows[0];
        // Prepare update query - set completed_at if status is 'completed' and it hasn't been set yet
        let updateQuery = 'UPDATE tasks SET status = $1';
        const params = [status, id];
        // If changing to 'completed' and completed_at is not set, set it
        if (status === 'completed' && !currentTask.completed_at) {
            updateQuery = 'UPDATE tasks SET status = $1, completed_at = CURRENT_TIMESTAMP';
        }
        updateQuery += ' WHERE id = $2 RETURNING *';
        const updateResult = await (0, db_1.query)(updateQuery, params);
        res.json(updateResult.rows[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.updateTaskStatus = updateTaskStatus;
// Update Task - Full Edit
const updateTask = async (req, res) => {
    // All team members can update tasks
    if (!['architect', 'lead', 'developer', 'tester', 'founder'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized to update tasks' });
    }
    const { id } = req.params;
    const { title, task_type, assigned_to, requirement, story_points, status } = req.body;
    console.log(`Updating task ${id}:`, { title, task_type, assigned_to, story_points, status });
    try {
        // Get current task
        const taskResult = await (0, db_1.query)('SELECT * FROM tasks WHERE id = $1', [id]);
        if (taskResult.rows.length === 0)
            return res.status(404).json({ message: 'Task not found' });
        // Update
        const updateResult = await (0, db_1.query)(`UPDATE tasks 
             SET title = $1, 
                 task_type = $2, 
                 assigned_to = $3, 
                 requirement = $4, 
                 story_points = $5,
                 status = $6
             WHERE id = $7 
             RETURNING *`, [
            title,
            task_type,
            assigned_to === undefined ? taskResult.rows[0].assigned_to : assigned_to,
            requirement === undefined ? taskResult.rows[0].requirement : requirement,
            story_points === undefined ? taskResult.rows[0].story_points : story_points,
            status === undefined ? taskResult.rows[0].status : status,
            parseInt(id)
        ]);
        res.json(updateResult.rows[0]);
    }
    catch (err) {
        console.error('updateTask error:', err);
        res.status(500).json({ message: err.message || 'Server error' });
    }
};
exports.updateTask = updateTask;
const getMyTasks = async (req, res) => {
    try {
        const result = await (0, db_1.query)('SELECT t.*, f.name as feature_name, p.name as product_name, p.id as product_id FROM tasks t ' +
            'JOIN features f ON t.feature_id = f.id ' +
            'JOIN products p ON f.product_id = p.id ' +
            'WHERE t.assigned_to = $1 AND t.status != \'closed\' ' +
            'ORDER BY t.created_at ASC', [req.user?.id]);
        res.json(result.rows);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getMyTasks = getMyTasks;
// Get All Tasks (for all team members)
const getAllTasks = async (req, res) => {
    if (!['architect', 'lead', 'developer', 'tester'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized to view all tasks' });
    }
    try {
        const result = await (0, db_1.query)(`SELECT t.*, f.name as feature_name, p.name as product_name, p.id as product_id, u.name as assignee_name 
             FROM tasks t 
             JOIN features f ON t.feature_id = f.id 
             JOIN products p ON f.product_id = p.id 
             LEFT JOIN users u ON t.assigned_to = u.id 
             WHERE t.status != 'closed' 
             ORDER BY t.created_at DESC`, []);
        res.json(result.rows);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getAllTasks = getAllTasks;
// Delete Task
const deleteTask = async (req, res) => {
    if (!['architect', 'lead'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized to delete tasks' });
    }
    const { id } = req.params;
    try {
        await (0, db_1.query)('DELETE FROM tasks WHERE id = $1', [id]);
        res.json({ message: 'Task deleted successfully' });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.deleteTask = deleteTask;
