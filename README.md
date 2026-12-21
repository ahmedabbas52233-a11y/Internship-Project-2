# DecodeLabs Internship Project 2 - REST API

A REST API built with Node.js, Express and MongoDB, with an **in-memory fallback** so the demo still runs when no database is connected.

## Features

- **User Authentication**: JWT-based auth with register/login/me endpoints
- **CRUD Operations**: Users and posts (create, read, update, delete, paginated lists), plus a contact form
- **Security**: Helmet, CORS, Rate Limiting
- **In-Memory Fallback**: Works without MongoDB for demos, through the same routes
- **Tests**: Jest and Supertest against a real MongoDB (mongodb-memory-server) and against the in-memory store, run in CI
- **Health Check**: `/api/health` endpoint for monitoring
- **Dashboard Stats**: `/api/stats` for frontend integration

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js 20.19+ |
| Framework | Express.js |
| Database | MongoDB Atlas (with in-memory fallback) |
| Auth | JWT + bcryptjs |
| Security | Helmet, CORS, express-rate-limit |

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
# Edit .env with your MongoDB Atlas URI and JWT secret
```

### 3. Run Development Server
```bash
npm run dev
```

Server starts at `http://localhost:3000`

## API Endpoints

### Health & Stats
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Server health check |
| GET | `/api/stats` | Dashboard statistics |

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/auth/me` | Get current user (requires Bearer token) |

### Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users?page=1&limit=10` | List users (paginated) |
| GET | `/api/users/:id` | Get a user and their posts |
| POST | `/api/users` | Create a user |
| PUT | `/api/users/:id` | Update a user |
| DELETE | `/api/users/:id` | Delete a user and their posts |

### Posts
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/posts?page=1&limit=10` | List posts with their authors (paginated) |
| GET | `/api/posts/:id` | Get a post |
| POST | `/api/posts` | Create a post (`title`, `content`, `authorId`) |
| PUT | `/api/posts/:id` | Update a post |
| DELETE | `/api/posts/:id` | Delete a post |

### Contact
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/contact` | Submit a contact message |
| GET | `/api/contact` | List messages (requires Bearer token) |

## In-Memory Mode

If MongoDB is not configured or cannot be reached within 5 seconds, the server serves an **in-memory demo store** through the same routes:

- 2 demo users: `demo@example.com` and `ahmed@example.com`, both with the password `demo1234`
- 2 demo posts
- Contact messages are kept until the server restarts

Nothing is saved between restarts. The health endpoint shows which store is active:
```json
{
  "success": true,
  "status": "UP",
  "database": "in-memory"
}
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Server port (default: 3000) |
| `MONGO_URI` | No | MongoDB Atlas connection string |
| `JWT_SECRET` | Yes | Secret key for JWT signing |
| `NODE_ENV` | No | Environment mode (development/production/test) |

## Scripts

| Command | Description |
|---------|-------------|
| `npm start` | Start production server |
| `npm run dev` | Start with nodemon (auto-reload) |
| `npm test` | Run Jest tests with coverage (downloads a MongoDB test binary on first run) |

## Frontend Integration

Update your frontend `js/main.js`:
```javascript
const CONFIG = {
    API_BASE_URL: 'http://localhost:3000/api', // Local
    // API_BASE_URL: 'https://your-ngrok-url.ngrok-free.app/api', // ngrok
};
```

## Contributing

Issues and pull requests are welcome. To get started:

1. Fork the repo and create a branch from `main`.
2. Follow the setup steps above and make sure the tests pass.
3. Open a pull request that explains what you changed and why.

Not sure where to start? Open an issue describing what you would like to work on and I will help you scope it.

## License

MIT
