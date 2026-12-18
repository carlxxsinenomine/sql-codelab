# SQL Codelab

**Live site:** https://carlxxsinenomine.github.io/sql-codelab/

SQL Codelab is an interactive SQL learning and practice platform built with React and Vite. It provides a full-featured SQL editor with syntax highlighting, autocomplete, a built-in in-memory database engine, a visual table builder, an ER diagram, practice exercises, and a cookbook of SQL examples.

## Overview

SQL Codelab lets users write, execute, and learn SQL entirely in the browser. It includes an in-memory database with sample data (`employees`, `departments`, `products`, `orders`), multiple workspace databases, real-time syntax checking, and result visualization in table, bar chart, and pie chart formats. No backend is required.

## Features

### SQL Editor
- Multi-tab editor for managing multiple queries
- Real-time syntax highlighting with color-coded tokens
- Line number gutter
- Smart indentation on Enter with bracket-aware nesting detection
- Autocomplete suggestions for SQL keywords, functions, tables, and columns
- Bracket auto-closing, wrapping selected text, skipping existing closing brackets, and smart pair deletion
- Tab key for 2-space indentation
- Customizable tab naming and renaming with double-click
- Run, Reset, Clear, and Export `.sql` actions
- Ctrl+Enter (Cmd+Enter on macOS) to run the active query

### Code Intelligence
- Debounced real-time linting and error detection
- Lint diagnostics panel and status-bar problem count
- Autocomplete dropdown positioned below the current line
- Keyboard navigation with arrow keys, Tab/Enter to accept, and Escape to dismiss
- Suggestions for SQL keywords, built-in functions, table names, and column names

### Database Engine
- In-memory SQL engine with no backend dependency
- Seeded sample data: `employees`, `departments`, `products`, `orders`
- Multiple statements per editor run
- `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `CREATE TABLE`, and `DROP TABLE`
- Joins with `ON` conditions, including `LEFT JOIN` for unmatched left rows
- `GROUP BY`, `HAVING`, `ORDER BY`, `DISTINCT`, `LIMIT`, and `OFFSET` (including MySQL-style `LIMIT offset, count`)
- Expressions: arithmetic, string concatenation, comparisons, boolean logic, `IS NULL`, `IN`, `LIKE`, `BETWEEN`, `CASE`
- Aggregate functions: `COUNT`, `SUM`, `AVG`, `MIN`, `MAX`
- String, date, and utility functions such as `UPPER`, `LOWER`, `LENGTH`, `SUBSTR`, `TRIM`, `REPLACE`, `CONCAT`, `ROUND`, `COALESCE`, `NULLIF`, `NOW`, `YEAR`, `MONTH`, `DAY`
- Multiple `DROP TABLE` names in one statement
- Reset the active database to its initial state

### Workspace Databases
- Explorer sidebar with multiple database folders
- Seeded `Default DB` plus new empty databases created from the Explorer
- Rename folders with double-click, delete folders (keeping at least one), and switch the active database
- Independent table state per workspace folder
- `Reset Active DB` restores the active folder's seed data

### Results Panel
- Table view with sortable columns (click a header to toggle ascending/descending)
- Row and column count display
- Row number column
- Resizable and closable results panel
- Multi-format visualization: table, bar chart, pie chart
- Fallback message when a result has no numeric columns for charts
- Color-coded cells (numbers in green, nulls in gray italics)
- Execution messages and error reporting

### Table Builder
- Visual column editor with name, type, length, default value, nullable, index, auto-increment, and comment fields
- Add, remove, and reorder columns
- Live `CREATE TABLE` SQL preview
- Copy SQL, Send to Editor, and Run actions

### ER Diagram
- Table boxes with column names, inferred types, and `PK`/`FK` markers
- Automatic relationship detection from `*_id` foreign-key columns
- Draggable table positioning
- Relationship lines and legend

### Practice
- Categorized SQL practice problems with difficulty, tags, hints, and solutions
- Run and Check actions with pass/fail feedback
- Completed-problem tracking
- Schema reference panel and previous/next problem navigation

### SQL Cookbook
- Categorized examples across 8 categories:
  - Basic SELECT: SELECT all/specific columns, aliases, limit/offset, DISTINCT, computed columns
  - Filtering: WHERE, AND/OR, LIKE patterns, IN lists, BETWEEN, NULL checks, NOT IN
  - Aggregations: COUNT, SUM/AVG/MIN/MAX, GROUP BY, HAVING, category statistics
  - JOINs: INNER JOIN, LEFT JOIN, multi-table joins, joins with aggregation
  - String Functions: UPPER/LOWER, LENGTH, SUBSTR, concatenation, REPLACE, TRIM
  - DDL: CREATE TABLE, DROP TABLE, INSERT INTO, multi-row inserts
  - DML: UPDATE rows, DELETE rows, conditional updates with CASE
  - Advanced: CASE expressions, string aggregation patterns, NULL handling, function chaining
- Copy-to-clipboard and load-into-editor actions for examples
- Syntax-highlighted SQL previews

### Export
- Export the active editor content as a `.sql` file

### State Management & Persistence
- Full-app client state is centralized in a Zustand store (`src/presentation/state/`)
- Best-effort browser-reload persistence via `localStorage` under the key `sql-codelab:state`
- Persists editor tabs and SQL, results and lint state, active tab/editor/folder, workspace folders with per-folder database table snapshots, expanded sidebar items, layout sizes/visibility, cookbook category, result view/sorting, Practice progress and answer state, Table Builder state, and ER Diagram table positions
- Ephemeral interaction state (in-progress rename values, the transient "Copied" snippet marker, and autocomplete/drag-in-progress state) stays local and is not persisted
- Malformed or incompatible persisted snapshots fall back to safe defaults, and storage failures never block app interactions

### User Interface
- Dark VS Code-style theme optimized for long coding sessions
- Responsive layout with resizable panels and mobile-friendly tabs
- Color-coded syntax highlighting:
  - Keywords: Blue
  - Functions: Yellow
  - Strings: Orange
  - Numbers: Green
  - Comments: Gray
  - Operators: Light gray
  - Identifiers: Light blue
  - Punctuation: Dark gray

## Keyboard Shortcuts

- Ctrl+Enter (Cmd+Enter on macOS): Execute query
- Tab: Insert 2-space indent (or accept an open autocomplete suggestion)
- Enter: Auto-indent with bracket awareness (or accept an open autocomplete suggestion)
- Backspace/Delete: Smart bracket pair deletion
- ArrowUp/ArrowDown: Navigate autocomplete suggestions
- Escape: Close autocomplete dropdown
- Double-click: Rename editor tab or workspace folder

## Project Structure

```
sql-codelab/
├── src/
│   ├── App.jsx              Composition root wiring adapters and use cases into the UI
│   ├── main.jsx             React entry point
│   ├── index.css            Global styles
│   ├── App.css              Application styles
│   ├── domain/              Framework-independent SQL language and business rules
│   │   ├── sql/             Keywords, tokenizer, parser, database engine, linter
│   │   ├── content/         Cookbook, practice problems, default SQL
│   │   ├── results/         Result sorting and chart preparation helpers
│   │   ├── schema/          Relationship detection and column type inference
│   │   └── tableBuilder.js  CREATE TABLE SQL generation
│   ├── application/         Use cases and inner-boundary contracts
│   │   ├── ports.js         Database, clipboard, file-export, and state-persistence port contracts
│   │   ├── content.js       Content re-exports
│   │   └── useCases/        Query execution, linting, autocomplete, tabs, workspace, etc.
│   ├── infrastructure/      Concrete browser and database adapters
│   │   ├── database/        In-memory database factory with snapshot support
│   │   └── browser/         Clipboard, `.sql` export, and `localStorage` persistence gateways
│   ├── presentation/        React UI, hooks, state, highlighting, and theme tokens
│   │   ├── components/      Header, sidebar, editor, results, tabs, and feature views
│   │   ├── hooks/           Shared editor, mobile, and resizable-panel hooks
│   │   ├── state/           Zustand app store, persistence serializer, context/provider
│   │   ├── highlight.js     SQL syntax highlighter
│   │   └── theme.js         Theme constants
│   └── test/                Shared test setup and app-level integration tests
├── public/                  Public assets
├── index.html               HTML entry point
├── package.json             Dependencies and scripts
├── vite.config.js           Vite configuration (`base: '/sql-codelab/'`)
├── vitest.config.js         Vitest configuration (jsdom + React Testing Library)
├── eslint.config.js         ESLint configuration
├── AGENTS.md                Repository workflow and architecture standards
├── CHANGELOGS.md            Dated change log with verification results
└── PROGRESS.md              Task plan, status, and verification tracking
```

## Technology Stack

- React 19: UI framework
- Vite 8: Build tool and development server
- Zustand: Client state management with vanilla-store factory and React context integration
- Recharts: Chart visualization library
- JavaScript: Core language (ES2020+)
- Vitest, React Testing Library, and jsdom: Automated testing
- ESLint 9: Linting

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd sql-codelab
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and navigate to the URL shown in the terminal (typically http://localhost:5173/sql-codelab/)

## Building and Deploying

Build an optimized bundle:
```bash
npm run build
```

Preview the production build:
```bash
npm run preview
```

Deploy to GitHub Pages (uses the existing `gh-pages` flow):
```bash
npm run deploy
```

## Verification and Testing

Run ESLint:
```bash
npm run lint
```

Run the test suite once:
```bash
npm run test:run
```

Run tests in watch mode:
```bash
npm run test
```

Run tests with coverage:
```bash
npm run test:coverage
```

The suite includes domain unit tests alongside modules, application use-case and infrastructure adapter tests, and React Testing Library integration tests under `src/test/`.

## Architecture

SQL Codelab follows Clean Architecture with dependencies pointing inward:

- **Domain (`src/domain/`)** — pure SQL language and business rules: tokenizer, parser, in-memory database engine, linter, content data, result helpers, relationship detection, and table-builder SQL generation. No React, browser, or chart-library dependencies.
- **Application (`src/application/`)** — use cases and port contracts for query execution, linting, autocomplete, editor tabs, workspace folders, practice checking, schema helpers, table-builder actions, result preparation, and state persistence. Domain and application code do not depend on Zustand or React.
- **Infrastructure (`src/infrastructure/`)** — concrete adapters for the in-memory database factory (including snapshot export/import), clipboard access, `.sql` downloads, and `localStorage` state persistence. Browser globals are injectable for deterministic tests.
- **Presentation (`src/presentation/`)** — React components, hooks, syntax highlighting, theme constants, and the Zustand app store in `src/presentation/state/`. Components select state and invoke store actions, which delegate to application use cases and injected adapters. `src/App.jsx` is the composition root that creates the store and wires all adapters into the UI.

### State and Persistence

The store factory in `src/presentation/state/createAppStore.js` owns workspace folders/databases, editor tabs, results and lint state, active tab/editor/folder, layout sizes, cookbook category, shared UI state, Practice state, Table Builder state, and ER Diagram positions. It is created once per app mount and provided through `AppStoreProvider`; components use `useAppStore(selector)` to subscribe to slices and call actions.

On each store update, `serializePersistedState` builds a JSON-safe snapshot: `Set` values become arrays, each workspace database is reduced to a table snapshot via its adapter, and ephemeral UI state is omitted. `createLocalStorageGateway` saves the snapshot best-effort to `localStorage` (`sql-codelab:state`). On startup, the store restores valid snapshots, rebuilds in-memory databases from their table snapshots, and falls back to defaults when persisted data is missing, malformed, or blocked.

## Core Components

### Tokenizer
Converts SQL input into tokens for syntax highlighting and parsing. Handles:
- Keywords and functions
- String literals (single and double quotes)
- Identifiers (backtick-quoted)
- Numbers and decimals
- Comments (line and block)
- Operators and punctuation

### SQL Parser
Recursive descent parser supporting:
- SELECT statements with expressions, joins, filtering, grouping, ordering, and pagination
- INSERT, UPDATE, DELETE, CREATE, DROP statements
- Expression parsing with operator precedence
- CASE expressions
- Function calls with arguments
- Table references with aliases

### Database Engine
In-memory SQL execution engine providing:
- Query execution with result sets
- Multiple result format support (rows and messages)
- Expression evaluation in various contexts
- Aggregate function computation with grouping
- Join operations with `ON` conditions
- Data modification and table DDL operations

### Linter
Real-time SQL validation checking for:
- Unmatched parentheses and brackets
- Unclosed string literals
- Parse errors and syntax violations

## Development Notes

- The editor uses a textarea with an overlay syntax-highlighting layer for performance
- Smart bracket handling prevents double-closing and enables seamless navigation
- Auto-indentation respects bracket nesting depth
- The suggestions dropdown auto-positions to avoid overflow
- All operations are performed in-memory with no backend required; Zustand state persistence uses browser `localStorage` only
- Unit tests live alongside modules; shared test setup and app integration/reload-persistence tests live under `src/test/`

## Browser Compatibility

SQL Codelab works on modern browsers that support ES2020+ JavaScript:
- Chrome/Chromium 85+
- Firefox 78+
- Safari 14+
- Edge 85+

## Future Enhancements

Potential features for future versions:
- Multi-statement transaction support
- Query history and bookmarks
- Import/export data in CSV format
- Query performance metrics
- SQL query formatter
- Dark/light theme toggle
- Collaborative editing
- Backend database integration

## License

This project is open source and available for educational purposes.

## Support

For issues, feature requests, or questions, please open an issue in the repository.
