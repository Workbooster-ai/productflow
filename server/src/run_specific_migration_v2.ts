import { query, checkConnection } from './db';
import fs from 'fs';
import path from 'path';

const runMigration = async () => {
    try {
        const isConnected = await checkConnection();
        if (!isConnected) {
            console.error('Database not connected. Aborting migration.');
            process.exit(1);
        }

        const migrationPath = path.join(__dirname, 'schema.sql');
        const migrationSql = fs.readFileSync(migrationPath, 'utf8');

        console.log('Running schema update: schema.sql');
        await query(migrationSql);
        console.log('Schema update completed successfully.');
        process.exit(0);

    } catch (err) {
        console.error('Migration failed:', err);
        process.exit(1);
    }
};

runMigration();
