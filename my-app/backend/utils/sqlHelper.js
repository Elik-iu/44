/**
 * Конвертирует SQL запрос с плейсхолдерами ? в PostgreSQL формат $1, $2, ...
 */
export function convertToPostgres(sql, params = []) {
  let paramIndex = 1;
  const convertedSql = sql.replace(/\?/g, () => `$${paramIndex++}`);
  return { sql: convertedSql, params };
}





