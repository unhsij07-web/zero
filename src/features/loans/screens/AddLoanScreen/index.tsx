import React, {useMemo, useState} from 'react';
import {View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {useAppSelector} from '../../../../store/hooks';
import {selectUserId} from '../../../../store/slices/userIdSlice';
import {selectCurrencyCode} from '../../../../store/slices/currencyDataSlice';
import {createLoan, getLoans, processDueLoanPayments} from '../../../../data/services/loanService';
import {createAmountSchema} from '../../../../i18n/validationSchema';
import {
  cancelLoanReminder,
  requestLoanNotificationAuthorization,
  scheduleLoanReminder,
} from '../../../../platform/loanNotifications';
import {goBack} from '../../../../platform/navigationUtils';
import {appendErrorLog} from '../../../../platform/errorLog';
import {useDialog} from '../../../../ui/context/DialogContext';
import {useThemeColors} from '../../../../ui/hooks/useThemeColors';
import {PrimaryView} from '../../../../ui/atoms/PrimaryView';
import {FormScroll} from '../../../../ui/atoms/FormScroll';
import {AppHeader} from '../../../../ui/atoms/AppHeader';
import {PrimaryText} from '../../../../ui/atoms/PrimaryText';
import {PrimaryButton} from '../../../../ui/atoms/PrimaryButton';
import {CustomInput} from '../../../../ui/atoms/CustomInput';
import {AmountInput} from '../../../../ui/atoms/AmountInput';
import {gs} from '../../../../ui/globalStyles';

export const AddLoanScreen = () => {
  const {t} = useTranslation();
  const colors = useThemeColors();
  const userId = useAppSelector(selectUserId);
  const currencyCode = useAppSelector(selectCurrencyCode);
  const {showAlert} = useDialog();
  const amountSchema = useMemo(() => createAmountSchema(currencyCode), [currencyCode]);
  const [name, setName] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [monthlyEmi, setMonthlyEmi] = useState('');
  const [dueDay, setDueDay] = useState('');
  const [interacted, setInteracted] = useState(false);
  const [saving, setSaving] = useState(false);

  const totalErrors = interacted ? amountSchema.issues(Number(totalAmount)) : [];
  const emiErrors = interacted ? amountSchema.issues(Number(monthlyEmi)) : [];
  const day = Number(dueDay);
  const validDay = Number.isInteger(day) && day >= 1 && day <= 31;
  const valid =
    name.trim().length > 0 &&
    name.trim().length <= 100 &&
    amountSchema.isValid(Number(totalAmount)) &&
    amountSchema.isValid(Number(monthlyEmi)) &&
    validDay;

  const save = async () => {
    setInteracted(true);
    if (!valid || saving) {
      return;
    }
    setSaving(true);
    let loanId = '';
    let startDate = '';
    try {
      const created = await createLoan(userId, {
        name: name.trim(),
        totalAmount: Number(totalAmount),
        monthlyEmi: Number(monthlyEmi),
        dueDay: day,
      });
      loanId = created.id;
      startDate = created.startDate;
    } catch (error) {
      appendErrorLog(error, false);
      setSaving(false);
      await showAlert({type: 'error', message: t('loans.saveFailed')});
      return;
    }

    try {
      if (await requestLoanNotificationAuthorization()) {
        scheduleLoanReminder(
          loanId,
          day,
          startDate,
          t('loans.reminderTitle'),
          t('loans.reminderBody', {name: name.trim()}),
        );
      } else {
        await showAlert({type: 'warning', message: t('loans.notificationsDenied')});
      }
    } catch (error) {
      appendErrorLog(error, false);
      await showAlert({type: 'warning', message: t('loans.notificationsDenied')});
    }

    try {
      const result = await processDueLoanPayments(userId);
      if (result.insufficientLoans.includes(name.trim())) {
        await showAlert({
          type: 'warning',
          message: t('loans.insufficientAlertBody', {name: name.trim()}),
        });
      }
      const savedLoan = (await getLoans(userId)).find(loan => loan.id === loanId);
      if (!savedLoan || savedLoan.remainingBalance === 0 || !savedLoan.nextDueDate) {
        cancelLoanReminder(loanId);
      }
    } catch (error) {
      appendErrorLog(error, false);
      await showAlert({type: 'error', message: t('loans.processingFailed')});
    }
    setSaving(false);
    goBack();
  };

  return (
    <PrimaryView colors={colors}>
      <FormScroll>
        <View style={[gs.mb20, gs.mt20]}>
          <AppHeader onPress={goBack} colors={colors} text={t('loans.addLoan')} />
        </View>
        <CustomInput
          colors={colors}
          input={name}
          setInput={setName}
          placeholder={t('loans.namePlaceholder')}
          label={t('loans.name')}
          maxLength={100}
          returnKeyType="next"
        />
        <PrimaryText size={12} color={colors.secondaryText} style={gs.mb5}>
          {t('loans.totalAmount')}
        </PrimaryText>
        <AmountInput
          value={totalAmount}
          onChangeText={setTotalAmount}
          onBlur={() => setInteracted(true)}
          accessibilityLabel={t('loans.totalAmount')}
          style={totalErrors.length ? gs.mb5 : gs.mb15}
        />
        {totalErrors.map(issue => (
          <PrimaryText key={issue.message} size={12} color={colors.accentRed} style={gs.mb8}>
            {issue.message}
          </PrimaryText>
        ))}
        <PrimaryText size={12} color={colors.secondaryText} style={gs.mb5}>
          {t('loans.monthlyEmi')}
        </PrimaryText>
        <AmountInput
          value={monthlyEmi}
          onChangeText={setMonthlyEmi}
          onBlur={() => setInteracted(true)}
          accessibilityLabel={t('loans.monthlyEmi')}
          style={emiErrors.length ? gs.mb5 : gs.mb15}
        />
        {emiErrors.map(issue => (
          <PrimaryText key={issue.message} size={12} color={colors.accentRed} style={gs.mb8}>
            {issue.message}
          </PrimaryText>
        ))}
        <CustomInput
          colors={colors}
          input={dueDay}
          setInput={setDueDay}
          placeholder={t('loans.dueDayPlaceholder')}
          label={t('loans.dueDay')}
          keyboardType="number-pad"
          maxLength={2}
          returnKeyType="done"
          onBlur={() => setInteracted(true)}
          externalError={interacted && !validDay ? t('loans.dueDayInvalid') : undefined}
        />
        <View style={[gs.mt15, gs.gap10]}>
          <PrimaryButton
            onPress={() => void save()}
            colors={colors}
            buttonTitle={t('common.add')}
            disabled={!valid || saving}
            loading={saving}
          />
        </View>
      </FormScroll>
    </PrimaryView>
  );
};
