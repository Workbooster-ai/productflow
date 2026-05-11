"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const db_1 = require("./db");
const bcrypt_1 = __importDefault(require("bcrypt")); // Need to install bcrypt
const seed = async () => {
    try {
        const isConnected = await (0, db_1.checkConnection)();
        if (!isConnected) {
            console.error('Database not connected. Aborting seed.');
            process.exit(1);
        }
        console.log('Seeding database...');
        // Hash password
        const saltRounds = 10;
        const password = 'password123';
        const hashedPassword = await bcrypt_1.default.hash(password, saltRounds);
        // Insert Founder
        const founderEmail = 'founder@productflow.com';
        const founderQuery = `
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (email) DO UPDATE SET password = EXCLUDED.password
            RETURNING id;
        `;
        const res = await (0, db_1.query)(founderQuery, ['Founder User', founderEmail, 'founder', hashedPassword]);
        if (res.rowCount && res.rowCount > 0) {
            console.log(`Founder created with ID: ${res.rows[0].id}`);
        }
        else {
            console.log('Founder already exists.');
        }
        console.log('Seeding completed successfully.');
        process.exit(0);
    }
    catch (err) {
        console.error('Seeding failed:', err);
        process.exit(1);
    }
};
seed();
