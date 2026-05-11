"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const db_1 = require("./db");
const migrate = async () => {
    try {
        console.log('Starting migration...');
        const connected = await (0, db_1.checkConnection)();
        if (!connected) {
            console.error('Database connection failed');
            process.exit(1);
        }
        // Create modules table
        await (0, db_1.query)(`
            CREATE TABLE IF NOT EXISTS modules (
                id SERIAL PRIMARY KEY,
                product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
                name VARCHAR(255) NOT NULL,
                description TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);
        console.log('Created modules table');
        // Add module_id to features table if it doesn't exist
        // We use a DO block to check for column existence safely
        await (0, db_1.query)(`
            DO $$
            BEGIN
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='features' AND column_name='module_id') THEN
                    ALTER TABLE features ADD COLUMN module_id INTEGER REFERENCES modules(id) ON DELETE SET NULL;
                END IF;
            END $$;
        `);
        console.log('Updated features table with module_id');
        console.log('Migration completed successfully');
        process.exit(0);
    }
    catch (err) {
        console.error('Migration failed:', err);
        process.exit(1);
    }
};
migrate();
