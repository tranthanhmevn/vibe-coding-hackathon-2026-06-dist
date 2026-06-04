# Original User Request

## Initial Request — 2026-06-04T14:53:59+07:00

An incremental development of a meeting note-taking application addressing core user feedback (date display bugs, note deletion safety, tags organization, full-text body search, markdown export, and UI layout protection) using an AI-driven multi-agent system to support continuous, scaleable growth.

Working directory: `/Users/tranthanh/.gemini/antigravity/worktrees/vibe-coding-hackathon-2026-06-dist/design-multi-agent-system`
Integrity mode: development

## Requirements

### R1. Fix Date Display Offset Bug
Correct the meeting date display timezone/offset logic. Meetings created in the early morning (07:00–09:00 JST) should show the correct date in the list view. The date must be displayed in the client's local timezone.

### R2. Note Delete Confirmation
Add a confirmation step/modal before deleting a meeting note to prevent accidental, irreversible deletion.

### R3. Tagging and Filtering System
Allow users to associate multiple tags with a meeting note. Users must be able to filter the list view by selecting a specific tag.

### R4. Full-Text Search inside Note Body (Advanced)
Implement search functionality that searches through the note body/content.
- Support pagination for search results.
- Highlight the matched query terms in the search results preview.

### R5. Markdown Export
Allow exporting meeting notes into Markdown format:
- Support downloading the note as a `.md` file.
- Support copying the markdown content to the clipboard.

### R6. Long Title Layout Protection
Handle extremely long meeting titles gracefully in the list view layout so that they do not break columns or cause horizontal scrolling.

## Verification Plan

### Automated / Programmatic Tests
- The agent team must create an integration test script (using Node/TS or standard test frameworks) to verify the backend API endpoints for:
  - Search pagination and highlighting.
  - Multi-tag creation and filtering.
  - Date offset persistence.
- Optional: E2E Playwright/Cypress test verifying the UI components behavior.

### Manual Verification
- Verify locally by starting the dev server.
- Open browser and check:
  - The timezone display when browser is configured to different timezone offsets.
  - Delete button displays a confirmation modal/dialog and doesn't delete until confirmed.
  - Tags can be added, and filtering displays only matching notes.
  - Search query yields paginated results with text highlighting.
  - Download file and copy clipboard buttons work for Markdown export.
  - Extremely long title (e.g. 150+ chars) wraps or truncates gracefully without causing horizontal scroll.

## Acceptance Criteria

### Correctness & Reliability
- [ ] List view displays correct meeting dates adjusted to browser's local timezone.
- [ ] Deletion of a note is blocked until the user confirms the action via a modal or dialog.
- [ ] Meeting notes support multiple tags; selecting a tag in the filter list correctly narrows down the visible notes.
- [ ] Search query in note body works, matches substring, supports pagination, and highlights the query keyword in the result preview.
- [ ] Note detail page has buttons to download note as a `.md` file and copy markdown to clipboard.
- [ ] List view layout remains clean and fully visible (no horizontal scrollbar or misaligned columns) even with a title length of 130+ characters.
