const COOKBOOK = [
  {id:'basics',label:'Basic SELECT',icon:'📋',items:[
    {title:'Select All Columns',desc:'Retrieve all columns from a table',sql:'SELECT * FROM employees;'},
    {title:'Select Specific Columns',desc:'Choose which columns to return',sql:'SELECT name, salary, hire_date\nFROM employees;'},
    {title:'Column Aliases',desc:'Rename columns in the output with AS',sql:'SELECT\n  name AS employee_name,\n  salary AS annual_pay\nFROM employees;'},
    {title:'Limit & Offset',desc:'Return a specific number of rows',sql:'SELECT * FROM products\nORDER BY price DESC\nLIMIT 5;'},
    {title:'Remove Duplicates',desc:'Use DISTINCT to deduplicate results',sql:'SELECT DISTINCT category\nFROM products\nORDER BY category;'},
    {title:'Computed Columns',desc:'Calculate new values in SELECT',sql:"SELECT\n  name,\n  salary,\n  ROUND(salary * 0.1, 2) AS bonus\nFROM employees;"},
  ]},
  {id:'filtering',label:'Filtering',icon:'🔍',items:[
    {title:'Basic WHERE',desc:'Filter rows by a condition',sql:'SELECT * FROM employees\nWHERE salary > 85000\nORDER BY salary DESC;'},
    {title:'AND / OR',desc:'Combine multiple conditions',sql:'SELECT * FROM employees\nWHERE salary > 70000\n  AND department_id = 1;'},
    {title:'LIKE Pattern',desc:'Match string patterns (% = any chars, _ = one char)',sql:"SELECT * FROM employees\nWHERE name LIKE 'A%';"},
    {title:'IN List',desc:'Match against a set of values',sql:"SELECT * FROM products\nWHERE category IN ('Electronics', 'Furniture');"},
    {title:'BETWEEN Range',desc:'Filter values within an inclusive range',sql:'SELECT * FROM employees\nWHERE salary BETWEEN 80000 AND 100000;'},
    {title:'NULL Checks',desc:'IS NULL / IS NOT NULL checks',sql:'SELECT * FROM employees\nWHERE hire_date IS NOT NULL;'},
    {title:'NOT IN',desc:'Exclude rows matching a list',sql:"SELECT * FROM products\nWHERE category NOT IN ('Stationery', 'Office');"},
  ]},
  {id:'aggregations',label:'Aggregations',icon:'📊',items:[
    {title:'COUNT',desc:'Count rows or non-null values',sql:'SELECT COUNT(*) AS total_employees\nFROM employees;'},
    {title:'SUM / AVG / MIN / MAX',desc:'Compute statistics on a column',sql:'SELECT\n  SUM(salary) AS total_payroll,\n  AVG(salary) AS avg_salary,\n  MIN(salary) AS min_salary,\n  MAX(salary) AS max_salary\nFROM employees;'},
    {title:'GROUP BY',desc:'Aggregate data by category',sql:'SELECT\n  department_id,\n  COUNT(*) AS headcount,\n  ROUND(AVG(salary), 0) AS avg_salary\nFROM employees\nGROUP BY department_id\nORDER BY avg_salary DESC;'},
    {title:'HAVING',desc:'Filter groups after aggregation',sql:'SELECT\n  department_id,\n  COUNT(*) AS headcount\nFROM employees\nGROUP BY department_id\nHAVING COUNT(*) > 2;'},
    {title:'Category Stats',desc:'Aggregate products by category',sql:'SELECT\n  category,\n  COUNT(*) AS products,\n  ROUND(AVG(price), 2) AS avg_price,\n  SUM(stock) AS total_stock\nFROM products\nGROUP BY category\nORDER BY avg_price DESC;'},
  ]},
  {id:'joins',label:'JOINs',icon:'🔗',items:[
    {title:'INNER JOIN',desc:'Match rows that exist in both tables',sql:'SELECT\n  e.name,\n  d.name AS department,\n  d.location,\n  e.salary\nFROM employees e\nJOIN departments d\n  ON e.department_id = d.id\nORDER BY e.salary DESC;'},
    {title:'LEFT JOIN',desc:'All left rows, with matched right rows (or NULLs)',sql:'SELECT\n  e.name,\n  d.name AS department\nFROM employees e\nLEFT JOIN departments d\n  ON e.department_id = d.id;'},
    {title:'Multi-table JOIN',desc:'Join three tables together',sql:'SELECT\n  o.id AS order_id,\n  p.name AS product,\n  p.category,\n  o.quantity,\n  o.total\nFROM orders o\nJOIN products p\n  ON o.product_id = p.id\nORDER BY o.total DESC;'},
    {title:'JOIN with Aggregation',desc:'Combine JOIN with GROUP BY',sql:'SELECT\n  d.name AS department,\n  COUNT(*) AS headcount,\n  ROUND(AVG(e.salary), 0) AS avg_salary\nFROM employees e\nJOIN departments d ON e.department_id = d.id\nGROUP BY d.name\nORDER BY avg_salary DESC;'},
  ]},
  {id:'strings',label:'String Functions',icon:'✏️',items:[
    {title:'UPPER / LOWER',desc:'Convert string case',sql:'SELECT name, UPPER(name) AS upper_name\nFROM employees;'},
    {title:'LENGTH',desc:'Get string length',sql:'SELECT name, LENGTH(name) AS name_length\nFROM employees\nORDER BY name_length DESC;'},
    {title:'SUBSTR',desc:'Extract a portion of a string',sql:"SELECT\n  name,\n  SUBSTR(name, 1, 5) AS first_5\nFROM employees;"},
    {title:'Concatenation (||)',desc:'Combine strings with ||',sql:"SELECT\n  name || ' — $' || salary AS employee_info\nFROM employees;"},
    {title:'REPLACE',desc:'Replace substrings within a string',sql:"SELECT name, REPLACE(name, ' ', '_') AS slug\nFROM employees;"},
    {title:'TRIM',desc:'Remove leading/trailing whitespace',sql:"SELECT TRIM(name) AS trimmed_name\nFROM employees;"},
  ]},
  {id:'ddl',label:'DDL',icon:'🏗️',items:[
    {title:'CREATE TABLE',desc:'Define a new table with typed columns',sql:"CREATE TABLE customers (\n  id INTEGER,\n  name VARCHAR(100),\n  email VARCHAR(255),\n  age INTEGER,\n  created_at DATE\n);"},
    {title:'DROP TABLE',desc:'Remove a table from the database',sql:'-- Warning: this permanently removes the table!\nDROP TABLE IF EXISTS customers;'},
    {title:'INSERT INTO',desc:'Add a new row to a table',sql:"INSERT INTO employees (id, name, department_id, salary, hire_date)\nVALUES (11, 'Lisa Park', 2, 76000, '2023-06-01');"},
    {title:'Multi-row INSERT',desc:'Insert multiple rows in one statement',sql:"INSERT INTO employees (id, name, department_id, salary, hire_date)\nVALUES\n  (12, 'Mike Ross', 1, 93000, '2023-07-15'),\n  (13, 'Nancy Drew', 3, 82000, '2023-08-20');"},
  ]},
  {id:'dml',label:'DML',icon:'✍️',items:[
    {title:'UPDATE rows',desc:'Modify existing records',sql:'UPDATE employees\nSET salary = salary * 1.1\nWHERE department_id = 1;'},
    {title:'DELETE rows',desc:'Remove rows matching a condition',sql:'DELETE FROM employees\nWHERE salary < 70000;'},
    {title:'Conditional UPDATE',desc:'Update with a CASE expression',sql:"UPDATE employees\nSET salary = CASE\n  WHEN department_id = 1 THEN salary * 1.15\n  WHEN department_id = 2 THEN salary * 1.08\n  ELSE salary * 1.05\nEND;"},
  ]},
  {id:'advanced',label:'Advanced',icon:'⚡',items:[
    {title:'CASE Expression',desc:'Conditional logic in SELECT clause',sql:"SELECT\n  name,\n  salary,\n  CASE\n    WHEN salary >= 100000 THEN 'Senior'\n    WHEN salary >= 80000 THEN 'Mid-level'\n    ELSE 'Junior'\n  END AS level\nFROM employees\nORDER BY salary DESC;"},
    {title:'String Aggregation Pattern',desc:'Get stats along with grouping',sql:'SELECT\n  department_id,\n  COUNT(*) AS count,\n  ROUND(AVG(salary), 0) AS avg_salary,\n  MAX(salary) AS top_salary\nFROM employees\nGROUP BY department_id\nORDER BY department_id;'},
    {title:'COALESCE (NULL handling)',desc:'Return first non-null value',sql:'SELECT\n  name,\n  COALESCE(salary, 0) AS salary\nFROM employees;'},
    {title:'String functions chain',desc:'Combine multiple string functions',sql:"SELECT\n  name,\n  UPPER(SUBSTR(name, 1, 1)) || LOWER(SUBSTR(name, 2)) AS formatted\nFROM employees;"},
  ]},
];

export { COOKBOOK }
