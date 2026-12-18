# Progress

Update this document and `CHANGELOGS.md` with every change set. Record completed work only after the required checks pass.

## Current task

* Task: implement the SQL Codelab agent standards, test tooling, and Clean Architecture refactor.
* Last updated: 2026-12-18.
* Task branch: `chore/agent-standards-and-clean-architecture`.

## Phased plan

| Phase | Scope | Completion criteria | Status |
| --- | --- | --- | --- |
| 1 | Create `AGENTS.md`, `CHANGELOGS.md`, and `PROGRESS.md`. | Review Markdown, pass whitespace checks, verify only the three documents are staged, record docs-only checks. | Complete |
| 2 | Add test/verification tooling and baseline smoke test. | `npm run lint`, `npm run test:run`, and `npm run build` pass. | Complete |
| 3 | Extract pure domain layer with unit tests and regression coverage. | Lint, tests, build, and smoke checks pass with unchanged UI behavior. | Complete |
| 4 | Add application use cases, infrastructure adapters, and split presentation components. | Lint, tests, build, and manual smoke checks pass. | Complete |
| 5 | Add remaining regression tests, update README/tracking docs, and run final verification. | All checks pass and are recorded. | Complete |
| 6 | Ignore local `opencode.json` configuration in Git. | `.gitignore` includes the entry, `opencode.json` is ignored, and only task files are committed and pushed. | Complete |

## Completed work

* Phase 1: created `AGENTS.md`, `CHANGELOGS.md`, and `PROGRESS.md` with the mandatory workflow, Clean Architecture and testing standards, repository context, and the phased implementation plan.
* Phase 2: added Vitest/React Testing Library/jsdom tooling, test setup and smoke test, ESLint test globals, coverage ignore entry, and resolved pre-existing lint errors in `src/App.jsx`.
* Phase 3: extracted SQL tokenizer, keywords, parser, database engine, linter, content data, relationship/type helpers, chart/sort helpers, and table-builder SQL generation into `src/domain/`; moved highlighting and theme tokens into `src/presentation/`; added 33 unit tests.
* Phase 4: added application use cases and ports, infrastructure database/clipboard/file-export adapters, shared presentation hooks and split components, and a thin `src/App.jsx` composition root; fixed inactive-tab rename and cleared the remaining lint warning; added 12 use-case/adapter test files and 11 app integration tests.
* Phase 5: added 8 editor/workspace interaction regression tests, refreshed `README.md` for current features and architecture, reconciled `AGENTS.md` testing guidance, and completed final verification.
* Phase 6: added `opencode.json` to `.gitignore` and confirmed the local config remains untracked.

## Verification

### Phase 1

* Passed: Markdown review for workflow, Clean Architecture, testing, and repository-context accuracy.
* Passed: `git diff --check` and `git diff --cached --check`.
* Passed: staged-file scope review; only `AGENTS.md`, `CHANGELOGS.md`, and `PROGRESS.md` are included.
* Application checks: not run; this phase changes documentation only.

### Phase 2

* Passed: `npm run test:run` (1 test file, 2 tests passed).
* Passed: `npm run build` (Vite production build succeeded).
* Passed: `npm run lint` (0 errors; 1 exhaustive-deps warning for `run` in the keydown effect remains).
* Passed: `git diff --check` and `git diff --cached --check`.

### Phase 3

* Passed: `npm run test:run` (10 test files, 35 tests passed).
* Passed: `npm run lint` (0 errors; 1 exhaustive-deps warning for `run` in the keydown effect remains).
* Passed: `npm run build` (Vite production build succeeded).
* Passed: `git diff --check` and `git diff --cached --check`.

### Phase 4

* Passed: `npm run lint` (0 errors, 0 warnings).
* Passed: `npm run test:run` (23 test files, 90 tests passed).
* Passed: `npm run build` (Vite production build succeeded).
* Passed: `npm run preview` smoke check; `GET http://127.0.0.1:4173/sql-codelab/` returned HTTP 200.
* Passed: `git diff --check` and `git diff --cached --check`.

### Phase 5

* Passed: `npm run lint` (0 errors, 0 warnings).
* Passed: `npm run test:run` (24 test files, 98 tests passed).
* Passed: `npm run build` (Vite production build succeeded).
* Passed: `npm run preview` smoke check; `GET http://127.0.0.1:4173/sql-codelab/` returned HTTP 200.
* Passed: `git diff --check` and `git diff --cached --check`.

### Phase 6

* Passed: `git check-ignore -v opencode.json` confirms `opencode.json` is ignored.
* Passed: `git diff --check` and `git diff --cached --check`.
* Application checks: not run; only `.gitignore` and tracking documentation changed.

## Remaining work

* None; all planned phases are complete.

## Blockers

* None.

## Next steps

* Task branch `chore/agent-standards-and-clean-architecture` is ready for review; merge to the default branch only when requested.
