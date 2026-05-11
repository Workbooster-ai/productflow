"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
const swagger_ui_express_1 = __importDefault(require("swagger-ui-express"));
const db_1 = require("./db");
const swagger_1 = require("./swagger");
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5001;
app.use((0, cors_1.default)());
app.use((0, helmet_1.default)({
    contentSecurityPolicy: false, // Disable CSP for Swagger UI
}));
app.use((0, morgan_1.default)('dev'));
app.use(express_1.default.json());
// API Routes
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const productRoutes_1 = __importDefault(require("./routes/productRoutes"));
const taskRoutes_1 = __importDefault(require("./routes/taskRoutes"));
const requirementRoutes_1 = __importDefault(require("./routes/requirementRoutes"));
const architectureRoutes_1 = __importDefault(require("./routes/architectureRoutes"));
const userRoutes_1 = __importDefault(require("./routes/userRoutes"));
const moduleRoutes_1 = __importDefault(require("./routes/moduleRoutes"));
const clientRoutes_1 = __importDefault(require("./routes/clientRoutes"));
const productivityRoutes_1 = __importDefault(require("./routes/productivityRoutes"));
const doubtRoutes_1 = __importDefault(require("./routes/doubtRoutes"));
const githubLinkRoutes_1 = __importDefault(require("./routes/githubLinkRoutes"));
const assignmentRoutes_1 = __importDefault(require("./routes/assignmentRoutes"));
const reportRoutes_1 = __importDefault(require("./routes/reportRoutes"));
app.use('/api/auth', authRoutes_1.default);
app.use('/api', productRoutes_1.default);
app.use('/api', moduleRoutes_1.default);
app.use('/api', taskRoutes_1.default);
app.use('/api', requirementRoutes_1.default);
app.use('/api', architectureRoutes_1.default);
app.use('/api', userRoutes_1.default);
app.use('/api', clientRoutes_1.default);
app.use('/api', productivityRoutes_1.default);
app.use('/api', doubtRoutes_1.default);
app.use('/api', githubLinkRoutes_1.default);
app.use('/api', assignmentRoutes_1.default);
app.use('/api', reportRoutes_1.default);
// Swagger UI
app.use('/api-docs', swagger_ui_express_1.default.serve, swagger_ui_express_1.default.setup(swagger_1.swaggerSpec));
// Serve static files from the React app
const clientBuildPath = path_1.default.join(__dirname, '../../client/dist');
app.use(express_1.default.static(clientBuildPath));
// Catch-all route for SPA
app.use((req, res) => {
    // If request starts with /api, it's a 404 for the API
    if (req.path.startsWith('/api')) {
        return res.status(404).json({ message: 'API endpoint not found' });
    }
    res.sendFile(path_1.default.join(clientBuildPath, 'index.html'));
});
const startServer = async () => {
    try {
        const isDbConnected = await (0, db_1.checkConnection)();
        if (isDbConnected) {
            // Sync database tables
            await (0, db_1.sync_db)();
            const server = app.listen(PORT, () => {
                console.log(`Server is running on port ${PORT}`);
                console.log(`Serving frontend from: ${clientBuildPath}`);
            });
            server.on('error', (error) => {
                console.error('Server error:', error);
                if (error.code === 'EADDRINUSE') {
                    console.error(`Port ${PORT} is already in use.`);
                    process.exit(1);
                }
            });
            // Keep process alive
            process.on('unhandledRejection', (reason, promise) => {
                console.error('Unhandled Rejection at:', promise, 'reason:', reason);
            });
            process.on('uncaughtException', (error) => {
                console.error('Uncaught Exception:', error);
            });
            process.on('exit', (code) => {
                console.log(`Process is exiting with code: ${code}`);
            });
            // Force event loop to stay active
            setInterval(() => { }, 1000 * 60 * 60);
        }
        else {
            console.error('Failed to connect to database. Server not started.');
            process.exit(1);
        }
    }
    catch (err) {
        console.error('Unexpected startup error:', err);
        process.exit(1);
    }
};
startServer();
