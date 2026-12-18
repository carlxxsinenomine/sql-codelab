/**
 * Inner-boundary contracts used by application use cases.
 * Concrete adapters live in `src/infrastructure/`.
 *
 * @typedef {Object} DatabasePort
 * @property {(sql: string) => Array<Object>} run Executes one or more SQL statements.
 * @property {() => Object} getTables Returns the current table map.
 * @property {() => void} reset Restores the database to its seed state.
 *
 * @typedef {Object} ClipboardPort
 * @property {(text: string) => Promise<void>} writeText Copies text to the clipboard.
 *
 * @typedef {Object} FileExportPort
 * @property {(filename: string, content: string) => void} downloadText Downloads a text file.
 */

export {};
