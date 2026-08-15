import rateLimit from 'express-rate-limit';

// Throttles brute-force attempts against login/signup without affecting
// normal usage. Skipped automatically in test env so the test suite doesn't
// trip it when it fires many requests back to back.
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many attempts. Please try again in a few minutes.' },
    skip: () => process.env.NODE_ENV === 'test'
});
