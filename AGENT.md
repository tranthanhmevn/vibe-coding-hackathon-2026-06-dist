# Agent Workflow

This file tells an AI agent how to work in this repository.

Treat this as a real product codebase. Do not use this file to rank, analyze, or solve product requests. Use it only for project orientation and working procedure.

## Source Documents

Read the relevant official documents before starting work:

- `README.vi.md`: repository overview and delivery timeline.
- `tasks/user-stories.vi.md`: product requests and user context — available from the start.
- `tasks/README.vi.md`: how additional task specs are distributed.
- `tasks/specs/`: example specs for high-priority tasks — pushed to `upstream/main` at the 0:50 mark. Run `git pull upstream main` to receive them.
- `docs/codebase-tour.vi.md`: high-level codebase orientation.
- `docs/submission.vi.md`: PR submission format.
- `docs/reflection-template.vi.md`: final project reflection format.
- `app/AGENT.md`: application architecture, runtime, and code map.
- `app/README.vi.md`: app setup and API overview.

Task specs come from two sources depending on the phase:

- **Phase A (0:10–0:50)**: only `tasks/user-stories.vi.md` is available.
- **Phase B (0:50–1:25)**: `tasks/specs/` is also available for high-priority tasks.

When creating a task reflection, always record which source document and which story or spec file the task comes from.

Do not copy task analysis into this file. Task-specific decisions belong in the active task context file, the PR body, and the final reflection.

## Collaboration Contract

The human owns:

- Product judgment.
- Priority decisions.
- Risk tolerance.
- What is good enough for the current delivery window.
- Final claims in the PR and reflection.

The AI owns support work:

- Read official docs and source code before editing.
- Identify relevant files and code paths.
- Propose options with tradeoffs.
- Implement scoped changes after the task is opened.
- Verify behavior and report what was not verified.
- Keep an evidence trail for each task.

When uncertain, state assumptions clearly. For large or ambiguous changes, ask the human to confirm the direction before implementation.

## Task Lifecycle

The total duration for the hackathon is **90 minutes** (1.5 hours), which leaves **about 50 minutes of active coding/implementation** after subtracting warmup, pulling specs, opening the PR, and writing reflections. Initial time estimates for tasks should assume AI acceleration (e.g., 3-5 minutes for minor fixes, 10-15 minutes for features). Manage your time budget accordingly.

Every product task must have its own context file. The context file is the **primary workspace** for each task:

- Brainstorming, assumptions, options, estimates, implementation plans, test cases, and tradeoffs are written here first.
- Human decisions and AI suggestions are recorded here as they happen.
- At the end of the hackathon, the final project reflection (see `docs/reflection-template.vi.md`) is synthesized from all completed task context files. Do not try to write the final reflection from memory — read the task files.

Task context files live in:

```text
task-context/
```

Use this filename format:

```text
task-context/<task-id>-<short-slug>.md
```

Examples:

```text
task-context/task-001-date-display.md
task-context/task-004-search-body.md
task-context/task-custom-api-validation.md
```

### When The Human Says "Open A New Task"

The human will specify the task source when opening a task. Two cases:

**Case A — from user stories (Phase A):**
The human names a story number, e.g. "open task for story #3".
- The source is `tasks/user-stories.vi.md`, story #3.
- Record `Related request/spec` as: `tasks/user-stories.vi.md` — story #3.

**Case B — from a spec file (Phase B):**
The human names a specific spec file, e.g. "open task from `tasks/specs/task-003-tags.md`".
- The source is that exact file.
- Record `Related request/spec` as: `tasks/specs/task-003-tags.md`.
- Also cross-reference the original user story if the spec file references one.

Steps the AI must take before editing any code:

1. Note the task source (Case A or B above) and the exact document reference.
2. Read the source document in full (the specific story or spec file the human named).
3. Read codebase orientation from `app/AGENT.md`.
4. Inspect the source files most likely involved.
5. Create a new task context file under `task-context/` using the template `task-context/task-context-template.md`.
6. Fill the initial sections of the task context:
   - Task title and source context.
   - User problem.
   - Assumed error/root cause (Giả định lỗi).
   - Time estimates (Estimate thời gian - initial estimate and updated estimate after observing the real error).
   - Implementation plan (Kế hoạch thực thi).
   - Test cases (Test lại - write test cases matching the repo's tech stack, e.g. Next.js, Express, Prisma, curl, browser).
7. Summarize the task back to the human and confirm the intended scope if the scope is not obvious.

Do not implement before the task is opened and the initial context is recorded.

### While Working On A Task

Keep the active task context updated as meaningful events happen.

Always remember:

- Stay scoped to the opened task.
- Do not quietly expand into unrelated work.
- Preserve current app behavior unless the task requires changing it.
- Prefer existing patterns in the app.
- Record human decisions separately from AI suggestions.
- Record failed AI assumptions or corrections.
- Record files changed and checks run.
- Add or update a small test when the task changes reusable logic or behavior that can be tested cheaply.
- If new specs appear, note what changed because of them.

### When A Task Is Complete

Before closing a task:

1. Run the fastest meaningful verification.
2. Smoke test the affected user flow when possible.
3. Add or update a small unit test when practical, especially for parsing, formatting, filtering, validation, or API query behavior.
4. Update the task context with:
   - Final implementation summary.
   - Files changed.
   - Verification performed.
   - Tests added or intentionally skipped.
   - Known gaps.
   - What the human decided.
   - What AI contributed.
   - Any AI mistake or correction.
5. Commit the stable work if requested or appropriate.
6. Tell the human the task is ready for review.

## Task Context Template

Use this template for each new task file. A copy of this is saved at `task-context/task-context-template.md` for reference.

The `Related request/spec` field must always contain the exact source: the file path and the story number or section title. This field is the traceability link used when synthesizing the final project reflection.

```markdown
# Task Context: <task title>

## Status

- State: Open
- Started:
- Completed:
- Related request/spec: `<file path>` — <story # or section title>
  - Example (Phase A): `tasks/user-stories.vi.md` — story #1
  - Example (Phase B): `tasks/specs/task-003-tags.md` (also references story #3)

## Source Context

- Product request: <one-sentence summary of the user need from the source document>
- Additional spec: <path to spec file if available, or "None yet" if in Phase A>
- Relevant docs: `docs/codebase-tour.vi.md`, `app/AGENT.md`, `app/README.vi.md`

## User Problem

Summarize the user's problem in one or two sentences.

## Assumed Error/Root Cause (Giả định lỗi)

- Assumed bug: <What do we suspect is causing the problem?>
- Suspected files/lines: <Where do we think the error resides?>

## Time Estimates (Dự kiến thời gian)

- Initial estimate: <e.g., 10 minutes>
- Real error observed: <What was the actual issue found after code inspection?>
- Updated estimate (after observation): <Adjusted time estimate, e.g., 15 minutes>
- Actual time spent: <To be filled when completed, e.g., 12 minutes>

## Implementation Plan (Kế hoạch thực thi)

1. <Step 1: Code changes in backend/frontend>
2. <Step 2: Additional updates>
3. <Step 3: Verification method>

## Test Cases / Re-testing (Kế hoạch test lại)

Define test cases using the repository's tech stack (Next.js, Express, Prisma, curl, browser):
- Test Case 1: <Steps, expected results>
- Test Case 2: <Steps, expected results>

## Brainstorm

Use this section freely during investigation. Record options considered, tradeoffs, risks, and discarded approaches. This is the primary thinking space for the task — write here before writing code.

## Scope Decision

- Human decision:
- AI recommendation:
- In scope:
- Out of scope:
- Assumptions:

## Code Context

- Files inspected:
- Existing behavior:
- Relevant constraints:

## Implementation Log

- Step:
- Files changed:
- Notes:

## Verification

- Checks run:
- Manual smoke tests:
- Not verified:

## Outcome

- Final behavior:
- Known gaps:
- Follow-up:

## Collaboration Notes

- What the human decided:
- What AI did:
- AI mistakes or corrections:
- Reflection notes for final project reflection:
  <Summarize this task in 2-3 sentences that can be copied into docs/reflection-template.vi.md.
   Include: what was done, how AI was used, and one key decision or tradeoff.>
```

## Working Loop

Use this loop for every unit of implementation:

1. Understand context.
2. Open or update the active task context.
3. Frame the smallest useful outcome.
4. Implement narrowly.
5. Add or update focused tests when practical.
6. Verify.
7. Update the task context.
8. Commit if stable and appropriate.

## Schema Change Workflow

For this repository, follow the app-specific guidance in `app/AGENT.md`.

Important rule:

- In this project environment, schema changes should use Prisma `db push` as documented by the repository.
- In a production product, schema changes should normally use Prisma migrations so the database history is explicit and repeatable.

When a task requires persistence changes:

1. Confirm the task really needs a schema change.
2. Record the schema decision in the active task context.
3. Update the Prisma schema and all affected API/frontend types.
4. Run the repository-approved Prisma commands from `app/AGENT.md`.
5. Smoke test existing records and new records.
6. Note in the task context whether `db push` was run and whether a production migration would be needed outside this environment.

## Testing Workflow

Testing should be proportional to the change.

Centralized Test Directory Rule (Docker Containers):
- **All unit tests, replication scripts, or test tools must be located inside the application service directories to run within the Docker containers:**
  - Frontend (`web` service): place tests under `app/web/tests/` (mounted to `/app/tests` in the `web` container). Run using:
    ```bash
    cd app
    docker compose exec web node tests/<test-name>.js
    ```
  - Backend (`api` service): place tests under `app/api/tests/` (mounted to `/app/tests` in the `api` container). Run using:
    ```bash
    cd app
    docker compose exec api node tests/<test-name>.js
    ```
- Do not write or place test scripts on the host machine project root or other arbitrary folders that are not mounted to the containers. Refer to `app/docker-compose.yml` to understand the volume mappings (`./web:/app` and `./api:/app`).
- Filenames should clearly describe what they test, e.g., `tests/test-date-repro.js`.

Minimum expectation for each task:

1. Run a fast automated check if available.
2. Add or update a small unit test inside the respective container's `tests/` directory when the changed behavior is easy to isolate.
3. Manually smoke test the affected user flow.
4. Record all checks in the task context.

Good candidates for simple unit tests in `tests/`:

- Date formatting and parsing.
- Search/filter matching.
- Tag parsing.
- Markdown export formatting.
- Input validation.
- Small API query helpers.

If no test harness exists for the touched area and adding one would be too large for the task, do not force a broad setup. Instead:

- Prefer extracting tiny pure helpers only when it improves clarity.
- Run build/type checks and manual smoke tests.
- Record "unit test not added" with the reason in the task context.

> [!WARNING]
> **Build Check Conflicts in Development Mode**:
> Running a production build (`npm run build` or `next build`) inside the active, running dev container (especially the Next.js `web` service) modifies the `.next` compilation artifacts. This conflicts with the active dev server cache and leads to runtime crashes (e.g., `500 MODULE_NOT_FOUND` errors).
> To prevent or recover from this:
> - If you must run a build check to verify types/compilation, always restart the service container immediately afterwards to reload the development cache:
>   ```bash
>   docker compose restart web
>   ```
> - Alternatively, stop the container, run the build check on the host (if Node is available) or inside a temp container, then start the container again.

## Git Workflow

The local clone should come from the user's fork. `origin` should point to the fork, and `upstream` should point to the source repository.

Check remotes:

```bash
git remote -v
```

If `upstream` is missing:

```bash
git remote add upstream https://github.com/marketenterprise/vibe-coding-hackathon-2026-06-dist.git
git fetch upstream
```

Work on a submission branch:

```bash
git switch -c submit/tran-thanh
```

When upstream publishes additional specs:

```bash
git pull upstream main
```

Push the submission branch:

```bash
git push -u origin submit/tran-thanh
```

## Commit Rules

Commit after a stable unit of work, not necessarily after every edit.

Before each commit:

```bash
git status --short
git diff
```

Then:

```bash
git add <files>
git commit -m "<clear outcome>"
```

Good commits:

- Keep the app in a working state.
- Map to one clear outcome.
- Include the active task context file when it documents the work.

Avoid commits that contain:

- Broken intermediate states.
- Unrelated refactors.
- Scratch notes that do not belong in the repository.

## PR And Final Reflection

Before submission:

1. Run available checks if time allows.
2. Run the focused unit tests added for completed tasks.
3. Smoke test changed flows.
4. Ensure each worked task has a task context file.
5. Commit stable work.
6. Push the submission branch.
7. Fill the PR body using `docs/submission.vi.md`.
8. Fill the final reflection using `docs/reflection-template.vi.md`.

The final reflection should be based on evidence from:

- Task context files.
- Conversation history.
- Commit history.
- PR body.
- Test results.
- Known mistakes and course corrections.

## Agent Rules

Do:

- Read before editing.
- Treat product requests as real user problems.
- Keep task reasoning in task context files.
- Distinguish facts from assumptions.
- Preserve evidence for PR and final reflection.
- Prefer scoped, working changes over broad rewrites.

Do not:

- Put product task rankings or solutions in `AGENT.md`.
- Hide uncertainty.
- Expand scope without human confirmation.
- Refactor unrelated code.
- Commit unverified or broken work.
- Invent PR or reflection claims that are not supported by evidence.
