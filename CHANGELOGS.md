# Changelogs

Record a dated entry for every change set, including documentation-only updates. Keep previous entries and record actual verification results.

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
