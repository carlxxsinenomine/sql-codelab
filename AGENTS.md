# AGENTS.md

Repository-wide agent instructions for SQL Codelab.

## Mandatory Agent Workflow

These requirements apply to every change request in this repository.

### 1. Plan before building

* Before implementation, confirm that the current task has a plan. If the user has neither entered Plan mode nor asked for a plan for this task, start with Plan mode instead of editing files immediately.
* If you cannot switch modes yourself, ask the user to switch to Plan and remain read-only. While Plan mode is active, do not edit project files, commit, or push; ask the user to switch to Build before implementation. In environments without named modes, complete a read-only planning discussion before editing.
* Ask focused questions about missing requirements, scope, expected behavior, and completion criteria. When the user provides little context, clarify it before making implementation assumptions. Offer relevant recommendations, suggestions, and trade-offs.
* Present an ordered, phased plan with completion checks. Reuse an existing agreed plan when it covers the request, and update it when requirements change rather than restarting planning unnecessarily.

### 2. Create a branch and publish every verified phase

* Create a new, task-specific branch before editing files, and use it throughout that task's phases. Confirm the current branch before making changes.
* Never implement or commit directly on `main`, `master`, or the repository's default branch. Never push changes directly to those branches or merge the task branch into them automatically.
* Preserve existing user changes and stage only the task's changes, including its required documentation updates.
* After each phase passes its completion checks, update both tracking documents, commit the phase with a descriptive message, and push the task branch to GitHub. Set its upstream on the first push; do not wait until the entire feature is finished to publish verified phases.
* Before every push, verify the branch and explicitly target that same task branch on the intended remote. If a commit or push fails, report the blocker instead of claiming the phase was published.

### 3. Build in stable, verifiable phases

* Implement the plan one phase at a time. Define each phase's scope and completion criteria before building it.
* Every completed phase must leave the system runnable and existing supported flows working. Do not leave startup failures, broken imports, or incomplete integrations that require a later phase to repair. Preserve compatibility while dependent phases are unfinished.
* Run the relevant tests, lint checks, builds, and startup or smoke checks for the affected behavior before marking a phase complete, committing it, or starting the next phase.
* For documentation-only phases, review the Markdown and run `git diff --check` plus `git diff --cached --check` after staging. Record that application checks were not run rather than claiming runtime verification.
* Resolve regressions within the current phase. If verification cannot be completed, record the blocker and keep the phase incomplete instead of treating it as a stable checkpoint.

### 4. Document every change set

* Maintain root-level `CHANGELOGS.md` and `PROGRESS.md`; create them if missing. Every change set, including documentation-only changes, must update both files before committing and pushing.
* Treat updates to both documents as required companion work for every task, even when the user names only the implementation files.
* In `CHANGELOGS.md`, add a dated entry for the phase or change set describing what changed, why, and its verification results. Preserve previous entries.
* In `PROGRESS.md`, maintain the current task's phased plan, phase status, completed work, remaining work, blockers, verification results, and next steps.
* Keep both documents accurate as work proceeds. Mark a phase complete only after its required checks pass, distinguish pending or unrun checks from passing checks, and include both documents in the phase's commit.

---

## Mandatory Engineering Standards

### Clean Architecture

* Always conform to Clean Architecture when adding or changing features. Keep presentation, application/use cases, domain, and infrastructure responsibilities separate, with dependencies pointing inward toward the domain.
* Keep domain rules and application workflows independent of UI frameworks, chart libraries, and browser or storage implementations. UI code handles rendering and interaction; SQL parsing, execution, linting, practice validation, and other business logic belong in domain or use-case code; browser APIs, clipboard, file export, and storage access belong in infrastructure adapters.
* Define repository, service, and gateway contracts at the inner boundaries and inject their concrete adapters. Presentation code must invoke application commands or use cases rather than directly accessing data sources or embedding business rules.

### Tests for feature changes

* Add or update meaningful automated tests whenever a feature is added, updated, fixed, refactored, or removed. Keep affected tests aligned with the intended behavior and add regression coverage for bug fixes.
* Cover domain and use-case rules with unit tests and affected UI or integration behavior with appropriate component/integration tests. Include relevant failure and edge cases, use the established testing tools, and isolate external services and browser APIs with deterministic fakes or mocks.
* Run the relevant new and existing tests before marking a feature phase complete, committing, or pushing. Resolve failures and record the checks and results in both `CHANGELOGS.md` and `PROGRESS.md`.

---

## Repository Context

### Stack and constraints

* React 19, Vite 8, Recharts, and ESLint 9; the application is browser-only with an in-memory SQL engine and no backend. Do not introduce a backend or server dependency unless explicitly requested.
* Preserve the dark VS Code-style interface, existing keyboard shortcuts, multi-tab/folder behavior, and in-memory database semantics while refactoring.
* Preserve the Vite `base: '/sql-codelab/'` setting and the existing `gh-pages` deployment flow.

### Target architecture

* `src/domain/` — framework-independent SQL language and business rules: keywords, tokenizer, parser, in-memory database engine, linter, schema/relationship detection, practice validation, table-builder SQL generation, result-preparation helpers, and pure content data.
* `src/application/` — use cases and inner-boundary contracts for query execution, linting, editor tabs, workspace/database folders, practice run/check, table-builder actions, and result presentation preparation.
* `src/infrastructure/` — concrete adapters for the in-memory database and browser capabilities such as clipboard and `.sql` export/download.
* `src/presentation/` — React components, hooks, theme constants, and interaction logic. `src/App.jsx` should remain the composition root that wires adapters and use cases into the UI.
* Unit tests live alongside their modules; shared test setup and app-level integration tests live under `src/test/`. Use Vitest, React Testing Library, and jsdom.

### Verification commands

* `npm run lint` — ESLint checks.
* `npm run test:run` — run the automated test suite once.
* `npm run test` — run tests in watch mode.
* `npm run test:coverage` — run tests with a V8 coverage report.
* `npm run build` — production Vite build.
* `npm run dev` or `npm run preview` — startup and smoke checks for affected UI flows.

### Documentation

* Keep `README.md` accurate when commands, project structure, testing, or user-facing features change.
* Keep `CHANGELOGS.md` and `PROGRESS.md` current for every change set as required above.
