import { formatDialect, mysql, postgresql, sqlite, transactsql } from 'sql-formatter'
import { sameSqlTokens, SPLIT_RULES } from '../../shared/sqlSplit'
import type { DriverKind } from '../../shared/types'

const DIALECTS = { mysql, postgres: postgresql, sqlite, mssql: transactsql }

/** Returns a replacement for the requested range, or the original on unsupported SQL. */
export function formatSql(sql: string, driver: DriverKind, start = 0, end = sql.length): string {
  const original = sql.slice(start, end)
  const body = original.trim()
  if (!body) return original

  try {
    const formatted = formatDialect(body, { dialect: DIALECTS[driver] })
    const leading = original.slice(0, original.length - original.trimStart().length)
    const trailing = original.slice(original.trimEnd().length)
    const replacement = leading + formatted + trailing
    const updated = sql.slice(0, start) + replacement + sql.slice(end)
    // Check the surrounding SQL too, since a selection may start or end inside a token.
    return sameSqlTokens(sql, updated, SPLIT_RULES[driver]) ? replacement : original
  } catch {
    return original
  }
}
