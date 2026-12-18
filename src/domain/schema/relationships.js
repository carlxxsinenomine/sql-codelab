function detectRelationships(schema) {
  const rels = [];
  const tableNames = Object.keys(schema);
  for (const [tname, tbl] of Object.entries(schema)) {
    for (const col of tbl.cols) {
      if (col.endsWith('_id') && col !== 'id') {
        const prefix = col.slice(0, -3);
        const target = tableNames.find(t => t === prefix || t === prefix + 's' || t === prefix + 'es' || t.startsWith(prefix));
        if (target && target !== tname) {
          rels.push({ fromTable: tname, fromCol: col, toTable: target, toCol: 'id', color: '' });
        }
      }
    }
  }
  const palette = ['#F59E0B','#3B82F6','#10B981','#EF4444','#8B5CF6','#EC4899','#06B6D4'];
  rels.forEach((r, i) => { r.color = palette[i % palette.length]; });
  return rels;
}

function inferColType(tbl, col, colIdx) {
  if (col === 'id' || col.endsWith('_id')) return 'int';
  const vals = tbl.rows.slice(0, 8).map(r => r[colIdx]).filter(v => v != null);
  if (!vals.length) return 'text';
  if (vals.every(v => typeof v === 'number' && Number.isInteger(v))) return 'int';
  if (vals.every(v => typeof v === 'number')) return 'decimal';
  if (vals.every(v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v))) return 'date';
  const maxLen = Math.max(...vals.map(v => String(v).length));
  if (vals.every(v => typeof v === 'string') && maxLen <= 2) return 'char(2)';
  if (vals.every(v => typeof v === 'string')) return `varchar(${Math.min(255, maxLen * 2 + 20)})`;
  return 'text';
}

export { detectRelationships, inferColType }
