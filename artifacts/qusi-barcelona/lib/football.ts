import AsyncStorage from '@react-native-async-storage/async-storage';

const API_ROOT = 'https://v3.football.api-sports.io';
const CACHE_PREFIX = '@qusi-barcelona/api-cache:';
const CACHE_MAX_AGE = 24 * 60 * 60 * 1000;
const FIXTURE_CACHE_TTL = 3 * 60 * 1000;
const DETAIL_CACHE_TTL = 3 * 60 * 1000;
const STATS_CACHE_TTL = 6 * 60 * 1000;
const LINEUP_CACHE_TTL = 15 * 60 * 1000;
const fallbackMaxAge = 2 * 60 * 60 * 1000;
const inFlight = new Map<string, Promise<ApiResult<unknown[]>>>();
let cleanupPromise: Promise<void> | null = null;
let lastCacheCleanupAt = 0;

export type ApiResult<T> = {
  data: T;
  fetchedAt: number;
  stale: boolean;
};

export type MatchFixture = {
  fixture: {
    id: number;
    referee?: string | null;
    timezone?: string;
    date: string;
    timestamp: number;
    status: {
      short: string;
      long: string;
      elapsed?: number | null;
      extra?: number | null;
    };
    venue?: { name?: string | null; city?: string | null } | null;
  };
  league: { id?: number; name: string; logo?: string | null; season: number };
  teams: {
    home: { id: number; name: string; logo?: string | null; winner?: boolean | null };
    away: { id: number; name: string; logo?: string | null; winner?: boolean | null };
  };
  goals: { home: number | null; away: number | null };
  score?: {
    halftime?: { home: number | null; away: number | null };
    fulltime?: { home: number | null; away: number | null };
  };
};

export type MatchEvent = {
  time: { elapsed: number | null; extra?: number | null };
  team: { id: number; name: string; logo?: string | null };
  player: { id?: number | null; name?: string | null };
  assist?: { id?: number | null; name?: string | null };
  type: string;
  detail: string;
  comments?: string | null;
};

export type MatchStatistic = {
  type: string;
  value: string | number | null;
};

export type MatchStatisticsTeam = {
  team: { id: number; name: string; logo?: string | null };
  statistics: MatchStatistic[];
};

export type MatchLineup = {
  team: { id: number; name: string; logo?: string | null };
  formation?: string | null;
  startXI: Array<{
    player: { id: number; name: string; number: number; pos: string; grid?: string | null };
  }>;
  substitutes: Array<{
    player: { id: number; name: string; number: number; pos: string; grid?: string | null };
  }>;
};

type ProviderResponse<T> = {
  response?: T[];
  errors?: Record<string, string> | string[] | string | null;
};

type StoredResponse<T> = { data: T; fetchedAt: number };

function keyFingerprint(apiKey: string) {
  let hash = 2166136261;
  for (let index = 0; index < apiKey.length; index += 1) {
    hash = Math.imul(hash ^ apiKey.charCodeAt(index), 16777619);
  }
  return (hash >>> 0).toString(36);
}

function cacheKey(path: string) {
  return `${CACHE_PREFIX}${encodeURIComponent(path)}`;
}

async function cleanOldCache() {
  if (Date.now() - lastCacheCleanupAt < 6 * 60 * 60 * 1000) return;
  if (cleanupPromise) return cleanupPromise;
  cleanupPromise = (async () => {
    const keys = await AsyncStorage.getAllKeys();
    const cacheKeys = keys.filter((key) => key.startsWith(CACHE_PREFIX));
    if (!cacheKeys.length) return;
    const entries = await AsyncStorage.multiGet(cacheKeys);
    const expired = entries
      .filter(([, raw]) => {
        if (!raw) return true;
        try {
          const parsed = JSON.parse(raw) as StoredResponse<unknown>;
          return !Number.isFinite(parsed.fetchedAt) || Date.now() - parsed.fetchedAt > CACHE_MAX_AGE;
        } catch {
          return true;
        }
      })
      .map(([key]) => key);
    if (expired.length) await AsyncStorage.multiRemove(expired);
    lastCacheCleanupAt = Date.now();
  })().finally(() => {
    cleanupPromise = null;
  });
  return cleanupPromise;
}

function providerErrorMessage(errors: ProviderResponse<unknown>['errors']) {
  if (!errors) return '';
  if (Array.isArray(errors)) return errors.filter(Boolean).join(', ');
  if (typeof errors === 'string') return errors;
  return Object.values(errors).filter(Boolean).join(', ');
}

async function request<T>(
  apiKey: string,
  path: string,
  ttlMs: number,
  force: boolean,
): Promise<ApiResult<T[]>> {
  const normalizedKey = apiKey.trim();
  if (!normalizedKey) throw new Error('API-Football key not configured.');

  await cleanOldCache();
  const storageKey = cacheKey(path);
  let cached: StoredResponse<T[]> | null = null;
  try {
    const raw = await AsyncStorage.getItem(storageKey);
    if (raw) cached = JSON.parse(raw) as StoredResponse<T[]>;
  } catch {
    cached = null;
  }

  if (
    !force &&
    cached &&
    Date.now() - cached.fetchedAt < ttlMs
  ) {
    return { data: cached.data, fetchedAt: cached.fetchedAt, stale: false };
  }

  const pendingKey = `${keyFingerprint(normalizedKey)}:${path}`;
  const existing = inFlight.get(pendingKey);
  if (existing) return existing as Promise<ApiResult<T[]>>;

  const task = (async (): Promise<ApiResult<T[]>> => {
    try {
      const response = await fetch(`${API_ROOT}${path}`, {
        headers: { 'x-apisports-key': normalizedKey },
      });
      if (!response.ok) {
        throw new Error(`Provider returned HTTP ${response.status}.`);
      }
      const payload = (await response.json()) as ProviderResponse<T>;
      const providerError = providerErrorMessage(payload.errors);
      if (providerError) throw new Error(providerError);
      if (!Array.isArray(payload.response)) {
        throw new Error('The data provider returned an unexpected response.');
      }
      const fetchedAt = Date.now();
      const result = { data: payload.response, fetchedAt, stale: false };
      await AsyncStorage.setItem(
        storageKey,
        JSON.stringify({ data: result.data, fetchedAt }),
      );
      return result;
    } catch (error) {
      if (cached && Date.now() - cached.fetchedAt <= fallbackMaxAge) {
        return { data: cached.data, fetchedAt: cached.fetchedAt, stale: true };
      }
      if (error instanceof Error) {
        throw new Error(error.message);
      }
      throw new Error('The football data request failed.');
    }
  })();

  inFlight.set(pendingKey, task as Promise<ApiResult<unknown[]>>);
  try {
    return await task;
  } finally {
    inFlight.delete(pendingKey);
  }
}

export function currentSeason(date = new Date()) {
  return date.getMonth() >= 6 ? date.getFullYear() : date.getFullYear() - 1;
}

export function fixtureQueryPath(season: number) {
  return `/fixtures?team=529&season=${season}`;
}

export function getSeasonFixtures(
  apiKey: string,
  season: number,
  force = false,
) {
  return request<MatchFixture>(
    apiKey,
    fixtureQueryPath(season),
    FIXTURE_CACHE_TTL,
    force,
  );
}

export function getFixtureEvents(
  apiKey: string,
  fixtureId: number,
  force = false,
) {
  return request<MatchEvent>(
    apiKey,
    `/fixtures/events?fixture=${fixtureId}`,
    DETAIL_CACHE_TTL,
    force,
  );
}

export function getFixtureStatistics(apiKey: string, fixtureId: number) {
  return request<MatchStatisticsTeam>(
    apiKey,
    `/fixtures/statistics?fixture=${fixtureId}`,
    STATS_CACHE_TTL,
    false,
  );
}

export function getFixtureLineups(apiKey: string, fixtureId: number) {
  return request<MatchLineup>(
    apiKey,
    `/fixtures/lineups?fixture=${fixtureId}`,
    LINEUP_CACHE_TTL,
    false,
  );
}

export function isFixtureLive(fixture: MatchFixture) {
  return ['1H', 'HT', '2H', 'ET', 'BT', 'P', 'LIVE', 'INT'].includes(
    fixture.fixture.status.short.toUpperCase(),
  );
}

export function isFixtureFinished(fixture: MatchFixture) {
  return ['FT', 'AET', 'PEN', 'AWD', 'WO'].includes(
    fixture.fixture.status.short.toUpperCase(),
  );
}

export function isFixtureUpcoming(fixture: MatchFixture) {
  return (
    !isFixtureLive(fixture) &&
    !isFixtureFinished(fixture) &&
    !['PST', 'CANC', 'ABD'].includes(fixture.fixture.status.short.toUpperCase())
  );
}

export function isFixtureHalfTime(fixture: MatchFixture) {
  return fixture.fixture.status.short.toUpperCase() === 'HT';
}

export function sortFixtures(fixtures: MatchFixture[]) {
  return [...fixtures].sort(
    (a, b) => a.fixture.timestamp - b.fixture.timestamp,
  );
}

export function eventFingerprint(event: MatchEvent) {
  return [
    event.time.elapsed ?? '',
    event.time.extra ?? '',
    event.team.id,
    event.player.id ?? event.player.name ?? '',
    event.type,
    event.detail,
    event.comments ?? '',
  ].join('|');
}
