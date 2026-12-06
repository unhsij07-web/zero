package com.anotherwhy.zero.telegram

import android.content.Context
import android.content.Intent
import com.facebook.react.HeadlessJsTaskService
import com.facebook.react.bridge.Arguments
import com.facebook.react.jstasks.HeadlessJsTaskConfig

class TelegramExpenseTaskService : HeadlessJsTaskService() {
  override fun getTaskConfig(intent: Intent?): HeadlessJsTaskConfig? {
    if (intent == null) return null
    val notificationId = intent.getStringExtra(EXTRA_NOTIFICATION_ID) ?: return null
    val data = Arguments.createMap().apply {
      putString("notificationId", notificationId)
      putString("title", intent.getStringExtra(EXTRA_TITLE).orEmpty())
      putString("text", intent.getStringExtra(EXTRA_TEXT).orEmpty())
      putDouble("postedAt", intent.getLongExtra(EXTRA_POSTED_AT, 0L).toDouble())
    }
    return HeadlessJsTaskConfig(TASK_NAME, data, TASK_TIMEOUT_MS, true)
  }

  companion object {
    private const val TASK_NAME = "TelegramAutoExpense"
    private const val TASK_TIMEOUT_MS = 30_000L
    private const val EXTRA_NOTIFICATION_ID = "notificationId"
    private const val EXTRA_TITLE = "title"
    private const val EXTRA_TEXT = "text"
    private const val EXTRA_POSTED_AT = "postedAt"

    fun start(context: Context, notificationId: String, title: String, text: String, postedAt: Long) {
      val intent = Intent(context, TelegramExpenseTaskService::class.java).apply {
        putExtra(EXTRA_NOTIFICATION_ID, notificationId)
        putExtra(EXTRA_TITLE, title)
        putExtra(EXTRA_TEXT, text)
        putExtra(EXTRA_POSTED_AT, postedAt)
      }
      HeadlessJsTaskService.acquireWakeLockNow(context)
      context.startService(intent)
    }
  }
}
