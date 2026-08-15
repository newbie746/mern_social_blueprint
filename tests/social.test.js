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

// Signs a new user up and returns a supertest agent that keeps their
// session cookie, plus their basic details.
const createUser = async (username, email) => {
    const agent = request.agent(app);
    const res = await agent
        .post('/api/auth/signup')
        .send({ username, email, password: 'password123' });

    return { agent, id: res.body._id, username };
};

describe('Posts API', () => {
    test('a logged-in user can create a post', async () => {
        const { agent } = await createUser('poster', 'poster@example.com');

        const res = await agent.post('/api/posts').send({ text: 'Hello world' });

        expect(res.statusCode).toBe(201);
        expect(res.body.text).toBe('Hello world');
        expect(res.body.user.username).toBe('poster');
    });

    test('creating a post without text is rejected', async () => {
        const { agent } = await createUser('poster2', 'poster2@example.com');

        const res = await agent.post('/api/posts').send({ text: '' });

        expect(res.statusCode).toBe(400);
    });

    test('creating a post without auth is rejected', async () => {
        const res = await request(app).post('/api/posts').send({ text: 'no auth' });
        expect(res.statusCode).toBe(401);
    });

    test('like toggles on and off a post', async () => {
        const { agent } = await createUser('liker', 'liker@example.com');
        const postRes = await agent.post('/api/posts').send({ text: 'likeable post' });
        const postId = postRes.body._id;

        const likeRes = await agent.put(`/api/posts/${postId}/like`);
        expect(likeRes.body).toEqual({ liked: true, likesCount: 1 });

        const unlikeRes = await agent.put(`/api/posts/${postId}/like`);
        expect(unlikeRes.body).toEqual({ liked: false, likesCount: 0 });
    });

    test('a comment can be added and is returned populated with the author', async () => {
        const { agent } = await createUser('commenter', 'commenter@example.com');
        const postRes = await agent.post('/api/posts').send({ text: 'comment on me' });
        const postId = postRes.body._id;

        const res = await agent.post(`/api/posts/${postId}/comments`).send({ text: 'nice post!' });

        expect(res.statusCode).toBe(201);
        expect(res.body.text).toBe('nice post!');
        expect(res.body.user.username).toBe('commenter');
    });

    test('only the post owner can delete their post', async () => {
        const owner = await createUser('owner', 'owner@example.com');
        const intruder = await createUser('intruder', 'intruder@example.com');

        const postRes = await owner.agent.post('/api/posts').send({ text: 'owned by owner' });
        const postId = postRes.body._id;

        const forbiddenRes = await intruder.agent.delete(`/api/posts/${postId}`);
        expect(forbiddenRes.statusCode).toBe(403);

        const okRes = await owner.agent.delete(`/api/posts/${postId}`);
        expect(okRes.statusCode).toBe(200);
    });
});

describe('Follow API', () => {
    test('a user cannot follow themselves', async () => {
        const alice = await createUser('alice', 'alice@example.com');

        const res = await alice.agent.put(`/api/users/follow/${alice.id}`);
        expect(res.statusCode).toBe(400);
    });

    test('following, then unfollowing, updates both users follower lists', async () => {
        const alice = await createUser('alice', 'alice@example.com');
        const bob = await createUser('bob', 'bob@example.com');

        const followRes = await alice.agent.put(`/api/users/follow/${bob.id}`);
        expect(followRes.statusCode).toBe(200);

        const followersRes = await alice.agent.get(`/api/users/${bob.id}/followers`);
        expect(followersRes.body.map((u) => u.username)).toContain('alice');

        const unfollowRes = await alice.agent.put(`/api/users/unfollow/${bob.id}`);
        expect(unfollowRes.statusCode).toBe(200);

        const followersAfter = await alice.agent.get(`/api/users/${bob.id}/followers`);
        expect(followersAfter.body.map((u) => u.username)).not.toContain('alice');
    });

    test('the feed only includes posts from the user and people they follow', async () => {
        const alice = await createUser('alice', 'alice@example.com');
        const bob = await createUser('bob', 'bob@example.com');
        const carol = await createUser('carol', 'carol@example.com');

        await bob.agent.post('/api/posts').send({ text: 'post from bob' });
        await carol.agent.post('/api/posts').send({ text: 'post from carol' });

        await alice.agent.put(`/api/users/follow/${bob.id}`); // alice follows bob only

        const feedRes = await alice.agent.get('/api/posts/feed');
        const texts = feedRes.body.posts.map((p) => p.text);

        expect(texts).toContain('post from bob');
        expect(texts).not.toContain('post from carol');
    });
});
