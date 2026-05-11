import { query, checkConnection } from './db';
import fs from 'fs';
import path from 'path';

const migrate = async () => {
    try {
        const isConnected = await checkConnection();
        if (!isConnected) {
            console.error('Database not connected. Aborting migration.');
            process.exit(1);
        }

        const schemaPath = path.join(__dirname, 'schema.sql');
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');

        console.log('Running migration...');
        await query(schemaSql);
        console.log('Migration completed successfully.');
        process.exit(0);

    } catch (err) {
        console.error('Migration failed:', err);
        process.exit(1);
    }
};

migrate();
