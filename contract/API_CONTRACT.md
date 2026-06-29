# API Contract — Single Source of Truth

> **This document is the authoritative contract for both the frontend (Vite + React) and backend (FastAPI + MongoDB) tiers.**
> Every endpoint path, HTTP method, request/response shape, field name, and status code listed here is binding.
> Both tiers MUST conform — do not invent, rename, or omit fields.

---

## Table of Contents

1. [General Conventions](#general-conventions)
2. [Environment Variables](#environment-variables)
3. [Authentication](#authentication)
4. [Shared Types](#shared-types)
5. [Error Responses](#error-responses)
6. [Endpoints](#endpoints)
   - [Health](#health)
   - [Auth](#auth)
   - [Users (Admin)](#users-admin)
   - [Profile (Self)](#profile-self)
   - [Audit Logs](#audit-logs)

---

## General Conventions

| Concern              | Convention                                                                 |
| -------------------- | -------------------------------------------------------------------------- |
| **Base path**        | All business routes under `/api/v1`. Health at `/api/health` (no version). |
| **Trailing slashes** | **NO** trailing slashes on any route.                                      |
| **Content-Type**     | `application/json` for all request and response bodies.                    |
| **ID field name**    | Always `id` (never `user_id` for the primary key).                        |
| **Pagination**       | 1-based `page`, default `page_size=10`, max `page_size=100`.              |
| **Pagination shape** | `{ items: [...], total: number, page: number, page_size: number }`        |
| **Date format**      | ISO 8601 strings (`YYYY-MM-DDTHH:mm:ssZ`), UTC.                          |
| **CORS**             | Backend reads `ALLOWED_ORIGINS` env var; frontend origin must be listed.  |
| **Dev proxy**        | Vite dev server proxies `/api` → `http://localhost:8000`.                 |

---

## Environment Variables

### Frontend (Vite)

| Variable       | Description                  | Dev Default                 |
| -------------- | ---------------------------- | --------------------------- |
| `VITE_API_URL` | Backend API base URL         | `http://localhost:8000`     |

### Backend (FastAPI)

| Variable              | Description                                      | Dev Default / Example          |
| --------------------- | ------------------------------------------------ | ------------------------------ |
| `MONGODB_URL`         | MongoDB connection string                        | `mongodb://localhost:27017`    |
| `JWT_SECRET`          | Secret key for signing JWTs                      | *(non-empty dev secret)*       |
| `JWT_ALGORITHM`       | JWT signing algorithm                            | `HS256`                        |
| `JWT_EXPIRY_SECONDS`  | Token lifetime in seconds                        | `3600`                         |
| `ENCRYPTION_KEY`      | Key for encrypting sensitive fields (Aadhaar/PAN)| *(non-empty dev key)*          |
| `ALLOWED_ORIGINS`     | Comma-separated allowed CORS origins             | `http://localhost:5173`        |

---

## Authentication

| Concern            | Value                                                    |
| ------------------ | -------------------------------------------------------- |
| **Header**         | `Authorization: Bearer <token>`                          |
| **Token format**   | Signed JWT (HS256), issued by `POST /api/v1/auth/login`  |
| **Token storage**  | Frontend stores in `localStorage` under key `user_session` |
| **"sub" claim**    | Contains the user `id` (string)                          |
| **Public routes**  | `POST /api/v1/auth/login`, `GET /api/health`             |

---

## Shared Types

### UserResponse

Returned by all user/profile endpoints.

```jsonc
{
  "id":             "string",        // MongoDB ObjectId as string
  "username":       "string",
  "address":        "string",
  "city":           "string",
  "country":        "string",
  "aadhaar_number": "string",        // Masked: "****-****-1234"
  "pan_number":     "string",        // Masked: "******1234"
  "education":      "string",
  "is_active":      true,            // boolean
  "role":           "string",        // "admin" | "user"
  "created_at":     "string",        // ISO 8601 UTC
  "updated_at":     "string"         // ISO 8601 UTC
}
```

**Masking rules (server-side, never expose raw values in responses):**

- `aadhaar_number` → show only last 4 digits: `****-****-1234`
- `pan_number` → show only last 4 characters: `******1234`

### AuditLogResponse

```jsonc
{
  "id":        "string",        // MongoDB ObjectId as string
  "user_id":   "string",        // ID of the user who performed the action
  "action":    "string",        // e.g. "login", "create_user", "update_profile"
  "status":    "string",        // e.g. "success", "failure"
  "timestamp": "string",        // ISO 8601 UTC
  "details":   "string"         // Human-readable description
}
```

### PaginatedResponse

Generic wrapper used by all list endpoints.

```jsonc
{
  "items":     [],               // Array of the resource type
  "total":     0,                // Total matching records (int)
  "page":      1,                // Current page (1-based, int)
  "page_size": 10                // Items per page (int)
}
```

---

## Error Responses

### General Error (400 / 401 / 403 / 404 / 500)

```jsonc
{
  "error": "string"              // Human-readable error message
}
```

### Validation Error (422)

```jsonc
{
  "error":  "string",            // Summary message
  "fields": {                    // Per-field messages (field_name → message)
    "username": "Username is required",
    "password": "Password must be at least 8 characters"
  }
}
```

### Status Code Reference

| Code | Meaning              | When Used                                      |
| ---- | -------------------- | ---------------------------------------------- |
| 200  | Success              | Successful GET, PUT                            |
| 201  | Created              | Successful POST that creates a resource        |
| 400  | Bad Request          | Malformed request body or parameters           |
| 401  | Unauthorized         | Missing/invalid/expired token; bad credentials |
| 403  | Forbidden            | Valid token but insufficient role/permissions   |
| 404  | Not Found            | Resource does not exist                        |
| 422  | Validation Error     | Request body fails schema validation           |
| 500  | Internal Server Error| Unexpected server failure                      |

---

## Endpoints

### Health

#### `GET /api/health`

> **Public.** No auth required. No version prefix.

**Response `200`:**

```json
{
  "status": "ok"
}
```

---

### Auth

#### `POST /api/v1/auth/login`

> **Public.** Authenticates a user and returns a signed JWT.

**Request body:**

```json
{
  "username": "string",
  "password": "string"
}
```

**Response `200`:**

```json
{
  "token":      "string",
  "expires_in": 3600,
  "user": {
    "id":       "string",
    "username": "string",
    "role":     "string"
  }
}
```

**Error responses:**

| Code | Condition                |
| ---- | ------------------------ |
| 401  | Invalid credentials      |
| 422  | Missing/invalid fields   |

---

### Users (Admin)

All `/api/v1/users` routes require **admin** role.

#### `POST /api/v1/users`

> **Admin only.** Create a new user.

**Request body:**

```json
{
  "username":       "string",
  "password":       "string",
  "address":        "string",
  "city":           "string",
  "country":        "string",
  "aadhaar_number": "string",
  "pan_number":     "string",
  "education":      "string",
  "role":           "string"
}
```

**Response `201`:** `UserResponse`

**Error responses:**

| Code | Condition                          |
| ---- | ---------------------------------- |
| 401  | Missing/invalid token              |
| 403  | Caller is not admin                |
| 409  | Username already exists            |
| 422  | Validation error (see error shape) |

---

#### `GET /api/v1/users`

> **Admin only.** List users with filtering, sorting, and pagination.

**Query parameters:**

| Param        | Type    | Default   | Description                                  |
| ------------ | ------- | --------- | -------------------------------------------- |
| `page`       | int     | `1`       | Page number (1-based)                        |
| `page_size`  | int     | `10`      | Items per page (max 100)                     |
| `search`     | string  | —         | Search across username, city, country        |
| `sort_by`    | string  | `created_at` | Field to sort by                          |
| `sort_order` | string  | `desc`    | `asc` or `desc`                              |
| `country`    | string  | —         | Filter by country (exact match)              |
| `education`  | string  | —         | Filter by education (exact match)            |
| `is_active`  | boolean | —         | Filter by active status                      |

**Response `200`:**

```json
{
  "items":     [ "...UserResponse" ],
  "total":     42,
  "page":      1,
  "page_size": 10
}
```

**Error responses:**

| Code | Condition             |
| ---- | --------------------- |
| 401  | Missing/invalid token |
| 403  | Caller is not admin   |

---

#### `GET /api/v1/users/{id}`

> **Admin or self.** Retrieve a single user by ID.

**Path parameters:**

| Param | Type   | Description       |
| ----- | ------ | ----------------- |
| `id`  | string | User's MongoDB ID |

**Response `200`:** `UserResponse`

**Error responses:**

| Code | Condition                              |
| ---- | -------------------------------------- |
| 401  | Missing/invalid token                  |
| 403  | Not admin and not the user themselves  |
| 404  | User not found                         |

---

#### `PUT /api/v1/users/{id}`

> **Admin or self.** Update user fields (partial update accepted).

**Path parameters:**

| Param | Type   | Description       |
| ----- | ------ | ----------------- |
| `id`  | string | User's MongoDB ID |

**Request body (all fields optional):**

```json
{
  "username":       "string",
  "address":        "string",
  "city":           "string",
  "country":        "string",
  "aadhaar_number": "string",
  "pan_number":     "string",
  "education":      "string",
  "is_active":      true,
  "role":           "string"
}
```

> **Note:** `role` and `is_active` can only be changed by an admin.

**Response `200`:** `UserResponse` (full updated user)

**Error responses:**

| Code | Condition                              |
| ---- | -------------------------------------- |
| 401  | Missing/invalid token                  |
| 403  | Not admin and not the user themselves  |
| 404  | User not found                         |
| 422  | Validation error                       |

---

#### `DELETE /api/v1/users/{id}`

> **Admin only.** Delete a user.

**Path parameters:**

| Param | Type   | Description       |
| ----- | ------ | ----------------- |
| `id`  | string | User's MongoDB ID |

**Response `200`:**

```json
{
  "message": "User deleted successfully"
}
```

**Error responses:**

| Code | Condition             |
| ---- | --------------------- |
| 401  | Missing/invalid token |
| 403  | Caller is not admin   |
| 404  | User not found        |

---

### Profile (Self)

All `/api/v1/profile` routes require a valid auth token (any role).

#### `GET /api/v1/profile`

> **Auth required.** Get the current user's profile.

**Response `200`:** `UserResponse`

**Error responses:**

| Code | Condition             |
| ---- | --------------------- |
| 401  | Missing/invalid token |

---

#### `PUT /api/v1/profile`

> **Auth required.** Update the current user's own profile (limited fields).

**Request body (all fields optional):**

```json
{
  "address":   "string",
  "city":      "string",
  "country":   "string",
  "education": "string"
}
```

**Response `200`:** `UserResponse` (full updated user)

**Error responses:**

| Code | Condition             |
| ---- | --------------------- |
| 401  | Missing/invalid token |
| 422  | Validation error      |

---

#### `PUT /api/v1/profile/password`

> **Auth required.** Change the current user's password.

**Request body:**

```json
{
  "old_password": "string",
  "new_password": "string"
}
```

**Response `200`:**

```json
{
  "message": "Password updated successfully"
}
```

**Error responses:**

| Code | Condition                  |
| ---- | -------------------------- |
| 400  | Old password is incorrect  |
| 401  | Missing/invalid token      |
| 422  | Validation error           |

---

### Audit Logs

#### `GET /api/v1/audit-logs`

> **Admin only.** Query audit log entries with filtering and pagination.

**Query parameters:**

| Param        | Type   | Default | Description                            |
| ------------ | ------ | ------- | -------------------------------------- |
| `page`       | int    | `1`     | Page number (1-based)                  |
| `page_size`  | int    | `10`    | Items per page (max 100)               |
| `user_id`    | string | —       | Filter by user ID                      |
| `action`     | string | —       | Filter by action type                  |
| `start_date` | string | —       | ISO 8601 date — logs on or after this  |
| `end_date`   | string | —       | ISO 8601 date — logs on or before this |

**Response `200`:**

```json
{
  "items":     [ "...AuditLogResponse" ],
  "total":     100,
  "page":      1,
  "page_size": 10
}
```

**Error responses:**

| Code | Condition             |
| ---- | --------------------- |
| 401  | Missing/invalid token |
| 403  | Caller is not admin   |

---

## Frontend Integration Notes

1. **API client base URL:** Read from `import.meta.env.VITE_API_URL` with fallback `?? 'http://localhost:8000'`.
2. **Auth header:** Attach `Authorization: Bearer <token>` on every authenticated request; read token from `localStorage.getItem('user_session')`.
3. **Login 401 handling:** A `401` from `POST /api/v1/auth/login` means *wrong credentials* — show an inline error. Do NOT redirect to login or clear the session on a login-endpoint 401.
4. **Global 401 interceptor:** For all OTHER endpoints, a `401` means the token is expired/invalid — clear `user_session` from `localStorage` and redirect to `/login`.
5. **Pagination:** Always send `page` and `page_size` query params; read `items`, `total`, `page`, `page_size` from the response body.
6. **List state default:** Default list state to `[]` and guard with `arr?.length` so a shape mismatch degrades to empty, not a crash.

## Backend Implementation Notes

1. **Router prefixes:** Set prefix on `include_router()` in `main.py`, NOT on `APIRouter()` — avoid double-prefix.
2. **Pagination cap:** Validate `page_size` with `Query(default=10, ge=1, le=100)`.
3. **Masking:** Apply Aadhaar/PAN masking in the response schema or service layer, never expose raw values.
4. **Audit logging:** Record audit entries for login, user CRUD, profile updates, and password changes.
5. **CORS:** Use `CORSMiddleware` with origins from `settings.allowed_origins_list` (a `@property` that splits the `ALLOWED_ORIGINS` string on commas — never type the settings field as `list`).
6. **Health router:** Mount at `/api/health` with no version prefix (`include_router(health_router, prefix="/api")`).
