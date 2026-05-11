import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import path from 'path';
import swaggerUi from 'swagger-ui-express';
import { checkConnection, sync_db } from './db';
import { swaggerSpec } from './swagger';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(helmet({
    contentSecurityPolicy: false, // Disable CSP for Swagger UI
}));
app.use(morgan('dev'));
app.use(express.json());

// API Routes
import authRoutes from './routes/authRoutes';
import productRoutes from './routes/productRoutes';
import taskRoutes from './routes/taskRoutes';
import requirementRoutes from './routes/requirementRoutes';
import architectureRoutes from './routes/architectureRoutes';
import userRoutes from './routes/userRoutes';
import moduleRoutes from './routes/moduleRoutes';
import clientRoutes from './routes/clientRoutes';
import productivityRoutes from './routes/productivityRoutes';
import doubtRoutes from './routes/doubtRoutes';
import githubLinkRoutes from './routes/githubLinkRoutes';
import assignmentRoutes from './routes/assignmentRoutes';
import reportRoutes from './routes/reportRoutes';

app.use('/api/auth', authRoutes);
app.use('/api', productRoutes);
app.use('/api', moduleRoutes);
app.use('/api', taskRoutes);
app.use('/api', requirementRoutes);
app.use('/api', architectureRoutes);
app.use('/api', userRoutes);
app.use('/api', clientRoutes);
app.use('/api', productivityRoutes);
app.use('/api', doubtRoutes);
app.use('/api', githubLinkRoutes);
app.use('/api', assignmentRoutes);
app.use('/api', reportRoutes);


// Swagger UI
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Serve static files from the React app
const clientBuildPath = path.join(__dirname, '../../client/dist');
app.use(express.static(clientBuildPath));

// Catch-all route for SPA
app.use((req, res) => {
    // If request starts with /api, it's a 404 for the API
    if (req.path.startsWith('/api')) {
        return res.status(404).json({ message: 'API endpoint not found' });
    }
    res.sendFile(path.join(clientBuildPath, 'index.html'));
});

const startServer = async () => {
    const isDbConnected = await checkConnection();
    if (isDbConnected) {
        // Sync database tables
        await sync_db();

        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
            console.log(`Serving frontend from: ${clientBuildPath}`);
        });
    } else {
        console.error('Failed to connect to database. Server not started.');
        process.exit(1);
    }
};

startServer();
