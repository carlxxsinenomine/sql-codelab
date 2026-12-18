import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import App from '../App.jsx'

afterEach(() => {
  vi.restoreAllMocks()
})

function getEditorTextarea() {
  return document.querySelector('textarea')
}

function getResultRows() {
  return Array.from(document.querySelectorAll('tbody tr'))
}

describe('SQL Codelab editor and results integration', () => {
  it('runs the default query and displays rows in the results panel and status bar', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: /Run/ }))

    expect(screen.getByText('7 rows × 3 cols')).toBeInTheDocument()
    expect(screen.getByText('Last: 7 rows')).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: 'Alice Chen' })).toBeInTheDocument()
    expect(screen.getAllByRole('cell', { name: 'Engineering' }).length).toBeGreaterThan(0)
  })

  it('shows SQL execution errors in the results panel', () => {
    render(<App />)

    fireEvent.change(getEditorTextarea(), { target: { value: 'SELECT * FROM missing;' } })
    fireEvent.click(screen.getByRole('button', { name: /Run/ }))

    expect(screen.getByText(/Table 'missing' not found/)).toBeInTheDocument()
    expect(screen.getAllByText('Error').length).toBeGreaterThan(0)
  })

  it('shows lint diagnostics after the debounce', async () => {
    render(<App />)

    fireEvent.change(getEditorTextarea(), { target: { value: 'SELECT (1 + 2 FROM employees;' } })

    await waitFor(() => {
      expect(screen.getByText('1 unclosed parenthesis')).toBeInTheDocument()
    })
    expect(screen.getAllByText(/problem/).length).toBeGreaterThan(0)
  })

  it('sorts result columns and toggles results panel visibility', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: /Run/ }))

    fireEvent.click(screen.getByRole('columnheader', { name: 'salary' }))
    expect(screen.getByRole('columnheader', { name: /salary ↑/ })).toBeInTheDocument()
    expect(getResultRows()[0]).toHaveTextContent('Iris Brown')

    fireEvent.click(screen.getByRole('columnheader', { name: /salary/ }))
    expect(screen.getByRole('columnheader', { name: /salary ↓/ })).toBeInTheDocument()
    expect(getResultRows()[0]).toHaveTextContent('Carol White')

    fireEvent.click(screen.getByTitle('Close results'))
    expect(screen.getByRole('button', { name: 'Show Results' })).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Show Results' }))
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(getResultRows()).toHaveLength(7)
  })

  it('supports chart views and shows a fallback when no numeric columns exist', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: /Run/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Bar' }))
    expect(screen.queryByText('No numeric columns detected for chart visualization.')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Pie' }))

    fireEvent.change(getEditorTextarea(), { target: { value: 'SELECT name FROM employees;' } })
    fireEvent.click(screen.getByRole('button', { name: /Run/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Bar' }))

    expect(screen.getByText('No numeric columns detected for chart visualization.')).toBeInTheDocument()
  })

  it('adds, renames, and closes editor tabs', () => {
    render(<App />)

    fireEvent.click(screen.getByTitle('New tab'))
    expect(document.querySelectorAll('.editor-tab')).toHaveLength(2)

    fireEvent.doubleClick(screen.getByText('Query 1'))
    const renameInput = document.querySelector('.editor-tab input')
    fireEvent.change(renameInput, { target: { value: 'Sales' } })
    fireEvent.keyDown(renameInput, { key: 'Enter' })
    expect(screen.getByText('Sales')).toBeInTheDocument()

    let tabs = document.querySelectorAll('.editor-tab')
    fireEvent.click(within(tabs[0]).getByRole('button'))
    expect(screen.queryByText('Sales')).not.toBeInTheDocument()
    expect(screen.getByText('Query 2')).toBeInTheDocument()

    tabs = document.querySelectorAll('.editor-tab')
    fireEvent.click(within(tabs[0]).getByRole('button'))
    expect(screen.getByText('Query 3')).toBeInTheDocument()
  })
})

describe('SQL Codelab workspace integration', () => {
  it('adds, renames, deletes, and resets workspace databases', () => {
    render(<App />)

    fireEvent.click(screen.getByTitle('New Database'))
    let folderRows = document.querySelectorAll('.folder-row')
    expect(folderRows).toHaveLength(2)
    expect(within(folderRows[1]).getByText('Database 2')).toBeInTheDocument()
    expect(screen.getByText('No tables — run CREATE TABLE')).toBeInTheDocument()

    fireEvent.doubleClick(within(folderRows[1]).getByText('Database 2'))
    const folderInput = document.querySelector('.folder-row input')
    fireEvent.change(folderInput, { target: { value: 'Scratch' } })
    fireEvent.keyDown(folderInput, { key: 'Enter' })
    folderRows = document.querySelectorAll('.folder-row')
    expect(within(folderRows[1]).getByText('Scratch')).toBeInTheDocument()

    fireEvent.click(within(folderRows[1]).getByTitle('Delete'))
    expect(document.querySelectorAll('.folder-row')).toHaveLength(1)
    expect(screen.getAllByText('Default DB').length).toBeGreaterThan(0)

    const getEmployeeSchemaRow = () =>
      Array.from(document.querySelectorAll('.schema-row')).find(row => row.textContent.includes('employees'))

    fireEvent.change(getEditorTextarea(), { target: { value: 'DELETE FROM employees;' } })
    fireEvent.click(screen.getByRole('button', { name: /Run/ }))
    expect(within(getEmployeeSchemaRow()).getByText('0')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Reset Active DB' }))
    expect(within(getEmployeeSchemaRow()).getByText('10')).toBeInTheDocument()
  })
})

describe('SQL Codelab feature tabs integration', () => {
  it('builds table SQL, copies it, sends it to the editor, and runs it', () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined)
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Table Builder' }))
    fireEvent.change(screen.getByPlaceholderText('table_name'), { target: { value: 'projects' } })
    fireEvent.change(screen.getByPlaceholderText('column_1'), { target: { value: 'id' } })

    const preview = document.querySelector('pre')
    expect(preview).toHaveTextContent('CREATE TABLE IF NOT EXISTS projects')
    expect(preview).toHaveTextContent('id VARCHAR(255)')

    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('CREATE TABLE IF NOT EXISTS `projects`'))

    fireEvent.click(screen.getByRole('button', { name: 'Send to Editor' }))
    expect(screen.getByRole('button', { name: 'Editor' })).toBeInTheDocument()
    expect(getEditorTextarea().value).toContain('CREATE TABLE IF NOT EXISTS `projects`')

    fireEvent.click(screen.getByRole('button', { name: /Run/ }))
    expect(screen.getByText(/Table 'projects' created/)).toBeInTheDocument()
    const projectsRow = Array.from(document.querySelectorAll('.schema-row')).find(row => row.textContent.includes('projects'))
    expect(projectsRow).toBeTruthy()
  })

  it('runs, checks, and completes a practice problem', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Practice' }))
    fireEvent.click(screen.getByRole('button', { name: 'Check' }))
    expect(screen.getByText('Run your query first before checking.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Show Solution/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Use in Editor' }))
    fireEvent.click(screen.getByRole('button', { name: /Run/ }))
    expect(screen.getByText('5 rows')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Check' }))
    expect(screen.getByText('PASS')).toBeInTheDocument()
    expect(screen.getByText(/All 5 departments shown/)).toBeInTheDocument()
    expect(screen.getByText('Solved')).toBeInTheDocument()
  })

  it('copies and loads cookbook snippets', () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined)
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Cookbook' }))
    const card = document.querySelector('.snippet-card')
    fireEvent.click(within(card).getByRole('button', { name: 'Copy' }))

    expect(writeText).toHaveBeenCalledWith('SELECT * FROM employees;')
    expect(within(card).getByRole('button', { name: 'Copied' })).toBeInTheDocument()

    fireEvent.click(within(card).getByRole('button', { name: 'Run' }))
    expect(screen.getByRole('button', { name: 'Editor' })).toBeInTheDocument()
    expect(getEditorTextarea().value).toBe('SELECT * FROM employees;')
  })

  it('renders the ER diagram legend and detected relationships', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'ER Diagram' }))

    expect(screen.getByText('Legend')).toBeInTheDocument()
    expect(screen.getByText('Primary Key')).toBeInTheDocument()
    expect(screen.getByText('Foreign Key')).toBeInTheDocument()
    expect(screen.getByText('employees.department_id → departments')).toBeInTheDocument()
    expect(screen.getByText('orders.product_id → products')).toBeInTheDocument()
  })
})
