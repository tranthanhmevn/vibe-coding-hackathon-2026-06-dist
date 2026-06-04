# Project: Meeting Note-Taking Application

## Architecture
The application consists of a Next.js frontend and an Express backend with Prisma ORM connecting to a PostgreSQL database.

- **Frontend**: Next.js App Router (React components running client-side).
- **Backend API**: Express server running on port 4000.
- **Database**: PostgreSQL on port 5433 (via Docker container).

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| 1 | DB Schema & Seed | Implement Tag model and implicit many-to-many relationship with Meeting. Update seeds. | None | DONE |
| 2 | Backend API | Implement routes for Tagging, Search pagination/filtering, and Date offset logic in Express. | M1 | DONE |
| 3 | Frontend Core Layout & Dates | Fix date local formatting, delete confirmation modal, and long title line wrapping. | M2 | DONE |
| 4 | Frontend Search & Tagging | Implement UI tag selector, tag filter list, paginated search, body highlights, and markdown export/copy. | M3 | DONE |
| 5 | E2E Integration & Verification | Pass 100% of the E2E test suite. Run Adversarial Coverage Hardening (Challenger) and Forensic Audit. | M4 | DONE |

## Interface Contracts
### `GET /api/meetings`
- **Query parameters**:
  - `search` (string, optional) - search string inside note body.
  - `tag` (string, optional) - filter meetings by tag name.
  - `page` (number, default: 1) - page number.
  - `limit` (number, default: 5) - page size.
- **Response status**: 200 OK
- **Response body**:
  ```json
  {
    "meetings": [
      {
        "id": "string",
        "title": "string",
        "body": "string",
        "meetingDate": "string (ISO Date)",
        "createdAt": "string",
        "updatedAt": "string",
        "tags": [{ "id": "string", "name": "string" }]
      }
    ],
    "total": 12,
    "page": 1,
    "limit": 5
  }
  ```

### `GET /api/meetings/tags`
- **Query parameters**: none
- **Response status**: 200 OK
- **Response body**:
  ```json
  [
    { "id": "string", "name": "string" }
  ]
  ```

### `POST /api/meetings` & `PUT /api/meetings/:id`
- **Request body**:
  ```json
  {
    "title": "string",
    "body": "string",
    "meetingDate": "string (ISO Date)",
    "tags": ["tag1", "tag2"]
  }
  ```
- **Response status**: 200 OK / 201 Created
- **Response body**: Meeting object with tags.

## Code Layout
- Frontend views: `app/web/app/**/*.tsx`
- Frontend API Client: `app/web/lib/api.ts`
- Backend API Routes: `app/api/src/routes/meetings.ts`
- Backend DB Schema: `app/api/prisma/schema.prisma`
- Integration / E2E Tests: `app/api/src/tests/` and/or `app/web/e2e/` (if any)
