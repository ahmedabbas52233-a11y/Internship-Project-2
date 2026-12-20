// src/config/db-memory.js
// In-memory demo store, used only when MongoDB is not connected.
// Records have the same shape as the Mongoose models (_id, timestamps, and
// posts that point at their author through authorId), so routes treat both alike.
const { randomUUID } = require('crypto');
const bcrypt = require('bcryptjs');

const DEMO_PASSWORD = 'demo1234';
const now = () => new Date().toISOString();

function duplicate(field, value) {
    const err = new Error(`${field} already exists`);
    err.code = 11000;
    err.keyValue = { [field]: value };
    return err;
}

class InMemoryDB {
    constructor() {
        this.reset();
    }

    reset() {
        this.users = [];
        this.posts = [];
        this.contacts = [];
        this.seeded = false;
    }

    // Demo data is added the first time demo mode is used, so a MongoDB
    // deployment (or its tests) never sees it.
    ensureSeeded() {
        if (this.seeded) return;
        this.seeded = true;
        const password = bcrypt.hashSync(DEMO_PASSWORD, 10);
        const ahmed = this.insertUser({ name: 'Ahmed Abbas', email: 'ahmed@example.com', password });
        const demo = this.insertUser({ name: 'Demo User', email: 'demo@example.com', password });
        this.insertPost({
            title: 'Welcome to DecodeLabs',
            content: 'This post comes from the in-memory demo store.',
            authorId: ahmed._id
        });
        this.insertPost({
            title: 'API Architecture',
            content: 'A REST API built with Node.js, Express and MongoDB, with an in-memory fallback.',
            authorId: demo._id
        });
        if (process.env.NODE_ENV !== 'test') {
            console.log(`✅ In-memory demo store ready: log in as demo@example.com / ${DEMO_PASSWORD}`);
        }
    }

    insertUser({ name, email, password }) {
        if (this.users.some(u => u.email === email)) throw duplicate('email', email);
        const user = { _id: randomUUID(), name, email, password, createdAt: now(), updatedAt: now() };
        this.users.push(user);
        return user;
    }

    updateUser(id, changes) {
        const user = this.users.find(u => u._id === id);
        if (!user) return null;
        if (changes.email && this.users.some(u => u.email === changes.email && u._id !== id)) {
            throw duplicate('email', changes.email);
        }
        Object.assign(user, changes, { updatedAt: now() });
        return user;
    }

    deleteUser(id) {
        const user = this.users.find(u => u._id === id);
        if (!user) return null;
        this.users = this.users.filter(u => u._id !== id);
        this.posts = this.posts.filter(p => p.authorId !== id);
        return user;
    }

    insertPost({ title, content, authorId }) {
        const post = { _id: randomUUID(), title, content, authorId, createdAt: now(), updatedAt: now() };
        this.posts.push(post);
        return post;
    }

    updatePost(id, changes) {
        const post = this.posts.find(p => p._id === id);
        if (!post) return null;
        Object.assign(post, changes, { updatedAt: now() });
        return post;
    }

    deletePost(id) {
        const post = this.posts.find(p => p._id === id);
        if (!post) return null;
        this.posts = this.posts.filter(p => p._id !== id);
        return post;
    }

    insertContact({ name, email, message }) {
        const contact = { _id: randomUUID(), name, email, message, createdAt: now(), updatedAt: now() };
        this.contacts.push(contact);
        return contact;
    }
}

module.exports = new InMemoryDB();
module.exports.DEMO_PASSWORD = DEMO_PASSWORD;
