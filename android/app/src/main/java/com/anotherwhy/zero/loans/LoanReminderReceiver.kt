package com.anotherwhy.zero.loans

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import com.anotherwhy.zero.MainActivity

class LoanReminderReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val raw = intent.getStringExtra("reminder") ?: return
    val reminder = LoanReminderScheduler.fromJson(raw) ?: return
    LoanReminderScheduler.showAndScheduleNext(context, reminder)
  }
}

internal object LoanReminderNotification {
  private const val CHANNEL_ID = "loan_due_reminders"

  fun show(context: Context, reminder: LoanReminder) {
    if (Build.VERSION.SDK_INT >= 33 &&
        context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
      return
    }
    val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      manager.createNotificationChannel(
          NotificationChannel(CHANNEL_ID, "Loan reminders", NotificationManager.IMPORTANCE_DEFAULT),
      )
    }
    val openApp = PendingIntent.getActivity(
        context,
        reminder.loanId.hashCode(),
        Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP),
        PendingIntent.FLAG_UPDATE_CURRENT or
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_IMMUTABLE else 0,
    )
    val builder =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          Notification.Builder(context, CHANNEL_ID)
        } else {
          @Suppress("DEPRECATION")
          Notification.Builder(context)
        }
    manager.notify(
        reminder.loanId.hashCode(),
        builder
            .setSmallIcon(com.anotherwhy.zero.R.mipmap.ic_launcher)
            .setContentTitle(reminder.title)
            .setContentText(reminder.body)
            .setContentIntent(openApp)
            .setAutoCancel(true)
            .build(),
    )
  }
}

class LoanReminderBootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    LoanReminderScheduler.restoreAll(context)
  }
}
