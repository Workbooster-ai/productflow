"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const db_1 = require("./db");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const runMigration = async () => {
    try {
        const isConnected = await (0, db_1.checkConnection)();
        if (!isConnected) {
            console.error('Database not connected. Aborting migration.');
            process.exit(1);
        }
        const migrationPath = path_1.default.join(__dirname, 'migrations', 'add_completed_at_to_tasks.sql');
        const migrationSql = fs_1.default.readFileSync(migrationPath, 'utf8');
        console.log('Running add_completed_at migration...');
        await (0, db_1.query)(migrationSql);
        console.log('Migration completed successfully.');
        process.exit(0);
    }
    catch (err) {
        console.error('Migration failed:', err);
        process.exit(1);
    }
};
runMigration();
