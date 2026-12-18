function sortResultRows(result, sortCol, sortDir) {
  if (!result || !sortCol) return result;
  const colIdx = result.cols.indexOf(sortCol);
  if (colIdx < 0) return result;
  const sorted = [...result.rows].sort((a, b) => {
    const av = a[colIdx], bv = b[colIdx];
    let cmp;
    if (av == null) cmp = bv == null ? 0 : 1;
    else if (bv == null) cmp = -1;
    else if (typeof av === 'string') cmp = av.localeCompare(bv);
    else cmp = av < bv ? -1 : av > bv ? 1 : 0;
    return sortDir === 'desc' ? -cmp : cmp;
  });
  return { ...result, rows: sorted };
}

export { sortResultRows }
