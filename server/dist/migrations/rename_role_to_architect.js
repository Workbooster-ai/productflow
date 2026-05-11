"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const db_1 = require("../db");
async function migrate() {
    console.log('Starting migration: Rename Founder to Architect...');
    try {
        // 1. Update users table role constraint
        console.log('Updating users table role constraint...');
        await (0, db_1.query)(`ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check`);
        await (0, db_1.query)(`UPDATE users SET role = 'architect' WHERE role = 'founder'`);
        await (0, db_1.query)(`ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('architect', 'lead', 'developer', 'client', 'tester'))`);
        // 2. Update requirements table source constraint
        console.log('Updating requirements table source constraint...');
        await (0, db_1.query)(`ALTER TABLE requirements DROP CONSTRAINT IF EXISTS requirements_source_check`);
        await (0, db_1.query)(`UPDATE requirements SET source = 'architect' WHERE source = 'founder'`);
        await (0, db_1.query)(`ALTER TABLE requirements ADD CONSTRAINT requirements_source_check CHECK (source IN ('architect', 'client'))`);
        // 3. Update features table status constraint
        console.log('Updating features table status constraint...');
        await (0, db_1.query)(`ALTER TABLE features DROP CONSTRAINT IF EXISTS features_status_check`);
        await (0, db_1.query)(`UPDATE features SET status = 'architect_review' WHERE status = 'founder_review'`);
        // Note: The previous migration might have already standardized this. 
        // We'll add architect_review to the allowed statuses.
        await (0, db_1.query)(`ALTER TABLE features ADD CONSTRAINT features_status_check CHECK (status IN ('todo', 'in_dev', 'testing', 'demo', 'completed', 'architect_review'))`);
        // 4. Update tasks table status constraint
        console.log('Updating tasks table status constraint...');
        await (0, db_1.query)(`ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_status_check`);
        await (0, db_1.query)(`UPDATE tasks SET status = 'architect_review' WHERE status = 'founder_review'`);
        await (0, db_1.query)(`ALTER TABLE tasks ADD CONSTRAINT tasks_status_check CHECK (status IN ('todo', 'in_dev', 'testing', 'demo', 'completed', 'architect_review'))`);
        console.log('Migration completed successfully.');
    }
    catch (err) {
        console.error('Migration failed:', err);
    }
    finally {
        process.exit();
    }
}
migrate();
