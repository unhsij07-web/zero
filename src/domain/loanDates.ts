import {daysInMonth, shiftYearMonth} from './dates';
import type {IsoDay, LoanPaymentData} from './types';

export const dueDateForMonth = (yearMonth: string, dueDay: number): IsoDay | null => {
  const [yearText, monthText] = yearMonth.split('-');
  const year = Number(yearText);
  const month = Number(monthText);
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new Error(`Invalid loan due month: ${yearMonth}`);
  }
  if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) {
    throw new Error(`Invalid loan due day: ${dueDay}`);
  }
  if (dueDay > daysInMonth(year, month - 1)) {
    return null;
  }
  return `${yearText}-${monthText}-${String(dueDay).padStart(2, '0')}` as IsoDay;
};

export const nextUnattemptedDueDate = (
  startDate: string,
  dueDay: number,
  payments: readonly LoanPaymentData[],
  today: string,
): IsoDay | null => {
  const attemptedDates = new Set(payments.map(payment => payment.dueDate));
  const currentMonth = today.slice(0, 7);
  const startMonth = startDate.slice(0, 7);
  let month = currentMonth < startMonth ? startMonth : currentMonth;

  for (let offset = 0; offset < 1200; offset += 1) {
    const date = dueDateForMonth(month, dueDay);
    if (date && date >= startDate && date >= today && !attemptedDates.has(date)) {
      return date;
    }
    month = shiftYearMonth(month, 1);
  }
  return null;
};
