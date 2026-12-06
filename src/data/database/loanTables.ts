import type {ColumnSchema} from '@nozbe/watermelondb';
import {TIMESTAMP_COLUMNS} from './v5Tables';

export const V6_TABLES: {name: string; columns: ColumnSchema[]}[] = [
  {
    name: 'loans',
    columns: [
      {name: 'user_id', type: 'string', isIndexed: true},
      {name: 'name', type: 'string'},
      {name: 'total_amount', type: 'number'},
      {name: 'monthly_emi', type: 'number'},
      {name: 'due_day', type: 'number'},
      {name: 'start_date', type: 'string'},
      {name: 'active', type: 'boolean', isIndexed: true},
      ...TIMESTAMP_COLUMNS,
    ],
  },
  {
    name: 'loan_payments',
    columns: [
      {name: 'user_id', type: 'string', isIndexed: true},
      {name: 'loan_id', type: 'string', isIndexed: true},
      {name: 'due_date', type: 'string', isIndexed: true},
      {name: 'amount', type: 'number'},
      {name: 'status', type: 'string'},
      ...TIMESTAMP_COLUMNS,
    ],
  },
];
