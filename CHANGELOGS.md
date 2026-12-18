# Changelogs

Record a dated entry for every change set, including documentation-only updates. Keep previous entries and record actual verification results.

## 2026-12-18 - State management Phase 4: GitHub Pages deployment

### Changes

* Ran `npm run deploy` from `feat/state-management-zustand`, which rebuilt the app and published `dist/` to the `gh-pages` branch.
* GitHub Pages now serves the updated bundle at `https://carlxxsinenomine.github.io/sql-codelab/`.
* Added the live site link to `README.md` and recorded the deployment in tracking documentation.

### Verification

* Passed: `npm run deploy` (`predeploy` build succeeded; `gh-pages -d dist` published).
* Passed: `git ls-remote --heads origin gh-pages` shows the updated `gh-pages` commit `5b830ae`.
* Passed: live site `GET https://carlxxsinenomine.github.io/sql-codelab/` returned HTTP 200 and referenced the new bundle `assets/index-BJudtnxn.js`.
* Passed: `git diff --check` and `git diff --cached --check`.
* Application checks: lint and tests were not rerun for this docs-only tracking update; Phase 3 checks passed on the same app code, and the `predeploy` build succeeded.

## 2026-12-18 - State management Phase 3: Feature-tab state, reload coverage, and documentation

### Changes

* Migrated `TableBuilder.jsx` to store selectors/actions for table name, columns, `IF NOT EXISTS`, custom defaults, and SQL preview visibility.
* Migrated `PracticeTab.jsx` to store selectors/actions for the selected problem, SQL, execution result/error, check result, hints, solution visibility, completed problems, and mobile list visibility while keeping autocomplete interaction state local.
* Migrated `ERDiagram.jsx` table positions into the store so dragged layout persists across reloads while in-progress dragging remains ephemeral local state.
* Extended `src/test/App.statePersistence.test.jsx` with browser-reload persistence coverage for Table Builder, Practice progress/SQL/feedback, and ER Diagram positions.
* Updated `README.md` to document Zustand state management, browser-reload persistence behavior and ephemeral exceptions, the `src/presentation/state/` structure, persistence ports/adapters, technology stack, and architecture.

### Verification

* Passed: `npm run lint` (0 errors, 0 warnings).
* Passed: `npm run test:run` (27 test files, 119 tests passed).
* Passed: `npm run build` (Vite production build succeeded).
* Passed: `npm run preview` smoke check; `GET http://127.0.0.1:4173/sql-codelab/` returned HTTP 200.
* Passed: `git diff --check` and `git diff --cached --check`.

## 2026-12-18 - State management Phase 2: Wire app-level state into Zustand

### Changes

* Rewired `src/App.jsx` into a composition root that creates the Zustand store with the in-memory database, clipboard, file-export, and `localStorage` persistence adapters, then provides it through `AppStoreProvider`.
* Migrated active tab, editor tabs and active SQL, results/lint state, workspace folders/databases, cookbook category/sidebar state, results view/sorting, clipboard snippet feedback, and shared UI state to store selectors and actions.
* Updated `useSidebarResize` and `useResultsResize` to read and update persisted layout dimensions through the store.
* Added a store `copyText` action for Table Builder clipboard use and kept feature-tab local state unchanged for the next phase.
* Added `src/test/App.statePersistence.test.jsx` covering browser-reload restoration of editor tabs/SQL/results visibility, active app tab/sidebar/cookbook category, workspace folders, and modified database contents.
* Updated `src/test/setup.js` to clear `localStorage` between tests.

### Verification

* Passed: `npm run lint` (0 errors, 0 warnings).
* Passed: `npm run test:run` (27 test files, 116 tests passed).
* Passed: `npm run build` (Vite production build succeeded).
* Passed: `git diff --check` and `git diff --cached --check`.

## 2026-12-18 - State management Phase 1: Zustand store foundation and persistence adapters

### Changes

* Installed `zustand` and added a framework-independent store factory in `src/presentation/state/createAppStore.js` with centralized state, selectors, actions, hydration, and persistence subscription.
* Added JSON-safe state serialization in `src/presentation/state/persistence.js`, converting `Set` values to arrays and workspace database adapters to table snapshots while omitting ephemeral rename/copy feedback state.
* Added `src/presentation/state/appStoreContext.js` and `src/presentation/state/AppStoreProvider.jsx` so components can consume the store through injected context.
* Added database snapshot support (`exportTables`/`importTables` in the domain engine and `serialize`/`restore` on the in-memory database adapter) and documented the `StatePersistencePort` contract in `src/application/ports.js`.
* Added a best-effort `localStorage` persistence gateway in `src/infrastructure/browser/localStorageGateway.js` with injectable storage/key and graceful failure handling.
* Added unit tests for store actions, selectors, serialization/restoration, malformed-state fallback, database snapshots, and the storage gateway.

### Verification

* Passed: `npm run lint` (0 errors, 0 warnings).
* Passed: `npm run test:run` (26 test files, 113 tests passed).
* Passed: `npm run build` (Vite production build succeeded).
* Passed: `git diff --check` and `git diff --cached --check`.

## 2026-12-18 - Repository hygiene: ignore local opencode.json config

### Changes

* Added `opencode.json` to `.gitignore` so local agent configuration stays untracked.
* Updated `PROGRESS.md` to record the repository hygiene follow-up and verification.

### Verification

* Passed: `git check-ignore -v opencode.json` confirms the file is ignored.
* Passed: `git diff --check` and `git diff --cached --check`.
* Application checks: not run; this change only updates `.gitignore` and tracking documentation.

## 2026-12-18 - Phase 5: Regression tests, documentation refresh, and final verification

### Changes

* Added `src/test/App.editorInteractions.test.jsx` with regression coverage for Ctrl+Enter execution, autocomplete Tab/Escape/arrow-key interactions, bracket auto-closing/skipping/wrapping/smart deletion, Tab and Enter indentation, Practice-tab Ctrl+Enter, `.sql` export downloads, and workspace database isolation.
* Extended `src/test/setup.js` with deterministic `requestAnimationFrame` and object-URL fallbacks for jsdom.
* Updated `README.md` to document the current feature set (workspace databases, Table Builder, ER Diagram, Practice, testing commands, Clean Architecture layout, deployment flow) and removed inaccurate claims.
* Reconciled `AGENTS.md` test-location guidance and verification commands with the implemented layout and npm scripts.

### Verification

* Passed: `npm run lint` (0 errors, 0 warnings).
* Passed: `npm run test:run` (24 test files, 98 tests passed).
* Passed: `npm run build` (Vite production build succeeded).
* Passed: `npm run preview` smoke check; `GET http://127.0.0.1:4173/sql-codelab/` returned HTTP 200.
* Passed: `git diff --check` and `git diff --cached --check`.

## 2026-12-18 - Phase 4: Application use cases, infrastructure adapters, and presentation split

### Changes

* Added inner-boundary port contracts in `src/application/ports.js` and application use cases in `src/application/useCases/` for query execution, linting, autocomplete, editor tabs, workspace folders, result preparation, practice checking, schema helpers, and table-builder actions.
* Added `src/application/content.js` re-exports and moved the default editor SQL into `src/domain/content/defaultSql.js`.
* Added infrastructure adapters for the in-memory database factory, clipboard access, and `.sql` file export, injecting browser globals for deterministic testing.
* Split `src/App.jsx` into a thin composition root wiring adapters and use cases into presentation components and hooks under `src/presentation/components/` and `src/presentation/hooks/`.
* Extracted shared `useCodeEditor` keyboard, autocomplete, and bracket behavior for the main editor and Practice tab; added `useIsMobile`, `useSidebarResize`, and `useResultsResize` hooks.
* Fixed editor tab renaming to target the tab that was double-clicked rather than the active tab, and removed the remaining keydown-effect lint warning by syncing the run handler through a ref.
* Added use-case and adapter unit tests plus app integration tests covering query execution/errors, lint debounce, tab management, workspace folders and reset, result sorting/chart fallback/panel toggle, Table Builder, Practice, Cookbook, and ER Diagram flows.

### Verification

* Passed: `npm run lint` (0 errors, 0 warnings).
* Passed: `npm run test:run` (23 test files, 90 tests passed).
* Passed: `npm run build` (Vite production build succeeded).
* Passed: `npm run preview` smoke check; `GET http://127.0.0.1:4173/sql-codelab/` returned HTTP 200 with the built app shell.
* Passed: `git diff --check` and `git diff --cached --check`.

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
