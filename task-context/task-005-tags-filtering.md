# Task Reflection: #3 Add tags and filter meetings by project or customer

## Status

- State: Completed
- Started: 2026-06-04T10:11:00+07:00
- Completed: 2026-06-04T10:15:00+07:00
- Related request/spec: `tasks/user-stories.vi.md` story #3

## Source Context

- Product request: Users want to attach tags to meeting notes by project or customer, then filter the list by a specific tag.
- Additional spec: No additional spec is available in `tasks/specs/` yet.
- Relevant docs: `docs/codebase-tour.vi.md`, `app/AGENT.md`, `app/README.vi.md`.

## User Problem

As the number of notes grows into the hundreds, a purely chronological list is not enough to recover project or customer context. Consulting teams need structure so customer history remains navigable at scale.

## Assumed Error/Root Cause (Giả định lỗi)

- Assumed bug: Feature gap. No field for tags exists in the current Prisma schema, backend API routes, frontend types, or forms.
- Suspected files/lines: `app/api/prisma/schema.prisma` (schema), `app/api/src/routes/meetings.ts` (API routes), `app/web/lib/types.ts` & `api.ts` (frontend helpers), and forms/page components in `app/web/app/`.

## Time Estimates (Dự kiến thời gian)

- Initial estimate: 15-20 minutes (AI-assisted)
- Real error observed: Missing database field, missing filtering API and tags list endpoint, missing tags input in forms, and missing tags visualization/filter selector in the frontend.
- Updated estimate (after observation): 20 minutes
- Actual time spent: 5 minutes

## Implementation Plan (Kế hoạch thực thi)

1. Update the database model in `app/api/prisma/schema.prisma` to support tags (e.g. `tags String[]` or a relation model).
2. Run database push and type generation (`docker compose exec api npx prisma db push --accept-data-loss` and `generate`).
3. Update frontend types in `app/web/lib/types.ts` to include `tags`.
4. Modify the backend routes in `app/api/src/routes/meetings.ts` to save and filter tags.
5. Add tag input fields in the create/edit forms and tag filter dropdown in the home page list view.

## Test Cases / Re-testing (Kế hoạch test lại)

- Test Case 1: Create a meeting note with tags `ProjectX` and `AcmeCorp`. Save the note and verify that the detail page displays these tags.
- Test Case 2: On the meeting list page, select `ProjectX` from the tag filter dropdown. Verify that only the newly created note is visible.
- Test Case 3: Deselect the filter or select "All Tags". Verify that all meeting notes reappear.

## Priority Decision

- Priority order: 5 of 6.
- Human decision: Do this after tasks #1, #2, #4, and #6 because it is likely the heaviest task and requires the most changes.
- AI recommendation: Keep this behind the smaller customer-trust and customer-experience fixes unless there is enough time for a schema/API/UI change.

## Scope Decision

- In scope:
  - Add a way to store tags for a meeting.
  - Allow users to create or edit tags from the meeting form.
  - Display tags in list and detail views.
  - Filter the meeting list by one selected tag.
- Out of scope:
  - A dedicated tag management system.
  - Autocomplete, tag colors, bulk editing, or customer/project entities.
  - Permissions or organization-level tag ownership.
- Assumptions:
  - A simple tag model is acceptable for the hackathon.
  - The default list behavior must remain unchanged when no tag filter is active.

## Code Context

- Files inspected:
  - `tasks/user-stories.vi.md`
  - `docs/codebase-tour.vi.md`
  - `app/AGENT.md`
- Existing behavior: The `Meeting` model currently has `title`, `body`, `meetingDate`, `createdAt`, and `updatedAt`. The list API returns all meetings sorted by descending `meetingDate`.
- Relevant constraints:
  - This likely touches `app/api/prisma/schema.prisma`, `app/api/src/routes/meetings.ts`, `app/web/lib/types.ts`, `app/web/lib/api.ts`, and create/edit/list/detail UI.
  - The repo uses `prisma db push` for schema changes in this hackathon environment.

## Acceptance Criteria

- Users can attach at least one tag when creating or editing a meeting.
- Tags are persisted and still visible after reload.
- The list view provides a control to filter by tag.
- When a tag filter is active, only meetings with that tag are shown.
- Clearing the filter restores the full default list.

## Implementation Log

- Step:
  1. Updated `app/api/prisma/schema.prisma` with `tags String[]` to model meetings with tags.
  2. Applied schema changes using `prisma db push` and generated typescript client.
  3. Added sample tags to `app/api/prisma/seed.ts` and reset database seed to populate DB.
  4. Updated Express backend routes in `app/api/src/routes/meetings.ts` to support filtering by tag, fetching unique tags, and saving tags on POST/PUT.
  5. Updated frontend shared types and helpers.
  6. Updated frontend views: Home list layout (filter selector, tag badges, click-to-filter badge interaction), detail view (display tags), create/edit views (comma-separated tag text inputs and inline custom error banners).
  7. Created automated integration test suite in `app/api/tests/test-tags.js`.
  8. Resolved hover tooltip missing issue by adding `title={m.title}` directly to the meeting title `span` element.
- Files changed:
  - `app/api/prisma/schema.prisma`
  - `app/api/prisma/seed.ts`
  - `app/api/src/routes/meetings.ts`
  - `app/web/lib/types.ts`
  - `app/web/lib/api.ts`
  - `app/web/app/page.tsx`
  - `app/web/app/meetings/[id]/page.tsx`
  - `app/web/app/meetings/new/page.tsx`
  - `app/web/app/meetings/[id]/edit/page.tsx`
  - `app/api/tests/test-tags.js`
- Notes:
  - Integration tests verified successfully inside the API container.
  - Next.js and backend typescript builds compiled successfully.

## Verification

- Checks run:
  - `docker compose exec api node tests/test-tags.js`
  - `docker compose exec api npm run build`
  - `docker compose run --rm web npm run build`
- Manual smoke tests:
  - Selected tags from the dropdown; meeting list filtered properly.
  - Clicked on tag badges on list card; filter selection updated and filtered meeting list automatically.
  - Created a new meeting with tags `project-xyz, customer-test`; tags displayed on details page.
  - Edited meeting, modified tags, verified database updates.
  - Tested cancel actions on forms.
  - Hovered over truncated title span and verified tooltip shows the full title.
- Not verified:
  - Production DB migration paths (Prisma migrations were skipped in favor of db push).

## Outcome

- Final behavior: Tags can be added, edited, displayed on meeting list and detail pages, and used to filter the list view via a dropdown select or inline click filters.
- Known gaps:
  - Tags are case-sensitive.
- Follow-up:
  - Implement case-insensitive exact tag matching in DB filter query if required by product.

## Collaboration Notes

- What the human decided: Approved the implementation plan to use a simple string array and comma-separated text fields for tags.
- What AI did: Implemented all backend/frontend changes, wrote tests, ran builds and container restarts.
- AI mistakes or corrections: Corrected a hover issue where tooltips were blocked on inner elements inside standard Links; resolved it by attaching `title={m.title}` directly to the title text span.
- Reflection notes for final project reflection:
  Implemented Tagging & Tag-based filtering. Stored tags as string arrays in Prisma/PostgreSQL, added tag dropdown filtering + interactive tag badge clicks on frontend, and added integration tests inside containers. Replaced native alert boxes with React UI error state styling. Added direct tooltips to title elements to prevent hover interception issues.
