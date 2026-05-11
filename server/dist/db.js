"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sync_db = exports.checkConnection = exports.query = void 0;
const pg_1 = require("pg");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
// Override DATE type parser (OID 1082) to return raw string instead of JS Date
// This prevents timezone offset issues when serializing to JSON
pg_1.types.setTypeParser(1082, (val) => val);
const pool = new pg_1.Pool({
    connectionString: process.env.DATABASE_URL,
});
const query = (text, params) => {
    return pool.query(text, params);
};
exports.query = query;
const checkConnection = async () => {
    try {
        const res = await pool.query('SELECT NOW()');
        console.log('Database connected:', res.rows[0]);
        return true;
    }
    catch (err) {
        console.error('Database connection error:', err);
        return false;
    }
};
exports.checkConnection = checkConnection;
// Sync database - create tables if not exist
const sync_db = async () => {
    try {
        // Create doubts table for async clarification system
        await (0, exports.query)(`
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
        await (0, exports.query)(`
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
        await (0, exports.query)(`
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
            END $$;
        `);
        // Create task_assignments table for date-wise planning
        await (0, exports.query)(`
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
    }
    catch (err) {
        console.error('Database sync error:', err);
    }
};
exports.sync_db = sync_db;
