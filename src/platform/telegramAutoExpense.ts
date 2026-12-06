import {Platform} from 'react-native';
import NativeTelegramAutoExpense from '../native/specs/NativeTelegramAutoExpense';
import {booleanValue, createMmkvPreference, optionalString} from './mmkvPreference';

export const telegramAutoExpenseEnabledPreference = createMmkvPreference(
  'telegramAutoExpenseEnabled',
  booleanValue,
  false,
);
export const telegramAutoExpenseFilterPreference = createMmkvPreference<string | null>(
  'telegramAutoExpenseFilter',
  optionalString,
  null,
);

const nativeModule = () => {
  if (!NativeTelegramAutoExpense) {
    throw new Error('Native Telegram auto-expense module is unavailable');
  }
  return NativeTelegramAutoExpense;
};

export const configureTelegramAutoExpense = (enabled: boolean, filter: string): void => {
  if (Platform.OS !== 'android') return;
  const normalizedFilter = filter.trim();
  nativeModule().configure(enabled && normalizedFilter.length > 0, normalizedFilter);
};

export const hasTelegramNotificationAccess = async (): Promise<boolean> => {
  if (Platform.OS !== 'android') return false;
  return nativeModule().hasNotificationAccess();
};

export const openTelegramNotificationAccessSettings = (): void => {
  if (Platform.OS === 'android') {
    nativeModule().openNotificationAccessSettings();
  }
};

export const markTelegramNotificationProcessed = (notificationId: string): void => {
  if (Platform.OS !== 'android') return;
  nativeModule().markNotificationProcessed(notificationId);
};

export const releaseTelegramNotification = (notificationId: string): void => {
  if (Platform.OS !== 'android') return;
  nativeModule().releaseNotification(notificationId);
};
