package com.anotherwhy.zero.telegram

import android.content.ComponentName
import android.content.Intent
import android.provider.Settings
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.util.Log
import java.security.MessageDigest

class TelegramNotificationListener : NotificationListenerService() {
  override fun onNotificationPosted(sbn: StatusBarNotification) {
    if (sbn.packageName != TELEGRAM_PACKAGE || !TelegramAutoExpensePreferences.isEnabled(this)) {
      return
    }

    val filter = TelegramAutoExpensePreferences.filter(this)
    if (filter.isBlank()) return

    val extras = sbn.notification.extras
    val title = extras.getCharSequence(android.app.Notification.EXTRA_TITLE)?.toString().orEmpty()
    val text = notificationText(extras)
    if (!title.contains(filter, ignoreCase = true) && !text.contains(filter, ignoreCase = true)) {
      return
    }

    val notificationId = "tg_${sha256(sbn.key)}"
    if (!TelegramAutoExpensePreferences.claimNotification(this, notificationId)) return

    try {
      TelegramExpenseTaskService.start(this, notificationId, title, text, sbn.postTime)
    } catch (error: Exception) {
      TelegramAutoExpensePreferences.releaseNotification(notificationId)
      Log.e(TAG, "Could not start Telegram expense processing", error)
    }
  }

  private fun notificationText(extras: android.os.Bundle): String {
    val bigText = extras.getCharSequence(android.app.Notification.EXTRA_BIG_TEXT)?.toString().orEmpty()
    if (bigText.isNotBlank()) return bigText
    val lines = extras.getCharSequenceArray(android.app.Notification.EXTRA_TEXT_LINES)
        ?.joinToString("\n") { it.toString() }
        .orEmpty()
    if (lines.isNotBlank()) return lines
    return extras.getCharSequence(android.app.Notification.EXTRA_TEXT)?.toString().orEmpty()
  }

  private fun sha256(value: String): String =
      MessageDigest.getInstance("SHA-256")
          .digest(value.toByteArray(Charsets.UTF_8))
          .joinToString("") { byte -> "%02x".format(byte.toInt() and 0xff) }

  companion object {
    private const val TAG = "ZeroTelegramExpense"
    private const val TELEGRAM_PACKAGE = "org.telegram.messenger"

    fun hasAccess(context: android.content.Context): Boolean {
      val enabledListeners =
          Settings.Secure.getString(context.contentResolver, Settings.Secure.ENABLED_NOTIFICATION_LISTENERS)
              ?: return false
      val component = ComponentName(context, TelegramNotificationListener::class.java).flattenToString()
      return enabledListeners.split(':').any { it.equals(component, ignoreCase = true) }
    }

    fun openAccessSettings(context: android.content.Context) {
      context.startActivity(
          Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
              .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      )
    }
  }
}
