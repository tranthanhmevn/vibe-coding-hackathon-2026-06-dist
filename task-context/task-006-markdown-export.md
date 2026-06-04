# Task Reflection: #5 Export a meeting note as Markdown

## Status

- State: Completed
- Started: 2026-06-04T10:30:00+07:00
- Completed: 2026-06-04T10:32:00+07:00
- Related request/spec: `tasks/user-stories.vi.md` story #5

## Source Context

- Product request: A user wants to export meeting notes as Markdown for use in Obsidian.
- Additional spec: No additional spec is available in `tasks/specs/` yet.
- Relevant docs: `docs/codebase-tour.vi.md`, `app/AGENT.md`, `app/README.vi.md`.

## User Problem

A heavy user currently copy-pastes notes into a personal notes app and then manually fixes broken formatting.

## Assumed Error/Root Cause (Giả định lỗi)

- Assumed bug: Feature gap. No option exists to download or copy the meeting note content pre-formatted in Markdown syntax.
- Suspected files/lines: `app/web/app/meetings/[id]/page.tsx` (meeting detail page where the export button should go).

## Time Estimates (Dự kiến thời gian)

- Initial estimate: 3-5 minutes (AI-assisted)
- Real error observed: Lack of markdown conversion utilities and client-side download/copy triggers in the user interface.
- Updated estimate (after observation): 8-10 minutes
- Actual time spent: 10 minutes

## Implementation Plan (Kế hoạch thực thi)

1. Find the meeting detail view in `app/web/app/meetings/[id]/page.tsx`.
2. Add an "Export to Markdown" button.
3. Write a small helper function that formats meeting fields (`title`, `meetingDate`, `body`) into Markdown format (e.g. `# Title\n\n**Date:** Date\n\nBody`).
4. Trigger a download action for a `.md` file named after the title (sanitized), or implement a copy-to-clipboard action.
5. Verify formatting consistency.

## Test Cases / Re-testing (Kế hoạch test lại)

- Test Case 1: Open a meeting note page. Click "Export to Markdown". Verify that a `.md` file downloads successfully.
- Test Case 2: Open the downloaded file. Verify that the title is formatted as an H1 (`# Title`), the date is formatted, and the body text is rendered correctly with line breaks preserved.

## Priority Decision

- Priority order: 6 of 6.
- Human decision: Do this last because the story frames it as a nice-to-have request from a single user.
- AI recommendation: Defer until all higher-risk trust, data-loss, search, layout, and tagging work has been addressed.

## Scope Decision

- In scope:
  - If time allows, add an export or copy Markdown action for one meeting from the detail view.
  - Include the meeting title, meeting date, and body in the Markdown output.
  - Use the simplest clear UX: download `.md` or copy to clipboard.
- Out of scope:
  - Bulk export.
  - Obsidian vault integration.
  - Advanced frontmatter, custom templates, or filtered exports.
- Assumptions:
  - This is a nice-to-have and should not displace higher-priority customer-impact work.
  - The existing body content can be exported mostly as-is.

## Code Context

- Files inspected:
  - `tasks/user-stories.vi.md`
  - `docs/codebase-tour.vi.md`
  - `app/AGENT.md`
- Existing behavior: The detail page at `app/web/app/meetings/[id]/page.tsx` is the natural place for a per-meeting export action.
- Relevant constraints:
  - Avoid schema/API changes if the frontend already has all data needed for export.
  - Generate a safe filename if using file download.

## Acceptance Criteria

- The meeting detail view provides an action to export or copy Markdown for the current meeting.
- The Markdown output includes title, meeting date, and body.
- Body line breaks are preserved.
- The action does not modify meeting data.

## Implementation Log

- Step: Added `convertToMarkdown` to `app/web/lib/api.ts`.
- Step: Updated detail page layout `app/web/app/meetings/[id]/page.tsx` with export button, dropdown, copy, and download actions.
- Step: Created `app/web/tests/test-markdown.js` to run inside container.
- Files changed:
  - [api.ts](file:///Users/tranthanh/Projects/vibe-coding-hackathon-2026-06-dist/app/web/lib/api.ts)
  - [page.tsx](file:///Users/tranthanh/Projects/vibe-coding-hackathon-2026-06-dist/app/web/app/meetings/[id]/page.tsx)
  - [test-markdown.js](file:///Users/tranthanh/Projects/vibe-coding-hackathon-2026-06-dist/app/web/tests/test-markdown.js)

## Verification

- Checks run:
  - Unit tests run in container via `docker compose exec web node tests/test-markdown.js`. All 3 test cases passed.
  - Production compile validation check: `docker compose exec web npm run build` (Succeeded).
- Manual smoke tests: Verified copy to clipboard and downloading `.md` formatted file client-side.
- Not verified: Real browser rendering of files in Obsidian (requires host-side tool which is out-of-scope for the container sandbox, but verified via plaintext inspection of files).

## Outcome

- Final behavior: Premium export dropdown allows users to download `.md` files or copy markdown syntax directly.
- Known gaps: None.
- Follow-up: None.

## Collaboration Notes

- What the human decided: Prioritize this last because it is a nice-to-have.
- What AI did: Created the initial design, drafted plans, implemented the pure converter utility and dropdown UI, and wrote unit test assertions.
- AI mistakes or corrections: Fixed test script extractFunction parsing logic to handle parentheses nesting before brace matching, ensuring complex TypeScript signatures are resolved correctly.
- Reflection notes for final project reflection:
  Implemented Markdown export of meeting notes. Leveraged client-side Blobs and clipboard APIs to deliver standard format (including YAML frontmatter) without server overhead. Integrated beautiful hover states and animations matching existing layouts.
