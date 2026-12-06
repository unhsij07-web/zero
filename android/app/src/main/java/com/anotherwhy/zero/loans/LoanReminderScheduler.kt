package com.anotherwhy.zero.loans

import android.app.AlarmManager
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.Log
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

internal data class LoanReminder(
    val loanId: String,
    val dueDay: Int,
    val startDate: String,
    val title: String,
    val body: String,
)

internal object LoanReminderScheduler {
  private const val PREFERENCES = "zero_loan_reminders"
  private const val ACTION_REMIND = "com.anotherwhy.zero.LOAN_REMINDER"

  fun schedule(context: Context, loanId: String, dueDay: Int, startDate: String, title: String, body: String) {
    val reminder = LoanReminder(loanId, dueDay, startDate, title, body)
    context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE).edit()
        .putString(loanId, toJson(reminder).toString())
        .apply()
    scheduleNext(context, reminder)
  }

  fun cancel(context: Context, loanId: String) {
    context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE).edit().remove(loanId).apply()
    val alarm = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    alarm.cancel(pendingIntent(context, loanId, null))
    val notifications = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    notifications.cancel(loanId.hashCode())
  }

  fun restoreAll(context: Context) {
    val reminders = context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
        .all.values.mapNotNull { raw -> (raw as? String)?.let(::fromJson) }
    reminders.forEach { scheduleNext(context, it) }
  }

  fun fromJson(raw: String): LoanReminder? =
      try {
        val json = JSONObject(raw)
        LoanReminder(
            json.getString("loanId"),
            json.getInt("dueDay"),
            json.getString("startDate"),
            json.getString("title"),
            json.getString("body"),
        )
      } catch (error: Exception) {
        Log.e("ZeroLoanReminder", "Stored reminder could not be decoded", error)
        null
      }

  fun toJson(reminder: LoanReminder): JSONObject =
      JSONObject()
          .put("loanId", reminder.loanId)
          .put("dueDay", reminder.dueDay)
          .put("startDate", reminder.startDate)
          .put("title", reminder.title)
          .put("body", reminder.body)

  fun showAndScheduleNext(context: Context, reminder: LoanReminder) {
    LoanReminderNotification.show(context, reminder)
    scheduleNext(context, reminder)
  }

  private fun scheduleNext(context: Context, reminder: LoanReminder) {
    val triggerAt = nextTriggerTime(reminder) ?: return
    val alarm = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
      alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pendingIntent(context, reminder.loanId, reminder))
    } else {
      alarm.set(AlarmManager.RTC_WAKEUP, triggerAt, pendingIntent(context, reminder.loanId, reminder))
    }
  }

  private fun nextTriggerTime(reminder: LoanReminder): Long? {
    if (reminder.dueDay !in 1..31) return null
    val now = Calendar.getInstance()
    val candidate = (now.clone() as Calendar).apply {
      set(Calendar.DAY_OF_MONTH, 1)
      set(Calendar.HOUR_OF_DAY, 9)
      set(Calendar.MINUTE, 0)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
    }
    val dateFormat = SimpleDateFormat("yyyy-MM-dd", Locale.ROOT)
    repeat(1200) {
      val maxDay = candidate.getActualMaximum(Calendar.DAY_OF_MONTH)
      if (reminder.dueDay <= maxDay) {
        candidate.set(Calendar.DAY_OF_MONTH, reminder.dueDay)
        val dayKey = dateFormat.format(candidate.time)
        if (dayKey >= reminder.startDate && candidate.timeInMillis > now.timeInMillis) {
          return candidate.timeInMillis
        }
      }
      candidate.set(Calendar.DAY_OF_MONTH, 1)
      candidate.add(Calendar.MONTH, 1)
    }
    return null
  }

  private fun pendingIntent(context: Context, loanId: String, reminder: LoanReminder?): PendingIntent {
    val intent = Intent(context, LoanReminderReceiver::class.java)
        .setAction(ACTION_REMIND)
        .putExtra("loanId", loanId)
    if (reminder != null) {
      intent.putExtra("reminder", toJson(reminder).toString())
    }
    val flags = PendingIntent.FLAG_UPDATE_CURRENT or
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_IMMUTABLE else 0
    return PendingIntent.getBroadcast(context, loanId.hashCode(), intent, flags)
  }
}
