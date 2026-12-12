import React, { useMemo } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, usePathname, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import {
  ActionButton,
  AppCard,
  AppPage,
  IconAction,
  Notice,
  ScreenHeading,
  SectionHeading,
  StatePanel,
  StatusPill,
} from '@/components/match-ui';
import { useAppPreferences } from '@/context/AppPreferences';
import { useBarcelonaFixtures } from '@/lib/fixtures-query';
import {
  getFixtureEvents,
  getFixtureLineups,
  getFixtureStatistics,
  isFixtureFinished,
  isFixtureLive,
  isFixtureUpcoming,
  MatchFixture,
  MatchStatistic,
  sortFixtures,
} from '@/lib/football';

const LIVE_EVENTS_INTERVAL = 3 * 60 * 1000;
const LIVE_STATS_INTERVAL = 6 * 60 * 1000;
const LIVE_LINEUPS_INTERVAL = 15 * 60 * 1000;

function statisticValue(
  stats: MatchStatistic[] | undefined,
  names: string[],
) {
  const target = names.map((name) => name.toLowerCase());
  return (
    stats?.find((entry) => target.includes(entry.type.toLowerCase()))?.value ??
    '—'
  );
}

function displayValue(value: string | number | null) {
  if (value === null || value === undefined || value === '') return '—';
  return String(value);
}

function MatchScore({ fixture }: { fixture: MatchFixture }) {
  const { colors, isRTL, settings } = useAppPreferences();
  const home = fixture.teams.home;
  const away = fixture.teams.away;
  const homeScore =
    fixture.goals.home === null ? '—' : String(fixture.goals.home);
  const awayScore =
    fixture.goals.away === null ? '—' : String(fixture.goals.away);
  return (
    <AppCard style={styles.scoreCard}>
      <View style={[styles.scoreTeams, isRTL && styles.rowReverse]}>
        <View style={styles.team}>
          <View style={[styles.teamBadge, { backgroundColor: colors.accent }]}>
            <Text style={[styles.teamInitial, { color: colors.blueAccent }]}>
              {home.name.slice(0, 1).toUpperCase()}
            </Text>
          </View>
          <Text style={[styles.teamFullName, { color: colors.foreground }]} numberOfLines={2}>
            {home.name}
          </Text>
        </View>
        <View style={styles.scoreCenter}>
          <Text style={[styles.scoreNumber, { color: colors.foreground }]}>
          {homeScore}
            <Text style={{ color: colors.mutedForeground }}> : </Text>
            {awayScore}
          </Text>
          {fixture.fixture.status.elapsed ? (
            <Text style={[styles.minute, { color: colors.live }]}>
              {fixture.fixture.status.elapsed}&apos;
            </Text>
          ) : null}
        </View>
        <View style={styles.team}>
          <View style={[styles.teamBadge, { backgroundColor: colors.accent }]}>
            <Text style={[styles.teamInitial, { color: colors.redAccent }]}>
              {away.name.slice(0, 1).toUpperCase()}
            </Text>
          </View>
          <Text style={[styles.teamFullName, { color: colors.foreground }]} numberOfLines={2}>
            {away.name}
          </Text>
        </View>
      </View>
      <View style={[styles.competitionLine, { borderTopColor: colors.border }]}>
        <Text style={[styles.competitionName, { color: colors.mutedForeground }]}>
          {fixture.league?.name}
        </Text>
        <Text style={[styles.matchDate, { color: colors.mutedForeground }]}>
          {new Intl.DateTimeFormat(settings.language === 'ar' ? 'ar' : 'en-GB', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          }).format(new Date(fixture.fixture.date))}
        </Text>
      </View>
    </AppCard>
  );
}

export default function MatchDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const fixtureId = Number(Array.isArray(id) ? id[0] : id);
  const { settings, colors, t, isRTL, toggleTrackedFixture } = useAppPreferences();
  const fixtureQuery = useBarcelonaFixtures();
  const router = useRouter();
  const pathname = usePathname();
  const focused = pathname === `/match/${fixtureId}`;
  const fixture = fixtureQuery.data?.data.find(
    (item) => item.fixture.id === fixtureId,
  );
  const live = fixture ? isFixtureLive(fixture) : false;
  const finished = fixture ? isFixtureFinished(fixture) : false;
  const validId = Number.isSafeInteger(fixtureId) && fixtureId > 0;
  const canLoadDetails =
    fixtureQuery.isConfigured && validId && !!fixture && (live || finished);
  const upcomingLineups =
    !!fixture &&
    isFixtureUpcoming(fixture) &&
    fixture.fixture.timestamp * 1000 <= Date.now() + 2 * 60 * 60 * 1000;

  const eventsQuery = useQuery({
    queryKey: ['barcelona-match', fixtureId, 'events'],
    queryFn: () => getFixtureEvents(settings.apiKey, fixtureId),
    enabled: canLoadDetails,
    staleTime: 45 * 1000,
    refetchInterval: focused && live ? LIVE_EVENTS_INTERVAL : false,
    refetchIntervalInBackground: false,
  });
  const statisticsQuery = useQuery({
    queryKey: ['barcelona-match', fixtureId, 'statistics'],
    queryFn: () => getFixtureStatistics(settings.apiKey, fixtureId),
    enabled: canLoadDetails,
    staleTime: 45 * 1000,
    refetchInterval: focused && live ? LIVE_STATS_INTERVAL : false,
    refetchIntervalInBackground: false,
  });
  const lineupsQuery = useQuery({
    queryKey: ['barcelona-match', fixtureId, 'lineups'],
    queryFn: () => getFixtureLineups(settings.apiKey, fixtureId),
    enabled: fixtureQuery.isConfigured && validId && !!fixture && (live || finished || upcomingLineups),
    staleTime: 45 * 1000,
    refetchInterval: focused && live ? LIVE_LINEUPS_INTERVAL : false,
    refetchIntervalInBackground: false,
  });

  const statsByTeam = statisticsQuery.data?.data ?? [];
  const homeStats = statsByTeam.find((entry) => entry.team.id === fixture?.teams.home.id)?.statistics;
  const awayStats = statsByTeam.find((entry) => entry.team.id === fixture?.teams.away.id)?.statistics;
  const statRows = useMemo(
    () => [
      { label: t('possession'), names: ['Ball Possession'], icon: 'pie-chart' as const },
      { label: t('shots'), names: ['Total Shots'], icon: 'target' as const },
      { label: t('shotsOnTarget'), names: ['Shots on Goal', 'Shots on Target'], icon: 'crosshair' as const },
      { label: t('corners'), names: ['Corner Kicks'], icon: 'corner-up-left' as const },
      { label: t('yellowCards'), names: ['Yellow Cards'], icon: 'square' as const },
      { label: t('redCards'), names: ['Red Cards'], icon: 'square' as const },
    ],
    [t],
  );

  const retryDetails = async () => {
    await Promise.all([
      eventsQuery.refetch(),
      statisticsQuery.refetch(),
      lineupsQuery.refetch(),
      fixtureQuery.refresh(),
    ]);
  };

  const isTracked = settings.trackedFixtureIds.includes(fixtureId);
  const toggleTracking = async () => {
    try {
      await toggleTrackedFixture(fixtureId);
    } catch {
      // The main screen remains usable if the device cannot write preferences.
    }
  };

  if (!validId) {
    return (
      <AppPage>
        <ScreenHeading title={t('matchDetails')} action={<IconAction icon="arrow-left" label={t('home')} onPress={() => router.back()} />} />
        <StatePanel title={t('detailsUnavailable')} message={t('detailsUnavailable')} icon="alert-circle" />
      </AppPage>
    );
  }

  if (!fixtureQuery.isConfigured) {
    return (
      <AppPage>
        <ScreenHeading
          title={t('matchDetails')}
          action={<IconAction icon="arrow-left" label={t('home')} onPress={() => router.back()} />}
        />
        <StatePanel
          title={t('noApiTitle')}
          message={t('noApiDescription')}
          icon="key"
          action={
            <ActionButton title={t('configureApi')} onPress={() => router.push('/settings')} icon="settings" />
          }
        />
      </AppPage>
    );
  }

  if (!fixture && fixtureQuery.isLoading) {
    return (
      <AppPage>
        <ScreenHeading title={t('matchDetails')} action={<IconAction icon="arrow-left" label={t('home')} onPress={() => router.back()} />} />
        <StatePanel title={t('loading')} message={t('homeSubtitle')} loading />
      </AppPage>
    );
  }

  if (!fixture) {
    return (
      <AppPage>
        <ScreenHeading title={t('matchDetails')} action={<IconAction icon="arrow-left" label={t('home')} onPress={() => router.back()} />} />
        <StatePanel
          title={t('detailsUnavailable')}
          message={fixtureQuery.isError ? t('connectionIssue') : t('detailsUnavailable')}
          icon="wifi-off"
          tone={fixtureQuery.isError ? 'error' : 'neutral'}
          action={<ActionButton title={t('retry')} onPress={() => void fixtureQuery.refresh()} icon="refresh-cw" />}
        />
      </AppPage>
    );
  }

  const statusLabel = live
    ? fixture.fixture.status.short === 'HT'
      ? t('halfTime')
      : t('live')
    : finished
      ? t('finished')
      : fixture.fixture.status.short === 'PST'
        ? t('postponed')
        : fixture.fixture.status.short === 'CANC'
          ? t('cancelled')
        : t('upcomingStatus');
  const liveEvents = eventsQuery.data?.data ?? [];
  const lineups = lineupsQuery.data?.data ?? [];
  return (
    <AppPage>
      <ScreenHeading
        eyebrow={t('matchDetails')}
        title={fixture.league?.name ?? t('noCompetition')}
        subtitle={t('brand')}
        action={
          <View style={[styles.headerActions, isRTL && styles.rowReverse]}>
            <IconAction
              icon={isTracked ? 'bell' : 'bell-off'}
              label={isTracked ? t('untrackMatch') : t('trackMatch')}
              onPress={() => void toggleTracking()}
            />
            <IconAction icon="refresh-cw" label={t('retryDetails')} onPress={() => void retryDetails()} />
            <IconAction icon="x" label={t('home')} onPress={() => router.back()} />
          </View>
        }
      />
      {fixtureQuery.data?.stale ? <Notice>{t('cachedData')}</Notice> : null}
      <MatchScore fixture={fixture} />
      <StatusPill label={statusLabel} live={live} />

      <View style={styles.section}>
        <SectionHeading title={t('statistics')} />
        {statisticsQuery.isLoading ? (
          <AppCard style={styles.loadingCard}>
            <ActivityIndicator color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>{t('loading')}</Text>
          </AppCard>
        ) : statisticsQuery.isError && !statisticsQuery.data ? (
          <Notice tone="warning">{t('connectionIssue')}</Notice>
        ) : statsByTeam.length ? (
          <AppCard style={styles.statsCard}>
            {statRows.map((row) => (
              <View key={row.label} style={styles.statBlock}>
                <View style={[styles.statLine, isRTL && styles.rowReverse]}>
                  <Text style={[styles.statValue, { color: colors.blueAccent }]}>
                    {displayValue(statisticValue(homeStats, row.names))}
                  </Text>
                  <View style={[styles.statLabel, isRTL && styles.rowReverse]}>
                    <Feather name={row.icon} size={14} color={colors.mutedForeground} />
                    <Text style={[styles.statLabelText, { color: colors.mutedForeground }]}>
                      {row.label}
                    </Text>
                  </View>
                  <Text style={[styles.statValue, { color: colors.redAccent }]}>
                    {displayValue(statisticValue(awayStats, row.names))}
                  </Text>
                </View>
                <View style={[styles.statNames, isRTL && styles.rowReverse]}>
                  <Text style={[styles.teamMiniName, { color: colors.mutedForeground }]} numberOfLines={1}>{fixture.teams.home.name}</Text>
                  <Text style={[styles.teamMiniName, { color: colors.mutedForeground }]} numberOfLines={1}>{fixture.teams.away.name}</Text>
                </View>
              </View>
            ))}
          </AppCard>
        ) : (
          <AppCard>
            <Text style={[styles.emptyMessage, { color: colors.mutedForeground }, isRTL && styles.textRight]}>
              {t('statisticsUnavailable')}
            </Text>
          </AppCard>
        )}
      </View>

      <View style={styles.section}>
        <SectionHeading title={t('events')} />
        {eventsQuery.isLoading ? (
          <AppCard style={styles.loadingCard}>
            <ActivityIndicator color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>{t('loading')}</Text>
          </AppCard>
        ) : eventsQuery.isError && !eventsQuery.data ? (
          <Notice tone="warning">{t('connectionIssue')}</Notice>
        ) : liveEvents.length ? (
          <AppCard>
            {liveEvents.slice().reverse().map((event, index) => (
              <View key={`${event.time.elapsed}-${event.team.id}-${event.player.id ?? index}`} style={[styles.eventRow, isRTL && styles.rowReverse]}>
                <Text style={[styles.eventMinute, { color: colors.primary }]}>
                  {event.time.elapsed ?? '—'}{event.time.extra ? `+${event.time.extra}` : ''}&apos;
                </Text>
                <View style={[styles.eventIcon, { backgroundColor: colors.accent }]}>
                  <Feather
                    name={event.type.toLowerCase() === 'goal' ? 'target' : 'activity'}
                    size={14}
                    color={event.type.toLowerCase() === 'goal' ? colors.redAccent : colors.blueAccent}
                  />
                </View>
                <View style={styles.eventText}>
                  <Text style={[styles.eventTitle, { color: colors.foreground }, isRTL && styles.textRight]}>
                    {event.type === 'Goal' ? t('goal') : event.detail || event.type}
                  </Text>
                  <Text style={[styles.eventSub, { color: colors.mutedForeground }, isRTL && styles.textRight]}>
                    {[event.player.name, event.detail, event.team.name].filter(Boolean).join(' · ')}
                  </Text>
                </View>
              </View>
            ))}
          </AppCard>
        ) : (
          <AppCard>
            <Text style={[styles.emptyMessage, { color: colors.mutedForeground }, isRTL && styles.textRight]}>
              {t('noEvents')}
            </Text>
          </AppCard>
        )}
      </View>

      <View style={styles.section}>
        <SectionHeading title={t('lineups')} />
        {lineupsQuery.isLoading ? (
          <AppCard style={styles.loadingCard}>
            <ActivityIndicator color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>{t('loading')}</Text>
          </AppCard>
        ) : lineupsQuery.isError && !lineupsQuery.data ? (
          <Notice tone="warning">{t('connectionIssue')}</Notice>
        ) : lineups.length ? (
          lineups.map((lineup) => (
            <AppCard key={lineup.team.id}>
              <View style={[styles.lineupHeading, isRTL && styles.rowReverse]}>
                <Text style={[styles.lineupTeam, { color: colors.foreground }]}>
                  {lineup.team.name}
                </Text>
                {lineup.formation ? (
                  <Text style={[styles.formation, { color: colors.primary }]}>
                    {lineup.formation}
                  </Text>
                ) : null}
              </View>
              <Text style={[styles.lineupSection, { color: colors.mutedForeground }, isRTL && styles.textRight]}>
                {t('lineupStarter')}
              </Text>
              {lineup.startXI.map((entry) => (
                <View key={entry.player.id} style={[styles.playerRow, isRTL && styles.rowReverse]}>
                  <Text style={[styles.playerNumber, { color: colors.primary }]}>{entry.player.number}</Text>
                  <Text style={[styles.playerName, { color: colors.foreground }, isRTL && styles.textRight]}>{entry.player.name}</Text>
                  {entry.player.pos ? (
                    <Text style={[styles.playerPosition, { color: colors.mutedForeground }]}>{entry.player.pos}</Text>
                  ) : null}
                </View>
              ))}
              {lineup.substitutes.length ? (
                <>
                  <Text style={[styles.lineupSection, { color: colors.mutedForeground }, isRTL && styles.textRight]}>
                    {t('lineupSub')}
                  </Text>
                  {lineup.substitutes.map((entry) => (
                    <View key={entry.player.id} style={[styles.playerRow, isRTL && styles.rowReverse]}>
                      <Text style={[styles.playerNumber, { color: colors.mutedForeground }]}>{entry.player.number}</Text>
                      <Text style={[styles.playerName, { color: colors.foreground }, isRTL && styles.textRight]}>{entry.player.name}</Text>
                      {entry.player.pos ? (
                        <Text style={[styles.playerPosition, { color: colors.mutedForeground }]}>{entry.player.pos}</Text>
                      ) : null}
                    </View>
                  ))}
                </>
              ) : null}
            </AppCard>
          ))
        ) : (
          <AppCard>
            <Text style={[styles.emptyMessage, { color: colors.mutedForeground }, isRTL && styles.textRight]}>
              {t('lineupsUnavailable')}
            </Text>
          </AppCard>
        )}
      </View>
      <ActionButton
        title={t('trackMatch')}
        onPress={() => void toggleTracking()}
        icon={isTracked ? 'bell' : 'bell-off'}
        variant={isTracked ? 'secondary' : 'primary'}
      />
    </AppPage>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  scoreCard: { paddingVertical: 20, gap: 17 },
  scoreTeams: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  team: { width: '30%', alignItems: 'center', gap: 9 },
  teamBadge: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  teamInitial: { fontSize: 21, fontWeight: '800' },
  teamFullName: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  scoreCenter: { flex: 1, alignItems: 'center', gap: 3 },
  scoreNumber: { fontSize: 32, fontWeight: '800', fontVariant: ['tabular-nums'] },
  minute: { fontSize: 13, fontWeight: '800' },
  competitionLine: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 13, flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  competitionName: { flex: 1, fontSize: 12, fontWeight: '600' },
  matchDate: { fontSize: 11 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  statsCard: { gap: 13 },
  statBlock: { gap: 5 },
  statLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  statValue: { minWidth: 45, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  statLabel: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  statLabelText: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
  statNames: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  teamMiniName: { width: '42%', fontSize: 10 },
  loadingCard: { alignItems: 'center', paddingVertical: 20 },
  loadingText: { fontSize: 12 },
  emptyMessage: { fontSize: 13, lineHeight: 20 },
  eventRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7 },
  eventMinute: { width: 35, fontSize: 12, fontWeight: '800' },
  eventIcon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  eventText: { flex: 1, gap: 2 },
  eventTitle: { fontSize: 13, fontWeight: '700' },
  eventSub: { fontSize: 11, lineHeight: 16 },
  lineupHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  lineupTeam: { fontSize: 16, fontWeight: '700' },
  formation: { fontSize: 12, fontWeight: '800' },
  lineupSection: { marginTop: 4, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  playerRow: { minHeight: 31, flexDirection: 'row', alignItems: 'center', gap: 9 },
  playerNumber: { width: 24, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  playerName: { flex: 1, fontSize: 12, fontWeight: '600' },
  playerPosition: { fontSize: 10, fontWeight: '600' },
});
