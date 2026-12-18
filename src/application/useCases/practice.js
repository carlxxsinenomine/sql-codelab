function checkPracticeAnswer(problem, result) {
  if (!result) {
    return { ok: false, msg: 'Run your query first before checking.' };
  }
  return problem.check(result.rows, result.cols);
}

export { checkPracticeAnswer };
