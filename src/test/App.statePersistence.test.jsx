import { fireEvent, render, screen, within } from '@testing-library/react'
import App from '../App.jsx'

function getEditorTextarea() {
  return document.querySelector('textarea')
}

function findSchemaRow(tableName) {
  return Array.from(document.querySelectorAll('.schema-row'))
    .find(row => row.textContent.includes(tableName))
}

describe('SQL Codelab browser-reload persistence', () => {
  it('restores editor tabs, SQL, results visibility, and active results after reload', () => {
    const first = render(<App />)

    fireEvent.click(screen.getByTitle('New tab'))
    fireEvent.change(getEditorTextarea(), { target: { value: 'SELECT 1 AS one;' } })
    fireEvent.click(screen.getByRole('button', { name: /Run/ }))
    fireEvent.doubleClick(screen.getByText('Query 2'))
    const renameInput = document.querySelector('.editor-tab input')
    fireEvent.change(renameInput, { target: { value: 'Report' } })
    fireEvent.keyDown(renameInput, { key: 'Enter' })
    fireEvent.click(screen.getByTitle('Close results'))

    expect(screen.getByRole('button', { name: 'Show Results' })).toBeInTheDocument()
    first.unmount()

    render(<App />)

    expect(document.querySelectorAll('.editor-tab')).toHaveLength(2)
    expect(screen.getByText('Report')).toBeInTheDocument()
    expect(screen.getByDisplayValue('SELECT 1 AS one;')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show Results' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Show Results' }))
    expect(screen.getByText('1 rows × 1 cols')).toBeInTheDocument()
  })

  it('restores the active app tab, sidebar visibility, and cookbook category after reload', () => {
    const first = render(<App />)

    fireEvent.click(screen.getByTitle('Close Explorer'))
    fireEvent.click(screen.getByRole('button', { name: 'Cookbook' }))
    fireEvent.click(screen.getByText('JOINs'))
    expect(screen.getByText('INNER JOIN')).toBeInTheDocument()
    first.unmount()

    render(<App />)

    expect(screen.getByText('INNER JOIN')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Editor' }))
    expect(screen.getByTitle('Show Explorer')).toBeInTheDocument()
  })

  it('restores workspace folders and modified database contents after reload', () => {
    const first = render(<App />)

    fireEvent.change(getEditorTextarea(), { target: { value: 'DELETE FROM employees;' } })
    fireEvent.click(screen.getByRole('button', { name: /Run/ }))
    expect(within(findSchemaRow('employees')).getByText('0')).toBeInTheDocument()

    fireEvent.click(screen.getByTitle('New Database'))
    fireEvent.change(getEditorTextarea(), {
      target: { value: 'CREATE TABLE notes (id INT); INSERT INTO notes VALUES (7);' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Run/ }))
    const folderRows = document.querySelectorAll('.folder-row')
    fireEvent.doubleClick(within(folderRows[1]).getByText('Database 2'))
    const folderInput = document.querySelector('.folder-row input')
    fireEvent.change(folderInput, { target: { value: 'Scratch' } })
    fireEvent.keyDown(folderInput, { key: 'Enter' })

    first.unmount()

    render(<App />)

    const restoredFolders = document.querySelectorAll('.folder-row')
    expect(restoredFolders).toHaveLength(2)
    expect(within(restoredFolders[1]).getByText('Scratch')).toBeInTheDocument()

    const notesRow = findSchemaRow('notes')
    expect(notesRow).toBeTruthy()
    expect(within(notesRow).getByText('1')).toBeInTheDocument()

    fireEvent.click(document.querySelectorAll('.folder-row')[0])
    expect(within(findSchemaRow('employees')).getByText('0')).toBeInTheDocument()
  })

  it('restores Table Builder state after reload', () => {
    const first = render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Table Builder' }))
    fireEvent.change(screen.getByPlaceholderText('table_name'), { target: { value: 'projects' } })
    fireEvent.change(screen.getByPlaceholderText('column_1'), { target: { value: 'id' } })
    fireEvent.click(screen.getByRole('button', { name: 'Hide SQL' }))
    expect(screen.queryByText('SQL Preview')).not.toBeInTheDocument()
    first.unmount()

    render(<App />)

    expect(screen.getByDisplayValue('projects')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('column_1')).toHaveValue('id')
    expect(screen.getByRole('button', { name: 'Show SQL' })).toBeInTheDocument()
    expect(screen.queryByText('SQL Preview')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Show SQL' }))
    const preview = document.querySelector('pre')
    expect(preview).toHaveTextContent('CREATE TABLE IF NOT EXISTS projects')
    expect(preview).toHaveTextContent('id VARCHAR(255)')
  })

  it('restores Practice progress, SQL, and hint/solution visibility after reload', () => {
    const first = render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Practice' }))
    fireEvent.click(screen.getByRole('button', { name: /Show Solution/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Use in Editor' }))
    fireEvent.click(screen.getByRole('button', { name: /Run/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Check' }))
    expect(screen.getByText('PASS')).toBeInTheDocument()
    expect(screen.getByText('Solved')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Hint/ }))
    first.unmount()

    render(<App />)

    expect(screen.getByText('PASS')).toBeInTheDocument()
    expect(screen.getByText('Solved')).toBeInTheDocument()
    expect(screen.getAllByText('1/8').length).toBeGreaterThan(0)
    expect(document.querySelector('textarea').value).toContain('MAX(e.salary)')
    expect(screen.getByText(/JOIN employees with departments/)).toBeInTheDocument()
  })

  it('restores dragged ER Diagram table positions after reload', () => {
    const first = render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'ER Diagram' }))
    const header = screen.getByText('employees').parentElement
    fireEvent.mouseDown(header, { clientX: 500, clientY: 100 })
    fireEvent.mouseMove(window, { clientX: 550, clientY: 130 })
    fireEvent.mouseUp(window)
    first.unmount()

    render(<App />)

    const box = screen.getByText('employees').parentElement.parentElement
    expect(box.style.left).toBe('420px')
    expect(box.style.top).toBe('90px')
  })
})
