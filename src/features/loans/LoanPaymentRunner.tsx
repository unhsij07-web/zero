import React, {useCallback, useEffect, useRef} from 'react';
import {Alert, AppState} from 'react-native';
import {useTranslation} from 'react-i18next';
import {getLoans, processDueLoanPayments} from '../../data/services/loanService';
import {appendErrorLog} from '../../platform/errorLog';
import {scheduleLoanReminder, cancelLoanReminder} from '../../platform/loanNotifications';
import {formatDate} from '../../domain/dates';
import {useAppSelector} from '../../store/hooks';
import {selectUserId} from '../../store/slices/userIdSlice';

export const LoanPaymentRunner = () => {
  const {t} = useTranslation();
  const userId = useAppSelector(selectUserId);
  const running = useRef(false);

  const run = useCallback(async () => {
    if (!userId || running.current) {
      return;
    }
    running.current = true;
    try {
      const result = await processDueLoanPayments(userId, formatDate());
      if (result.insufficientLoans.length > 0) {
        Alert.alert(
          t('loans.insufficientAlertTitle'),
          result.insufficientLoans
            .map(name => t('loans.insufficientAlertBody', {name}))
            .join('\n\n'),
        );
      }
      const loans = await getLoans(userId);
      for (const loan of loans) {
        if (loan.remainingBalance === 0 || !loan.nextDueDate) {
          cancelLoanReminder(loan.id);
        } else {
          scheduleLoanReminder(
            loan.id,
            loan.dueDay,
            loan.startDate,
            t('loans.reminderTitle'),
            t('loans.reminderBody', {name: loan.name}),
          );
        }
      }
    } catch (error) {
      appendErrorLog(error, false);
      Alert.alert(t('loans.processingFailed'));
    } finally {
      running.current = false;
    }
  }, [t, userId]);

  useEffect(() => {
    if (!userId) {
      return;
    }
    void run();
    const dailyCheck = setInterval(() => void run(), 24 * 60 * 60 * 1000);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        void run();
      }
    });
    return () => {
      clearInterval(dailyCheck);
      subscription.remove();
    };
  }, [run, userId]);

  return null;
};
