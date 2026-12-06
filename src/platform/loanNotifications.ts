import {PermissionsAndroid, Platform} from 'react-native';
import NativeLoanNotifications from '../native/specs/NativeLoanNotifications';

const nativeModule = () => {
  if (!NativeLoanNotifications) {
    throw new Error('Native loan notification module is unavailable');
  }
  return NativeLoanNotifications;
};

export const requestLoanNotificationAuthorization = async (): Promise<boolean> => {
  if (Platform.OS === 'android' && Number(Platform.Version) >= 33) {
    const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
    if (result !== PermissionsAndroid.RESULTS.GRANTED) {
      return false;
    }
  }
  return nativeModule().requestAuthorization();
};

export const scheduleLoanReminder = (
  loanId: string,
  dueDay: number,
  startDate: string,
  title: string,
  body: string,
): void => {
  nativeModule().scheduleMonthlyReminder(loanId, dueDay, startDate, title, body);
};

export const cancelLoanReminder = (loanId: string): void => {
  nativeModule().cancelMonthlyReminder(loanId);
};
