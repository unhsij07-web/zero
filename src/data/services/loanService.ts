import {Q, type Model} from '@nozbe/watermelondb';
import {nanoid} from 'nanoid';
import {compareDateKeys, formatDate} from '../../domain/dates';
import {dueDateForMonth, nextUnattemptedDueDate} from '../../domain/loanDates';
import {fromMoneyUnits, toMoneyUnits} from '../../domain/money';
import type {IsoDay, LoanData, LoanPaymentData, LoanPaymentStatus} from '../../domain/types';
import {CATEGORY_SORT_STEP} from '../../domain/categoryOrder';
import {database} from '../database/database';
import {Category} from '../database/models/Category';
import {Expense} from '../database/models/Expense';
import {Loan} from '../database/models/Loan';
import {LoanPayment} from '../database/models/LoanPayment';
import {resolveDefaultAccount} from './accountService';
import {assertUserId} from './assertUserId';

export interface NewLoan {
  name: string;
  totalAmount: number;
  monthlyEmi: number;
  dueDay: number;
}

export interface DuePaymentResult {
  insufficientLoans: string[];
  paidLoans: string[];
}

export const getAllLoanIds = async (): Promise<string[]> =>
  (await database.get<Loan>('loans').query().fetch()).map(loan => loan.id);

const validateLoan = ({name, totalAmount, monthlyEmi, dueDay}: NewLoan): void => {
  if (!name.trim() || name.trim().length > 100) {
    throw new Error('Loan name must contain 1 to 100 characters');
  }
  if (!Number.isFinite(totalAmount) || toMoneyUnits(totalAmount) <= 0) {
    throw new Error('Loan total amount must be greater than zero');
  }
  if (!Number.isFinite(monthlyEmi) || toMoneyUnits(monthlyEmi) <= 0) {
    throw new Error('Monthly EMI must be greater than zero');
  }
  if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) {
    throw new Error('Loan due day must be between 1 and 31');
  }
};

const paymentFromModel = (payment: LoanPayment): LoanPaymentData => ({
  id: payment.id,
  loanId: payment.loanId,
  dueDate: payment.dueDate as IsoDay,
  amount: payment.amount,
  status: payment.status as LoanPaymentStatus,
  createdAt: payment.createdAt.getTime(),
});

export const createLoan = async (userId: string, input: NewLoan): Promise<{id: string; startDate: string}> => {
  assertUserId(userId, 'loan');
  validateLoan(input);
  const id = nanoid(24);
  const today = formatDate();
  await database.write(async () => {
    await database.get<Loan>('loans').create(loan => {
      loan._raw.id = id;
      loan.userId = userId;
      loan.name = input.name.trim();
      loan.totalAmount = input.totalAmount;
      loan.monthlyEmi = input.monthlyEmi;
      loan.dueDay = input.dueDay;
      loan.startDate = today;
      loan.active = true;
    });
  });
  return {id, startDate: today};
};

export const getLoans = async (userId: string, today: string = formatDate()): Promise<LoanData[]> => {
  assertUserId(userId, 'loan');
  const [loans, payments] = await Promise.all([
    database
      .get<Loan>('loans')
      .query(Q.where('user_id', userId), Q.sortBy('created_at', Q.desc))
      .fetch(),
    database
      .get<LoanPayment>('loan_payments')
      .query(Q.where('user_id', userId), Q.sortBy('due_date', Q.desc))
      .fetch(),
  ]);
  const paymentsByLoan = new Map<string, LoanPaymentData[]>();
  for (const payment of payments) {
    const list = paymentsByLoan.get(payment.loanId) ?? [];
    list.push(paymentFromModel(payment));
    paymentsByLoan.set(payment.loanId, list);
  }
  return loans.map(loan => {
    const loanPayments = paymentsByLoan.get(loan.id) ?? [];
    const paidUnits = loanPayments
      .filter(payment => payment.status === 'paid')
      .reduce((sum, payment) => sum + toMoneyUnits(payment.amount), 0);
    return {
      id: loan.id,
      name: loan.name,
      totalAmount: loan.totalAmount,
      monthlyEmi: loan.monthlyEmi,
      dueDay: loan.dueDay,
      startDate: loan.startDate as IsoDay,
      remainingBalance: fromMoneyUnits(Math.max(0, toMoneyUnits(loan.totalAmount) - paidUnits)),
      nextDueDate:
        Math.max(0, toMoneyUnits(loan.totalAmount) - paidUnits) === 0
          ? null
          : nextUnattemptedDueDate(loan.startDate, loan.dueDay, loanPayments, today),
      payments: [...loanPayments].sort((a, b) => compareDateKeys(a.dueDate, b.dueDate, -1)),
    };
  });
};

const readCurrentMonthAvailableUnits = async (userId: string, throughDay: string): Promise<number> => {
  const monthStart = `${throughDay.slice(0, 7)}-01`;
  const monthEnd = `${throughDay}T23:59:59`;
  const range = [Q.where('user_id', userId), Q.where('date', Q.gte(monthStart)), Q.where('date', Q.lte(monthEnd))];
  const [expenses, refunds, incomes] = await Promise.all([
    database.get('expenses').query(...range).unsafeFetchRaw(),
    database.get('refunds').query(...range).unsafeFetchRaw(),
    database.get('incomes').query(...range).unsafeFetchRaw(),
  ]);
  const total = (rows: {amount: number}[]): number => rows.reduce((sum, row) => sum + toMoneyUnits(row.amount), 0);
  return total(incomes) + total(refunds) - total(expenses);
};

const preparePayment = (
  userId: string,
  loanId: string,
  dueDate: string,
  amount: number,
  status: LoanPaymentStatus,
): LoanPayment =>
  database.get<LoanPayment>('loan_payments').prepareCreate(payment => {
    payment._raw.id = nanoid(24);
    payment.userId = userId;
    payment.loanId = loanId;
    payment.dueDate = dueDate;
    payment.amount = amount;
    payment.status = status;
  });

const getExpenseCategory = async (userId: string): Promise<{category: Category; create?: Category}> => {
  const categories = await database
    .get<Category>('categories')
    .query(Q.where('user_id', userId), Q.where('kind', 'expense'), Q.sortBy('sort_order', Q.asc))
    .fetch();
  if (categories[0]) {
    return {category: categories[0]};
  }
  const id = `loan_exp_${userId}`;
  const category = database.get<Category>('categories').prepareCreate(record => {
    record._raw.id = id;
    record.name = 'Loan Payments';
    record.kind = 'expense';
    record.sortOrder = CATEGORY_SORT_STEP;
    record.categoryStatus = true;
    record.userId = userId;
    record.icon = 'wallet';
    record.color = '#758595';
  });
  return {category, create: category};
};

/**
 * Processes any unattempted installment whose due date has arrived this month.
 * The payment marker and normal expense are committed together, so reopening
 * the app cannot record the same installment twice.
 */
export const processDueLoanPayments = async (
  userId: string,
  today: string = formatDate(),
): Promise<DuePaymentResult> => {
  assertUserId(userId, 'loan');
  const result: DuePaymentResult = {insufficientLoans: [], paidLoans: []};
  await database.write(async () => {
    const loans = await database
      .get<Loan>('loans')
      .query(Q.where('user_id', userId), Q.where('active', true), Q.sortBy('due_day', Q.asc))
      .fetch();
    if (loans.length === 0) {
      return;
    }
    const dueLoans = loans.flatMap(loan => {
      const dueDate = dueDateForMonth(today.slice(0, 7), loan.dueDay);
      return dueDate && dueDate >= loan.startDate && dueDate <= today ? [{loan, dueDate}] : [];
    });
    if (dueLoans.length === 0) {
      return;
    }

    const priorPayments = await database
      .get<LoanPayment>('loan_payments')
      .query(Q.where('user_id', userId), Q.where('due_date', Q.like(`${today.slice(0, 7)}%`)))
      .fetch();
    const attempted = new Set(priorPayments.map(payment => `${payment.loanId}:${payment.dueDate}`));
    const pending = dueLoans.filter(({loan, dueDate}) => !attempted.has(`${loan.id}:${dueDate}`));
    if (pending.length === 0) {
      return;
    }

    let availableUnits = await readCurrentMonthAvailableUnits(userId, today);
    const [existingPayments, expenseCategory] = await Promise.all([
      database.get<LoanPayment>('loan_payments').query(Q.where('user_id', userId)).fetch(),
      getExpenseCategory(userId),
    ]);
    const paidByLoan = new Map<string, number>();
    for (const payment of existingPayments) {
      if (payment.status === 'paid') {
        paidByLoan.set(
          payment.loanId,
          (paidByLoan.get(payment.loanId) ?? 0) + toMoneyUnits(payment.amount),
        );
      }
    }
    const {accountId, prepared: accountCreates} = await resolveDefaultAccount(userId);
    const writes: Model[] = [...accountCreates];
    if (expenseCategory.create) {
      writes.push(expenseCategory.create);
    }
    for (const {loan, dueDate} of pending) {
      const remainingUnits = Math.max(0, toMoneyUnits(loan.totalAmount) - (paidByLoan.get(loan.id) ?? 0));
      if (remainingUnits === 0) {
        writes.push(
          loan.prepareUpdate(updated => {
            updated.active = false;
          }),
        );
        continue;
      }

      const emiUnits = toMoneyUnits(loan.monthlyEmi);
      if (availableUnits < emiUnits) {
        writes.push(preparePayment(userId, loan.id, dueDate, loan.monthlyEmi, 'insufficient'));
        result.insufficientLoans.push(loan.name);
        continue;
      }

      const expense = database.get<Expense>('expenses').prepareCreate(record => {
        record.title = `EMI: ${loan.name}`;
        record.amount = loan.monthlyEmi;
        record.description = 'Monthly loan EMI';
        record.categoryId = expenseCategory.category.id;
        record.userId = userId;
        record.date = `${dueDate}T09:00:00`;
        record.accountId = accountId;
      });
      writes.push(expense, preparePayment(userId, loan.id, dueDate, loan.monthlyEmi, 'paid'));
      availableUnits -= emiUnits;
      const paidUnits = (paidByLoan.get(loan.id) ?? 0) + emiUnits;
      paidByLoan.set(loan.id, paidUnits);
      if (paidUnits >= toMoneyUnits(loan.totalAmount)) {
        writes.push(
          loan.prepareUpdate(updated => {
            updated.active = false;
          }),
        );
      }
      result.paidLoans.push(loan.name);
    }
    if (writes.length > 0) {
      await database.batch(writes);
    }
  });
  return result;
};
