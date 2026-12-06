import {Model, Query, Relation} from '@nozbe/watermelondb';
import {children, date, field, immutableRelation, readonly, text} from '@nozbe/watermelondb/decorators';
import type {LoanPayment} from './LoanPayment';
import type {User} from './User';

export class Loan extends Model {
  static table = 'loans';

  static associations = {
    loan_payments: {type: 'has_many' as const, foreignKey: 'loan_id'},
    users: {type: 'belongs_to' as const, key: 'user_id'},
  };

  @text('user_id') userId!: string;
  @text('name') name!: string;
  @field('total_amount') totalAmount!: number;
  @field('monthly_emi') monthlyEmi!: number;
  @field('due_day') dueDay!: number;
  @text('start_date') startDate!: string;
  @field('active') active!: boolean;
  @readonly @date('created_at') createdAt!: Date;
  @date('updated_at') updatedAt!: Date;

  @children('loan_payments') payments!: Query<LoanPayment>;
  @immutableRelation('users', 'user_id') user!: Relation<User>;
}
