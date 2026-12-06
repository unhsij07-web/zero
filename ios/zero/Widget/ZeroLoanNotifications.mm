#import <UserNotifications/UserNotifications.h>
#import <ZeroSpecs/ZeroSpecs.h>

@interface ZeroLoanNotificationDelegate : NSObject <UNUserNotificationCenterDelegate>
+ (instancetype)shared;
@end

@implementation ZeroLoanNotificationDelegate

+ (instancetype)shared
{
  static ZeroLoanNotificationDelegate *delegate;
  static dispatch_once_t onceToken;
  dispatch_once(&onceToken, ^{
    delegate = [ZeroLoanNotificationDelegate new];
  });
  return delegate;
}

- (void)userNotificationCenter:(UNUserNotificationCenter *)center
       willPresentNotification:(UNNotification *)notification
         withCompletionHandler:(void (^)(UNNotificationPresentationOptions options))completionHandler
{
  completionHandler(UNNotificationPresentationOptionAlert | UNNotificationPresentationOptionSound);
}

@end

@interface ZeroLoanNotifications : NSObject <NativeLoanNotificationsSpec>
@end

@implementation ZeroLoanNotifications

RCT_EXPORT_MODULE(NativeLoanNotifications)

+ (BOOL)requiresMainQueueSetup
{
  return NO;
}

- (void)requestAuthorization:(RCTPromiseResolveBlock)resolve
                      reject:(RCTPromiseRejectBlock)reject
{
  UNUserNotificationCenter *center = [UNUserNotificationCenter currentNotificationCenter];
  center.delegate = [ZeroLoanNotificationDelegate shared];
  [center requestAuthorizationWithOptions:(UNAuthorizationOptionAlert | UNAuthorizationOptionSound | UNAuthorizationOptionBadge)
                        completionHandler:^(BOOL granted, NSError *error) {
                          if (error) {
                            reject(@"loan_notification_permission", error.localizedDescription, error);
                          } else {
                            resolve(@(granted));
                          }
                        }];
}

- (void)scheduleMonthlyReminder:(NSString *)loanId
                         dueDay:(double)dueDay
                      startDate:(NSString *)startDate
                          title:(NSString *)title
                           body:(NSString *)body
{
  (void)startDate;
  if (dueDay < 1 || dueDay > 31) {
    return;
  }
  UNMutableNotificationContent *content = [UNMutableNotificationContent new];
  content.title = title;
  content.body = body;
  content.sound = [UNNotificationSound defaultSound];

  NSDateComponents *components = [NSDateComponents new];
  components.day = (NSInteger)dueDay;
  components.hour = 9;
  components.minute = 0;
  UNCalendarNotificationTrigger *trigger =
      [UNCalendarNotificationTrigger triggerWithDateMatchingComponents:components repeats:YES];
  UNNotificationRequest *request =
      [UNNotificationRequest requestWithIdentifier:loanId content:content trigger:trigger];
  UNUserNotificationCenter *center = [UNUserNotificationCenter currentNotificationCenter];
  center.delegate = [ZeroLoanNotificationDelegate shared];
  [center removePendingNotificationRequestsWithIdentifiers:@[loanId]];
  [center addNotificationRequest:request withCompletionHandler:^(NSError *error) {
    if (error) {
      NSLog(@"Loan reminder scheduling failed: %@", error.localizedDescription);
    }
  }];
}

- (void)cancelMonthlyReminder:(NSString *)loanId
{
  UNUserNotificationCenter *center = [UNUserNotificationCenter currentNotificationCenter];
  [center removePendingNotificationRequestsWithIdentifiers:@[loanId]];
  [center removeDeliveredNotificationsWithIdentifiers:@[loanId]];
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeLoanNotificationsSpecJSI>(params);
}

@end
