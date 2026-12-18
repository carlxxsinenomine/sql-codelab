import { sortResultRows } from '../../domain/results/sortRows.js';
import { getChartConfig } from '../../domain/results/chartConfig.js';

function prepareResults(results, sortCol, sortDir) {
  const displayResult = results?.filter(item => item.kind === 'rows').at(-1) ?? null;
  const messages = results?.filter(item => item.kind === 'msg') ?? [];
  const sortedResult = sortResultRows(displayResult, sortCol, sortDir);
  const chartConfig = sortedResult
    ? getChartConfig(sortedResult.cols, sortedResult.rows)
    : null;
  return { displayResult, messages, sortedResult, chartConfig };
}

export { prepareResults };
