import {dueDateForMonth, nextUnattemptedDueDate} from '../../../src/domain/loanDates';
import type {LoanPaymentData} from '../../../src/domain/types';

const payment = (dueDate: string): LoanPaymentData => ({
  id: 'payment',
  loanId: 'loan',
  dueDate: dueDate as LoanPaymentData['dueDate'],
  amount: 100,
  status: 'insufficient',
  createdAt: 1,
});

describe('loan due dates', () => {
  it('skips a due day that does not exist in a short month', () => {
    expect(dueDateForMonth('2025-02', 31)).toBeNull();
    expect(dueDateForMonth('2025-02', 28)).toBe('2025-02-28');
  });

  it('uses today as the first due date when it has not been attempted', () => {
    expect(nextUnattemptedDueDate('2025-04-04', 4, [], '2025-04-04')).toBe('2025-04-04');
  });

  it('skips attempted dates and short months when finding the next installment', () => {
    expect(nextUnattemptedDueDate('2025-01-31', 31, [payment('2025-01-31')], '2025-01-31')).toBe('2025-03-31');
  });
});
