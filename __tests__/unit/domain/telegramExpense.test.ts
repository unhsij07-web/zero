import {parseTelegramExpenseText} from '../../../src/domain/telegramExpense';

describe('parseTelegramExpenseText', () => {
  it.each([
    ['500 Food', {amount: 500, description: 'Food'}],
    ['Spent 250 on Fuel', {amount: 250, description: 'Fuel'}],
    ['Paid ₹1,250.50 for Groceries.', {amount: 1250.5, description: 'Groceries'}],
    ['New message\n500 Food', {amount: 500, description: 'Food'}],
  ])('parses %s', (text, expected) => {
    expect(parseTelegramExpenseText(text)).toEqual(expected);
  });

  it.each(['Food 500', 'Spent 0 on Fuel', 'Spent 250', '500', '500.12345 Food', '500 ' + 'x'.repeat(101)])(
    'rejects %s',
    text => {
      expect(parseTelegramExpenseText(text)).toBeNull();
    },
  );
});
