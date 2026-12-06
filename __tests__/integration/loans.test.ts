import {Q} from '@nozbe/watermelondb';
import {database} from '../../src/data/database/database';
import {Expense} from '../../src/data/database/models/Expense';
import {LoanPayment} from '../../src/data/database/models/LoanPayment';
import {createLoan, getLoans, processDueLoanPayments} from '../../src/data/services/loanService';
import {createIncome} from '../../src/data/services/incomeService';
import {createRefund} from '../../src/data/services/refundService';
import {getAllData} from '../../src/data/services/getService';
import {importAllData} from '../../src/data/services/importService';
import {CURRENT_EXPORT_VERSION} from '../../src/data/backup/export/format';
import {upgradeExportData} from '../../src/data/backup/export/upgrader';
import {validateExportEnvelope} from '../../src/data/backup/export/validate';
import {formatDate, isIsoDay} from '../../src/domain/dates';
import * as services from '../harness/services';

const setUp = async () => {
  await services.deleteAllData();
  const userId = await services.createUser('Ravi', '');
  const categoryId = await services.createCategory('Food', userId, 'pizza', '#111111', 'expense');
  const today = formatDate();
  if (!isIsoDay(today)) {
    throw new Error('Current date is not a local ISO day');
  }
  return {userId, categoryId, today, dueDay: Number(today.slice(8, 10))};
};

describe('loan installments', () => {
  it('records a full final EMI, includes refunds in available balance, and survives backup restore', async () => {
    const {userId, categoryId, today, dueDay} = await setUp();
    const originalExpense = await services.createExpense(
      userId,
      'Purchase',
      80,
      '',
      categoryId,
      `${today}T08:00:00`,
    );
    await createRefund(originalExpense, {amount: 30, date: `${today}T12:00:00`, note: ''});
    await createIncome(userId, {categoryId: `inc_${userId}`, amount: 100, date: today, note: 'Salary'});
    const loan = await createLoan(userId, {name: 'mPocket', totalAmount: 40, monthlyEmi: 50, dueDay});

    await expect(processDueLoanPayments(userId, today)).resolves.toEqual({
      insufficientLoans: [],
      paidLoans: ['mPocket'],
    });
    const expenses = await database.get<Expense>('expenses').query(Q.where('user_id', userId)).fetch();
    expect(expenses.find(expense => expense.title === 'EMI: mPocket')?.amount).toBe(50);
    await expect(getLoans(userId, today)).resolves.toMatchObject([
      {id: loan.id, remainingBalance: 0, nextDueDate: null, payments: [{status: 'paid', amount: 50}]},
    ]);

    const exported = await getAllData();
    if (!exported) {
      throw new Error('Loan backup could not be read');
    }
    const validation = validateExportEnvelope({
      key: 'zeroAAAAAAAAAAAAAAAA',
      version: CURRENT_EXPORT_VERSION,
      data: exported,
    });
    if (!validation.success || !validation.data) {
      throw new Error(validation.error ?? 'Loan backup did not validate');
    }
    await importAllData(upgradeExportData(validation.data));
    const restored = await getAllData();
    expect(restored?.loans).toEqual(exported.loans);
    expect(restored?.loanPayments).toEqual(exported.loanPayments);
  });

  it('records an insufficient attempt once and does not retry after money is added that month', async () => {
    const {userId, today, dueDay} = await setUp();
    await createLoan(userId, {name: 'mPocket', totalAmount: 100, monthlyEmi: 40, dueDay});

    await expect(processDueLoanPayments(userId, today)).resolves.toEqual({
      insufficientLoans: ['mPocket'],
      paidLoans: [],
    });
    await expect(processDueLoanPayments(userId, today)).resolves.toEqual({insufficientLoans: [], paidLoans: []});
    await createIncome(userId, {categoryId: `inc_${userId}`, amount: 100, date: today, note: 'Salary'});
    await expect(processDueLoanPayments(userId, today)).resolves.toEqual({insufficientLoans: [], paidLoans: []});

    const payments = await database.get<LoanPayment>('loan_payments').query(Q.where('user_id', userId)).fetch();
    const expenses = await database.get<Expense>('expenses').query(Q.where('user_id', userId)).fetch();
    expect(payments.map(payment => payment.status)).toEqual(['insufficient']);
    expect(expenses).toHaveLength(0);
  });
});
