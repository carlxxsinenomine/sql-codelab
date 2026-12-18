const DEFAULT_SQL = `-- SQL Codelab · Tables: employees, departments, products, orders
-- Press Run or Ctrl+Enter to execute

SELECT
  e.name,
  d.name AS department,
  e.salary
FROM employees e
JOIN departments d ON e.department_id = d.id
WHERE e.salary > 80000
ORDER BY e.salary DESC;`;

export { DEFAULT_SQL };
