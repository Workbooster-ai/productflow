import { query } from './db';

// Copying the logic from productivityController to be exact
const getDateRange = (period: string): { startDate: Date; endDate: Date } => {
    const now = new Date();
    let startDate: Date;
    let endDate: Date = new Date(now);

    switch (period) {
        case 'today':
            startDate = new Date(now);
            startDate.setHours(0, 0, 0, 0);
            endDate.setHours(23, 59, 59, 999);
            break;
        case 'all_time':
            startDate = new Date(1970, 0, 1);
            break;
        default:
            startDate = new Date(now);
            startDate.setHours(0, 0, 0, 0);
            endDate.setHours(23, 59, 59, 999);
    }
    return { startDate, endDate };
};

async function debugProductivity() {
    try {
        const userId = 1; // Senthil Pitchai
        const now = new Date();
        console.log('Server Now:', now.toISOString(), 'Local:', now.toString());

        const periods = ['today', 'all_time'];
        for (const period of periods) {
            const { startDate, endDate } = getDateRange(period);
            console.log(`\nPeriod: ${period}`);
            console.log('Range:', { start: startDate.toISOString(), end: endDate.toISOString() });

            const result = await query(
                `SELECT 
                    COUNT(t.id) as task_count,
                    COALESCE(SUM(t.story_points), 0) as total_story_points,
                    t.task_type
                FROM tasks t
                WHERE t.assigned_to = $1 
                AND t.completed_at IS NOT NULL
                AND t.completed_at >= $2 
                AND t.completed_at <= $3
                GROUP BY t.task_type`,
                [userId, startDate, endDate]
            );
            console.log('Result Rows:', result.rows);
        }

        // Check raw data for this user
        const raw = await query(
            "SELECT id, title, story_points, completed_at FROM tasks WHERE assigned_to = $1 AND completed_at IS NOT NULL",
            [userId]
        );
        console.log('\nRaw Tasks for User 1:', raw.rows);

    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

debugProductivity();
