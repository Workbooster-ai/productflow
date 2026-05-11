"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProductProductivity = exports.getTeamProductivity = exports.getIndividualProductivity = void 0;
const db_1 = require("../db");
// Helper function to get date ranges
const getDateRange = (period) => {
    const now = new Date();
    let startDate;
    let endDate = new Date(now);
    switch (period) {
        case 'today':
            startDate = new Date(now);
            startDate.setHours(0, 0, 0, 0);
            endDate.setHours(23, 59, 59, 999);
            break;
        case 'yesterday':
            startDate = new Date(now);
            startDate.setDate(now.getDate() - 1);
            startDate.setHours(0, 0, 0, 0);
            endDate = new Date(startDate);
            endDate.setHours(23, 59, 59, 999);
            break;
        case 'this_week':
            const dayOfWeek = now.getDay();
            const diff = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Monday as first day
            startDate = new Date(now);
            startDate.setDate(now.getDate() - diff);
            startDate.setHours(0, 0, 0, 0);
            endDate.setHours(23, 59, 59, 999);
            break;
        case 'last_week':
            const lastWeekEnd = new Date(now);
            const daysToLastSunday = now.getDay() === 0 ? 7 : now.getDay();
            lastWeekEnd.setDate(now.getDate() - daysToLastSunday);
            lastWeekEnd.setHours(23, 59, 59, 999);
            startDate = new Date(lastWeekEnd);
            startDate.setDate(lastWeekEnd.getDate() - 6);
            startDate.setHours(0, 0, 0, 0);
            endDate = lastWeekEnd;
            break;
        case 'this_month':
            startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
            endDate.setHours(23, 59, 59, 999);
            break;
        case 'last_month':
            startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
            endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
            break;
        case 'all_time':
            startDate = new Date(1970, 0, 1);
            break;
        default:
            startDate = new Date(now);
            startDate.setHours(0, 0, 0, 0);
            endDate.setHours(23, 59, 59, 999);
    }
    return { startDate, endDate };
};
// Get individual productivity
const getIndividualProductivity = async (req, res) => {
    const userId = req.params.userId || req.user?.id;
    const period = req.query.period || 'today';
    if (!userId) {
        return res.status(400).json({ message: 'User ID required' });
    }
    try {
        const { startDate, endDate } = getDateRange(period);
        const result = await (0, db_1.query)(`SELECT 
                COUNT(t.id) as task_count,
                COALESCE(SUM(t.story_points), 0) as total_story_points,
                t.task_type,
                COUNT(CASE WHEN t.task_type = 'dev' THEN 1 END) as dev_tasks,
                COUNT(CASE WHEN t.task_type = 'bug' THEN 1 END) as bug_tasks,
                COUNT(CASE WHEN t.task_type = 'design' THEN 1 END) as design_tasks,
                COUNT(CASE WHEN t.task_type = 'requirement' THEN 1 END) as requirement_tasks,
                COUNT(CASE WHEN t.task_type = 'change' THEN 1 END) as change_tasks,
                SUM(CASE WHEN t.task_type = 'dev' THEN t.story_points ELSE 0 END) as dev_points,
                SUM(CASE WHEN t.task_type = 'bug' THEN t.story_points ELSE 0 END) as bug_points,
                SUM(CASE WHEN t.task_type = 'design' THEN t.story_points ELSE 0 END) as design_points,
                SUM(CASE WHEN t.task_type = 'requirement' THEN t.story_points ELSE 0 END) as requirement_points,
                SUM(CASE WHEN t.task_type = 'change' THEN t.story_points ELSE 0 END) as change_points
            FROM tasks t
            WHERE t.assigned_to = $1 
            AND t.completed_at IS NOT NULL
            AND t.completed_at >= $2 
            AND t.completed_at <= $3
            GROUP BY t.task_type`, [userId, startDate, endDate]);
        // Get user info
        const userResult = await (0, db_1.query)('SELECT id, name, role FROM users WHERE id = $1', [userId]);
        // Aggregate results
        const totalTasks = result.rows.reduce((sum, row) => sum + parseInt(row.task_count), 0);
        const totalPoints = result.rows.reduce((sum, row) => sum + parseInt(row.total_story_points), 0);
        const breakdown = {
            dev: { tasks: 0, points: 0 },
            bug: { tasks: 0, points: 0 },
            design: { tasks: 0, points: 0 },
            requirement: { tasks: 0, points: 0 },
            change: { tasks: 0, points: 0 }
        };
        result.rows.forEach(row => {
            const type = row.task_type;
            if (type && breakdown[type]) {
                breakdown[type].tasks += parseInt(row.task_count);
                breakdown[type].points += parseInt(row.total_story_points);
            }
        });
        res.json({
            user: userResult.rows[0],
            period,
            startDate,
            endDate,
            totalTasks,
            totalStoryPoints: totalPoints,
            breakdown
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getIndividualProductivity = getIndividualProductivity;
// Get team productivity
const getTeamProductivity = async (req, res) => {
    // All team members can view team productivity
    if (!['architect', 'lead', 'developer', 'tester'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized to view team productivity' });
    }
    const period = req.query.period || 'today';
    try {
        const { startDate, endDate } = getDateRange(period);
        const result = await (0, db_1.query)(`SELECT 
                u.id,
                u.name,
                u.role,
                COUNT(t.id) as task_count,
                COALESCE(SUM(t.story_points), 0) as total_story_points
            FROM users u
            LEFT JOIN tasks t ON t.assigned_to = u.id 
                AND t.completed_at IS NOT NULL
                AND t.completed_at >= $1 
                AND t.completed_at <= $2
            WHERE u.role IN ('developer', 'lead', 'architect')
            GROUP BY u.id, u.name, u.role
            ORDER BY total_story_points DESC`, [startDate, endDate]);
        const totalTeamPoints = result.rows.reduce((sum, row) => sum + parseInt(row.total_story_points), 0);
        const totalTeamTasks = result.rows.reduce((sum, row) => sum + parseInt(row.task_count), 0);
        res.json({
            period,
            startDate,
            endDate,
            totalTeamStoryPoints: totalTeamPoints,
            totalTeamTasks: totalTeamTasks,
            members: result.rows.map(row => ({
                id: row.id,
                name: row.name,
                role: row.role,
                taskCount: parseInt(row.task_count),
                storyPoints: parseInt(row.total_story_points)
            }))
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getTeamProductivity = getTeamProductivity;
// Get product productivity
const getProductProductivity = async (req, res) => {
    // All team members can view product productivity
    if (!['architect', 'lead', 'developer', 'tester'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized to view product productivity' });
    }
    const { productId } = req.params;
    const period = req.query.period || 'today';
    if (!productId) {
        return res.status(400).json({ message: 'Product ID required' });
    }
    try {
        const { startDate, endDate } = getDateRange(period);
        // Get product info
        const productResult = await (0, db_1.query)('SELECT id, name FROM products WHERE id = $1', [productId]);
        if (productResult.rows.length === 0) {
            return res.status(404).json({ message: 'Product not found' });
        }
        // Get productivity by team member for this product
        const result = await (0, db_1.query)(`SELECT 
                u.id,
                u.name,
                u.role,
                COUNT(t.id) as task_count,
                COALESCE(SUM(t.story_points), 0) as total_story_points
            FROM users u
            LEFT JOIN tasks t ON t.assigned_to = u.id
            LEFT JOIN features f ON t.feature_id = f.id
            WHERE f.product_id = $1
                AND t.completed_at IS NOT NULL
                AND t.completed_at >= $2 
                AND t.completed_at <= $3
            GROUP BY u.id, u.name, u.role
            ORDER BY total_story_points DESC`, [productId, startDate, endDate]);
        const totalProductPoints = result.rows.reduce((sum, row) => sum + parseInt(row.total_story_points), 0);
        const totalProductTasks = result.rows.reduce((sum, row) => sum + parseInt(row.task_count), 0);
        res.json({
            product: productResult.rows[0],
            period,
            startDate,
            endDate,
            totalStoryPoints: totalProductPoints,
            totalTasks: totalProductTasks,
            members: result.rows.map(row => ({
                id: row.id,
                name: row.name,
                role: row.role,
                taskCount: parseInt(row.task_count),
                storyPoints: parseInt(row.total_story_points)
            }))
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getProductProductivity = getProductProductivity;
