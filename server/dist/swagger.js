"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.swaggerSpec = void 0;
const swagger_jsdoc_1 = __importDefault(require("swagger-jsdoc"));
const options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'ProductFlow API',
            version: '1.0.0',
            description: 'API documentation for ProductFlow application',
        },
        servers: [
            {
                url: 'http://localhost:5001',
                description: 'Development server',
            },
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT',
                },
            },
        },
        paths: {
            '/api/auth/login': {
                post: {
                    tags: ['Auth'],
                    summary: 'Login user',
                    requestBody: {
                        required: true,
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        email: { type: 'string', example: 'user@example.com' },
                                        password: { type: 'string', example: 'password123' },
                                    },
                                    required: ['email', 'password'],
                                },
                            },
                        },
                    },
                    responses: {
                        200: { description: 'Login successful, returns JWT token' },
                        401: { description: 'Invalid credentials' },
                    },
                },
            },
            '/api/auth/register': {
                post: {
                    tags: ['Auth'],
                    summary: 'Register new user',
                    requestBody: {
                        required: true,
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        email: { type: 'string', example: 'user@example.com' },
                                        password: { type: 'string', example: 'password123' },
                                        name: { type: 'string', example: 'John Doe' },
                                    },
                                    required: ['email', 'password', 'name'],
                                },
                            },
                        },
                    },
                    responses: {
                        201: { description: 'User registered successfully' },
                        400: { description: 'Invalid input' },
                    },
                },
            },
            '/api/products': {
                get: {
                    tags: ['Products'],
                    summary: 'Get all products',
                    security: [{ bearerAuth: [] }],
                    responses: {
                        200: { description: 'List of products' },
                        403: { description: 'Forbidden - authentication required' },
                    },
                },
                post: {
                    tags: ['Products'],
                    summary: 'Create a product',
                    security: [{ bearerAuth: [] }],
                    requestBody: {
                        required: true,
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        name: { type: 'string', example: 'My Product' },
                                        description: { type: 'string', example: 'Product description' },
                                    },
                                    required: ['name'],
                                },
                            },
                        },
                    },
                    responses: {
                        201: { description: 'Product created' },
                        403: { description: 'Forbidden' },
                    },
                },
            },
            '/api/products/{id}': {
                get: {
                    tags: ['Products'],
                    summary: 'Get product by ID',
                    security: [{ bearerAuth: [] }],
                    parameters: [
                        { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
                    ],
                    responses: {
                        200: { description: 'Product details' },
                        404: { description: 'Product not found' },
                    },
                },
            },
            '/api/tasks/my-tasks': {
                get: {
                    tags: ['Tasks'],
                    summary: 'Get tasks assigned to current user',
                    security: [{ bearerAuth: [] }],
                    responses: {
                        200: { description: 'List of user tasks' },
                        403: { description: 'Forbidden' },
                    },
                },
            },
            '/api/tasks': {
                post: {
                    tags: ['Tasks'],
                    summary: 'Create a task',
                    security: [{ bearerAuth: [] }],
                    requestBody: {
                        required: true,
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        title: { type: 'string' },
                                        description: { type: 'string' },
                                        feature_id: { type: 'integer' },
                                        assignee_id: { type: 'integer' },
                                        status: { type: 'string', enum: ['todo', 'in_progress', 'done'] },
                                    },
                                },
                            },
                        },
                    },
                    responses: {
                        201: { description: 'Task created' },
                    },
                },
            },
            '/api/modules': {
                post: {
                    tags: ['Modules'],
                    summary: 'Create a module',
                    security: [{ bearerAuth: [] }],
                    requestBody: {
                        required: true,
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        name: { type: 'string' },
                                        product_id: { type: 'integer' },
                                    },
                                },
                            },
                        },
                    },
                    responses: {
                        201: { description: 'Module created' },
                    },
                },
            },
            '/api/products/{productId}/modules': {
                get: {
                    tags: ['Modules'],
                    summary: 'Get modules by product',
                    security: [{ bearerAuth: [] }],
                    parameters: [
                        { name: 'productId', in: 'path', required: true, schema: { type: 'integer' } },
                    ],
                    responses: {
                        200: { description: 'List of modules' },
                    },
                },
            },
            '/api/features': {
                post: {
                    tags: ['Features'],
                    summary: 'Create a feature',
                    security: [{ bearerAuth: [] }],
                    requestBody: {
                        required: true,
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        name: { type: 'string' },
                                        product_id: { type: 'integer' },
                                        module_id: { type: 'integer' },
                                    },
                                },
                            },
                        },
                    },
                    responses: {
                        201: { description: 'Feature created' },
                    },
                },
            },
            '/api/users': {
                get: {
                    tags: ['Users'],
                    summary: 'Get all users',
                    security: [{ bearerAuth: [] }],
                    responses: {
                        200: { description: 'List of users' },
                    },
                },
            },
        },
    },
    apis: [],
};
exports.swaggerSpec = (0, swagger_jsdoc_1.default)(options);
