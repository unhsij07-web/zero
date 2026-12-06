package com.anotherwhy.zero.bridge

import com.anotherwhy.zero.telegram.TelegramAutoExpensePreferences
import com.anotherwhy.zero.telegram.TelegramNotificationListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext

class TelegramAutoExpenseModule(context: ReactApplicationContext) : NativeTelegramAutoExpenseSpec(context) {
  override fun hasNotificationAccess(promise: Promise) {
    promise.resolve(TelegramNotificationListener.hasAccess(reactApplicationContext))
  }

  override fun openNotificationAccessSettings() {
    TelegramNotificationListener.openAccessSettings(reactApplicationContext)
  }

  override fun configure(enabled: Boolean, filter: String) {
    TelegramAutoExpensePreferences.configure(reactApplicationContext, enabled, filter)
  }

  override fun markNotificationProcessed(notificationId: String) {
    TelegramAutoExpensePreferences.markProcessed(reactApplicationContext, notificationId)
  }

  override fun releaseNotification(notificationId: String) {
    TelegramAutoExpensePreferences.releaseNotification(notificationId)
  }
}
