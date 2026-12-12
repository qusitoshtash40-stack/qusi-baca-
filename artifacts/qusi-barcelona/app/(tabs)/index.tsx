import React from 'react';
import { Alert, ActivityIndicator, Text, View, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  ActionButton,
  AppCard,
  AppPage,
  FixtureCard,
  IconAction,
  Notice,
  ScreenHeading,
  SectionHeading,
  StatePanel,
} from '@/components/match-ui';
import { useAppPreferences } from '@/context/AppPreferences';
import { useBarcelonaFixtures } from '@/lib/fixtures-query';
import {
  isFixtureFinished,
  isFixtureLive,
  isFixtureUpcoming,
  sortFixtures,
} from '@/lib/football';

export default function HomeScreen() {
  const { colors, settings, t, toggleTrackedFixture, isRTL } = useAppPreferences();
  const query = useBarcelonaFixtures();
  const router = useRouter();
  const fixtures = query.data?.data ?? [];
  const now = Date.now();
  const liveMatches = fixtures.filter(isFixtureLive);
  const upcoming = sortFixtures(
    fixtures.filter(
      (fixture) =>
        isFixtureUpcoming(fixture) && fixture.fixture.timestamp * 1000 >= now,
    ),
  );
  const latestResults = sortFixtures(
    fixtures.filter(isFixtureFinished).filter((fixture) => fixture.fixture.timestamp * 1000 <= now),
  )
    .reverse()
    .slice(0, 4);

  const toggleTracking = async (fixtureId: number) => {
    try {
      await toggleTrackedFixture(fixtureId);
    } catch {
      Alert.alert(t('unavailable'), t('connectionIssue'));
    }
  };

  const refreshAction = (
    <IconAction
      icon="refresh-cw"
      label={t('refresh')}
      onPress={() => void query.refresh().catch(() => undefined)}
      testID="refresh-home"
    />
  );

  return (
    <AppPage>
      <ScreenHeading
        eyebrow={t('brand')}
        title={t('homeTitle')}
        subtitle={t('homeSubtitle')}
        action={refreshAction}
      />

      {!query.isConfigured ? (
        <StatePanel
          title={t('noApiTitle')}
          message={t('noApiDescription')}
          icon="key"
          action={
            <ActionButton
              title={t('configureApi')}
              onPress={() => router.push('/settings')}
              icon="settings"
              testID="configure-api-home"
            />
          }
        />
      ) : query.isLoading ? (
        <StatePanel
          title={t('loading')}
          message={t('homeSubtitle')}
          loading
        />
      ) : query.isError && !query.data ? (
        <StatePanel
          title={t('unavailable')}
          message={t('connectionIssue')}
          icon="wifi-off"
          tone="error"
          action={
            <ActionButton
              title={t('retry')}
              onPress={() => void query.refresh().catch(() => undefined)}
              icon="refresh-cw"
              variant="secondary"
            />
          }
        />
      ) : (
        <>
          {query.data?.stale || query.isError ? (
            <Notice tone={query.isError ? 'warning' : 'neutral'}>
              {query.data?.stale ? t('cachedData') : t('connectionIssue')}
            </Notice>
          ) : null}

          {liveMatches.length ? (
            <View style={styles.section}>
              <SectionHeading title={t('liveNow')} />
              {liveMatches.map((fixture) => (
                <FixtureCard
                  key={fixture.fixture.id}
                  fixture={fixture}
                  tracked={settings.trackedFixtureIds.includes(fixture.fixture.id)}
                  onToggleTrack={() => void toggleTracking(fixture.fixture.id)}
                />
              ))}
            </View>
          ) : null}

          <View style={styles.section}>
            <SectionHeading title={t('nextMatch')} />
            {upcoming[0] ? (
              <FixtureCard
                fixture={upcoming[0]}
                tracked={settings.trackedFixtureIds.includes(upcoming[0].fixture.id)}
                onToggleTrack={() => void toggleTracking(upcoming[0].fixture.id)}
              />
            ) : !liveMatches.length ? (
              <AppCard style={styles.emptyCard}>
                <Text style={[styles.emptyText, { color: colors.mutedForeground }, isRTL && styles.textRight]}>
                  {t('noUpcoming')}
                </Text>
              </AppCard>
            ) : null}
          </View>

          <View style={styles.section}>
            <SectionHeading title={t('latestResults')} />
            {latestResults.length ? (
              latestResults.map((fixture) => (
                <FixtureCard
                  key={fixture.fixture.id}
                  fixture={fixture}
                  tracked={settings.trackedFixtureIds.includes(fixture.fixture.id)}
                  onToggleTrack={() => void toggleTracking(fixture.fixture.id)}
                />
              ))
            ) : (
              <AppCard style={styles.emptyCard}>
                <Text style={[styles.emptyText, { color: colors.mutedForeground }, isRTL && styles.textRight]}>
                  {t('noResults')}
                </Text>
              </AppCard>
            )}
          </View>

          {settings.trackedFixtureIds.length ? (
            <AppCard style={styles.trackedCard}>
              <View style={[styles.trackedHeader, isRTL && styles.rowReverse]}>
                <View style={[styles.bellBadge, { backgroundColor: colors.accent }]}>
                  <Feather name="bell" size={17} color={colors.primary} />
                </View>
                <View style={styles.trackedText}>
                  <Text style={[styles.trackedTitle, { color: colors.foreground }, isRTL && styles.textRight]}>
                    {t('trackingEnabled')}
                  </Text>
                  <Text style={[styles.trackedMessage, { color: colors.mutedForeground }, isRTL && styles.textRight]}>
                    {t('trackedNote')}
                  </Text>
                </View>
                {query.isFetching ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : null}
              </View>
            </AppCard>
          ) : null}
        </>
      )}

      <Text style={[styles.footer, { color: colors.mutedForeground }, isRTL && styles.textRight]}>
        {t('apiFooter')}
      </Text>
    </AppPage>
  );
}

const styles = StyleSheet.create({
  section: { gap: 11 },
  emptyCard: { paddingVertical: 18 },
  emptyText: { fontSize: 14, lineHeight: 21 },
  trackedCard: { padding: 14 },
  trackedHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bellBadge: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  trackedText: { flex: 1, gap: 3 },
  trackedTitle: { fontSize: 14, fontWeight: '700' },
  trackedMessage: { fontSize: 12, lineHeight: 18 },
  footer: { fontSize: 11, textAlign: 'center', marginTop: 3 },
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
});
