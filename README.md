# JWT Authentication and Role-Based Authorization Demo

This repository is used for an instructor-led demo of JWT authentication and role-based authorization in an Express REST API.

Use the completed implementation in [`solutions`](./solutions). It contains the working routes and middleware. The [`starter`](./starter) directory is only for code-along sessions.

## What the demo shows

- User registration with a bcrypt-hashed password.
- Login with username and password.
- Access token and refresh token generation.
- Bearer token authentication.
- Role-based authorization for the `ADMIN` role.
- Difference between HTTP `401 Unauthorized` and `403 Forbidden`.

## Prerequisites

- Node.js 18 or newer.
- PostgreSQL 16 or newer.
- Postman, Insomnia, or another HTTP client.

## 1. Select the branch and solution directory

```bash
git fetch origin 07-backend-auth
git switch 07-backend-auth
cd solutions
```

## 2. Start PostgreSQL

Create a database named `ilt_backend_auth`.

### Local PostgreSQL

```bash
createdb ilt_backend_auth
```

### Docker PostgreSQL

Start Docker Desktop first, then run:

```bash
docker run --name ilt-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=ilt_backend_auth \
  -p 5432:5432 \
  -d postgres:16
```

Verify the database is available:

```bash
pg_isready -h localhost -p 5432
```

## 3. Install dependencies and configure environment variables

```bash
npm ci
cp .env.example .env
```

Set `.env` values for the local database:

```env
HOST=localhost
PORT=5000

PGUSER=postgres
PGHOST=localhost
PGPASSWORD=postgres
PGDATABASE=ilt_backend_auth
PGPORT=5432

ACCESS_TOKEN_KEY=change-this-access-token-secret
REFRESH_TOKEN_KEY=change-this-refresh-token-secret
ACCESS_TOKEN_AGE=
```

If local PostgreSQL has no password, leave `PGPASSWORD` empty. `ACCESS_TOKEN_AGE` is not used by current implementation.

## 4. Run migrations

```bash
npm run migrate up
```

The command creates `users`, `authentications`, and `products` tables.

## 5. Run lint and start server

```bash
npm run lint
npm run start:dev
```

Expected output:

```text
Server berjalan pada http://localhost:5000
```

Base URL:

```text
http://localhost:5000
```

## 6. Register a regular user

```http
POST /users
Content-Type: application/json
```

```json
{
  "username": "student",
  "password": "student-password",
  "role": "USER"
}
```

Expected: `201 Created`.

The password is hashed by `bcrypt` before it is stored.

## 7. Register an admin user

```http
POST /users
Content-Type: application/json
```

```json
{
  "username": "admin",
  "password": "admin-password",
  "role": "ADMIN"
}
```

Expected: `201 Created`.

## 8. Prove protected routes reject anonymous requests

```http
GET /products
```

Expected: `401 Unauthorized`.

```json
{
  "status": "fail",
  "message": "Token tidak ditemukan"
}
```

Explain: no Bearer token means authentication cannot identify the caller.

## 9. Log in as the regular user

```http
POST /authentications
Content-Type: application/json
```

```json
{
  "username": "student",
  "password": "student-password"
}
```

Expected: `201 Created` with `accessToken` and `refreshToken`. Save the access token in the HTTP client as `accessToken`.

The JWT payload includes user `id` and `role`. Do not store passwords or other secrets in a JWT payload.

## 10. Read products with a valid token

```http
GET /products
Authorization: Bearer {{accessToken}}
```

Expected: `200 OK`.

`GET /products` uses `authenticate`, so any authenticated role can read products.

## 11. Show authorization failure

Use the regular user token:

```http
POST /products
Authorization: Bearer {{accessToken}}
Content-Type: application/json
```

```json
{
  "name": "Running Shoes",
  "description": "Running shoes for daily training",
  "category": "Shoes",
  "price": 500000,
  "brand": "Local"
}
```

Expected: `403 Forbidden`.

```json
{
  "status": "fail",
  "message": "Anda tidak memiliki akses ke resource ini"
}
```

Explain: token is valid, so authentication passed. Role `USER` is not allowed to create products, so authorization failed.

## 12. Log in as admin and create a product

Log in again with `admin` credentials. Replace `accessToken` with admin access token.

Repeat `POST /products` from step 11.

Expected: `201 Created`.

The route runs middleware in this order:

```js
router.post('/', authenticate, authorize('ADMIN'), controller.postProductHandler);
```

1. `authenticate` verifies Bearer token signature and exposes token claims on `req.auth.credentials`.
2. `authorize('ADMIN')` checks the role from those claims.
3. Controller runs only after both checks pass.

## 13. Read protected user data

```http
GET /users/USER_ID
Authorization: Bearer {{accessToken}}
```

Expected: `200 OK` with any valid token.

This route demonstrates authentication only. It does not implement ownership checks, so it is not an example of per-user privacy enforcement.

## 14. Show invalid token handling

Change one character in the access token, then repeat:

```http
GET /products
Authorization: Bearer MODIFIED_TOKEN
```

Expected: `401 Unauthorized` with `Token tidak valid`.

`jwt.verify` rejects the modified token because its signature no longer matches the server secret.

## Route access matrix

| Route | Authentication | Authorization |
| --- | --- | --- |
| `POST /users` | Public | None |
| `POST /authentications` | Public | None |
| `PUT /authentications` | Refresh token | None |
| `DELETE /authentications` | Refresh token | None |
| `GET /users/:id` | Access token | Any authenticated user |
| `GET /products` | Access token | Any authenticated user |
| `POST /products` | Access token | `ADMIN` only |

## Key files

| File | Purpose |
| --- | --- |
| `solutions/src/middleware/authMiddleware.js` | JWT authentication and role authorization middleware. |
| `solutions/src/api/products/routes.js` | Applies authentication and `ADMIN` authorization to product routes. |
| `solutions/src/api/users/routes.js` | Applies authentication to protected user lookup. |
| `solutions/src/api/authentications/controller.js` | Logs users in and issues tokens. |
| `solutions/src/tokenize/TokenManager.js` | Signs and verifies JWTs. |

## Refresh token note

`PUT /authentications` creates a renewed access token. The role claim must remain in that new token for role-based authorization to work. Current solution includes the role when it renews the token.

## Cleanup

For Docker PostgreSQL:

```bash
docker stop ilt-postgres
docker rm ilt-postgres
```
