import {getAllCategoriesByUserId} from '../../data/services/categoryService';
import {createExpense} from '../../data/services/expenseService';
import {getAllUsers} from '../../data/services/userService';
import {initBackend} from '../../data/startup';
import {formatDate} from '../../domain/dates';
import {parseTelegramExpenseText} from '../../domain/telegramExpense';
import {appendErrorLog} from '../../platform/errorLog';
import {
  markTelegramNotificationProcessed,
  releaseTelegramNotification,
  telegramAutoExpenseEnabledPreference,
  telegramAutoExpenseFilterPreference,
} from '../../platform/telegramAutoExpense';

interface TelegramNotificationTaskData {
  notificationId: string;
  title: string;
  text: string;
  postedAt: number;
}

const matchesFilter = (filter: string, title: string, text: string): boolean => {
  const needle = filter.trim().toLocaleLowerCase();
  return needle.length > 0 && `${title}\n${text}`.toLocaleLowerCase().includes(needle);
};

export const processTelegramNotification = async (data: TelegramNotificationTaskData): Promise<void> => {
  try {
    const filter = telegramAutoExpenseFilterPreference.get() ?? '';
    if (
      !telegramAutoExpenseEnabledPreference.get() ||
      !matchesFilter(filter, data.title, data.text) ||
      !Number.isFinite(data.postedAt) ||
      data.postedAt <= 0 ||
      !data.notificationId
    ) {
      releaseTelegramNotification(data.notificationId);
      return;
    }

    const parsed = parseTelegramExpenseText(data.text);
    if (!parsed) {
      releaseTelegramNotification(data.notificationId);
      return;
    }

    const startupError = await initBackend();
    if (startupError) throw startupError;
    const [user] = await getAllUsers();
    if (!user) throw new Error('Telegram auto-expense could not find a local user');

    const categories = (await getAllCategoriesByUserId(user.id, 'expense')).filter(
      category => category.categoryStatus !== false,
    );
    if (categories.length === 0) {
      throw new Error('Telegram auto-expense has no active expense category');
    }
    const matchingCategory = categories.find(
      category => category.name.trim().toLocaleLowerCase() === parsed.description.toLocaleLowerCase(),
    );
    const category = matchingCategory ?? categories[0];
    if (!category) throw new Error('Telegram auto-expense could not resolve an expense category');

    await createExpense(
      user.id,
      parsed.description,
      parsed.amount,
      '',
      category.id,
      formatDate(data.postedAt, 'YYYY-MM-DDTHH:mm:ss'),
      {id: data.notificationId},
    );
    markTelegramNotificationProcessed(data.notificationId);
  } catch (error) {
    releaseTelegramNotification(data.notificationId);
    appendErrorLog(error, false);
    throw error;
  }
};
