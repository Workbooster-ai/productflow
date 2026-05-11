import { query, checkConnection } from './db';
import bcrypt from 'bcrypt'; // Need to install bcrypt

const seed = async () => {
    try {
        const isConnected = await checkConnection();
        if (!isConnected) {
            console.error('Database not connected. Aborting seed.');
            process.exit(1);
        }

        console.log('Seeding database...');

        // Hash password
        const saltRounds = 10;
        const password = 'password123';
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // Insert Founder
        const founderEmail = 'founder@productflow.com';
        const founderQuery = `
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (email) DO UPDATE SET password = EXCLUDED.password
            RETURNING id;
        `;
        const res = await query(founderQuery, ['Founder User', founderEmail, 'founder', hashedPassword]);

        if (res.rowCount && res.rowCount > 0) {
            console.log(`Founder created with ID: ${res.rows[0].id}`);
        } else {
            console.log('Founder already exists.');
        }

        console.log('Seeding completed successfully.');
        process.exit(0);

    } catch (err) {
        console.error('Seeding failed:', err);
        process.exit(1);
    }
};

seed();
