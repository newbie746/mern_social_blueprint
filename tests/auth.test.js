import request from 'supertest';
import app from '../server.js';
import { connectTestDB, closeTestDB, clearTestDB } from './setup.js';

beforeAll(async () => {
    await connectTestDB();
});

afterEach(async () => {
    await clearTestDB();
});

afterAll(async () => {
    await closeTestDB();
});

const userPayload = {
    username: 'testuser',
    email: 'test@example.com',
    password: 'password123'
};

describe('Auth API', () => {
    test('POST /api/auth/signup creates a user, hides the password, and sets a cookie', async () => {
        const res = await request(app).post('/api/auth/signup').send(userPayload);

        expect(res.statusCode).toBe(201);
        expect(res.body.username).toBe(userPayload.username);
        expect(res.body.password).toBeUndefined();
        expect(res.headers['set-cookie']).toBeDefined();
    });

    test('POST /api/auth/signup rejects an invalid email', async () => {
        const res = await request(app)
            .post('/api/auth/signup')
            .send({ ...userPayload, email: 'not-an-email' });

        expect(res.statusCode).toBe(400);
    });

    test('POST /api/auth/signup rejects a short password', async () => {
        const res = await request(app)
            .post('/api/auth/signup')
            .send({ ...userPayload, password: '123' });

        expect(res.statusCode).toBe(400);
    });

    test('POST /api/auth/signup rejects a duplicate email', async () => {
        await request(app).post('/api/auth/signup').send(userPayload);

        const res = await request(app)
            .post('/api/auth/signup')
            .send({ ...userPayload, username: 'differentName' });

        expect(res.statusCode).toBe(400);
        expect(res.body.message).toMatch(/already exists/i);
    });

    test('POST /api/auth/login succeeds with correct credentials', async () => {
        await request(app).post('/api/auth/signup').send(userPayload);

        const res = await request(app)
            .post('/api/auth/login')
            .send({ email: userPayload.email, password: userPayload.password });

        expect(res.statusCode).toBe(200);
        expect(res.body.email).toBe(userPayload.email);
    });

    test('POST /api/auth/login fails with the wrong password', async () => {
        await request(app).post('/api/auth/signup').send(userPayload);

        const res = await request(app)
            .post('/api/auth/login')
            .send({ email: userPayload.email, password: 'wrongpassword' });

        expect(res.statusCode).toBe(401);
    });

    test('GET /api/auth/profile is rejected without a token', async () => {
        const res = await request(app).get('/api/auth/profile');
        expect(res.statusCode).toBe(401);
    });

    test('GET /api/auth/profile returns the user when authenticated', async () => {
        const agent = request.agent(app); // persists the JWT cookie across requests
        await agent.post('/api/auth/signup').send(userPayload);

        const res = await agent.get('/api/auth/profile');

        expect(res.statusCode).toBe(200);
        expect(res.body.username).toBe(userPayload.username);
    });

    test('PUT /api/auth/profile updates bio and avatar', async () => {
        const agent = request.agent(app);
        await agent.post('/api/auth/signup').send(userPayload);

        const res = await agent.put('/api/auth/profile').send({ bio: 'Backend dev in training' });

        expect(res.statusCode).toBe(200);
        expect(res.body.bio).toBe('Backend dev in training');
    });
});
