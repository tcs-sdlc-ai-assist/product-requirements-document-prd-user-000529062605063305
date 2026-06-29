# User Management System

Full-stack user management system with secure data handling, built with **FastAPI + MongoDB** on the backend and **React (Vite) + Tailwind CSS** on the frontend.

---

## Features

- **User CRUD** — Create, read, update, and delete users with full form validation
- **Search, Filter & Sort** — Search across username/city/country; filter by country, education, active status; sort by any field
- **JWT Authentication** — Secure token-based authentication with configurable expiry
- **Role-Based Access Control** — Admin and user roles with granular permission enforcement
- **Audit Logging** — Comprehensive logging of all user actions (login, CRUD, profile changes)
- **Encrypted PII** — Aadhaar and PAN numbers encrypted at rest with Fernet; masked in API responses

---

## Tech Stack

| Layer      | Technology                          |
| ---------- | ----------------------------------- |
| Backend    | Python 3.12, FastAPI, Pydantic v2   |
| Database   | MongoDB 7+                          |
| Frontend   | React 18, Vite, TypeScript          |
| Styling    | Tailwind CSS                        |
| Auth       | JWT (HS256) with bcrypt passwords   |
| Encryption | cryptography (Fernet)               |
| DevOps     | Docker, docker-compose              |

---

## Prerequisites

- **Python** 3.12+
- **Node.js** 18+
- **MongoDB** 7+
- **Docker** & **Docker Compose** (for containerised setup)

---

## Quick Start with Docker

```bash
docker-compose up --build
```

| Service  | URL                          |
| -------- | ---------------------------- |
| Frontend | http://localhost:3000         |
| Backend  | http://localhost:8000         |
| MongoDB  | mongodb://localhost:27017    |

---

## Manual Setup

### Backend

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python -m app.seed          # seed the admin user
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev                 # starts on http://localhost:5173
```

---

## Environment Variables

### Backend (`backend/.env`)

| Variable             | Description                                          | Default / Example                |
| -------------------- | ---------------------------------------------------- | -------------------------------- |
| `MONGODB_URL`        | MongoDB connection string                            | `mongodb://localhost:27017`      |
| `DATABASE_NAME`      | Name of the MongoDB database                         | `user_management`                |
| `JWT_SECRET`         | Secret key for signing JWTs (change in production!)  | `dev-secret-change-me`           |
| `JWT_ALGORITHM`      | JWT signing algorithm                                | `HS256`                          |
| `JWT_EXPIRY_SECONDS` | Token lifetime in seconds                            | `3600`                           |
| `ENCRYPTION_KEY`     | Fernet key for encrypting Aadhaar/PAN fields         | *(generate with script below)*   |
| `ALLOWED_ORIGINS`    | Comma-separated CORS allowed origins                 | `http://localhost:5173`          |

> **Generate an encryption key:**
> ```bash
> python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
> ```

### Frontend (`frontend/.env`)

| Variable       | Description              | Default                     |
| -------------- | ------------------------ | --------------------------- |
| `VITE_API_URL` | Backend API base URL     | `http://localhost:8000`     |

---

## API Endpoints

All business routes are prefixed with `/api/v1`. The health endpoint lives at `/api/health` (no version prefix).

| Method   | Path                        | Auth       | Description                          |
| -------- | --------------------------- | ---------- | ------------------------------------ |
| `GET`    | `/api/health`               | Public     | Health check                         |
| `POST`   | `/api/v1/auth/login`        | Public     | Authenticate and receive JWT         |
| `POST`   | `/api/v1/users`             | Admin      | Create a new user                    |
| `GET`    | `/api/v1/users`             | Admin      | List users (search/filter/sort/page) |
| `GET`    | `/api/v1/users/{id}`        | Admin/Self | Get a single user                    |
| `PUT`    | `/api/v1/users/{id}`        | Admin/Self | Update a user                        |
| `DELETE` | `/api/v1/users/{id}`        | Admin      | Delete a user                        |
| `GET`    | `/api/v1/profile`           | Auth       | Get current user's profile           |
| `PUT`    | `/api/v1/profile`           | Auth       | Update current user's profile        |
| `PUT`    | `/api/v1/profile/password`  | Auth       | Change current user's password       |
| `GET`    | `/api/v1/audit-logs`        | Admin      | Query audit log entries              |

---

## Demo Credentials

| Username | Password     | Role  |
| -------- | ------------ | ----- |
| `admin`  | `Admin@123`  | admin |

---

## Project Structure

```
.
├── docker-compose.yml
├── .env.example
├── .gitignore
├── README.md
├── contract/
│   └── API_CONTRACT.md          # Single source of truth for the API
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── .env.example
│   └── app/
│       ├── main.py              # FastAPI entry point
│       ├── config.py            # Settings (env-driven)
│       ├── database.py          # MongoDB connection
│       ├── seed.py              # Admin user seeder
│       ├── models/              # Pydantic schemas & DB models
│       ├── routers/             # Route handlers
│       ├── services/            # Business logic
│       ├── middleware/          # Auth & logging middleware
│       └── utils/               # Encryption, helpers
└── frontend/
    ├── Dockerfile
    ├── package.json
    ├── vite.config.ts
    ├── tailwind.config.js
    ├── .env.example
    └── src/
        ├── main.tsx             # React entry point
        ├── App.tsx              # Root component with routing
        ├── api/                 # API client
        ├── components/          # Reusable UI components
        ├── contexts/            # Auth context
        ├── pages/               # Page components
        ├── types/               # TypeScript type definitions
        └── utils/               # Helpers
```

---

## License

This project is **private and proprietary**. All rights reserved. Unauthorized copying, distribution, or modification is strictly prohibited.
