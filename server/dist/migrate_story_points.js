"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const db_1 = require("./db");
const migrate = async () => {
    try {
        console.log('Starting story points migration...');
        const connected = await (0, db_1.checkConnection)();
        if (!connected) {
            console.error('Database connection failed');
            process.exit(1);
        }
        // Add story_points column to tasks table
        await (0, db_1.query)(`
            DO $$
            BEGIN
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='tasks' AND column_name='story_points') THEN
                    ALTER TABLE tasks ADD COLUMN story_points INTEGER DEFAULT 1;
                END IF;
            END $$;
        `);
        console.log('Added story_points column to tasks table');
        console.log('Migration completed successfully');
        process.exit(0);
    }
    catch (err) {
        console.error('Migration failed:', err);
        process.exit(1);
    }
};
migrate();
