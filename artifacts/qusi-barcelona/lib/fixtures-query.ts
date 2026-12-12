import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAppPreferences } from '@/context/AppPreferences';
import {
  currentSeason,
  fixtureQueryPath,
  getSeasonFixtures,
  isFixtureLive,
  isFixtureUpcoming,
  MatchFixture,
} from '@/lib/football';

export const fixtureQueryKey = (season: number) => [
  'barcelona-fixtures',
  season,
] as const;

export function fixturePollingInterval(
  fixtures: MatchFixture[],
  trackedFixtureIds: number[],
) {
  const tracked = new Set(trackedFixtureIds);
  const now = Date.now();
  const trackedFixtures = fixtures.filter((fixture) => {
    if (!tracked.has(fixture.fixture.id)) return false;
    return isFixtureLive(fixture) || isFixtureUpcoming(fixture);
  });
  if (trackedFixtures.some(isFixtureLive)) return 3 * 60 * 1000;

  const nextKickoff = trackedFixtures
    .filter(isFixtureUpcoming)
    .map((fixture) => fixture.fixture.timestamp * 1000)
    .filter((kickoff) => kickoff >= now - 15 * 60 * 1000)
    .sort((a, b) => a - b)[0];
  if (!nextKickoff) return 2 * 60 * 60 * 1000;

  const untilFastWindow = nextKickoff - now - 2 * 60 * 60 * 1000;
  if (untilFastWindow <= 0) return 10 * 60 * 1000;
  return Math.min(2 * 60 * 60 * 1000, untilFastWindow);
}

export function useBarcelonaFixtures() {
  const { settings, loaded } = useAppPreferences();
  const queryClient = useQueryClient();
  const season = currentSeason();
  const queryKey = fixtureQueryKey(season);
  const query = useQuery({
    queryKey,
    queryFn: () => getSeasonFixtures(settings.apiKey, season),
    enabled: loaded && settings.apiKey.trim().length > 0,
    staleTime: 45 * 1000,
    refetchInterval: (currentQuery) =>
      fixturePollingInterval(
        currentQuery.state.data?.data ?? [],
        settings.trackedFixtureIds,
      ),
    refetchIntervalInBackground: false,
    refetchOnReconnect: true,
  });

  const refresh = useCallback(async () => {
    if (!settings.apiKey.trim()) return;
    return queryClient.fetchQuery({
      queryKey,
      queryFn: () => getSeasonFixtures(settings.apiKey, season, true),
      staleTime: 0,
    });
  }, [queryClient, queryKey, season, settings.apiKey]);

  return {
    ...query,
    season,
    refresh,
    isConfigured: settings.apiKey.trim().length > 0,
  };
}
