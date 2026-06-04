# App Codebase Guide

This file helps an AI agent understand the application before changing code.

The app is a meeting notes product with a web frontend, API backend, and PostgreSQL database.

## Runtime

The app runs through Docker Compose:

```bash
cd app
docker compose up --build
```

Services:

- Web: `http://localhost:3000`
- API: `http://localhost:4000`
- API health: `http://localhost:4000/health`
- Database: PostgreSQL on host port `5433`

The first run installs dependencies inside Docker volumes. Seed data is inserted by the API container when the database is empty.

## Directory Map

```text
app/
├── docker-compose.yml
├── .env.example
├── README.vi.md
├── api/
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   └── src/
│       ├── index.ts
│       ├── lib/db.ts
│       └── routes/meetings.ts
└── web/
    ├── Dockerfile
    ├── package.json
    ├── next.config.js
    ├── tailwind.config.ts
    ├── app/
    │   ├── layout.tsx
    │   ├── page.tsx
    │   ├── globals.css
    │   └── meetings/
    │       ├── new/page.tsx
    │       └── [id]/
    │           ├── page.tsx
    │           └── edit/page.tsx
    └── lib/
        ├── api.ts
        └── types.ts
```

## Architecture

Frontend:

- Next.js App Router.
- Client-side pages fetch from the Express API.
- Tailwind CSS is used for styling.
- Shared frontend types live in `app/web/lib/types.ts`.
- API client helpers live in `app/web/lib/api.ts`.

Backend:

- Express server in `app/api/src/index.ts`.
- Meeting CRUD routes in `app/api/src/routes/meetings.ts`.
- Prisma client wrapper in `app/api/src/lib/db.ts`.
- Prisma schema in `app/api/prisma/schema.prisma`.

Database:

- PostgreSQL.
- Main model is `Meeting`.
- Seed records live in `app/api/prisma/seed.ts`.

## Current Data Model

The core meeting fields are:

- `id`
- `title`
- `body`
- `meetingDate`
- `createdAt`
- `updatedAt`

Before changing schema:

1. Confirm the task really requires persistence changes.
2. Update `app/api/prisma/schema.prisma`.
3. Update API route behavior.
4. Update frontend types and forms.
5. Run Prisma commands inside the API container.
6. Record the schema decision and commands in the active task context.

This repository intentionally uses `prisma db push` for local schema changes:

Schema update commands:

```bash
docker compose exec api npx prisma db push --accept-data-loss
docker compose exec api npx prisma generate
```

In a production project, prefer Prisma migrations instead of `db push` so schema history is reviewable and repeatable. If a task uses `db push` here, note in the task context that a production migration would be required outside this project environment.

## Key Code Entry Points

Use this map when opening a task:

- Meeting list UI: `app/web/app/page.tsx`
- Meeting detail UI: `app/web/app/meetings/[id]/page.tsx`
- Meeting create form: `app/web/app/meetings/new/page.tsx`
- Meeting edit form: `app/web/app/meetings/[id]/edit/page.tsx`
- Frontend API calls: `app/web/lib/api.ts`
- Frontend meeting type: `app/web/lib/types.ts`
- API server setup: `app/api/src/index.ts`
- Meeting API routes: `app/api/src/routes/meetings.ts`
- Database client: `app/api/src/lib/db.ts`
- Database schema: `app/api/prisma/schema.prisma`
- Seed data: `app/api/prisma/seed.ts`

## API Overview

Current API endpoints:

- `GET /health`
- `GET /api/meetings`
- `GET /api/meetings/:id`
- `POST /api/meetings`
- `PUT /api/meetings/:id`
- `DELETE /api/meetings/:id`

When changing API behavior:

1. Keep existing behavior compatible unless the task requires a breaking change.
2. Update `app/web/lib/api.ts` to match backend changes.
3. Update `app/web/lib/types.ts` if response shapes change.
4. Smoke test frontend flows that depend on the endpoint.

## Frontend Patterns

Existing pages are simple client components using:

- `useState`
- `useEffect`
- `next/link`
- `next/navigation`
- Tailwind utility classes

When modifying UI:

- Keep controls simple and consistent with existing pages.
- Avoid adding a new component system unless the task clearly benefits.
- Preserve basic loading and error states.
- Ensure long text does not break layout.
- Keep forms usable with keyboard and labels.

## Backend Patterns

The meeting router currently performs direct Prisma calls.

When modifying backend logic:

- Keep route behavior easy to read.
- Add validation only as much as the active task requires.
- Handle not-found cases explicitly when relevant.
- Avoid broad service-layer refactors during scoped feature work.

## Date And Time Caution

Meeting dates are stored as `DateTime`.

Before changing date behavior:

- Inspect both display formatting and form submission.
- Be careful with `new Date("YYYY-MM-DD")`, `toISOString()`, and timezone conversion.
- Keep list and detail display consistent.
- Record assumptions about the product timezone in the active task context.

## Search And Filtering Caution

Before adding search or filters:

- Decide whether filtering belongs in API, frontend, or both.
- Keep default list behavior unchanged when no filter is active.
- Preserve sort order unless the task requires changing it.
- Document performance assumptions in the active task context.

## Verification

The project currently has build scripts but no dedicated test script or test framework in `app/api/package.json` or `app/web/package.json`.

Fast checks:

```bash
curl http://localhost:4000/health
curl http://localhost:4000/api/meetings
```

Build/type checks:

```bash
cd app/api
npm run build
```

```bash
cd app/web
npm run build
```

Manual smoke tests:

- List loads.
- Empty state still works if applicable.
- Meeting detail loads.
- Create meeting works.
- Edit meeting works.
- Delete flow works.
- Changed feature works for normal and edge inputs.
- Browser console has no obvious runtime errors.

## Unit Test Guidance

All unit tests or replication scripts must reside within the mounted folders of the respective service and run inside the Docker containers (as defined in `app/docker-compose.yml`):
- Frontend (`web` service): place tests under `app/web/tests/` and run using `docker compose exec web node tests/<test-name>.js`.
- Backend (`api` service): place tests under `app/api/tests/` and run using `docker compose exec api node tests/<test-name>.js`.
Do not place tests outside these mounted folders, as they will not be available in the container environment.

Add a small unit test when the task changes logic that can be isolated without a browser or database.

Good candidates:

- Date formatting helpers.
- Search or filter helpers.
- Tag parsing helpers.
- Markdown generation helpers.
- Validation helpers.

Preferred approach:

1. Extract logic into a small pure helper only if it keeps the production code clear.
2. Test the helper directly.
3. Keep the test focused on the behavior changed by the active task.
4. Record the test command and result in the task context.

Because this repo does not currently include a test runner, do not add a large testing framework for a small task unless the human confirms the scope. If a lightweight test setup is needed, prefer the smallest project-local option (e.g. running scripts with `node tests/<name>.js` inside the container) and document it in the task context.

If no unit test is added:

- Run build/type checks and manual smoke tests.
- Record why the unit test was skipped.
- Include the untested risk in the task context.

## Change Discipline

For every code task:

1. Read `../AGENT.md`.
2. Open or update the task context file.
3. Inspect relevant files from the entry point map.
4. Make the smallest working change.
5. Add or update a small unit test when practical.
6. Verify the changed flow.
7. Update the task context with files changed and test results.

Do not use this file for task-specific brainstorming or product prioritization.
