import React from 'react';
import {ActivityIndicator, ScrollView, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {AddFab} from '../../../../ui/atoms/AddFab';
import {Amount} from '../../../../ui/atoms/Amount';
import {HeaderContainer} from '../../../../ui/molecules/HeaderContainer';
import {PrimaryText} from '../../../../ui/atoms/PrimaryText';
import {PrimaryView} from '../../../../ui/atoms/PrimaryView';
import {useThemeColors} from '../../../../ui/hooks/useThemeColors';
import {useFormatAmount} from '../../../../ui/hooks/useFormatAmount';
import {formatDisplayDate} from '../../../../platform/dateFormat';
import {navigate} from '../../../../platform/navigationUtils';
import {gs} from '../../../../ui/globalStyles';
import {useLoans} from '../../hooks/useLoans';
import type {LoanPaymentData} from '../../../../domain/types';

export const LoansScreen = () => {
  const {t} = useTranslation();
  const colors = useThemeColors();
  const formatAmount = useFormatAmount();
  const {loans, loading} = useLoans();

  return (
    <PrimaryView colors={colors} useBottomPadding={false} useSidePadding={false}>
      <View style={[gs.px16, gs.mb15]}>
        <HeaderContainer headerText={t('loans.title')} />
      </View>
      <ScrollView contentContainerStyle={[gs.px16, gs.pb100]} showsVerticalScrollIndicator={false}>
        {loading ? (
          <ActivityIndicator color={colors.accentGreen} />
        ) : loans.length === 0 ? (
          <PrimaryText size={13} color={colors.secondaryText} style={[gs.mt20, gs.textCenter]}>
            {t('loans.noLoans')}
          </PrimaryText>
        ) : (
          loans.map(loan => (
            <View
              key={loan.id}
              style={[gs.p14, gs.rounded12, gs.mb12, {backgroundColor: colors.containerColor}]}>
              <View style={[gs.row, gs.itemsCenter, gs.justifyBetween]}>
                <PrimaryText size={15} weight="semibold" numberOfLines={1} style={gs.flex1}>
                  {loan.name}
                </PrimaryText>
                {loan.remainingBalance === 0 ? (
                  <PrimaryText size={11} weight="medium" color={colors.accentGreen} style={gs.ml8}>
                    {t('loans.completed')}
                  </PrimaryText>
                ) : null}
              </View>
              <View style={[gs.row, gs.justifyBetween, gs.mt10]}>
                <View>
                  <PrimaryText size={11} color={colors.secondaryText}>
                    {t('loans.total')}
                  </PrimaryText>
                  <Amount size={14}>{formatAmount(loan.totalAmount)}</Amount>
                </View>
                <View>
                  <PrimaryText size={11} color={colors.secondaryText}>
                    {t('loans.remaining')}
                  </PrimaryText>
                  <Amount size={14} color={colors.accentOrange}>
                    {formatAmount(loan.remainingBalance)}
                  </Amount>
                </View>
                <View>
                  <PrimaryText size={11} color={colors.secondaryText}>
                    {t('loans.nextDue')}
                  </PrimaryText>
                  <PrimaryText size={14} weight="medium">
                    {loan.nextDueDate ? formatDisplayDate(loan.nextDueDate, 'date') : t('loans.noDueDate')}
                  </PrimaryText>
                </View>
              </View>
              {loan.payments.length > 0 ? (
                <View style={[gs.mt12, gs.pt10, {borderTopWidth: 1, borderTopColor: colors.inputBorder}]}>
                  <PrimaryText size={11} weight="semibold" color={colors.secondaryText} style={gs.mb6}>
                    {t('loans.paymentHistory')}
                  </PrimaryText>
                  {loan.payments.map((payment: LoanPaymentData) => (
                    <View key={payment.id} style={[gs.row, gs.justifyBetween, gs.py5]}>
                      <PrimaryText size={12} color={colors.secondaryText}>
                        {formatDisplayDate(payment.dueDate, 'date')}
                      </PrimaryText>
                      <PrimaryText
                        size={12}
                        color={payment.status === 'paid' ? colors.accentGreen : colors.accentRed}>
                        {payment.status === 'paid' ? t('loans.paid') : t('loans.insufficient')}
                      </PrimaryText>
                      <PrimaryText size={12} variant="number">
                        {formatAmount(payment.amount)}
                      </PrimaryText>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          ))
        )}
      </ScrollView>
      <AddFab kind="expense" onPress={() => navigate('AddLoanScreen')} label={t('loans.addLoan')} colors={colors} />
    </PrimaryView>
  );
};
