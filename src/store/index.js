// src/store/index.js
// The one place routes read and write data. MongoDB is used whenever Mongoose
// is connected or connecting; otherwise the in-memory demo store is used.
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User, Post, Contact } = require('../models');
const memory = require('../config/db-memory');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const usingMongo = () => mongoose.connection.readyState !== 0;
const mode = () => (usingMongo() ? 'mongodb' : 'in-memory');

function mem() {
    memory.ensureSeeded();
    return memory;
}

const withoutPassword = ({ password, ...rest }) => rest;
const copy = (record) => (record ? { ...record } : null);

function withAuthor(post) {
    const author = memory.users.find(u => u._id === post.authorId);
    return { ...post, authorId: author ? { _id: author._id, name: author.name, email: author.email } : post.authorId };
}

function isValidId(id) {
    return usingMongo() ? mongoose.isValidObjectId(id) : typeof id === 'string' && UUID.test(id);
}

const users = {
    async list({ skip, limit }) {
        if (usingMongo()) {
            const [items, total] = await Promise.all([
                User.find().select('-password').skip(skip).limit(limit).lean(),
                User.countDocuments()
            ]);
            return { items, total };
        }
        const db = mem();
        return { items: db.users.slice(skip, skip + limit).map(withoutPassword), total: db.users.length };
    },

    async findById(id, { withPosts = false } = {}) {
        if (usingMongo()) {
            const query = User.findById(id).select('-password');
            return withPosts ? query.populate('posts', 'title content createdAt') : query;
        }
        const db = mem();
        const user = db.users.find(u => u._id === id);
        if (!user) return null;
        const result = withoutPassword(user);
        if (withPosts) {
            result.posts = db.posts
                .filter(p => p.authorId === id)
                .map(({ _id, title, content, createdAt }) => ({ _id, title, content, createdAt }));
        }
        return result;
    },

    // Includes the password hash, for checking a login only.
    async findForLogin(email) {
        if (usingMongo()) return User.findOne({ email }).select('+password');
        return copy(mem().users.find(u => u.email === email));
    },

    async exists(id) {
        if (usingMongo()) return Boolean(await User.exists({ _id: id }));
        return mem().users.some(u => u._id === id);
    },

    async create({ name, email, password }) {
        if (usingMongo()) {
            const user = (await User.create({ name, email, password })).toObject(); // hashed by the model
            delete user.password;
            return user;
        }
        return withoutPassword(mem().insertUser({ name, email, password: await bcrypt.hash(password, 12) }));
    },

    // findByIdAndUpdate skips the model's save hook, so a new password is hashed here.
    async update(id, changes) {
        const update = { ...changes };
        if (update.password) update.password = await bcrypt.hash(update.password, 12);
        if (usingMongo()) {
            return User.findByIdAndUpdate(id, update, { new: true, runValidators: true }).select('-password');
        }
        const user = mem().updateUser(id, update);
        return user ? withoutPassword(user) : null;
    },

    // Deletes the user and every post they wrote.
    async remove(id) {
        if (usingMongo()) {
            const user = await User.findByIdAndDelete(id);
            if (user) await Post.deleteMany({ authorId: id });
            return user;
        }
        const user = mem().deleteUser(id);
        return user ? withoutPassword(user) : null;
    },

    checkPassword(plain, user) {
        return bcrypt.compare(plain, user.password);
    }
};

const posts = {
    async list({ skip, limit }) {
        if (usingMongo()) {
            const [items, total] = await Promise.all([
                Post.find().populate('authorId', 'name email').skip(skip).limit(limit).lean(),
                Post.countDocuments()
            ]);
            return { items, total };
        }
        const db = mem();
        return { items: db.posts.slice(skip, skip + limit).map(withAuthor), total: db.posts.length };
    },

    async findById(id) {
        if (usingMongo()) return Post.findById(id).populate('authorId', 'name email');
        const post = mem().posts.find(p => p._id === id);
        return post ? withAuthor(post) : null;
    },

    async create({ title, content, authorId }) {
        if (usingMongo()) return Post.create({ title, content, authorId });
        return copy(mem().insertPost({ title, content, authorId }));
    },

    async update(id, changes) {
        if (usingMongo()) {
            return Post.findByIdAndUpdate(id, changes, { new: true, runValidators: true }).populate('authorId', 'name email');
        }
        const post = mem().updatePost(id, changes);
        return post ? withAuthor(post) : null;
    },

    async remove(id) {
        if (usingMongo()) return Post.findByIdAndDelete(id);
        return copy(mem().deletePost(id));
    }
};

const contacts = {
    async list() {
        if (usingMongo()) return Contact.find().sort({ createdAt: -1 }).lean();
        return [...mem().contacts].reverse();
    },

    async create({ name, email, message }) {
        if (usingMongo()) return Contact.create({ name, email, message });
        return copy(mem().insertContact({ name, email, message }));
    }
};

async function stats() {
    if (usingMongo()) {
        const [u, p, c] = await Promise.all([User.countDocuments(), Post.countDocuments(), Contact.countDocuments()]);
        return { users: u, posts: p, contacts: c };
    }
    const db = mem();
    return { users: db.users.length, posts: db.posts.length, contacts: db.contacts.length };
}

module.exports = { mode, isValidId, users, posts, contacts, stats };
