# MERN Social Blueprint — Backend API

A REST API for a small social platform, built with Node.js, Express, and MongoDB.
Handles user authentication, profiles, a follow system, and posts with likes and comments.

## Features

- **Authentication** — signup/login/logout with JWT stored in an httpOnly cookie (not accessible to client-side JS, reducing XSS risk), password hashing with bcrypt
- **Authorization** — route protection middleware (`protect`) and role-based access (`admin`) for admin-only actions
- **User profiles** — view/update your own profile (username, email, bio, avatar), view other users' public profiles
- **Follow system** — follow/unfollow users, view a user's followers and following lists
- **Posts** — create, view, and delete posts; a personalized feed showing your posts and posts from people you follow
- **Engagement** — like/unlike posts (toggle), comment on posts
- **Input validation** — request validation via `express-validator` on all write endpoints
- **Rate limiting** — brute-force protection on login/signup endpoints
- **Centralized error handling** — consistent JSON error responses, including Mongoose validation and duplicate-key errors
- **Fail-fast config** — the server refuses to start if required environment variables are missing
- **Automated tests** — Jest + Supertest + an in-memory MongoDB instance, covering auth, posts, likes, comments, and the follow system

## Tech Stack

| Layer      | Technology                                      |
| ---------- | ----------------------------------------------- |
| Runtime    | Node.js (ES Modules)                            |
| Framework  | Express 5                                       |
| Database   | MongoDB with Mongoose ODM                       |
| Auth       | JSON Web Tokens (JWT), httpOnly cookies, bcrypt |
| Validation | express-validator                               |
| Testing    | Jest, Supertest, mongodb-memory-server          |

## Project Structure

```
├── config/
│   ├── db.js               # MongoDB connection
│   └── env.js               # Environment variable loading + startup validation
├── controllers/
│   ├── auth.controller.js   # Signup, login, logout, profile
│   ├── user.controller.js   # Public profiles, follow/unfollow
│   └── post.controller.js   # Posts, feed, likes, comments
├── frontend/                # Premium Vanilla HTML/CSS/JS Frontend
│   ├── css/
│   │   └── style.css        # Glassmorphism dark mode styles
│   ├── js/
│   │   ├── api.js           # Centralized API fetch logic
│   │   ├── auth.js          # Login/Signup logic
│   │   ├── feed.js          # Feed interactions
│   │   └── profile.js       # Profile logic
│   ├── index.html           # Login/Signup page
│   ├── feed.html            # Main feed page
│   └── profile.html         # User profile page
├── middleware/
│   ├── auth.middleware.js       # JWT verification (protect), admin check
│   ├── error.middleware.js      # 404 + centralized error handler
│   ├── rateLimiter.middleware.js
│   └── validate.middleware.js   # express-validator result handler
├── models/
│   ├── user.model.js
│   └── post.model.js
├── routes/
│   ├── auth.routes.js
│   ├── user.routes.js
│   └── post.routes.js
├── tests/
│   ├── env.setup.js         # Test environment variables
│   ├── setup.js             # In-memory MongoDB helpers
│   ├── auth.test.js
│   └── social.test.js       # Posts + follow system
├── utils/
│   └── generateToken.js
├── .env.example
└── server.js
```

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB running locally, or a MongoDB Atlas connection string

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# then edit .env and set MONGO_URI and JWT_SECRET

# 3. Run the dev server (auto-restarts on changes)
npm run dev

# or run it normally
npm start
```

The API will be available at `http://localhost:5000`.

### Running the Frontend

The project includes a premium, basic frontend built with Vanilla HTML, CSS, and JavaScript. It utilizes a glassmorphism dark theme and is completely decoupled from complex build tools, making it exceptionally easy to learn and modify.

Because the frontend and backend are completely decoupled (Separation of Concerns), you will need two separate terminal windows to run the application locally:

1. **Start the Backend API (Port 5000)**
   In your first terminal, run:
   ```bash
   npm run dev
   ```

2. **Start the Frontend Server (Port 5500)**
   Open a new terminal window/tab in the same project directory and run:
   ```bash
   npx serve -p 5500 frontend
   ```

3. **Open your Browser**
   Navigate your web browser strictly to **http://127.0.0.1:5500**. 
   *(Note: Do not use `localhost` in the URL; the strict security cookies require the exact `127.0.0.1` origin to match the API configuration).*

### Running Tests

```bash
npm test
```

Tests spin up an in-memory MongoDB instance via `mongodb-memory-server`, so no
real database connection is needed to run the test suite.

## API Reference

All endpoints are prefixed with `/api`. Endpoints marked **Auth** require a valid
`jwt` cookie (obtained via login/signup).

### Auth — `/api/auth`

| Method | Endpoint            | Access | Description                               |
| ------ | ------------------- | ------ | ----------------------------------------- |
| POST   | `/signup`         | Public | Create an account, sets auth cookie       |
| POST   | `/login`          | Public | Log in, sets auth cookie                  |
| POST   | `/logout`         | Public | Clear the auth cookie                     |
| GET    | `/profile`        | Auth   | Get your own profile                      |
| PUT    | `/profile`        | Auth   | Update username/email/password/bio/avatar |
| DELETE | `/delete-account` | Auth   | Permanently delete your account           |

### Users — `/api/users`

| Method | Endpoint           | Access | Description                   |
| ------ | ------------------ | ------ | ----------------------------- |
| GET    | `/?search=name`  | Auth   | List/search users by username |
| GET    | `/:id`           | Auth   | Get a user's public profile   |
| GET    | `/:id/followers` | Auth   | List a user's followers       |
| GET    | `/:id/following` | Auth   | List who a user follows       |
| PUT    | `/follow/:id`    | Auth   | Follow a user                 |
| PUT    | `/unfollow/:id`  | Auth   | Unfollow a user               |

### Posts — `/api/posts`

| Method | Endpoint                  | Access                | Description                                               |
| ------ | ------------------------- | --------------------- | --------------------------------------------------------- |
| GET    | `/feed?page=1&limit=10` | Auth                  | Paginated feed: your posts + posts from people you follow |
| GET    | `/user/:userId`         | Auth                  | All posts by a specific user                              |
| POST   | `/`                     | Auth                  | Create a post (`{ text, image? }`)                      |
| GET    | `/:id`                  | Auth                  | Get a single post                                         |
| DELETE | `/:id`                  | Auth (owner or admin) | Delete a post                                             |
| PUT    | `/:id/like`             | Auth                  | Toggle a like on a post                                   |
| POST   | `/:id/comments`         | Auth                  | Add a comment (`{ text }`)                              |

## Design Notes

- **httpOnly + sameSite cookies for JWTs** instead of `localStorage`, to reduce
  exposure to XSS token theft.
- **Centralized error handling**: controllers `throw` and pass errors to `next()`;
  a single middleware maps them to consistent JSON responses, including Mongoose
  `ValidationError` and duplicate-key (`E11000`) errors.
- **Fail-fast startup**: `config/env.js` checks required environment variables
  before the server starts, instead of failing later on the first request that
  needs them.
- **Static routes before dynamic routes**: in `post.routes.js`, `/feed` and
  `/user/:userId` are registered before `/:id` so Express doesn't try to parse
  `"feed"` as a post ID.

## Possible Future Improvements

- Access/refresh token pair instead of a single long-lived JWT, with logout-everywhere support
- Email verification and forgot-password flow
- Image upload for avatars/post images (e.g. via Multer + Cloudinary/S3) instead of raw URL strings
- Pagination on followers/following lists
- API documentation via Swagger/OpenAPI
