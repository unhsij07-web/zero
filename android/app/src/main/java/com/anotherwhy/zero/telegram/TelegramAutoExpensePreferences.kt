package com.anotherwhy.zero.telegram

import android.content.Context
import android.util.Log
import org.json.JSONArray

internal object TelegramAutoExpensePreferences {
  private const val PREFERENCES = "telegram_auto_expense"
  private const val PROCESSED_IDS = "processed_notification_ids"
  private const val MAX_PROCESSED_IDS = 512

  private val pendingIds = mutableSetOf<String>()

  fun configure(context: Context, enabled: Boolean, filter: String) {
    context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE).edit()
        .putBoolean("enabled", enabled)
        .putString("filter", filter.trim())
        .apply()
  }

  fun isEnabled(context: Context): Boolean =
      context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE).getBoolean("enabled", false)

  fun filter(context: Context): String =
      context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE).getString("filter", "").orEmpty()

  @Synchronized
  fun claimNotification(context: Context, notificationId: String): Boolean {
    if (notificationId in pendingIds || notificationId in processedIds(context)) return false
    pendingIds.add(notificationId)
    return true
  }

  @Synchronized
  fun markProcessed(context: Context, notificationId: String) {
    pendingIds.remove(notificationId)
    val ids = processedIds(context)
    if (notificationId in ids) return
    ids.add(notificationId)
    while (ids.size > MAX_PROCESSED_IDS) {
      ids.removeAt(0)
    }
    val encoded = JSONArray().apply { ids.forEach(::put) }.toString()
    context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE).edit()
        .putString(PROCESSED_IDS, encoded)
        .apply()
  }

  @Synchronized
  fun releaseNotification(notificationId: String) {
    pendingIds.remove(notificationId)
  }

  private fun processedIds(context: Context): MutableList<String> {
    val encoded = context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
        .getString(PROCESSED_IDS, "[]") ?: "[]"
    return try {
      val array = JSONArray(encoded)
      MutableList(array.length()) { index -> array.getString(index) }
    } catch (error: Exception) {
      Log.e(TAG, "Stored processed Telegram notification IDs could not be decoded", error)
      mutableListOf()
    }
  }

  private const val TAG = "ZeroTelegramExpense"
}
