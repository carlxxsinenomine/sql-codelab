function executeQuery(database, sql) {
  try {
    const results = database.run(sql);
    return { ok: true, results, error: null };
  } catch (error) {
    return { ok: false, results: null, error: error?.message ?? String(error) };
  }
}

function executePracticeQuery(database, sql) {
  const outcome = executeQuery(database, sql);
  if (!outcome.ok) {
    return { ok: false, result: null, error: outcome.error };
  }
  return {
    ok: true,
    result: outcome.results[outcome.results.length - 1] ?? null,
    error: null,
  };
}

export { executeQuery, executePracticeQuery };
