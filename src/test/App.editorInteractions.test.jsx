import { fireEvent, render, screen } from '@testing-library/react'
import App from '../App.jsx'

afterEach(() => {
  vi.restoreAllMocks()
})

function getTextarea() {
  return document.querySelector('textarea')
}

function changeSql(value) {
  const textarea = getTextarea()
  fireEvent.change(textarea, { target: { value } })
  textarea.setSelectionRange(value.length, value.length)
  return textarea
}

function folderSchemaText(index) {
  const folderRow = document.querySelectorAll('.folder-row')[index]
  return Array.from(folderRow.parentElement.querySelectorAll('.schema-row'))
    .map(row => row.textContent)
    .join(' ')
}

describe('SQL Codelab editor keyboard interactions', () => {
  it('runs the active query with Ctrl+Enter', () => {
    render(<App />)

    fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true })

    expect(screen.getByText('7 rows × 3 cols')).toBeInTheDocument()
  })

  it('shows autocomplete suggestions and accepts them with Tab', () => {
    render(<App />)

    const textarea = changeSql('SELECT em')
    expect(screen.getByText(/SUGGESTIONS/)).toBeInTheDocument()

    fireEvent.keyDown(textarea, { key: 'Tab' })

    expect(textarea.value).toBe('SELECT employees')
    expect(screen.queryByText(/SUGGESTIONS/)).not.toBeInTheDocument()
  })

  it('navigates autocomplete suggestions with arrow keys and dismisses with Escape', () => {
    render(<App />)

    const textarea = changeSql('SELECT s')
    fireEvent.keyDown(textarea, { key: 'Escape' })
    expect(screen.queryByText(/SUGGESTIONS/)).not.toBeInTheDocument()

    fireEvent.change(textarea, { target: { value: 'SELECT se' } })
    textarea.setSelectionRange(9, 9)
    fireEvent.change(textarea, { target: { value: 'SELECT s' } })
    textarea.setSelectionRange(8, 8)
    expect(screen.getByText(/SUGGESTIONS/)).toBeInTheDocument()

    fireEvent.keyDown(textarea, { key: 'ArrowDown' })
    fireEvent.keyDown(textarea, { key: 'Enter' })

    expect(textarea.value).toBe('SELECT SET')
  })

  it('auto-closes, skips, wraps, and smart-deletes matching brackets', () => {
    render(<App />)

    const textarea = changeSql('SELECT ')
    textarea.setSelectionRange(7, 7)
    fireEvent.keyDown(textarea, { key: '(' })
    expect(textarea.value).toBe('SELECT ()')

    textarea.setSelectionRange(8, 8)
    fireEvent.keyDown(textarea, { key: ')' })
    expect(textarea.value).toBe('SELECT ()')

    textarea.setSelectionRange(8, 8)
    fireEvent.keyDown(textarea, { key: 'Backspace' })
    expect(textarea.value).toBe('SELECT ')

    fireEvent.change(textarea, { target: { value: 'COUNT(*)' } })
    textarea.setSelectionRange(5, 5)
    fireEvent.keyDown(textarea, { key: 'Delete' })
    expect(textarea.value).toBe('COUNT*')

    fireEvent.change(textarea, { target: { value: 'name' } })
    textarea.setSelectionRange(0, 4)
    fireEvent.keyDown(textarea, { key: '(' })
    expect(textarea.value).toBe('(name)')
  })

  it('indents with Tab and auto-indents after opening brackets on Enter', () => {
    render(<App />)

    const textarea = changeSql('SELECT')
    textarea.setSelectionRange(0, 0)
    fireEvent.keyDown(textarea, { key: 'Tab' })
    expect(textarea.value).toBe('  SELECT')

    const next = changeSql('SELECT (')
    fireEvent.keyDown(next, { key: 'Enter' })
    expect(next.value).toBe('SELECT (\n  ')
  })

  it('runs practice queries with Ctrl+Enter in the practice editor', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Practice' }))
    fireEvent.click(screen.getByRole('button', { name: /Show Solution/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Use in Editor' }))

    fireEvent.keyDown(getTextarea(), { key: 'Enter', ctrlKey: true })

    expect(screen.getByText('5 rows')).toBeInTheDocument()
  })

  it('exports the active editor content as a .sql download', () => {
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:export')
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const clicked = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function captureClick() {
      clicked.push({ download: this.download, href: this.href })
    })

    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Export .sql' }))

    expect(createObjectURL).toHaveBeenCalledTimes(1)
    expect(clicked).toHaveLength(1)
    expect(clicked[0].download).toBe('Query 1.sql')
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:export')
  })
})

describe('SQL Codelab workspace database isolation', () => {
  it('keeps separate database state per workspace folder', () => {
    render(<App />)

    fireEvent.click(screen.getByTitle('New Database'))
    changeSql('CREATE TABLE notes (id INT);')
    fireEvent.click(screen.getByRole('button', { name: /Run/ }))
    expect(folderSchemaText(1)).toContain('notes')
    expect(folderSchemaText(0)).toContain('employees')
    expect(folderSchemaText(0)).not.toContain('notes')

    fireEvent.click(document.querySelectorAll('.folder-row')[0])
    expect(folderSchemaText(0)).toContain('employees')
    expect(folderSchemaText(0)).not.toContain('notes')
    expect(folderSchemaText(1)).toContain('notes')

    fireEvent.click(document.querySelectorAll('.folder-row')[1])
    expect(folderSchemaText(1)).toContain('notes')
  })
})
