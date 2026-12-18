import { fireEvent, render, screen } from '@testing-library/react'
import App from '../App.jsx'

describe('SQL Codelab app shell', () => {
  it('renders the header, navigation tabs, and default editor content', () => {
    render(<App />)

    expect(screen.getByText('SQL Codelab')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Editor' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Table Builder' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cookbook' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'ER Diagram' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Practice' })).toBeInTheDocument()
    expect(screen.getByDisplayValue(/SELECT/)).toBeInTheDocument()
  })

  it('switches to the Table Builder tab', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Table Builder' }))

    expect(screen.getByText('SQL Preview')).toBeInTheDocument()
  })
})
