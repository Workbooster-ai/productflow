import { Request, Response } from 'express';
import { query } from '../db';
import { UserPayload } from '../middleware/auth';
import path from 'path';
import fs from 'fs';

// Create Task
// Team Lead breaks features into one-day tasks
export const createTask = async (req: Request, res: Response) => {
    // All team members can create tasks
    if (!['architect', 'lead', 'developer', 'tester'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized to create tasks' });
    }

    const { feature_id, title, task_type, assigned_to, requirement, story_points, image_urls } = req.body;

    try {
        const result = await query(
            'INSERT INTO tasks (feature_id, title, task_type, assigned_to, requirement, story_points) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
            [feature_id, title, task_type, assigned_to || null, requirement, story_points || 1]
        );
        const task = result.rows[0];

        // Insert images if provided
        if (image_urls && Array.isArray(image_urls)) {
            for (const url of image_urls) {
                await query('INSERT INTO task_images (task_id, url) VALUES ($1, $2)', [task.id, url]);
            }
            task.image_urls = image_urls;
        } else {
            task.image_urls = [];
        }

        res.status(201).json(task);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const getTasksByFeature = async (req: Request, res: Response) => {
    const { featureId } = req.params;
    try {
        const result = await query(`
            SELECT t.*, COALESCE(JSON_AGG(ti.url) FILTER (WHERE ti.url IS NOT NULL), '[]') as image_urls
            FROM tasks t
            LEFT JOIN task_images ti ON t.id = ti.task_id
            WHERE t.feature_id = $1
            GROUP BY t.id
            ORDER BY t.created_at ASC
        `, [featureId]);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Update Task Status - Simplified for Kanban
// Statuses: not_started, in_progress, complete, demoed, deleted
export const updateTaskStatus = async (req: Request, res: Response) => {
    const { id } = req.params;
    const { status } = req.body;

    // Valid statuses
    const validStatuses = ['todo', 'in_dev', 'testing', 'demo', 'completed'];

    if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: 'Invalid status' });
    }

    try {
        // Get current task
        const taskResult = await query('SELECT * FROM tasks WHERE id = $1', [id]);
        if (taskResult.rows.length === 0) return res.status(404).json({ message: 'Task not found' });

        const currentTask = taskResult.rows[0];

        // Prepare update query - set completed_at if status is 'completed' and it hasn't been set yet
        let updateQuery = 'UPDATE tasks SET status = $1';
        const params: any[] = [status, id];

        // If changing to 'completed' and completed_at is not set, set it
        if (status === 'completed' && !currentTask.completed_at) {
            updateQuery = 'UPDATE tasks SET status = $1, completed_at = CURRENT_TIMESTAMP';
        }

        updateQuery += ' WHERE id = $2 RETURNING *';

        const updateResult = await query(updateQuery, params);
        res.json(updateResult.rows[0]);

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Update Task - Full Edit
export const updateTask = async (req: Request, res: Response) => {
    // All team members can update tasks
    if (!['architect', 'lead', 'developer', 'tester', 'founder'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized to update tasks' });
    }

    const { id } = req.params;
    const { title, task_type, assigned_to, requirement, story_points, status, image_urls } = req.body;

    console.log(`Updating task ${id}:`, { title, task_type, assigned_to, story_points, status, image_urls });

    try {
        // Get current task
        const taskResult = await query('SELECT * FROM tasks WHERE id = $1', [id]);
        if (taskResult.rows.length === 0) return res.status(404).json({ message: 'Task not found' });

        // Update main task details
        const updateResult = await query(
            `UPDATE tasks 
             SET title = $1, 
                 task_type = $2, 
                 assigned_to = $3, 
                 requirement = $4, 
                 story_points = $5,
                 status = $6
             WHERE id = $7 
             RETURNING *`,
            [
                title,
                task_type,
                assigned_to === undefined ? taskResult.rows[0].assigned_to : assigned_to,
                requirement === undefined ? taskResult.rows[0].requirement : requirement,
                story_points === undefined ? taskResult.rows[0].story_points : story_points,
                status === undefined ? taskResult.rows[0].status : status,
                parseInt(id as string)
            ]
        );

        const updatedTask = updateResult.rows[0];

        // Update images if provided
        if (image_urls !== undefined && Array.isArray(image_urls)) {
            // Simplest approach for prototype: delete all and re-insert
            // In production, we'd diff them.
            await query('DELETE FROM task_images WHERE task_id = $1', [id]);
            for (const url of image_urls) {
                await query('INSERT INTO task_images (task_id, url) VALUES ($1, $2)', [id, url]);
            }
            updatedTask.image_urls = image_urls;
        } else {
            // Fetch existing images if not updated
            const imgResult = await query('SELECT url FROM task_images WHERE task_id = $1', [id]);
            updatedTask.image_urls = imgResult.rows.map(r => r.url);
        }

        res.json(updatedTask);

    } catch (err: any) {
        console.error('updateTask error:', err);
        res.status(500).json({ message: err.message || 'Server error' });
    }
};

export const getMyTasks = async (req: Request, res: Response) => {
    try {
        const result = await query(
            `SELECT t.*, f.name as feature_name, p.name as product_name, p.id as product_id,
                    COALESCE(JSON_AGG(ti.url) FILTER (WHERE ti.url IS NOT NULL), '[]') as image_urls
             FROM tasks t 
             JOIN features f ON t.feature_id = f.id 
             JOIN products p ON f.product_id = p.id 
             LEFT JOIN task_images ti ON t.id = ti.task_id
             WHERE t.assigned_to = $1 AND t.status != 'closed' 
             GROUP BY t.id, f.name, p.name, p.id
             ORDER BY t.created_at ASC`,
            [req.user?.id]
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Get All Tasks (for all team members)
export const getAllTasks = async (req: Request, res: Response) => {
    if (!['architect', 'lead', 'developer', 'tester'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized to view all tasks' });
    }

    try {
        const result = await query(
            `SELECT t.*, f.name as feature_name, p.name as product_name, p.id as product_id, u.name as assignee_name,
                    COALESCE(JSON_AGG(ti.url) FILTER (WHERE ti.url IS NOT NULL), '[]') as image_urls
             FROM tasks t 
             JOIN features f ON t.feature_id = f.id 
             JOIN products p ON f.product_id = p.id 
             LEFT JOIN users u ON t.assigned_to = u.id 
             LEFT JOIN task_images ti ON t.id = ti.task_id
             WHERE t.status != 'closed' 
             GROUP BY t.id, f.name, p.name, p.id, u.name
             ORDER BY t.created_at DESC`,
            []
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Delete Task
export const deleteTask = async (req: Request, res: Response) => {
    if (!['architect', 'lead'].includes(req.user?.role || '')) {
        return res.status(403).json({ message: 'Unauthorized to delete tasks' });
    }

    const { id } = req.params;

    try {
        await query('DELETE FROM tasks WHERE id = $1', [id]);
        res.json({ message: 'Task deleted successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Upload Task Image
export const handleTaskImageUpload = async (req: Request, res: Response) => {
    try {
        const files = req.files as Express.Multer.File[];
        if (!files || files.length === 0) {
            return res.status(400).json({ message: 'No image files provided' });
        }
        const imageUrls = files.map(file => `/uploads/tasks/${file.filename}`);
        res.json({ image_urls: imageUrls });
    } catch (err) {
        console.error('Image upload error:', err);
        res.status(500).json({ message: 'Failed to upload images' });
    }
};

// Remove Task Image
export const removeTaskImage = async (req: Request, res: Response) => {
    const { id } = req.params;
    const { url } = req.body; // Expecting the URL of the specific image to remove

    try {
        if (url) {
            // Delete specific image
            const imgResult = await query('SELECT * FROM task_images WHERE task_id = $1 AND url = $2', [id, url]);
            if (imgResult.rows.length > 0) {
                // Delete file from disk
                const filePath = path.join(__dirname, '../../', url);
                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                }
                await query('DELETE FROM task_images WHERE task_id = $1 AND url = $2', [id, url]);
            }
        } else {
            // If no URL provided, delete ALL images for this task (legacy behavior or clean up)
            const imgResult = await query('SELECT url FROM task_images WHERE task_id = $1', [id]);
            for (const row of imgResult.rows) {
                const filePath = path.join(__dirname, '../../', row.url);
                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                }
            }
            await query('DELETE FROM task_images WHERE task_id = $1', [id]);
        }
        res.json({ message: 'Image(s) removed successfully' });
    } catch (err) {
        console.error('Remove image error:', err);
        res.status(500).json({ message: 'Failed to remove image' });
    }
};
