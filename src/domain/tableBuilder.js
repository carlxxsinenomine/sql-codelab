const COL_TYPES = ['INT','BIGINT','SMALLINT','TINYINT','DECIMAL','FLOAT','DOUBLE','VARCHAR','CHAR','TEXT','MEDIUMTEXT','LONGTEXT','BLOB','DATE','DATETIME','TIMESTAMP','TIME','BOOLEAN','JSON','UUID'];
const COL_DEFAULTS = ['None','NULL','CURRENT_TIMESTAMP','0','1','""','Custom...'];
const COL_INDEXES = ['---','PRIMARY','UNIQUE','INDEX','FULLTEXT'];

function needsLength(type) {
  return ['VARCHAR','CHAR','DECIMAL','FLOAT','DOUBLE'].includes(type);
}

function buildCreateTableSQL({ tableName, ifNotExists, cols, customDefaults }) {
  const name = tableName.trim() || 'new_table';
  const ine = ifNotExists ? 'IF NOT EXISTS ' : '';
  const colDefs = cols.map(c => {
    if (!c.name.trim()) return null;
    let def = `  \`${c.name.trim()}\` ${c.type}`;
    if (needsLength(c.type) && c.length) def += `(${c.length})`;
    if (c.autoInc) def += ' AUTO_INCREMENT';
    if (!c.nullable) def += ' NOT NULL';
    const dv = c.defaultVal === 'Custom...' ? (customDefaults[c.id] || '') : c.defaultVal;
    if (dv && dv !== 'None') def += ` DEFAULT ${dv === 'NULL' ? 'NULL' : dv === 'CURRENT_TIMESTAMP' ? 'CURRENT_TIMESTAMP' : `'${dv}'`}`;
    if (c.comment.trim()) def += ` COMMENT '${c.comment.trim()}'`;
    return def;
  }).filter(Boolean);

  const constraints = [];
  const pkCols = cols.filter(c => c.index === 'PRIMARY' && c.name.trim());
  if (pkCols.length) constraints.push(`  PRIMARY KEY (${pkCols.map(c => `\`${c.name}\``).join(', ')})`);
  cols.filter(c => c.index === 'UNIQUE' && c.name.trim()).forEach(c => {
    constraints.push(`  UNIQUE KEY \`uq_${c.name}\` (\`${c.name}\`)`);
  });
  cols.filter(c => c.index === 'INDEX' && c.name.trim()).forEach(c => {
    constraints.push(`  INDEX \`idx_${c.name}\` (\`${c.name}\`)`);
  });

  const all = [...colDefs, ...constraints];
  if (!all.length) return '-- Add column names to generate SQL';
  return `CREATE TABLE ${ine}\`${name}\` (\n${all.join(',\n')}\n);`;
}

export { COL_TYPES, COL_DEFAULTS, COL_INDEXES, needsLength, buildCreateTableSQL }
