import {Platform, ScrollView, Switch, TouchableOpacity, View} from 'react-native';
import React, {useCallback} from 'react';
import {useTranslation} from 'react-i18next';
import {Icon} from '../../../../ui/atoms/Icons';
import {goBack, navigate} from '../../../../platform/navigationUtils';
import {useSettings} from './useSettings';
import {PrimaryView} from '../../../../ui/atoms/PrimaryView';
import {PrimaryText} from '../../../../ui/atoms/PrimaryText';
import {useFormatAmount} from '../../../../ui/hooks/useFormatAmount';
import {getWeekdayNames} from '../../../../platform/dateFormat';
import {gs, hitSlop} from '../../../../ui/globalStyles';
import {DataErrorBanner} from '../../../../ui/atoms/DataErrorBanner';
import {SettingsRow} from '../../components/SettingsRow';
import {SettingsSection} from '../../components/SettingsSection';
import {CustomInput} from '../../../../ui/atoms/CustomInput';
import {logRejection} from '../../../../platform/errorLog';
import {useExportFile} from './useExportFile';
import {useSettingsSheets} from './useSettingsSheets';
import {MigrationRetryCard} from './MigrationRetryCard';
import {MeshAvatar} from '../../../../ui/atoms/MeshAvatar';

export const SettingsScreen = () => {
  const {t} = useTranslation();
  const settings = useSettings();
  const {appVersion, colors, userName, preferences, profilePhoto, telegramAutoExpense, budget, links, data} = settings;
  const formatAmount = useFormatAmount();
  const {exportData, exportCsvFile} = useExportFile(data.onExportResult, data.requestStorageViaDialog);
  const {
    openBudgetSheet,
    openCurrencySheet,
    openNoiseFloor,
    openProInfo,
    openWeekStartPicker,
    openThemePicker,
    openNameSheet,
    openLanguagePicker,
  } = useSettingsSheets(settings);
  const weekStartLabel = getWeekdayNames()[preferences.weekStart.day === 'monday' ? 1 : 0];

  const handleOpenDiagnostics = useCallback(() => {
    navigate('DiagnosticsScreen');
  }, []);

  // Keep the keyboard focused in the Telegram filter field; the wrapper
  // dismisses it before the ScrollView can receive taps.
  return (
    <PrimaryView colors={colors}>
      <DataErrorBanner domains={['budget', 'category', 'currency']} />
      <View style={[gs.rowCenter, gs.gap10, gs.mt5p]}>
        <TouchableOpacity
          onPress={() => goBack()}
          hitSlop={hitSlop}
          accessibilityRole="button"
          accessibilityLabel={t('common.goBack')}>
          <Icon name="arrow-left" size={22} color={colors.primaryText} />
        </TouchableOpacity>
        <PrimaryText size={22} weight="semibold" accessibilityRole="header">
          {t('settings.title')}
        </PrimaryText>
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={gs.pb80}>
        <MigrationRetryCard onRetry={data.retryMigrations} />

        <SettingsSection title={t('settings.sectionPersonalization')}>
          <View style={[gs.rowCenter, gs.px14, gs.py12, gs.gap10]}>
            <TouchableOpacity
              onPress={profilePhoto.choosePhoto}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={t('settings.changeProfilePhoto')}>
              <MeshAvatar
                name={userName ?? ''}
                size={56}
                bgColor={colors.accentGreen}
                textColor={colors.buttonText}
                meshColor={colors.buttonText}
                photoUri={profilePhoto.photoUri}
              />
            </TouchableOpacity>
            <View style={[gs.flex1, gs.gap2]}>
              <PrimaryText size={14} weight="medium">
                {userName}
              </PrimaryText>
              <PrimaryText size={11} color={colors.secondaryText}>
                {t('settings.tapToChangePhoto')}
              </PrimaryText>
            </View>
            {profilePhoto.photoUri ? (
              <TouchableOpacity
                onPress={profilePhoto.removePhoto}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={t('settings.removeProfilePhoto')}
                style={[gs.minTouch, gs.center, gs.px8]}>
                <PrimaryText size={12} color={colors.accentRed}>
                  {t('settings.removeProfilePhoto')}
                </PrimaryText>
              </TouchableOpacity>
            ) : null}
          </View>
          <SettingsRow
            icon="sun-moon"
            label={t('settings.theme')}
            value={
              preferences.theme.mode === 'light'
                ? t('settings.themeLight')
                : preferences.theme.mode === 'dark'
                  ? t('settings.themeDark')
                  : t('settings.themeSystem')
            }
            onPress={openThemePicker}
          />
          <SettingsRow icon="user" label={t('settings.name')} value={userName} onPress={openNameSheet} />
          <SettingsRow
            icon="banknote"
            label={t('settings.currency')}
            onPress={openCurrencySheet}
            valueNode={
              <View style={gs.itemsEnd}>
                <PrimaryText size={13} color={colors.secondaryText} variant="number">
                  {preferences.currency.symbol}
                </PrimaryText>
                <PrimaryText size={10} color={colors.secondaryText}>
                  {preferences.currency.name}
                </PrimaryText>
              </View>
            }
          />
          <SettingsRow
            icon="target"
            label={t('settings.budget')}
            // Names the month it edits: the one Home and Reports show, which may not be this month.
            subtitle={t('settings.budgetSubtitleMonth', {month: budget.monthLabel})}
            value={budget.current ? formatAmount(budget.current.amount) : undefined}
            onPress={openBudgetSheet}
          />
          <SettingsRow
            icon="globe"
            label={t('settings.language')}
            value={t('settings.currentLanguage')}
            onPress={openLanguagePicker}
          />
          <SettingsRow
            icon="calendar-days"
            label={t('settings.weekStart')}
            value={weekStartLabel}
            onPress={openWeekStartPicker}
          />
          {/* Issue #40: a stray swipe deleted a loan record. Off = edit/delete
              move behind a long-press menu on every list row. */}
          <SettingsRow
            icon="arrow-left-right"
            label={t('settings.swipeActions')}
            subtitle={t('settings.swipeActionsSubtitle')}
            onPress={() => preferences.swipeActions.set(!preferences.swipeActions.enabled)}
            hideChevron
            valueNode={
              <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                <Switch
                  value={preferences.swipeActions.enabled}
                  trackColor={{false: colors.secondaryAccent, true: colors.accentGreen}}
                />
              </View>
            }
            accessibilityRole="switch"
            accessibilityState={{checked: preferences.swipeActions.enabled}}
          />
          {/* 2.8: off (the default) keeps amount fields a plain number keyboard. */}
          <SettingsRow
            icon="calculator"
            label={t('settings.calculator')}
            subtitle={t('settings.calculatorSubtitle')}
            onPress={() => preferences.calculator.set(!preferences.calculator.enabled)}
            hideChevron
            valueNode={
              <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                <Switch
                  value={preferences.calculator.enabled}
                  trackColor={{false: colors.secondaryAccent, true: colors.accentGreen}}
                />
              </View>
            }
            accessibilityRole="switch"
            accessibilityState={{checked: preferences.calculator.enabled}}
          />
          {/* 2.8 widgets: off writes "••••" instead of every figure into the widget's storage. */}
          <SettingsRow
            icon="eye-off"
            label={t('settings.widgetAmounts')}
            subtitle={t('settings.widgetAmountsSubtitle')}
            onPress={() => preferences.widgetAmounts.set(!preferences.widgetAmounts.shown)}
            hideChevron
            valueNode={
              <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                <Switch
                  value={preferences.widgetAmounts.shown}
                  trackColor={{false: colors.secondaryAccent, true: colors.accentGreen}}
                />
              </View>
            }
            accessibilityRole="switch"
            accessibilityState={{checked: preferences.widgetAmounts.shown}}
          />
        </SettingsSection>

        {Platform.OS === 'android' ? (
          <SettingsSection title={t('settings.sectionAutomation')}>
            <SettingsRow
              icon="message-circle"
              label={t('settings.telegramAutoExpense')}
              subtitle={t('settings.telegramAutoExpenseSubtitle')}
              onPress={() => void telegramAutoExpense.toggleEnabled()}
              hideChevron
              valueNode={
                <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                  <Switch
                    value={telegramAutoExpense.enabled}
                    trackColor={{false: colors.secondaryAccent, true: colors.accentGreen}}
                  />
                </View>
              }
              accessibilityRole="switch"
              accessibilityState={{checked: telegramAutoExpense.enabled}}
            />
            <View style={[gs.px14, gs.py8]}>
              <CustomInput
                colors={colors}
                input={telegramAutoExpense.filter}
                setInput={telegramAutoExpense.setFilter}
                label={t('settings.telegramFilter')}
                placeholder={t('settings.telegramFilterPlaceholder')}
                autoCapitalize="none"
                maxLength={100}
              />
              <PrimaryText size={11} color={colors.secondaryText} style={gs.mt2}>
                {t('settings.telegramFilterHint')}
              </PrimaryText>
            </View>
            <SettingsRow
              icon="bell"
              label={t('settings.telegramNotificationAccess')}
              subtitle={
                telegramAutoExpense.accessGranted === null
                  ? t('settings.telegramAccessChecking')
                  : telegramAutoExpense.accessGranted
                    ? t('settings.telegramAccessGranted')
                    : t('settings.telegramAccessNotGranted')
              }
              onPress={telegramAutoExpense.openAccessSettings}
            />
          </SettingsSection>
        ) : null}

        <SettingsSection title={t('settings.sectionData')}>
          <SettingsRow
            icon="download"
            label={t('settings.exportData')}
            subtitle={t('settings.exportSubtitle')}
            onPress={() => logRejection(exportData())}
          />
          <SettingsRow
            icon="file-spreadsheet"
            label={t('settings.exportCsv')}
            subtitle={t('settings.exportCsvSubtitle')}
            onPress={() => logRejection(exportCsvFile())}
          />
          <SettingsRow
            icon="trash-2"
            label={t('settings.deleteAllData')}
            subtitle={t('settings.deleteSubtitle')}
            onPress={() => logRejection(data.deleteAllData(exportData))}
            destructive
          />
        </SettingsSection>

        <SettingsSection title={t('settings.sectionAbout')}>
          <SettingsRow
            icon="bug"
            label={t('settings.reportBug')}
            subtitle={t('settings.reportBugSubtitle')}
            onPress={links.reportBug}
          />
          <SettingsRow
            icon="message-circle"
            label={t('settings.community')}
            subtitle={t('settings.communitySubtitle')}
            onPress={links.community}
          />
          <SettingsRow
            icon="star"
            label={t('settings.rateApp')}
            subtitle={t('settings.rateAppSubtitle')}
            onPress={links.rateApp}
          />
          <SettingsRow
            icon="code"
            label={t('settings.sourceCode')}
            subtitle={t('settings.sourceCodeSubtitle')}
            onPress={links.github}
          />
          <SettingsRow
            icon="activity"
            label={t('settings.diagnostics')}
            subtitle={t('settings.diagnosticsSubtitle')}
            onPress={handleOpenDiagnostics}
          />
          <SettingsRow
            icon="wifi-off"
            label={t('settings.whatLeavesDevice')}
            subtitle={t('settings.whatLeavesDeviceSubtitle')}
            onPress={openNoiseFloor}
          />
          <SettingsRow icon="shield" label={t('settings.privacyPolicy')} onPress={links.privacyPolicy} />
          <SettingsRow icon="file-text" label={t('settings.termsAndConditions')} onPress={links.terms} />
          <SettingsRow
            icon="sparkles"
            label={t('settings.zeroPro')}
            subtitle={t('settings.zeroProSubtitle')}
            onPress={openProInfo}
          />
          <SettingsRow icon="info" label={t('settings.version')} value={`v${appVersion}`} />
        </SettingsSection>

        <View style={[gs.mt20, gs.mb10, gs.center, gs.gap2]}>
          <PrimaryText size={11} color={colors.secondaryText}>
            {t('settings.footerTagline')}
          </PrimaryText>
          <PrimaryText size={11} color={colors.secondaryText}>
            {t('settings.footerMadeWith')}
          </PrimaryText>
        </View>
      </ScrollView>
    </PrimaryView>
  );
};
