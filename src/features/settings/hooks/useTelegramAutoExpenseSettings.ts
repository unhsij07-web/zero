import {useCallback, useEffect, useState} from 'react';
import {AppState, Platform} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {useTranslation} from 'react-i18next';
import {usePreference} from '../../../ui/hooks/usePreference';
import {useReportFailure} from '../../../ui/hooks/useReportFailure';
import {
  configureTelegramAutoExpense,
  hasTelegramNotificationAccess,
  openTelegramNotificationAccessSettings,
  telegramAutoExpenseEnabledPreference,
  telegramAutoExpenseFilterPreference,
} from '../../../platform/telegramAutoExpense';
import {useDialog} from '../../../ui/context/DialogContext';

export const useTelegramAutoExpenseSettings = () => {
  const {t} = useTranslation();
  const {showAlert} = useDialog();
  const reportFailure = useReportFailure('settings.telegramSettingsFailed');
  const enabled = usePreference(telegramAutoExpenseEnabledPreference);
  const filter = usePreference(telegramAutoExpenseFilterPreference);
  const [accessGranted, setAccessGranted] = useState<boolean | null>(null);

  const refreshAccess = useCallback(async () => {
    if (Platform.OS !== 'android') return;
    try {
      setAccessGranted(await hasTelegramNotificationAccess());
    } catch (error) {
      await reportFailure(error);
    }
  }, [reportFailure]);

  useFocusEffect(
    useCallback(() => {
      void refreshAccess();
      const subscription = AppState.addEventListener('change', state => {
        if (state === 'active') void refreshAccess();
      });
      return () => subscription.remove();
    }, [refreshAccess]),
  );

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    try {
      configureTelegramAutoExpense(enabled, filter ?? '');
    } catch (error) {
      void reportFailure(error);
    }
  }, [enabled, filter, reportFailure]);

  const setFilter = useCallback(
    (value: string) => {
      try {
        telegramAutoExpenseFilterPreference.set(value.trim() ? value : null);
      } catch (error) {
        void reportFailure(error);
      }
    },
    [reportFailure],
  );

  const toggleEnabled = useCallback(async () => {
    const nextValue = !enabled;
    if (nextValue && !(filter ?? '').trim()) {
      await showAlert({type: 'warning', message: t('settings.telegramFilterRequired')});
      return;
    }
    try {
      telegramAutoExpenseEnabledPreference.set(nextValue);
      if (nextValue && accessGranted === false) {
        await showAlert({type: 'warning', message: t('settings.telegramAccessRequired')});
      }
    } catch (error) {
      await reportFailure(error);
    }
  }, [accessGranted, enabled, filter, reportFailure, showAlert, t]);

  const openAccessSettings = useCallback(() => {
    try {
      openTelegramNotificationAccessSettings();
    } catch (error) {
      void reportFailure(error);
    }
  }, [reportFailure]);

  return {
    enabled,
    filter: filter ?? '',
    accessGranted,
    setFilter,
    toggleEnabled,
    openAccessSettings,
  };
};
