import { describe, expect, it } from 'vitest'
import type { DriverKind } from '../../../shared/types'
import { formatSql } from '../sqlFormat'

describe('formatSql', () => {
  it.each<[DriverKind, string, string]>([
    ['mysql', "select `col`,'a; b' from `tbl`;", "select\n  `col`,\n  'a; b'\nfrom\n  `tbl`;"],
    ['postgres', 'select $$a; b$$::text, $1;', 'select\n  $$a; b$$::text,\n  $1;'],
    ['sqlite', "select [col], x'AB' from [tbl];", "select\n  [col],\n  x'AB'\nfrom\n  [tbl];"],
    ['mssql', 'select top 1 [col] from [tbl];', 'select\n  top 1 [col]\nfrom\n  [tbl];']
  ])('uses the %s dialect', (driver, sql, expected) => {
    expect(formatSql(sql, driver)).toBe(expected)
  })

  it('keeps surrounding statements and the trailing comment intact', () => {
    const before = 'select 0; '
    const selected = 'select 1; -- note\nselect 2;\n'
    const after = 'select 3;'
    expect(formatSql(before + selected + after, 'mysql', before.length, before.length + selected.length))
      .toBe('select\n  1;\n\n-- note\nselect\n  2;\n')
  })

  it('leaves an incomplete query or a selection inside a quoted value alone', () => {
    expect(formatSql("select 'unclosed", 'mysql')).toBe("select 'unclosed")
    expect(formatSql("select 'select 1'", 'mysql', 8, 16)).toBe('select 1')
  })

  it.each<[DriverKind, string]>([
    ['mysql', "select _utf8mb4'a'"],
    ['postgres', "select 'a'\n'b'"]
  ])('preserves meaningful whitespace in %s string literals', (driver, sql) => {
    expect(formatSql(sql, driver)).toBe(sql)
  })
})
