# E2E Test Infra: Meeting Note-Taking Application

## Test Philosophy
- Opaque-box, requirement-driven. No dependency on implementation design.
- Methodology: Category-Partition + BVA + Pairwise + Workload Testing.

## Feature Inventory
| # | Feature | Source (requirement) | Tier 1 | Tier 2 | Tier 3 |
|---|---------|---------------------|:------:|:------:|:------:|
| 1 | Date Display Bug Fix | ORIGINAL_REQUEST R1 | 5 | 5 | ✓ |
| 2 | Note Delete Confirmation | ORIGINAL_REQUEST R2 | 5 | 5 | ✓ |
| 3 | Tagging and Filtering | ORIGINAL_REQUEST R3 | 5 | 5 | ✓ |
| 4 | Full-Text Search inside Note Body | ORIGINAL_REQUEST R4 | 5 | 5 | ✓ |
| 5 | Markdown Export | ORIGINAL_REQUEST R5 | 5 | 5 | ✓ |
| 6 | Long Title Layout Protection | ORIGINAL_REQUEST R6 | 5 | 5 | ✓ |

## Test Case Plans

### Feature 1: Date Display Bug Fix (R1)
#### Tier 1: Core Functionality (Happy Path)
- **TC-F1-T1-01**: Verify meeting created at early morning (e.g. 08:00 JST / 23:00 UTC previous day) renders the correct local date (today's date) in JST browser session.
- **TC-F1-T1-02**: Verify timezone shifts: Create note at 08:00 JST, open app in UTC timezone, and verify date shifts to previous day.
- **TC-F1-T1-03**: Verify meeting created in late evening JST (e.g. 23:30 JST) displays correct today's date in local list view.
- **TC-F1-T1-04**: Verify date formatting conforms to user-friendly local date standard format (YYYY-MM-DD) or fallback locale formatting.
- **TC-F1-T1-05**: Verify that dynamic change of client-side locale/timezone via browser settings results in immediate correct date conversion.

#### Tier 2: Boundary & Exception Handling
- **TC-F1-T2-01**: Boundary case exactly at midnight UTC (00:00:00 UTC). Verify JST client shows it on the correct next day (+9 hrs, 09:00:00 JST) and UTC-5 client shows it on the previous day.
- **TC-F1-T2-02**: Boundary case exactly at 23:59:59 UTC. Verify JST client shows correct date shift, and UTC-5 client shows corresponding local day.
- **TC-F1-T2-03**: Verify date display during Daylight Saving Time (DST) transition periods (e.g. British Summer Time start/end or US Eastern Time shift).
- **TC-F1-T2-04**: Handle malformed date values in API response (e.g. empty string or invalid ISO string) by rendering a safe fallback text (e.g. "N/A" or "Invalid Date") without crashing the list UI.
- **TC-F1-T2-05**: Leap Day boundary verification: Create meeting on Feb 29, 2024, and verify it displays correctly across different international timezones.

---

### Feature 2: Note Delete Confirmation (R2)
#### Tier 1: Core Functionality (Happy Path)
- **TC-F2-T1-01**: Click delete button on a meeting note card. Verify that a confirmation modal overlay appears on top of the view.
- **TC-F2-T1-02**: Open confirmation modal, click "Cancel" button. Verify the modal closes and the note remains present in the list view.
- **TC-F2-T1-03**: Open confirmation modal, click "Delete/Confirm" button. Verify the modal closes, note is deleted via API, and disappears from the UI.
- **TC-F2-T1-04**: Verify modal warning content exists (e.g., "Are you sure you want to delete this note? This action cannot be undone.").
- **TC-F2-T1-05**: Open confirmation modal, press Escape key. Verify modal dismisses and the note is not deleted.

#### Tier 2: Boundary & Exception Handling
- **TC-F2-T2-01**: Prevent double-deletion: Rapidly double-click the Delete button on the note card. Verify only a single confirmation modal is spawned.
- **TC-F2-T2-02**: Click outside modal backdrop: Verify clicking the semi-transparent overlay backdrop closes the modal and cancels deletion.
- **TC-F2-T2-03**: Handle stale data: Try to delete a note that was already deleted by another browser tab or session. Verify confirm action returns a clear error toast ("Note not found") instead of crashing the UI.
- **TC-F2-T2-04**: Focus management / Trap: Verify that when the delete modal is open, keyboard Focus (Tab/Shift-Tab) is trapped within the modal actions and cannot leak to background layout.
- **TC-F2-T2-05**: Keyboard accessibility: Verify pressing Enter key while focusing "Cancel" closes the modal, and pressing Enter on "Delete" confirms the deletion.

---

### Feature 3: Tagging and Filtering (R3)
#### Tier 1: Core Functionality (Happy Path)
- **TC-F3-T1-01**: Create a note with multiple tags (e.g. "meeting", "retro"). Verify tags render as badges on the note in the list.
- **TC-F3-T1-02**: Select a tag from the sidebar filter list (e.g. "retro"). Verify the note list is filtered to display only notes with that tag.
- **TC-F3-T1-03**: Edit a note to add a new tag and delete an existing tag. Verify the changes persist in the database and list view.
- **TC-F3-T1-04**: Click "Clear Filters" or deselect the active filter tag. Verify the note list updates to show all notes.
- **TC-F3-T1-05**: Create a note with a brand new tag. Verify that the new tag immediately appears in the global tag filter list.

#### Tier 2: Boundary & Exception Handling
- **TC-F3-T2-01**: High tag density: Add 15 tags to a single note. Verify they wrap cleanly into multiple lines on both list card and detail views without clipping.
- **TC-F3-T2-02**: Tag case-sensitivity: Verify tags "API" and "api" are either normalized or treated as separate filters consistently based on specification.
- **TC-F3-T2-03**: Tags with special/Unicode characters: Create tags like "C++", "R&D", "sprint/1", and "会議". Verify filtering still matches notes accurately.
- **TC-F3-T2-04**: Orphan tags cleanup: Delete the last note containing a unique tag. Verify the tag list updates (either removes the tag or handles it with zero count).
- **TC-F3-T2-05**: URL direct access: Access filtered URL directly (e.g. `/?tag=retro`). Verify the list view loads pre-filtered.

---

### Feature 4: Full-Text Search inside Note Body (R4)
#### Tier 1: Core Functionality (Happy Path)
- **TC-F4-T1-01**: Input a keyword present in note bodies. Verify list returns matching notes.
- **TC-F4-T1-02**: Input a keyword not present in any note body. Verify "No notes found" empty state text is rendered.
- **TC-F4-T1-03**: Verify keyword occurrences are highlighted inside the note preview using standard CSS/HTML elements (e.g. `<mark>`).
- **TC-F4-T1-04**: Paginated results: Verify search results showing more than 5 notes render pagination buttons ("Next", "Previous") and show current page.
- **TC-F4-T1-05**: Click "Next Page" on search results. Verify list displays the next set of matching notes and active pagination number increments.

#### Tier 2: Boundary & Exception Handling
- **TC-F4-T2-01**: Case-insensitivity: Search "MEETING" when the database contains "meeting". Verify notes match and highlights are applied correctly.
- **TC-F4-T2-02**: Search with regex/special characters: Input query `.*`, `?`, `\`, `[]`. Verify backend SQL/ORM executes safely and returns literal character matches instead of crashing.
- **TC-F4-T2-03**: Pagination limits boundary: When on the last page of search results, verify the "Next" button is disabled and clicking it has no effect.
- **TC-F4-T2-04**: Highlight truncation: If the keyword is located late in a long note body, verify the preview truncates around the match to keep highlights visible.
- **TC-F4-T2-05**: Empty search text: Input space-only characters or empty text. Verify application strips whitespace and behaves as a query reset (shows all notes).

---

### Feature 5: Markdown Export (R5)
#### Tier 1: Core Functionality (Happy Path)
- **TC-F5-T1-01**: Click "Download Markdown" on a note's detail page. Verify browser downloads a `.md` file with the correct filename.
- **TC-F5-T1-02**: Open the downloaded `.md` file. Verify structured format includes title (`# Title`), meeting date, tags list, and body content.
- **TC-F5-T1-03**: Click "Copy Markdown" button. Verify clipboard content contains the identical Markdown representation.
- **TC-F5-T1-04**: Verify a toast/alert notification appears indicating successful clipboard copy.
- **TC-F5-T1-05**: Copy/Download a note with markdown structures in the body (e.g. lists, code blocks). Verify raw characters are exported exactly.

#### Tier 2: Boundary & Exception Handling
- **TC-F5-T2-01**: File name sanitization: Create note with title `Sprint Review / Retrospective - Jun'26: "Critical"?`. Verify download sanitizes characters into a filesystem-safe name (e.g. `sprint_review_retrospective_jun_26_critical.md`).
- **TC-F5-T2-02**: Empty sections: Export a note with empty body and no tags. Verify Markdown format has empty sections instead of displaying "undefined" or crashing.
- **TC-F5-T2-03**: Copy markdown fallback: Mock browser permission denial to access clipboard. Verify copy button displays fallback instruction or error message gracefully.
- **TC-F5-T2-04**: Gigantic note export: Verify exporting a note with extremely large body text (e.g. 100,000+ words) completes download and copies successfully.
- **TC-F5-T2-05**: Security/XSS escape: If body contains HTML script tags like `<script>alert(1)</script>`, verify markdown copy preserves it as raw text rather than executing it.

---

### Feature 6: Long Title Layout Protection (R6)
#### Tier 1: Core Functionality (Happy Path)
- **TC-F6-T1-01**: Create a note with a title length of 130 characters. Verify that the title does not overflow its card container in list view.
- **TC-F6-T1-02**: Inspect list view viewport size. Verify no horizontal scrollbar is introduced due to long titles.
- **TC-F6-T1-03**: Verify that columns and cards in the list grid remain aligned, and metadata (like tags, dates) does not overlap.
- **TC-F6-T1-04**: Verify the title wraps to multiple lines or uses standard CSS text-overflow ellipsis depending on styling design.
- **TC-F6-T1-05**: Verify resizing the browser window to standard mobile screen width (e.g. 375px) maintains layout integrity.

#### Tier 2: Boundary & Exception Handling
- **TC-F6-T2-01**: Long continuous string: Create title with a 150-char word without spaces (e.g. `A` repeated 150 times). Verify it breaks/wraps (`word-break: break-word` / `overflow-wrap: break-word`) or truncates, preventing layout blow-out.
- **TC-F6-T2-02**: Layout under heavy flex/grid compression: Display multiple notes with long titles in a flex container. Verify child elements maintain correct min-width constraints.
- **TC-F6-T2-03**: Bidirectional text layout: Create a long title mixed with Right-to-Left (RTL) languages like Arabic and Left-to-Right (LTR) languages. Verify no layout breakage.
- **TC-F6-T2-04**: HTML injection protection: Create a long title like `<h1 style="font-size:100px">Title</h1>`. Verify it renders literally and does not blow up title font size.
- **TC-F6-T2-05**: Extremes: Create title with 500+ characters. Verify layout remains functional and readable without page horizontal expansion.

---

### Tier 3: Pairwise Combinations
Using the Category-Partition method, we identify 5 key variables for notes data setup and action executions:
- **Title Length**: `Short` (10 chars), `Long` (140+ chars)
- **Date Timezone Shift**: `Early Morning` (08:00 JST / 23:00 UTC previous day), `Late Night` (23:00 JST / 14:00 UTC)
- **Tags**: `Empty` (no tags), `Multiple` (3+ tags)
- **Body Match Term**: `Contains` (matching search term), `Does not contain` (no matches)
- **Action**: `Export+Delete Confirm`, `Search+Filter+Delete Cancel`

Below is the pairwise orthogonal matrix covering all pairs of these variables in 8 combinations:

| Case ID | Title Length | Date Timezone Shift | Tags | Body Match Term | Action |
|---|---|---|---|---|---|
| **TC-T3-01** | Short | Early Morning | Empty | Contains | Export+Delete Confirm |
| **TC-T3-02** | Short | Late Night | Multiple | Does not contain | Search+Filter+Delete Cancel |
| **TC-T3-03** | Long | Early Morning | Multiple | Contains | Search+Filter+Delete Cancel |
| **TC-T3-04** | Long | Late Night | Empty | Does not contain | Export+Delete Confirm |
| **TC-T3-05** | Short | Early Morning | Multiple | Does not contain | Export+Delete Confirm |
| **TC-T3-06** | Short | Late Night | Empty | Contains | Search+Filter+Delete Cancel |
| **TC-T3-07** | Long | Early Morning | Empty | Does not contain | Search+Filter+Delete Cancel |
| **TC-T3-08** | Long | Late Night | Multiple | Contains | Export+Delete Confirm |

---

## Test Architecture

### Test Runner
- **Location**: The E2E tests are configured in `app/web/e2e/`.
- **Framework**: Playwright (or alternative selected E2E framework).
- **Invocation**: The tests are executed using:
  ```bash
  cd app/web && npx playwright test
  # or from project root
  npm run test:e2e
  ```
- **Pass/Fail Semantics**: The test runner returns exit code `0` on 100% test completion and assertion success. Any assertion failure, element timeout, or test crash returns a non-zero exit code.

### Test Case Format
- **Input Format**: Programmatically written test files inside `app/web/e2e/specs/` using TypeScript. Test fixtures are loaded from JSON databases or mock APIs.
- **Expected Output Format**: Checked via DOM assertion functions:
  ```typescript
  await expect(page.locator('.meeting-title')).toHaveText('...');
  await expect(page.locator('.delete-modal')).toBeVisible();
  ```

### Directory Layout
```
app/web/e2e/
├── specs/
│   ├── date-display.spec.ts
│   ├── delete-confirmation.spec.ts
│   ├── tagging-filtering.spec.ts
│   ├── full-text-search.spec.ts
│   ├── markdown-export.spec.ts
│   └── layout-protection.spec.ts
├── pages/
│   └── meeting-page.ts (Page Object Model design)
├── fixtures/
│   └── test-data.json (Sample notes/tags input data)
├── playwright.config.ts (Runner configuration)
└── package.json
```

---

## Real-World Application Scenarios (Tier 4)

### Scenario 1: The Scrum Master's Morning Sync (JST timezone)
- **Actor**: Tokyo-based Scrum Master.
- **Actions**:
  1. Open browser in `Asia/Tokyo` timezone.
  2. Create note at 08:30 AM local time titled "Daily Scrum - Team Alpha" with tags "daily", "sprint-2".
  3. Verify note date displays correctly as "2026-06-04" (local today) in the list.
  4. Search note body for specific issue block "unblocked by bob" and confirm search highlighting works.
  5. Copy the markdown of notes details to clipboard, and paste into team chat.

### Scenario 2: The Multi-Timezone Retro Review & Archive
- **Actor**: Global Product Owner in San Francisco (`America/Los_Angeles`).
- **Actions**:
  1. Open app to search retro notes created from Tokyo colleagues.
  2. Filter list by tag "retrospective".
  3. Page through search results (pagination checking).
  4. Find the correct notes (verifying date shifted correctly to SF timezone).
  5. Select note, download the `.md` file, and upload to the central documentation wiki.
  6. Delete the temporary notes by clicking "Delete" button, clicking "Confirm" in modal.

### Scenario 3: Bulk Clean-up & Confirmation Check
- **Actor**: QA Engineer cleaning up duplicate records.
- **Actions**:
  1. Search for duplicated notes using keyword "Draft - ".
  2. Open delete confirmation modal.
  3. Hit "Cancel" (verify note is not deleted).
  4. Open delete confirmation modal again.
  5. Hit "Confirm" (verify note is removed from index).
  6. Verify the total notes search count decreases and pagination UI updates dynamically.

### Scenario 4: The Power User Layout & Tag Stress-Test
- **Actor**: Product Admin loading extremely heavy content.
- **Actions**:
  1. Add a note with title length of 250 characters and 15 tags.
  2. Verify no scrollbars appear and layout aligns perfectly.
  3. Search the note using a keyword near the end of the 10,000-word body.
  4. Verify highlight snippet is cropped correctly and shown on page 1 of search.
  5. Click to copy markdown, and download the resulting file.

### Scenario 5: Dynamic Filtering & Session Resilience
- **Actor**: Developer working through multiple tickets.
- **Actions**:
  1. Filter by tag "incident".
  2. Search for "gateway-timeout".
  3. Verify only 1 page of results is displayed.
  4. Click on the note card. Copy the markdown content.
  5. Refresh browser window. Verify the filtered states or URLs keep the user context intact.

---

## Coverage Thresholds
- **Tier 1 (Core)**: >=5 test cases per feature.
- **Tier 2 (Boundaries)**: >=5 test cases per feature.
- **Tier 3 (Pairwise)**: All pairs of Title Length, Timezone Shift, Tag presence, Search keyword presence, and Action outcomes must be fully executed (accomplished in 8 combinations).
- **Tier 4 (Scenarios)**: >=5 realistic workload scenarios.
