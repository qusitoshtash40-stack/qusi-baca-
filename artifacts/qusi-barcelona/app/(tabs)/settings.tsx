import React, { useEffect, useState } from 'react';
import {
  AppState,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useAppPreferences, AppTheme } from '@/context/AppPreferences';
import {
  ActionButton,
  AppCard,
  AppPage,
  Notice,
  ScreenHeading,
  SectionHeading,
} from '@/components/match-ui';
import {
  getNotificationPermission,
  requestNotificationPermission,
  sendLocalNotification,
} from '@/lib/notifications';
import { fixtureQueryKey } from '@/lib/fixtures-query';
import { currentSeason } from '@/lib/football';

type PermissionState = 'unknown' | 'granted' | 'blocked' | 'denied';

function SettingChoice({
  title,
  selected,
  onPress,
  colors,
}: {
  title: string;
  selected: boolean;
  onPress: () => void;
  colors: ReturnType<typeof useAppPreferences>['colors'];
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        {
          backgroundColor: selected ? colors.primary : colors.card,
          borderColor: selected ? colors.primary : colors.border,
          opacity: pressed ? 0.76 : 1,
        },
      ]}
    >
      <Text style={[styles.choiceText, { color: selected ? colors.primaryForeground : colors.foreground }]}>
        {title}
      </Text>
    </Pressable>
  );
}

export default function SettingsScreen() {
  const {
    colors,
    settings,
    loaded,
    isRTL,
    t,
    updateSettings,
    setLanguage,
  } = useAppPreferences();
  const [keyDraft, setKeyDraft] = useState('');
  const [message, setMessage] = useState('');
  const [permission, setPermission] = useState<PermissionState>('unknown');
  const [permissionNeedsSettings, setPermissionNeedsSettings] = useState(false);
  const [busy, setBusy] = useState(false);
  const queryClient = useQueryClient();
  const router = useRouter();

  useEffect(() => {
    const refreshPermission = () => {
      void getNotificationPermission().then((result) => {
        setPermission(result.granted ? 'granted' : 'denied');
        setPermissionNeedsSettings(!result.granted && !result.canAskAgain);
      }).catch(() => setPermission('unknown'));
    };
    refreshPermission();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshPermission();
    });
    return () => subscription.remove();
  }, []);

  const saveApiKey = async () => {
    const apiKey = keyDraft.trim();
    if (apiKey.length < 8) {
      setMessage(t('invalidKey'));
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      await updateSettings({ apiKey });
      await queryClient.invalidateQueries({
        queryKey: fixtureQueryKey(currentSeason()),
      });
      setKeyDraft('');
      setMessage(t('keySavedMessage'));
    } catch {
      setMessage(t('connectionIssue'));
    } finally {
      setBusy(false);
    }
  };

  const removeApiKey = async () => {
    setBusy(true);
    setMessage('');
    try {
      await updateSettings({ apiKey: '' });
      queryClient.removeQueries({ queryKey: ['barcelona-fixtures'] });
      setMessage(t('settingsSaved'));
    } catch {
      setMessage(t('connectionIssue'));
    } finally {
      setBusy(false);
    }
  };

  const askForPermission = async () => {
    if (permissionNeedsSettings && Platform.OS !== 'web') {
      await Linking.openSettings();
      return;
    }
    const granted = await requestNotificationPermission();
    setPermission(granted ? 'granted' : 'denied');
    setPermissionNeedsSettings(false);
    if (granted) {
      await updateSettings({ notificationsEnabled: true });
    } else if (Platform.OS !== 'web') {
      const latest = await getNotificationPermission();
      setPermissionNeedsSettings(!latest.canAskAgain);
    }
  };

  const sendTestNotification = async () => {
    setBusy(true);
    setMessage('');
    try {
      let allowed = permission === 'granted';
      if (!allowed) {
        allowed = await requestNotificationPermission();
        setPermission(allowed ? 'granted' : 'denied');
      }
      if (!allowed) {
        setMessage(t('notificationPermissionNeeded'));
        return;
      }
      await updateSettings({ notificationsEnabled: true });
      await sendLocalNotification(t('testNotificationSent'), t('testNotificationBody'));
      setMessage(t('testNotificationSent'));
    } catch {
      setMessage(t('notificationPermissionNeeded'));
    } finally {
      setBusy(false);
    }
  };

  const chooseTheme = async (theme: AppTheme) => {
    try {
      await updateSettings({ theme });
    } catch {
      setMessage(t('connectionIssue'));
    }
  };

  const toggleSetting = async (
    name: 'notificationsEnabled' | 'startAlertsEnabled' | 'goalAlertsEnabled',
    value: boolean,
  ) => {
    try {
      await updateSettings({ [name]: value });
    } catch {
      setMessage(t('connectionIssue'));
    }
  };

  if (!loaded) {
    return (
      <AppPage>
        <ScreenHeading title={t('settings')} />
        <AppCard>
          <Text style={{ color: colors.mutedForeground }}>{t('loading')}</Text>
        </AppCard>
      </AppPage>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.keyboard}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
      <AppPage>
        <ScreenHeading
          eyebrow={t('brand')}
          title={t('settingsTitle')}
          action={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('home')}
              onPress={() => router.push('/')}
              hitSlop={10}
            >
              <Feather name="home" size={20} color={colors.mutedForeground} />
            </Pressable>
          }
        />

        <View style={styles.section}>
          <SectionHeading title={t('language')} />
          <View style={[styles.choices, isRTL && styles.rowReverse]}>
            <SettingChoice
              title={t('english')}
              selected={settings.language === 'en'}
              onPress={() => void setLanguage('en').catch(() => setMessage(t('connectionIssue')))}
              colors={colors}
            />
            <SettingChoice
              title={t('arabic')}
              selected={settings.language === 'ar'}
              onPress={() => void setLanguage('ar').catch(() => setMessage(t('connectionIssue')))}
              colors={colors}
            />
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeading title={t('theme')} />
          <View style={[styles.choices, isRTL && styles.rowReverse]}>
            {(['dark', 'light', 'system'] as const).map((theme) => (
              <SettingChoice
                key={theme}
                title={t(theme)}
                selected={settings.theme === theme}
                onPress={() => void chooseTheme(theme)}
                colors={colors}
              />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeading title={t('apiSettings')} />
          <AppCard>
            <View style={[styles.fieldHeading, isRTL && styles.rowReverse]}>
              <Text style={[styles.fieldLabel, { color: colors.foreground }, isRTL && styles.textRight]}>
                {t('apiKey')}
              </Text>
              <View
                style={[
                  styles.savedBadge,
                  { backgroundColor: settings.apiKey ? colors.accent : colors.muted },
                ]}
              >
                <Text
                  style={[
                    styles.savedText,
                    { color: settings.apiKey ? colors.accentForeground : colors.mutedForeground },
                  ]}
                >
                  {settings.apiKey ? t('apiKeySaved') : t('setupNeedKey')}
                </Text>
              </View>
            </View>
            <TextInput
              testID="api-football-key"
              value={keyDraft}
              onChangeText={(text) => {
                setKeyDraft(text);
                setMessage('');
              }}
              placeholder={t('apiKeyPlaceholder')}
              placeholderTextColor={colors.mutedForeground}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              textAlign={isRTL ? 'right' : 'left'}
              returnKeyType="done"
              onSubmitEditing={() => void saveApiKey()}
              style={[
                styles.input,
                {
                  color: colors.foreground,
                  borderColor: colors.input,
                  backgroundColor: colors.background,
                },
              ]}
            />
            <View style={[styles.keyActions, isRTL && styles.rowReverse]}>
              <ActionButton
                title={busy ? t('loading') : t('saveKey')}
                onPress={() => void saveApiKey()}
                icon="save"
                disabled={busy || !keyDraft.trim()}
                testID="save-api-key"
              />
              {settings.apiKey ? (
                <ActionButton
                  title={t('removeKey')}
                  onPress={() => void removeApiKey()}
                  icon="trash-2"
                  variant="quiet"
                  disabled={busy}
                  testID="remove-api-key"
                />
              ) : null}
            </View>
            <View style={[styles.warning, isRTL && styles.rowReverse, { backgroundColor: colors.muted }]}>
              <Feather name="alert-triangle" size={17} color={colors.warning} />
              <View style={styles.warningText}>
                <Text style={[styles.warningTitle, { color: colors.foreground }, isRTL && styles.textRight]}>
                  {t('keyWarningTitle')}
                </Text>
                <Text style={[styles.warningBody, { color: colors.mutedForeground }, isRTL && styles.textRight]}>
                  {t('keyWarning')}
                </Text>
              </View>
            </View>
          </AppCard>
        </View>

        <View style={styles.section}>
          <SectionHeading title={t('alerts')} />
          <AppCard style={styles.alertCard}>
            <PreferenceSwitch
              title={t('alerts')}
              description={settings.notificationsEnabled ? t('trackingEnabled') : t('trackingDisabled')}
              value={settings.notificationsEnabled}
              onChange={(value) => void toggleSetting('notificationsEnabled', value)}
              colors={colors}
              isRTL={isRTL}
              testID="notifications-toggle"
            />
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <PreferenceSwitch
              title={t('matchStartAlert')}
              value={settings.startAlertsEnabled}
              onChange={(value) => void toggleSetting('startAlertsEnabled', value)}
              colors={colors}
              isRTL={isRTL}
              testID="match-start-toggle"
            />
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <PreferenceSwitch
              title={t('goalAlert')}
              value={settings.goalAlertsEnabled}
              onChange={(value) => void toggleSetting('goalAlertsEnabled', value)}
              colors={colors}
              isRTL={isRTL}
              testID="goal-alert-toggle"
            />
            <Text style={[styles.permissionLabel, { color: colors.mutedForeground }, isRTL && styles.textRight]}>
              {permission === 'granted'
                ? t('notificationsReady')
                : permissionNeedsSettings
                  ? t('notificationDenied')
                  : t('notificationPermissionNeeded')}
            </Text>
            {permission !== 'granted' ? (
              <ActionButton
                title={t('enableNotifications')}
                onPress={() => void askForPermission()}
                icon="bell"
                variant="secondary"
                testID="request-notification-permission"
              />
            ) : null}
            <ActionButton
              title={t('testNotification')}
              onPress={() => void sendTestNotification()}
              icon="volume-2"
              variant="secondary"
              disabled={busy}
              testID="test-notification"
            />
          </AppCard>
          <Notice tone="warning">{t('backgroundLimits')}</Notice>
        </View>

        <View style={styles.section}>
          <SectionHeading title={t('apiPolling')} />
          <AppCard>
            <Text style={[styles.body, { color: colors.foreground }, isRTL && styles.textRight]}>
              {t('pollingDetail')}
            </Text>
            <Text style={[styles.helper, { color: colors.mutedForeground }, isRTL && styles.textRight]}>
              {t('apiBudget')}
            </Text>
            <Text style={[styles.helper, { color: colors.mutedForeground }, isRTL && styles.textRight]}>
              {t('cacheNote')}
            </Text>
          </AppCard>
        </View>

        {message ? (
          <Notice tone={message === t('connectionIssue') || message === t('invalidKey') ? 'error' : 'neutral'}>
            {message}
          </Notice>
        ) : null}
        <Text style={[styles.footer, { color: colors.mutedForeground }, isRTL && styles.textRight]}>
          {t('apiFooter')}
        </Text>
      </AppPage>
    </KeyboardAvoidingView>
  );
}

function PreferenceSwitch({
  title,
  description,
  value,
  onChange,
  colors,
  isRTL,
  testID,
}: {
  title: string;
  description?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  colors: ReturnType<typeof useAppPreferences>['colors'];
  isRTL: boolean;
  testID?: string;
}) {
  return (
    <View style={[styles.preferenceRow, isRTL && styles.rowReverse]}>
      <View style={styles.preferenceText}>
        <Text style={[styles.preferenceTitle, { color: colors.foreground }, isRTL && styles.textRight]}>
          {title}
        </Text>
        {description ? (
          <Text style={[styles.preferenceDescription, { color: colors.mutedForeground }, isRTL && styles.textRight]}>
            {description}
          </Text>
        ) : null}
      </View>
      <Switch
        testID={testID}
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor={colors.card}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  keyboard: { flex: 1 },
  section: { gap: 10 },
  choices: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  rowReverse: { flexDirection: 'row-reverse' },
  choice: { minHeight: 39, paddingHorizontal: 13, borderWidth: 1, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  choiceText: { fontSize: 13, fontWeight: '700' },
  fieldHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  fieldLabel: { fontSize: 15, fontWeight: '700' },
  savedBadge: { borderRadius: 99, paddingHorizontal: 9, paddingVertical: 5 },
  savedText: { fontSize: 10, fontWeight: '600' },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 13, fontSize: 14 },
  keyActions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  warning: { flexDirection: 'row', alignItems: 'flex-start', borderRadius: 13, padding: 12, gap: 9 },
  warningText: { flex: 1, gap: 3 },
  warningTitle: { fontSize: 13, fontWeight: '700' },
  warningBody: { fontSize: 12, lineHeight: 18 },
  alertCard: { gap: 14 },
  preferenceRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  preferenceText: { flex: 1, gap: 3 },
  preferenceTitle: { fontSize: 14, fontWeight: '700' },
  preferenceDescription: { fontSize: 12, lineHeight: 18 },
  divider: { height: StyleSheet.hairlineWidth, width: '100%' },
  permissionLabel: { fontSize: 12, lineHeight: 18 },
  body: { fontSize: 14, lineHeight: 21 },
  helper: { fontSize: 12, lineHeight: 19 },
  footer: { fontSize: 11, textAlign: 'center', marginTop: 1 },
  textRight: { textAlign: 'right' },
});
