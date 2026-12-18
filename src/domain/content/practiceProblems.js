const PRACTICE_PROBLEMS = [
  {
    id: 'p1',
    title: 'Max Salary Per Department',
    difficulty: 'Hard',
    category: 'Aggregation',
    tags: ['JOIN', 'GROUP BY', 'MAX', 'ORDER BY'],
    description: 'Find the maximum salary in each department. Display the **department name** (not ID) and the maximum salary aliased as `max_salary`. Sort the results by max salary in descending order.\n\nAvailable tables: `employees(id, name, department_id, salary, hire_date)`, `departments(id, name, location)`',
    hint: 'JOIN employees with departments on `e.department_id = d.id`, then GROUP BY the department name and apply MAX(e.salary). Don\'t forget ORDER BY.',
    solutionSql: `SELECT d.name AS department, MAX(e.salary) AS max_salary\nFROM employees e\nJOIN departments d ON e.department_id = d.id\nGROUP BY d.name\nORDER BY max_salary DESC;`,
    check: (rows, cols) => {
      if (!rows || rows.length === 0) return { ok: false, msg: 'No rows returned. Make sure your query runs without errors.' };
      if (rows.length !== 5) return { ok: false, msg: `Expected 5 rows (one per department), got ${rows.length}. Check your GROUP BY clause.` };
      const colsLower = cols.map(c => c.toLowerCase());
      const hasSalary = colsLower.some(c => c.includes('salary') || c.includes('max'));
      if (!hasSalary) return { ok: false, msg: 'Missing a salary/max column. Alias it as max_salary.' };
      const hasDept = colsLower.some(c => c.includes('dept') || c.includes('name') || c.includes('department'));
      if (!hasDept) return { ok: false, msg: 'Missing a department name column. Make sure you JOIN and select the department name.' };
      return { ok: true, msg: '✓ Correct! All 5 departments shown with their top salary, ordered highest first.' };
    }
  },
  {
    id: 'p2',
    title: 'High-Earning Departments',
    difficulty: 'Hard',
    category: 'HAVING',
    tags: ['JOIN', 'GROUP BY', 'HAVING', 'AVG', 'ROUND'],
    description: 'List only the departments where the **average salary exceeds $85,000**. For each qualifying department show: department name, average salary rounded to 2 decimals aliased as `avg_salary`, and employee count aliased as `emp_count`. Sort by avg_salary descending.\n\nAvailable tables: `employees`, `departments`',
    hint: 'Use HAVING AVG(e.salary) > 85000 after GROUP BY d.name. Use ROUND(AVG(e.salary), 2) and COUNT(*) in SELECT.',
    solutionSql: `SELECT d.name AS department, ROUND(AVG(e.salary), 2) AS avg_salary, COUNT(*) AS emp_count\nFROM employees e\nJOIN departments d ON e.department_id = d.id\nGROUP BY d.name\nHAVING AVG(e.salary) > 85000\nORDER BY avg_salary DESC;`,
    check: (rows, cols) => {
      if (!rows || rows.length === 0) return { ok: false, msg: 'No rows returned. Did you forget the HAVING clause?' };
      if (rows.length !== 2) return { ok: false, msg: `Expected 2 departments (Engineering & Finance), got ${rows.length}. Check your HAVING threshold.` };
      const colsLower = cols.map(c => c.toLowerCase());
      const hasAvg = colsLower.some(c => c.includes('avg') || c.includes('salary'));
      const hasCount = colsLower.some(c => c.includes('count') || c.includes('emp'));
      if (!hasAvg) return { ok: false, msg: 'Missing avg_salary column.' };
      if (!hasCount) return { ok: false, msg: 'Missing emp_count column — add COUNT(*) AS emp_count.' };
      return { ok: true, msg: '✓ Correct! Engineering and Finance are the two departments above $85k average.' };
    }
  },
  {
    id: 'p3',
    title: 'Product Revenue Ranking',
    difficulty: 'Hard',
    category: 'Multi-Join + HAVING',
    tags: ['JOIN', 'GROUP BY', 'SUM', 'HAVING', 'ORDER BY'],
    description: 'Calculate total revenue per product from the orders table. Display product `name`, `category`, and total revenue aliased as `total_revenue`. **Only include products that appear in at least 2 orders.** Sort by total revenue descending.\n\nAvailable tables: `products(id, name, category, price, stock)`, `orders(id, product_id, quantity, total, order_date)`',
    hint: 'JOIN orders with products on `o.product_id = p.id`. Use SUM(o.total) for revenue, GROUP BY p.name and p.category, then filter with HAVING COUNT(*) >= 2.',
    solutionSql: `SELECT p.name, p.category, SUM(o.total) AS total_revenue\nFROM orders o\nJOIN products p ON o.product_id = p.id\nGROUP BY p.name, p.category\nHAVING COUNT(*) >= 2\nORDER BY total_revenue DESC;`,
    check: (rows, cols) => {
      if (!rows || rows.length === 0) return { ok: false, msg: 'No rows returned. Did you join the tables correctly?' };
      const colsLower = cols.map(c => c.toLowerCase());
      const hasRevenue = colsLower.some(c => c.includes('revenue') || c.includes('total') || c.includes('sum'));
      const hasCategory = colsLower.some(c => c.includes('category') || c.includes('cat'));
      if (!hasRevenue) return { ok: false, msg: 'Missing total_revenue column — use SUM(o.total) AS total_revenue.' };
      if (!hasCategory) return { ok: false, msg: 'Missing category column — include p.category in SELECT and GROUP BY.' };
      if (rows.length > 8) return { ok: false, msg: `Got ${rows.length} rows — too many. Apply HAVING COUNT(*) >= 2 to filter products with fewer than 2 orders.` };
      return { ok: true, msg: `✓ Correct! Found ${rows.length} products with 2+ orders, ranked by revenue.` };
    }
  },
  {
    id: 'p4',
    title: 'Electronics Inventory Value',
    difficulty: 'Medium',
    category: 'Computed Columns',
    tags: ['WHERE', 'Expressions', 'ROUND', 'ORDER BY'],
    description: 'For the **Electronics category only**, calculate the total inventory value for each product as `price × stock`. Display: `name`, `price`, `stock`, and inventory value aliased as `inventory_value` (rounded to 2 decimals). Sort by inventory_value descending.\n\nAvailable table: `products(id, name, category, price, stock)`',
    hint: "Filter with WHERE category = 'Electronics'. Use ROUND(price * stock, 2) AS inventory_value in SELECT.",
    solutionSql: `SELECT name, price, stock, ROUND(price * stock, 2) AS inventory_value\nFROM products\nWHERE category = 'Electronics'\nORDER BY inventory_value DESC;`,
    check: (rows, cols) => {
      if (!rows || rows.length === 0) return { ok: false, msg: "No rows returned. Check your WHERE category = 'Electronics' filter." };
      if (rows.length !== 4) return { ok: false, msg: `Expected 4 Electronics products, got ${rows.length}.` };
      const colsLower = cols.map(c => c.toLowerCase());
      const hasValue = colsLower.some(c => c.includes('value') || c.includes('inventory'));
      if (!hasValue) return { ok: false, msg: 'Missing inventory_value column — alias your computed column.' };
      return { ok: true, msg: '✓ Correct! All 4 Electronics products shown with calculated inventory values.' };
    }
  },
  {
    id: 'p5',
    title: 'Top 3 Highest-Value Orders',
    difficulty: 'Hard',
    category: 'Ranking',
    tags: ['JOIN', 'ORDER BY', 'LIMIT'],
    description: 'Find the **top 3 individual orders** by total value. Display: order `id` aliased as `order_id`, product `name` aliased as `product`, `quantity`, and order `total`. Show exactly 3 rows — the three most expensive orders.\n\nAvailable tables: `orders`, `products`',
    hint: 'JOIN orders with products on o.product_id = p.id. No GROUP BY needed — you want individual rows. Use ORDER BY o.total DESC LIMIT 3.',
    solutionSql: `SELECT o.id AS order_id, p.name AS product, o.quantity, o.total\nFROM orders o\nJOIN products p ON o.product_id = p.id\nORDER BY o.total DESC\nLIMIT 3;`,
    check: (rows, cols) => {
      if (!rows || rows.length === 0) return { ok: false, msg: 'No rows returned.' };
      if (rows.length !== 3) return { ok: false, msg: `Expected exactly 3 rows, got ${rows.length}. Add LIMIT 3 and ORDER BY total DESC.` };
      const colsLower = cols.map(c => c.toLowerCase());
      const hasProduct = colsLower.some(c => c.includes('product') || c.includes('name'));
      if (!hasProduct) return { ok: false, msg: 'Missing product name column — JOIN with products to get the name.' };
      return { ok: true, msg: '✓ Correct! The 3 highest-value orders retrieved with product details.' };
    }
  },
  {
    id: 'p6',
    title: 'Department Headcount & Budget',
    difficulty: 'Hard',
    category: 'Full Aggregation',
    tags: ['JOIN', 'GROUP BY', 'HAVING', 'COUNT', 'SUM', 'AVG'],
    description: 'For each department with **more than 1 employee**, calculate: headcount aliased as `headcount`, total salary budget aliased as `total_budget`, and average salary aliased as `avg_salary` (rounded to 0 decimals). Show the department **name**. Sort by total_budget descending.\n\nAvailable tables: `employees`, `departments`',
    hint: 'JOIN employees with departments, GROUP BY d.name, then HAVING COUNT(*) > 1. Use COUNT(*), SUM(e.salary), ROUND(AVG(e.salary), 0).',
    solutionSql: `SELECT d.name AS department, COUNT(*) AS headcount, SUM(e.salary) AS total_budget, ROUND(AVG(e.salary), 0) AS avg_salary\nFROM employees e\nJOIN departments d ON e.department_id = d.id\nGROUP BY d.name\nHAVING COUNT(*) > 1\nORDER BY total_budget DESC;`,
    check: (rows, cols) => {
      if (!rows || rows.length === 0) return { ok: false, msg: 'No rows returned. Check your JOIN and GROUP BY.' };
      const colsLower = cols.map(c => c.toLowerCase());
      const hasCount = colsLower.some(c => c.includes('count') || c.includes('head'));
      const hasBudget = colsLower.some(c => c.includes('budget') || c.includes('sum') || c.includes('total'));
      const hasAvg = colsLower.some(c => c.includes('avg') || c.includes('salary'));
      if (!hasCount) return { ok: false, msg: 'Missing headcount — add COUNT(*) AS headcount.' };
      if (!hasBudget) return { ok: false, msg: 'Missing total_budget — add SUM(e.salary) AS total_budget.' };
      if (!hasAvg) return { ok: false, msg: 'Missing avg_salary — add ROUND(AVG(e.salary), 0) AS avg_salary.' };
      if (rows.length < 2) return { ok: false, msg: `Only ${rows.length} row — check your HAVING COUNT(*) > 1 filter.` };
      return { ok: true, msg: `✓ Correct! ${rows.length} departments shown with full headcount and salary breakdown.` };
    }
  },
  {
    id: 'p7',
    title: 'Category Sales Summary',
    difficulty: 'Hard',
    category: 'Multi-Join Analytics',
    tags: ['JOIN', 'GROUP BY', 'SUM', 'COUNT', 'AVG'],
    description: 'Summarize sales by product category. For each category show: `category`, total number of orders aliased as `order_count`, total units sold (sum of quantity) aliased as `units_sold`, and total revenue aliased as `revenue`. Sort by revenue descending.\n\nAvailable tables: `products`, `orders`',
    hint: 'JOIN orders with products on o.product_id = p.id. GROUP BY p.category. Use COUNT(*), SUM(o.quantity), SUM(o.total).',
    solutionSql: `SELECT p.category, COUNT(*) AS order_count, SUM(o.quantity) AS units_sold, SUM(o.total) AS revenue\nFROM orders o\nJOIN products p ON o.product_id = p.id\nGROUP BY p.category\nORDER BY revenue DESC;`,
    check: (rows, cols) => {
      if (!rows || rows.length === 0) return { ok: false, msg: 'No rows returned.' };
      const colsLower = cols.map(c => c.toLowerCase());
      const hasCat = colsLower.some(c => c.includes('category') || c.includes('cat'));
      const hasUnits = colsLower.some(c => c.includes('unit') || c.includes('quantity') || c.includes('qty'));
      const hasRevenue = colsLower.some(c => c.includes('revenue') || c.includes('total'));
      const hasCount = colsLower.some(c => c.includes('count') || c.includes('order'));
      if (!hasCat) return { ok: false, msg: 'Missing category column.' };
      if (!hasUnits) return { ok: false, msg: 'Missing units_sold — use SUM(o.quantity) AS units_sold.' };
      if (!hasRevenue) return { ok: false, msg: 'Missing revenue — use SUM(o.total) AS revenue.' };
      if (!hasCount) return { ok: false, msg: 'Missing order_count — use COUNT(*) AS order_count.' };
      return { ok: true, msg: `✓ Correct! ${rows.length} categories summarized by orders, units, and revenue.` };
    }
  },
  {
    id: 'p8',
    title: 'Employees Hired in 2020',
    difficulty: 'Medium',
    category: 'String Filtering',
    tags: ['WHERE', 'LIKE', 'JOIN', 'ORDER BY'],
    description: 'List all employees who were hired in **2020**. Display employee `name`, department `name` aliased as `department`, `salary`, and `hire_date`. Sort by hire_date ascending.\n\nHint: hire_date is stored as a string like `"2020-03-15"`. Use LIKE to match the year.\n\nAvailable tables: `employees`, `departments`',
    hint: "Filter with WHERE e.hire_date LIKE '2020%' to match all dates starting with 2020. JOIN with departments to get the department name.",
    solutionSql: `SELECT e.name, d.name AS department, e.salary, e.hire_date\nFROM employees e\nJOIN departments d ON e.department_id = d.id\nWHERE e.hire_date LIKE '2020%'\nORDER BY e.hire_date ASC;`,
    check: (rows, cols) => {
      if (!rows || rows.length === 0) return { ok: false, msg: "No rows returned. Try WHERE e.hire_date LIKE '2020%'." };
      if (rows.length !== 3) return { ok: false, msg: `Expected 3 employees hired in 2020, got ${rows.length}. Check your LIKE pattern.` };
      const colsLower = cols.map(c => c.toLowerCase());
      const hasDate = colsLower.some(c => c.includes('date') || c.includes('hire'));
      const hasDept = colsLower.some(c => c.includes('dept') || c.includes('department') || c.includes('name'));
      if (!hasDate) return { ok: false, msg: 'Include the hire_date column in your results.' };
      if (!hasDept) return { ok: false, msg: 'Missing department name — JOIN with departments.' };
      return { ok: true, msg: '✓ Correct! 3 employees hired in 2020: Alice, Grace, and Jake.' };
    }
  },
];

export { PRACTICE_PROBLEMS }
