// tests/api.test.js
// The API without MongoDB: every route falls back to the in-memory demo store.
// (tests/server.test.js runs the same routes against a real MongoDB.)
const request = require('supertest');
const app = require('../src/server');
const memory = require('../src/config/db-memory');

const login = (email, password) => request(app).post('/api/auth/login').send({ email, password });

describe('In-memory demo mode', () => {
    beforeEach(() => memory.reset());

    test('health reports the in-memory store', async () => {
        const res = await request(app).get('/api/health');
        expect(res.status).toBe(200);
        expect(res.body.database).toBe('in-memory');
    });

    test('the demo user can log in', async () => {
        const res = await login('demo@example.com', memory.DEMO_PASSWORD);
        expect(res.status).toBe(200);
        expect(res.body.data.token).toBeDefined();
    });

    test('a wrong password is rejected', async () => {
        const res = await login('demo@example.com', 'not-the-password');
        expect(res.status).toBe(401);
        expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    test('register, then read yourself with the token', async () => {
        const reg = await request(app)
            .post('/api/auth/register')
            .send({ name: 'New Person', email: 'New@Example.com', password: 'password123' });
        expect(reg.status).toBe(201);

        const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${reg.body.data.token}`);
        expect(me.status).toBe(200);
        expect(me.body.data.email).toBe('new@example.com');
        expect(me.body.data.password).toBeUndefined();
    });

    test('a duplicate email is a 409 CONFLICT', async () => {
        const res = await request(app)
            .post('/api/auth/register')
            .send({ name: 'Copy', email: 'demo@example.com', password: 'password123' });
        expect(res.status).toBe(409);
        expect(res.body.error.code).toBe('CONFLICT');
    });

    test('users are listed without passwords and paginated', async () => {
        const res = await request(app).get('/api/users?page=1&limit=1');
        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(1);
        expect(res.body.pagination.total).toBe(2);
        expect(res.body.data[0].password).toBeUndefined();
    });

    test('an invalid id is a 400 and an unknown id is a 404', async () => {
        expect((await request(app).get('/api/users/not-an-id')).status).toBe(400);
        expect((await request(app).get('/api/users/00000000-0000-4000-8000-000000000000')).status).toBe(404);
    });

    test('create, update and delete a post with its author shown', async () => {
        const users = await request(app).get('/api/users');
        const authorId = users.body.data[0]._id;

        const created = await request(app).post('/api/posts').send({ title: 'Hello', content: 'First post', authorId });
        expect(created.status).toBe(201);
        const id = created.body.data._id;

        const updated = await request(app).put(`/api/posts/${id}`).send({ title: 'Hello again' });
        expect(updated.status).toBe(200);
        expect(updated.body.data.title).toBe('Hello again');
        expect(updated.body.data.authorId.name).toBe(users.body.data[0].name);

        expect((await request(app).delete(`/api/posts/${id}`)).status).toBe(200);
        expect((await request(app).get(`/api/posts/${id}`)).status).toBe(404);
    });

    test('deleting a user deletes their posts', async () => {
        const users = await request(app).get('/api/users');
        const author = users.body.data[0];
        expect((await request(app).delete(`/api/users/${author._id}`)).status).toBe(200);

        const posts = await request(app).get('/api/posts');
        expect(posts.body.data.every(p => p.authorId._id !== author._id)).toBe(true);
    });

    test('contact messages can be sent, but listing them needs a token', async () => {
        const sent = await request(app)
            .post('/api/contact')
            .send({ name: 'Visitor', email: 'visitor@example.com', message: 'Hello, this is a test message.' });
        expect(sent.status).toBe(201);

        expect((await request(app).get('/api/contact')).status).toBe(401);

        const { body } = await login('demo@example.com', memory.DEMO_PASSWORD);
        const list = await request(app).get('/api/contact').set('Authorization', `Bearer ${body.data.token}`);
        expect(list.status).toBe(200);
        expect(list.body.data).toHaveLength(1);
    });
});
