import React from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppPreferences } from '@/context/AppPreferences';
import {
  isFixtureFinished,
  isFixtureHalfTime,
  isFixtureLive,
  isFixtureUpcoming,
  MatchFixture,
} from '@/lib/football';

export function AppPage({
  children,
  scroll = true,
}: {
  children: React.ReactNode;
  scroll?: boolean;
}) {
  const { colors, isRTL } = useAppPreferences();
  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'left', 'right']}
    >
      {scroll ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          contentContainerStyle={[
            styles.pageContent,
            { direction: isRTL ? 'rtl' : 'ltr' },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={styles.pageContent}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function ScreenHeading({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  const { colors, isRTL } = useAppPreferences();
  return (
    <View style={[styles.heading, isRTL && styles.rowReverse]}>
      <View style={styles.headingText}>
        {eyebrow ? (
          <Text
            style={[
              styles.eyebrow,
              { color: colors.blueAccent, textAlign: isRTL ? 'right' : 'left' },
            ]}
          >
            {eyebrow}
          </Text>
        ) : null}
        <Text
          style={[
            styles.title,
            { color: colors.foreground, textAlign: isRTL ? 'right' : 'left' },
          ]}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={[
              styles.subtitle,
              { color: colors.mutedForeground, textAlign: isRTL ? 'right' : 'left' },
            ]}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {action}
    </View>
  );
}

export function SectionHeading({
  title,
  action,
}: {
  title: string;
  action?: React.ReactNode;
}) {
  const { colors, isRTL } = useAppPreferences();
  return (
    <View style={[styles.sectionHeading, isRTL && styles.rowReverse]}>
      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
        {title}
      </Text>
      {action}
    </View>
  );
}

export function AppCard({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: object;
}) {
  const { colors } = useAppPreferences();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function ActionButton({
  title,
  onPress,
  icon,
  variant = 'primary',
  disabled = false,
  testID,
}: {
  title: string;
  onPress: () => void;
  icon?: React.ComponentProps<typeof Feather>['name'];
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger';
  disabled?: boolean;
  testID?: string;
}) {
  const { colors, isRTL } = useAppPreferences();
  const backgroundColor =
    variant === 'primary'
      ? colors.primary
      : variant === 'danger'
        ? colors.destructive
        : variant === 'secondary'
          ? colors.secondary
          : 'transparent';
  const foregroundColor =
    variant === 'primary'
      ? colors.primaryForeground
      : variant === 'danger'
        ? colors.destructiveForeground
        : colors.foreground;
  return (
    <Pressable
      accessibilityRole="button"
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.actionButton,
        isRTL && styles.rowReverse,
        {
          backgroundColor,
          borderColor:
            variant === 'quiet' ? 'transparent' : colors.border,
          opacity: disabled ? 0.48 : pressed ? 0.78 : 1,
        },
      ]}
    >
      {icon ? <Feather name={icon} size={17} color={foregroundColor} /> : null}
      <Text style={[styles.actionText, { color: foregroundColor }]}>
        {title}
      </Text>
    </Pressable>
  );
}

export function IconAction({
  icon,
  onPress,
  label,
  color,
  testID,
}: {
  icon: React.ComponentProps<typeof Feather>['name'];
  onPress: () => void;
  label: string;
  color?: string;
  testID?: string;
}) {
  const { colors } = useAppPreferences();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
      onPress={onPress}
      hitSlop={12}
      style={({ pressed }) => [{ opacity: pressed ? 0.55 : 1 }]}
    >
      <Feather name={icon} size={20} color={color ?? colors.mutedForeground} />
    </Pressable>
  );
}

export function StatePanel({
  title,
  message,
  icon = 'activity',
  action,
  loading = false,
  tone = 'neutral',
}: {
  title: string;
  message: string;
  icon?: React.ComponentProps<typeof Feather>['name'];
  action?: React.ReactNode;
  loading?: boolean;
  tone?: 'neutral' | 'error';
}) {
  const { colors, isRTL } = useAppPreferences();
  const accent = tone === 'error' ? colors.destructive : colors.primary;
  return (
    <AppCard style={styles.stateCard}>
      <View style={[styles.stateIcon, { backgroundColor: colors.accent }]}>
        {loading ? (
          <ActivityIndicator color={accent} />
        ) : (
          <Feather name={icon} size={21} color={accent} />
        )}
      </View>
      <Text
        style={[
          styles.stateTitle,
          { color: colors.foreground },
          isRTL && styles.textRight,
        ]}
      >
        {title}
      </Text>
      <Text
        style={[
          styles.stateMessage,
          { color: colors.mutedForeground },
          isRTL && styles.textRight,
        ]}
      >
        {message}
      </Text>
      {action}
    </AppCard>
  );
}

export function Notice({
  children,
  tone = 'neutral',
}: {
  children: React.ReactNode;
  tone?: 'neutral' | 'warning' | 'error';
}) {
  const { colors, isRTL } = useAppPreferences();
  const foreground =
    tone === 'error'
      ? colors.destructive
      : tone === 'warning'
        ? colors.warning
        : colors.mutedForeground;
  const icon = tone === 'error' ? 'alert-circle' : tone === 'warning' ? 'alert-triangle' : 'info';
  return (
    <View
      style={[
        styles.notice,
        isRTL && styles.rowReverse,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <Feather name={icon} size={17} color={foreground} />
      <Text style={[styles.noticeText, { color: foreground }, isRTL && styles.textRight]}>
        {children}
      </Text>
    </View>
  );
}

export function FixtureCard({
  fixture,
  onToggleTrack,
  tracked,
}: {
  fixture: MatchFixture;
  onToggleTrack?: () => void;
  tracked?: boolean;
}) {
  const { colors, isRTL, t, settings } = useAppPreferences();
  const router = useRouter();
  const live = isFixtureLive(fixture);
  const finished = isFixtureFinished(fixture);
  const halfTime = isFixtureHalfTime(fixture);
  const upcoming = isFixtureUpcoming(fixture);
  const matchTime = new Date(fixture.fixture.date);
  const dateLabel = Number.isNaN(matchTime.getTime())
    ? t('dateUnknown')
    : new Intl.DateTimeFormat(settings.language === 'ar' ? 'ar' : 'en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(matchTime);
  const status = live
    ? halfTime
      ? t('halfTime')
      : t('live')
    : finished
      ? t('finished')
      : fixture.fixture.status.short === 'PST'
        ? t('postponed')
        : fixture.fixture.status.short === 'CANC'
          ? t('cancelled')
          : upcoming
            ? t('upcomingStatus')
            : t('unknown');
  const statusColor = live
    ? colors.live
    : finished
      ? colors.mutedForeground
      : colors.blueAccent;
  const scoreVisible = !upcoming;

  return (
    <AppCard style={styles.fixtureCard}>
      <View style={[styles.fixtureTop, isRTL && styles.rowReverse]}>
        <View style={[styles.competitionGroup, isRTL && styles.rowReverse]}>
          <View style={[styles.competitionDot, { backgroundColor: colors.redAccent }]} />
          <Text style={[styles.competition, { color: colors.mutedForeground }]} numberOfLines={1}>
            {fixture.league?.name || t('noCompetition')}
          </Text>
        </View>
        <View style={[styles.statusGroup, isRTL && styles.rowReverse]}>
          {live ? <View style={[styles.liveDot, { backgroundColor: colors.live }]} /> : null}
          <Text style={[styles.status, { color: statusColor }]}>{status}</Text>
          {live && fixture.fixture.status.elapsed ? (
            <Text style={[styles.elapsed, { color: colors.live }]}>
              {fixture.fixture.status.elapsed}&apos;
            </Text>
          ) : null}
        </View>
      </View>
      <View style={[styles.fixtureMain, isRTL && styles.rowReverse]}>
        <Pressable
          accessibilityRole="button"
          testID={`fixture-${fixture.fixture.id}`}
          onPress={() => router.push(`/match/${fixture.fixture.id}`)}
          style={({ pressed }) => [styles.fixtureDetails, { opacity: pressed ? 0.72 : 1 }]}
        >
          <View style={[styles.teams, isRTL && styles.teamsRTL]}>
            <View style={[styles.teamLine, isRTL && styles.rowReverse]}>
              <Text style={[styles.teamName, { color: colors.foreground }]} numberOfLines={1}>
                {fixture.teams.home.name}
              </Text>
              {scoreVisible ? (
                <Text style={[styles.score, { color: colors.foreground }]}>
                  {fixture.goals.home ?? '—'}
                </Text>
              ) : null}
            </View>
            <View style={[styles.teamLine, isRTL && styles.rowReverse]}>
              <Text style={[styles.teamName, { color: colors.foreground }]} numberOfLines={1}>
                {fixture.teams.away.name}
              </Text>
              {scoreVisible ? (
                <Text style={[styles.score, { color: colors.foreground }]}>
                  {fixture.goals.away ?? '—'}
                </Text>
              ) : null}
            </View>
          </View>
          <Text style={[styles.dateLabel, { color: colors.mutedForeground }, isRTL && styles.textRight]}>
            {dateLabel}
          </Text>
        </Pressable>
        {onToggleTrack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tracked ? t('untrackMatch') : t('trackMatch')}
            testID={`track-${fixture.fixture.id}`}
            onPress={onToggleTrack}
            hitSlop={10}
            style={({ pressed }) => [styles.trackButton, { opacity: pressed ? 0.55 : 1 }]}
          >
            <Feather
              name={tracked ? 'bell' : 'bell-off'}
              size={19}
              color={tracked ? colors.primary : colors.mutedForeground}
            />
          </Pressable>
        ) : null}
      </View>
    </AppCard>
  );
}

export function StatusPill({
  label,
  live = false,
}: {
  label: string;
  live?: boolean;
}) {
  const { colors } = useAppPreferences();
  return (
    <View
      style={[
        styles.statusPill,
        { backgroundColor: live ? `${colors.live}1A` : colors.accent },
      ]}
    >
      {live ? <View style={[styles.liveDot, { backgroundColor: colors.live }]} /> : null}
      <Text style={[styles.statusPillText, { color: live ? colors.live : colors.accentForeground }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  pageContent: {
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'web' ? 77 : 10,
    paddingBottom: Platform.OS === 'web' ? 68 : 34,
    gap: 18,
  },
  heading: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  headingText: { flex: 1, gap: 5 },
  eyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 1.4 },
  title: { fontSize: 26, lineHeight: 32, fontWeight: '800' },
  subtitle: { fontSize: 14, lineHeight: 21 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sectionTitle: { fontSize: 18, fontWeight: '700' },
  card: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 13 },
  actionButton: { minHeight: 44, paddingHorizontal: 15, borderWidth: 1, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  actionText: { fontSize: 14, fontWeight: '700' },
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  stateCard: { alignItems: 'center', paddingVertical: 24 },
  stateIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 3 },
  stateTitle: { fontSize: 17, fontWeight: '700', textAlign: 'center' },
  stateMessage: { fontSize: 14, lineHeight: 21, textAlign: 'center' },
  notice: { borderWidth: 1, borderRadius: 14, padding: 13, flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  noticeText: { flex: 1, fontSize: 13, lineHeight: 20 },
  fixtureCard: { gap: 12 },
  fixtureTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  competitionGroup: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 7 },
  competitionDot: { width: 7, height: 7, borderRadius: 4 },
  competition: { fontSize: 12, fontWeight: '600', flexShrink: 1 },
  statusGroup: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  status: { fontSize: 11, fontWeight: '800' },
  elapsed: { fontSize: 11, fontWeight: '800' },
  liveDot: { width: 7, height: 7, borderRadius: 4 },
  fixtureMain: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  fixtureDetails: { flex: 1, gap: 9 },
  teams: { gap: 5 },
  teamsRTL: { alignItems: 'stretch' },
  teamLine: { minHeight: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  teamName: { flex: 1, fontSize: 15, fontWeight: '600' },
  score: { minWidth: 19, textAlign: 'center', fontSize: 17, fontWeight: '800' },
  dateLabel: { fontSize: 12 },
  trackButton: { padding: 10, marginHorizontal: -6 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  statusPillText: { fontSize: 12, fontWeight: '800' },
});
