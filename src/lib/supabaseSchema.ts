type PostgrestLikeError = {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
};

export const SCHEMA_SYNC_SQL_FILE = "supabase/schema_sync.sql";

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

export function getMissingRelationHelp(featureName: string, relation: string) {
  return `${featureName} is not set up in your Supabase database yet because the ${relation} table is missing. Run the SQL from ${SCHEMA_SYNC_SQL_FILE} in the Supabase SQL Editor, then refresh.`;
}
