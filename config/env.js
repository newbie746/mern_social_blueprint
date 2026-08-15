import dotenv from 'dotenv';

dotenv.config();

const REQUIRED_ENV_VARS = ['MONGO_URI', 'JWT_SECRET'];

// Fail fast and loud at boot if required config is missing, instead of
// letting the app start and crash later on the first request that needs it.
export const validateEnv = () => {
    const missing = REQUIRED_ENV_VARS.filter((key) => !process.env[key]);

    if (missing.length > 0) {
        console.error(`Missing required environment variable(s): ${missing.join(', ')}`);
        console.error('Copy .env.example to .env and fill in the values before starting the server.');
        process.exit(1);
    }
};

export const env = {
    port: process.env.PORT || 5000,
    mongoUri: process.env.MONGO_URI,
    jwtSecret: process.env.JWT_SECRET,
    nodeEnv: process.env.NODE_ENV || 'development',
    clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173'
};
