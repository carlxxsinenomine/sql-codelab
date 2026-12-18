import { checkPracticeAnswer } from './practice.js';

describe('checkPracticeAnswer', () => {
  it('asks the user to run a query first when there is no result', () => {
    const problem = { check: vi.fn() };
    expect(checkPracticeAnswer(problem, null)).toEqual({
      ok: false,
      msg: 'Run your query first before checking.',
    });
    expect(problem.check).not.toHaveBeenCalled();
  });

  it('delegates validation with the result rows and columns', () => {
    const problem = { check: vi.fn(() => ({ ok: true, msg: 'Correct' })) };
    const result = { cols: ['department', 'max_salary'], rows: [['Engineering', 110000]] };

    expect(checkPracticeAnswer(problem, result)).toEqual({ ok: true, msg: 'Correct' });
    expect(problem.check).toHaveBeenCalledWith(result.rows, result.cols);
  });
});
