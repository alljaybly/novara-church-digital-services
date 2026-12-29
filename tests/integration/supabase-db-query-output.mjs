const UNREADABLE_RESULT = "Supabase CLI returned an unreadable local query result.";

function isRow(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function parseSupabaseDbQueryRows(output) {
  let result;
  try {
    result = JSON.parse(output.trim());
  } catch {
    throw new Error(UNREADABLE_RESULT);
  }

  let rows;
  if (Array.isArray(result)) {
    rows = result;
  } else if (
    isRow(result)
    && Array.isArray(result.rows)
    && typeof result.boundary === "string"
    && typeof result.warning === "string"
  ) {
    rows = result.rows;
  } else {
    throw new Error(UNREADABLE_RESULT);
  }

  if (!rows.every(isRow)) throw new Error(UNREADABLE_RESULT);
  return rows;
}
