type PostgrestLikeError = {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
};

export const SCHEMA_SYNC_SQL_FILE = "supabase/schema_sync.sql";

function joinHumanList(items: string[]) {
  if (items.length <= 1) {
    return items[0] || "";
  }

  if (items.length === 2) {
    return `${items[0]} and ${items[1]}`;
  }

  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

export function isMissingRelationError(error: unknown, relation: string) {
  if (!error || typeof error !== "object") {
    return false;
  }

  const postgrestError = error as PostgrestLikeError;
  const relationName = relation.toLowerCase();
  const haystack = [
    postgrestError.message,
    postgrestError.details,
    postgrestError.hint,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return (
    postgrestError.code === "PGRST205" ||
    haystack.includes(`public.${relationName}`) ||
    haystack.includes(`relation "${relationName}" does not exist`) ||
    haystack.includes(`table '${relationName}'`)
  );
}

export function isMissingColumnError(error: unknown, table: string, column: string) {
  if (!error || typeof error !== "object") {
    return false;
  }

  const postgrestError = error as PostgrestLikeError;
  const tableName = table.toLowerCase();
  const columnName = column.toLowerCase();
  const haystack = [
    postgrestError.message,
    postgrestError.details,
    postgrestError.hint,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return (
    postgrestError.code === "PGRST204" ||
    (haystack.includes(`'${columnName}' column`) && haystack.includes(`'${tableName}'`)) ||
    haystack.includes(`column "${columnName}" does not exist`)
  );
}

export function hasSchemaField(record: unknown, field: string) {
  return !!record && typeof record === "object" && Object.prototype.hasOwnProperty.call(record, field);
}

export function getMissingRelationHelp(featureName: string, relation: string) {
  return `${featureName} is not set up in your Supabase database yet because the ${relation} table is missing. Run the SQL from ${SCHEMA_SYNC_SQL_FILE} in the Supabase SQL Editor, then refresh.`;
}

export function getMissingColumnsHelp(featureName: string, table: string, columns: string[]) {
  const qualifiedColumns = columns.map((column) => `${table}.${column}`);
  const missingColumns = joinHumanList(qualifiedColumns);
  const verb = columns.length === 1 ? "is" : "are";

  return `${featureName} ${verb} not set up in your Supabase database yet because ${missingColumns} ${verb} missing. Run the SQL from ${SCHEMA_SYNC_SQL_FILE} in the Supabase SQL Editor, then refresh.`;
}
