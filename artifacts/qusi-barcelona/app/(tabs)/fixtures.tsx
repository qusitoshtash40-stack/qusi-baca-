import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppPreferences } from '@/context/AppPreferences';
import {
  ActionButton,
  AppCard,
  AppPage,
  FixtureCard,
  IconAction,
  Notice,
  ScreenHeading,
  StatePanel,
} from '@/components/match-ui';
import { useBarcelonaFixtures } from '@/lib/fixtures-query';
import {
  isFixtureFinished,
  isFixtureLive,
  isFixtureUpcoming,
  sortFixtures,
} from '@/lib/football';
import { useRouter } from 'expo-router';

type Filter = 'all' | 'live' | 'upcoming' | 'results';

export default function FixturesScreen() {
  const { colors, settings, t, toggleTrackedFixture, isRTL } = useAppPreferences();
  const [filter, setFilter] = useState<Filter>('all');
  const query = useBarcelonaFixtures();
  const router = useRouter();
  const fixtures = query.data?.data ?? [];
  const now = Date.now();

  const visibleFixtures = useMemo(() => {
    const live = fixtures.filter(isFixtureLive);
    const upcoming = sortFixtures(
      fixtures.filter(
        (fixture) =>
          isFixtureUpcoming(fixture) && fixture.fixture.timestamp * 1000 >= now,
      ),
    );
    const results = sortFixtures(fixtures.filter(isFixtureFinished)).reverse();
    if (filter === 'live') return live;
    if (filter === 'upcoming') return upcoming;
    if (filter === 'results') return results;
    return [...live, ...upcoming, ...results].slice(0, 60);
  }, [fixtures, filter, now]);

  const filters: { key: Filter; label: string }[] = [
    { key: 'all', label: t('all') },
    { key: 'live', label: t('liveNow') },
    { key: 'upcoming', label: t('upcoming') },
    { key: 'results', label: t('results') },
  ];

  const toggleTracking = async (fixtureId: number) => {
    try {
      await toggleTrackedFixture(fixtureId);
    } catch {
      Alert.alert(t('unavailable'), t('connectionIssue'));
    }
  };

  return (
    <AppPage>
      <ScreenHeading
        eyebrow={t('competitions')}
        title={t('fixtures')}
        subtitle={query.isConfigured ? String(query.season) : t('homeSubtitle')}
        action={
          <IconAction
            icon="refresh-cw"
            label={t('refresh')}
            onPress={() => void query.refresh().catch(() => undefined)}
            testID="refresh-fixtures"
          />
        }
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
            />
          }
        />
      ) : query.isLoading ? (
        <StatePanel title={t('loading')} message={t('homeSubtitle')} loading />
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
          <View style={[styles.filters, isRTL && styles.rowReverse]}>
            {filters.map((item) => {
              const selected = filter === item.key;
              return (
                <Pressable
                  key={item.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  testID={`filter-${item.key}`}
                  onPress={() => setFilter(item.key)}
                  style={({ pressed }) => [
                    styles.filter,
                    {
                      backgroundColor: selected ? colors.primary : colors.card,
                      borderColor: selected ? colors.primary : colors.border,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterText,
                      { color: selected ? colors.primaryForeground : colors.mutedForeground },
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {visibleFixtures.length ? (
            <View style={styles.list}>
              {visibleFixtures.map((fixture) => (
                <FixtureCard
                  key={fixture.fixture.id}
                  fixture={fixture}
                  tracked={settings.trackedFixtureIds.includes(fixture.fixture.id)}
                  onToggleTrack={() => void toggleTracking(fixture.fixture.id)}
                />
              ))}
            </View>
          ) : (
            <AppCard style={styles.empty}>
              <Text style={[styles.emptyText, { color: colors.mutedForeground }, isRTL && styles.textRight]}>
                {t('noMatches')}
              </Text>
            </AppCard>
          )}
        </>
      )}
    </AppPage>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  rowReverse: { flexDirection: 'row-reverse' },
  filter: { minHeight: 36, borderWidth: 1, borderRadius: 999, paddingHorizontal: 13, alignItems: 'center', justifyContent: 'center' },
  filterText: { fontSize: 12, fontWeight: '700' },
  list: { gap: 10 },
  empty: { paddingVertical: 19 },
  emptyText: { fontSize: 14, lineHeight: 21 },
  textRight: { textAlign: 'right' },
});
