import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useAppPreferences } from '@/context/AppPreferences';
import { useBarcelonaFixtures } from '@/lib/fixtures-query';
import {
  eventFingerprint,
  getFixtureEvents,
  isFixtureFinished,
  isFixtureLive,
  MatchEvent,
} from '@/lib/football';
import {
  fixtureEventsStorageKey,
  fixtureStatusStorageKey,
  readStoredNotificationState,
  saveNotificationState,
  sendLocalNotification,
} from '@/lib/notifications';

type EventSnapshot = {
  initialized: boolean;
  fingerprints: string[];
};

function isGoal(event: MatchEvent) {
  return event.type.toLowerCase() === 'goal';
}

export function MatchAlertMonitor() {
  const { settings, loaded, t } = useAppPreferences();
  const queryClient = useQueryClient();
  const fixturesQuery = useBarcelonaFixtures();
  const fixtures = fixturesQuery.data?.data;
  const trackedIds = settings.trackedFixtureIds;

  useEffect(() => {
    if (!loaded || !settings.apiKey || !fixtures?.length || !trackedIds.length) {
      return;
    }
    let cancelled = false;

    const processSnapshot = async () => {
      for (const fixture of fixtures) {
        if (cancelled || !trackedIds.includes(fixture.fixture.id)) continue;
        const currentStatus = fixture.fixture.status.short.toUpperCase();
        const statusKey = fixtureStatusStorageKey(fixture.fixture.id);
        const previousStatus = await readStoredNotificationState(statusKey);
        if (previousStatus === null) {
          await saveNotificationState(statusKey, currentStatus);
        } else {
          if (
            settings.notificationsEnabled &&
            settings.startAlertsEnabled &&
            !['1H', 'HT', '2H', 'ET', 'BT', 'P', 'LIVE', 'INT'].includes(
              previousStatus,
            ) &&
            isFixtureLive(fixture)
          ) {
            await sendLocalNotification(
              t('matchStarted'),
              `${fixture.teams.home.name} — ${fixture.teams.away.name}`,
            ).catch(() => undefined);
          }
          if (previousStatus !== currentStatus) {
            await saveNotificationState(statusKey, currentStatus);
          }
        }

        const shouldCheckGoals =
          isFixtureLive(fixture) ||
          (isFixtureFinished(fixture) &&
            Date.now() - fixture.fixture.timestamp * 1000 < 4 * 60 * 60 * 1000);
        if (!shouldCheckGoals) continue;

        try {
          const eventResult = await getFixtureEvents(
            settings.apiKey,
            fixture.fixture.id,
            isFixtureFinished(fixture),
          );
          if (cancelled) continue;
          const goals = eventResult.data.filter(isGoal);
          const currentFingerprints = goals.map(eventFingerprint);
          const eventKey = fixtureEventsStorageKey(fixture.fixture.id);
          const stored = await readStoredNotificationState(eventKey);
          let previous: EventSnapshot | null = null;
          try {
            previous = stored ? (JSON.parse(stored) as EventSnapshot) : null;
          } catch {
            previous = null;
          }
          if (!previous?.initialized) {
            await saveNotificationState(
              eventKey,
              JSON.stringify({
                initialized: true,
                fingerprints: currentFingerprints.slice(-80),
              } satisfies EventSnapshot),
            );
            continue;
          }
          const known = new Set(previous.fingerprints);
          const newGoals = goals.filter(
            (event) => !known.has(eventFingerprint(event)),
          );
          await saveNotificationState(
            eventKey,
            JSON.stringify({
              initialized: true,
              fingerprints: [...previous.fingerprints, ...currentFingerprints]
                .filter((fingerprint, index, all) => all.indexOf(fingerprint) === index)
                .slice(-80),
            } satisfies EventSnapshot),
          );
          if (settings.notificationsEnabled && settings.goalAlertsEnabled) {
            for (const goal of newGoals) {
              const scorer = goal.player.name || t('goal');
              const detail =
                goal.detail && goal.detail.toLowerCase() !== 'normal goal'
                  ? ` · ${goal.detail}`
                  : '';
              await sendLocalNotification(
                `${t('goalMessage')} · ${goal.team.name}`,
                `${scorer}${detail}`,
              ).catch(() => undefined);
            }
          }
        } catch {
          // The match screen shows provider errors; the monitor retries at its next poll.
        }
      }
    };

    void processSnapshot();
    return () => {
      cancelled = true;
    };
  }, [
    fixtures,
    loaded,
    settings.apiKey,
    settings.goalAlertsEnabled,
    settings.notificationsEnabled,
    settings.startAlertsEnabled,
    trackedIds,
    t,
  ]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void queryClient.invalidateQueries({ queryKey: ['barcelona-fixtures'] });
      }
    });
    return () => subscription.remove();
  }, [queryClient]);

  return null;
}
