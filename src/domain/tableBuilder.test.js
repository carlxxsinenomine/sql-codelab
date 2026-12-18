import { buildCreateTableSQL, needsLength } from './tableBuilder.js'

const column = (overrides) => ({
  id: 'c1',
  name: 'id',
  type: 'INT',
  length: '',
  defaultVal: 'None',
  nullable: true,
  index: '---',
  autoInc: false,
  comment: '',
  ...overrides,
})

describe('needsLength', () => {
  it('returns true only for types that accept a length', () => {
    expect(needsLength('VARCHAR')).toBe(true)
    expect(needsLength('DECIMAL')).toBe(true)
    expect(needsLength('INT')).toBe(false)
    expect(needsLength('TEXT')).toBe(false)
  })
})

describe('buildCreateTableSQL', () => {
  it('builds column definitions, defaults, comments, and constraints', () => {
    const sql = buildCreateTableSQL({
      tableName: 'users',
      ifNotExists: true,
      cols: [
        column({ id: '1', name: 'id', type: 'INT', nullable: false, index: 'PRIMARY', autoInc: true, comment: 'primary key' }),
        column({ id: '2', name: 'email', type: 'VARCHAR', length: '255', nullable: false, index: 'UNIQUE' }),
        column({ id: '3', name: 'status', type: 'VARCHAR', length: '20', defaultVal: 'Custom...', index: 'INDEX' }),
        column({ id: '4', name: 'created_at', type: 'DATETIME', defaultVal: 'CURRENT_TIMESTAMP' }),
      ],
      customDefaults: { '3': 'active' },
    })

    expect(sql).toBe([
      'CREATE TABLE IF NOT EXISTS `users` (',
      '  `id` INT AUTO_INCREMENT NOT NULL COMMENT \'primary key\',',
      '  `email` VARCHAR(255) NOT NULL,',
      '  `status` VARCHAR(20) DEFAULT \'active\',',
      '  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,',
      '  PRIMARY KEY (`id`),',
      '  UNIQUE KEY `uq_email` (`email`),',
      '  INDEX `idx_status` (`status`)',
      ');',
    ].join('\n'))
  })

  it('handles custom defaults, omitted IF NOT EXISTS, and blank columns', () => {
    const sql = buildCreateTableSQL({
      tableName: '  ',
      ifNotExists: false,
      cols: [column({ name: 'note', type: 'VARCHAR', length: '100', defaultVal: 'NULL' })],
      customDefaults: {},
    })
    expect(sql).toContain('CREATE TABLE `new_table` (')
    expect(sql).toContain("`note` VARCHAR(100) DEFAULT NULL")
    expect(sql).not.toContain('IF NOT EXISTS')

    expect(buildCreateTableSQL({ tableName: 'x', ifNotExists: true, cols: [column({ name: '' })], customDefaults: {} }))
      .toBe('-- Add column names to generate SQL')
  })
})
