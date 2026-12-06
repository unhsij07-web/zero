import type {TurboModule} from 'react-native';
import {TurboModuleRegistry} from 'react-native';

/** @internal codegen — Android notification access and headless expense processing. */
export interface Spec extends TurboModule {
  hasNotificationAccess(): Promise<boolean>;
  openNotificationAccessSettings(): void;
  configure(enabled: boolean, filter: string): void;
  markNotificationProcessed(notificationId: string): void;
  releaseNotification(notificationId: string): void;
}

export default TurboModuleRegistry.get<Spec>('NativeTelegramAutoExpense');
