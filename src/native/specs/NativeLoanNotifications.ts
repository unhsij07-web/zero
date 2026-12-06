import type {TurboModule} from 'react-native';
import {TurboModuleRegistry} from 'react-native';

/** @internal codegen — platform bridge for monthly loan reminders. */
export interface Spec extends TurboModule {
  requestAuthorization(): Promise<boolean>;
  scheduleMonthlyReminder(loanId: string, dueDay: number, startDate: string, title: string, body: string): void;
  cancelMonthlyReminder(loanId: string): void;
}

export default TurboModuleRegistry.get<Spec>('NativeLoanNotifications');
