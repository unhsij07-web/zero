package com.anotherwhy.zero.bridge

import android.content.pm.PackageManager
import android.os.Build
import com.anotherwhy.zero.loans.LoanReminderScheduler
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext

class LoanNotificationsModule(context: ReactApplicationContext) : NativeLoanNotificationsSpec(context) {

  override fun requestAuthorization(promise: Promise) {
    val granted =
        Build.VERSION.SDK_INT < 33 ||
            reactApplicationContext.checkSelfPermission("android.permission.POST_NOTIFICATIONS") ==
            PackageManager.PERMISSION_GRANTED
    promise.resolve(granted)
  }

  override fun scheduleMonthlyReminder(
      loanId: String,
      dueDay: Double,
      startDate: String,
      title: String,
      body: String,
  ) {
    LoanReminderScheduler.schedule(
        reactApplicationContext.applicationContext,
        loanId,
        dueDay.toInt(),
        startDate,
        title,
        body,
    )
  }

  override fun cancelMonthlyReminder(loanId: String) {
    LoanReminderScheduler.cancel(reactApplicationContext.applicationContext, loanId)
  }
}
