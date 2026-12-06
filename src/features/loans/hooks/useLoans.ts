import {useCallback, useState} from 'react';
import {useFocusEffect} from '@react-navigation/native';
import {useTranslation} from 'react-i18next';
import {getLoans} from '../../../data/services/loanService';
import type {LoanData} from '../../../domain/types';
import {appendErrorLog} from '../../../platform/errorLog';
import {useAppSelector} from '../../../store/hooks';
import {selectUserId} from '../../../store/slices/userIdSlice';
import {useDialog} from '../../../ui/context/DialogContext';

export const useLoans = () => {
  const {t} = useTranslation();
  const userId = useAppSelector(selectUserId);
  const {showAlert} = useDialog();
  const [loans, setLoans] = useState<LoanData[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setLoans(await getLoans(userId));
    } catch (error) {
      appendErrorLog(error, false);
      await showAlert({type: 'error', message: t('loans.loadFailed')});
    } finally {
      setLoading(false);
    }
  }, [showAlert, t, userId]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  return {loans, loading};
};
