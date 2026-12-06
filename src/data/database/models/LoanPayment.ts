import {Model, type Relation} from '@nozbe/watermelondb';
import {date, field, immutableRelation, readonly, text} from '@nozbe/watermelondb/decorators';
import type {Loan} from './Loan';
import type {User} from './User';

export class LoanPayment extends Model {
  static table = 'loan_payments';

  static associations = {
    loans: {type: 'belongs_to' as const, key: 'loan_id'},
    users: {type: 'belongs_to' as const, key: 'user_id'},
  };

  @text('user_id') userId!: string;
  @text('loan_id') loanId!: string;
  @text('due_date') dueDate!: string;
  @field('amount') amount!: number;
  @text('status') status!: string;
  @readonly @date('created_at') createdAt!: Date;
  @date('updated_at') updatedAt!: Date;

  @immutableRelation('loans', 'loan_id') loan!: Relation<Loan>;
  @immutableRelation('users', 'user_id') user!: Relation<User>;
}
