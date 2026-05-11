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
                uat_frontend_port VARCHAR(50),
                uat_backend_port VARCHAR(50),
                prod_frontend_port VARCHAR(50),
                prod_backend_port VARCHAR(50),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Add columns if they don't exist (for existing tables)
        await query(`
            DO $$ 
            BEGIN 
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='github_links' AND column_name='uat_frontend_port') THEN
                    ALTER TABLE github_links ADD COLUMN uat_frontend_port VARCHAR(50);
                END IF;
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='github_links' AND column_name='uat_backend_port') THEN
                    ALTER TABLE github_links ADD COLUMN uat_backend_port VARCHAR(50);
                END IF;
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='github_links' AND column_name='prod_frontend_port') THEN
                    ALTER TABLE github_links ADD COLUMN prod_frontend_port VARCHAR(50);
                END IF;
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='github_links' AND column_name='prod_backend_port') THEN
                    ALTER TABLE github_links ADD COLUMN prod_backend_port VARCHAR(50);
                END IF;
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='github_links' AND column_name='uat_start_cmd') THEN
                    ALTER TABLE github_links ADD COLUMN uat_start_cmd TEXT;
                END IF;
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='github_links' AND column_name='uat_stop_cmd') THEN
                    ALTER TABLE github_links ADD COLUMN uat_stop_cmd TEXT;
                END IF;
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='github_links' AND column_name='prod_start_cmd') THEN
                    ALTER TABLE github_links ADD COLUMN prod_start_cmd TEXT;
                END IF;
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='github_links' AND column_name='prod_stop_cmd') THEN
                    ALTER TABLE github_links ADD COLUMN prod_stop_cmd TEXT;
                END IF;
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='github_links' AND column_name='uat_ip') THEN
                    ALTER TABLE github_links ADD COLUMN uat_ip VARCHAR(50) DEFAULT '103.14.121.15';
                END IF;
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='github_links' AND column_name='prod_ip') THEN
                    ALTER TABLE github_links ADD COLUMN prod_ip VARCHAR(50) DEFAULT '103.14.123.44';
                END IF;
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='github_links' AND column_name='uat_label') THEN
                    ALTER TABLE github_links ADD COLUMN uat_label VARCHAR(50) DEFAULT 'UAT';
                END IF;
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='github_links' AND column_name='prod_label') THEN
                    ALTER TABLE github_links ADD COLUMN prod_label VARCHAR(50) DEFAULT 'PROD';
                END IF;
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='github_links' AND column_name='documents') THEN
                    ALTER TABLE github_links ADD COLUMN documents JSONB DEFAULT '[]';
                END IF;
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='github_links' AND column_name='notes') THEN
                    ALTER TABLE github_links ADD COLUMN notes TEXT;
                END IF;
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='github_links' AND column_name='port_configs') THEN
                    ALTER TABLE github_links ADD COLUMN port_configs JSONB DEFAULT '[]'::jsonb;
                END IF;
            END $$;
        `);
        // Add image_url column to tasks table if it doesn't exist
        await query(`
            DO $$ 
            BEGIN 
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='tasks' AND column_name='image_url') THEN
                    ALTER TABLE tasks ADD COLUMN image_url TEXT;
                END IF;
            END $$;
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

        // Create task_images table for multiple attachments
        await query(`
            CREATE TABLE IF NOT EXISTS task_images (
                id SERIAL PRIMARY KEY,
                task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
                url TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log('Database sync completed - doubts, github_links, task_assignments, and task_images tables ready');

    } catch (err) {
        console.error('Database sync error:', err);
    }
};
