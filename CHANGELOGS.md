# Changelogs

Record a dated entry for every change set, including documentation-only updates. Keep previous entries and record actual verification results.

## 2026-12-18 - Phase 3: Domain layer extraction and unit tests

### Changes

* Extracted the SQL tokenizer, keywords/functions, parser, in-memory database engine, and linter into `src/domain/sql/`.
* Extracted pure content and rules into `src/domain/content/`, `src/domain/schema/`, `src/domain/results/`, and `src/domain/tableBuilder.js`: cookbook data, practice problems, relationship/type inference, chart config, row sorting, and table-builder SQL generation.
* Moved syntax highlighting and theme tokens into `src/presentation/highlight.js` and `src/presentation/theme.js`, keeping `src/App.jsx` wired to the extracted modules without changing UI behavior.
* Added 33 domain/presentation unit tests covering tokenization, parsing, SQL execution and errors, DML/DDL, joins, aggregation, linting, relationship inference, chart preparation, sorting, table-builder SQL, and highlighting.

### Verification

* Passed: `npm run test:run` (10 test files, 35 tests passed).
* Passed: `npm run lint` (0 errors; 1 exhaustive-deps warning for `run` in the keydown effect remains).
* Passed: `npm run build` (Vite production build succeeded).
* Passed: `git diff --check` and `git diff --cached --check`.

## 2026-12-18 - Phase 2: Test and verification tooling foundation

### Changes

* Installed project dependencies and verified the baseline production build.
* Added Vitest, jsdom, React Testing Library, jest-dom, user-event, and V8 coverage as development dependencies.
* Added `vitest.config.js`, `src/test/setup.js` with browser API mocks, `test`, `test:run`, and `test:coverage` npm scripts, ESLint test-file globals, and a `coverage/` ignore entry.
* Added a baseline app-shell smoke test covering header, navigation tabs, default editor content, and switching to Table Builder.
* Fixed pre-existing lint errors in `src/App.jsx` (unnecessary regex escapes, unused variables, ref reads during render, effect-driven state resets, and unsupported manual memoization) while preserving existing behavior.

### Verification

* Passed: `npm run test:run` (1 test file, 2 tests passed).
* Passed: `npm run build` (Vite production build succeeded).
* Passed: `npm run lint` (0 errors; 1 existing exhaustive-deps warning for `run` in the keydown effect remains).
* Passed: `git diff --check` and `git diff --cached --check`.

## 2026-12-18 - Phase 1: Agent workflow, architecture standards, and tracking documents

### Changes

* Created root-level `AGENTS.md` adapted for SQL Codelab, covering plan-first workflow, task-branch publishing, stable verifiable phases, and mandatory tracking-document updates.
* Added mandatory Clean Architecture boundaries for domain, application, infrastructure, and presentation code.
* Added mandatory automated testing requirements for feature changes, including regression coverage and recording verification results.
* Added SQL Codelab repository context: stack, browser-only constraint, target architecture layout, verification commands, and documentation expectations.
* Created `CHANGELOGS.md` and `PROGRESS.md` with the initial phased plan for implementing the standards.

### Verification

* Passed: Markdown review for workflow, Clean Architecture, testing, and repository-context accuracy.
* Passed: `git diff --check` and `git diff --cached --check`.
* Passed: staged-file scope review; only `AGENTS.md`, `CHANGELOGS.md`, and `PROGRESS.md` are included.
* Application checks: not run; this phase changes documentation only.
