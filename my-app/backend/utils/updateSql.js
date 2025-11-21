// Вспомогательная функция для конвертации SQL запросов
// Используется для замены ? на $1, $2, $3 и т.д.

export function convertSqlPlaceholders(sql, params = []) {
  let paramIndex = 1;
  const convertedSql = sql.replace(/\?/g, () => `$${paramIndex++}`);
  return convertedSql;
}

// Функция для построения динамических запросов с параметрами
export function buildDynamicQuery(baseQuery, conditions, params) {
  let query = baseQuery;
  let paramIndex = 1;
  const finalParams = [];
  
  for (const condition of conditions) {
    if (condition.value !== undefined && condition.value !== null && condition.value !== '') {
      query += ` ${condition.operator} ${condition.field} $${paramIndex}`;
      finalParams.push(condition.value);
      paramIndex++;
    }
  }
  
  return { query, params: finalParams };
}





