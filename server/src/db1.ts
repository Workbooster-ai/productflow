import { Pool, types } from 'pg';
import dotenv from 'dotenv';
dotenv.config();

// Override DATE type parser (OID 1082) to return raw string instead of JS Date
// This prevents timezone offset issues when serializing to JSON
types.setTypeParser(1082, (val: string) => val);

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

export const query = (text: string, params?: any[]) => {
    return pool.query(text, params);
};

export const checkConnection = async () => {
    try {
        const res = await pool.query('SELECT NOW()');
        console.log('Database connected:', res.rows[0]);
        return true;
    } catch (err) {
        console.error('Database connection error:', err);
        return false;
    }
};

// Sync database - create tables if not exist
export const sync_db = async () => {
    try {
        // Create doubts table for async clarification system
        await query(`
            CREATE TABLE IF NOT EXISTS doubts (
                id SERIAL PRIMARY KEY,
                entity_type VARCHAR(20) NOT NULL CHECK (entity_type IN ('feature', 'task')),
                entity_id INTEGER NOT NULL,
                doubt_type VARCHAR(20) NOT NULL CHECK (doubt_type IN ('requirement', 'technical')),
                title VARCHAR(255) NOT NULL,
                description TEXT NOT NULL,
                raised_by INTEGER REFERENCES users(id),
                assigned_to INTEGER REFERENCES users(id),
                status VARCHAR(20) DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'clarified', 'closed')),
                resolution TEXT,
                resolved_by INTEGER REFERENCES users(id),
                resolved_at TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Create github_links table
        await query(`
            CREATE TABLE IF NOT EXISTS github_links (
                id SERIAL PRIMARY KEY,
                user_id INTEGER REFERENCES users(id),
                project_name VARCHAR(255) NOT NULL,
                github_link TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        // Create task_assignments table for date-wise planning
        await query(`
            CREATE TABLE IF NOT EXISTS task_assignments (
                id SERIAL PRIMARY KEY,
                task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
                user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                assigned_date DATE NOT NULL,
                hours INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(task_id, user_id, assigned_date)
            )
        `);
        console.log('Database sync completed - doubts, github_links, and task_assignments tables ready');

    } catch (err) {
        console.error('Database sync error:', err);
    }
};
