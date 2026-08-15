import express from 'express';
import path from 'path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import connectDB from './config/db.js';
import { env, validateEnv } from './config/env.js';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import postRoutes from './routes/post.routes.js';
import { errorHandler, notFound } from './middleware/error.middleware.js';

validateEnv();

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(
    cors({
        origin: env.clientOrigin,
        credentials: true
    })
);

// Routes
app.get('/', (req, res) => {
    res.json({ message: 'API is running...' });
});
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);

// Error Handling Middleware (must be registered last)
app.use(notFound);
app.use(errorHandler);

// Skip auto-connecting/listening when the file is imported by the test
// suite - tests spin up their own in-memory DB and use supertest against
// the exported `app` directly instead of a live network port.
if (process.env.NODE_ENV !== 'test') {
    connectDB().then(() => {
        app.listen(env.port, () => console.log(`Server running on port ${env.port}`));
    });
}

export default app;
