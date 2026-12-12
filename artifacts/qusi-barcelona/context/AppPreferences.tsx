import AsyncStorage from '@react-native-async-storage/async-storage';
import { reloadAppAsync } from 'expo';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { I18nManager, Platform, useColorScheme } from 'react-native';
import colors from '@/constants/colors';
import { Language, TranslationKey, translate } from '@/lib/i18n';

const STORAGE_KEY = '@qusi-barcelona/preferences-v1';

export type AppTheme = 'system' | 'dark' | 'light';

export type AppPreferences = {
  apiKey: string;
  language: Language;
  theme: AppTheme;
  notificationsEnabled: boolean;
  startAlertsEnabled: boolean;
  goalAlertsEnabled: boolean;
  trackedFixtureIds: number[];
};

type PreferencesContextValue = {
  settings: AppPreferences;
  loaded: boolean;
  isRTL: boolean;
  colors: typeof colors.light & { radius: number };
  t: (key: TranslationKey) => string;
  updateSettings: (partial: Partial<AppPreferences>) => Promise<void>;
  setLanguage: (language: Language) => Promise<void>;
  toggleTrackedFixture: (fixtureId: number) => Promise<void>;
};

const defaults: AppPreferences = {
  apiKey: '',
  language: 'en',
  theme: 'dark',
  notificationsEnabled: true,
  startAlertsEnabled: true,
  goalAlertsEnabled: true,
  trackedFixtureIds: [],
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function normalizePreferences(value: unknown): AppPreferences {
  if (!value || typeof value !== 'object') return defaults;
  const raw = value as Partial<AppPreferences>;
  return {
    ...defaults,
    ...raw,
    apiKey: typeof raw.apiKey === 'string' ? raw.apiKey : '',
    language: raw.language === 'ar' ? 'ar' : 'en',
    theme:
      raw.theme === 'light' || raw.theme === 'dark' || raw.theme === 'system'
        ? raw.theme
        : 'dark',
    notificationsEnabled:
      typeof raw.notificationsEnabled === 'boolean'
        ? raw.notificationsEnabled
        : true,
    startAlertsEnabled:
      typeof raw.startAlertsEnabled === 'boolean'
        ? raw.startAlertsEnabled
        : true,
    goalAlertsEnabled:
      typeof raw.goalAlertsEnabled === 'boolean'
        ? raw.goalAlertsEnabled
        : true,
    trackedFixtureIds: Array.isArray(raw.trackedFixtureIds)
      ? raw.trackedFixtureIds.filter(
          (id): id is number => Number.isSafeInteger(id) && id > 0,
        )
      : [],
  };
}

export function AppPreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, setSettings] = useState<AppPreferences>(defaults);
  const [loaded, setLoaded] = useState(false);
  const settingsRef = useRef(settings);
  const writeQueue = useRef<Promise<void>>(Promise.resolve());
  const systemScheme = useColorScheme();

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!active) return;
        const next = raw ? normalizePreferences(JSON.parse(raw)) : defaults;
        settingsRef.current = next;
        setSettings(next);
      })
      .catch(() => {
        if (active) {
          settingsRef.current = defaults;
          setSettings(defaults);
        }
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateSettings = useCallback((partial: Partial<AppPreferences>) => {
    const next = normalizePreferences({ ...settingsRef.current, ...partial });
    settingsRef.current = next;
    setSettings(next);
    const save = writeQueue.current.then(() =>
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settingsRef.current)),
    );
    writeQueue.current = save.catch(() => undefined);
    return save;
  }, []);

  const setLanguage = useCallback(
    async (language: Language) => {
      const directionChanged =
        settingsRef.current.language !== language &&
        I18nManager.isRTL !== (language === 'ar');
      await updateSettings({ language });
      if (Platform.OS === 'web' || !directionChanged) return;
      I18nManager.allowRTL(true);
      I18nManager.forceRTL(language === 'ar');
      await reloadAppAsync();
    },
    [updateSettings],
  );

  const toggleTrackedFixture = useCallback(
    async (fixtureId: number) => {
      const tracked = settingsRef.current.trackedFixtureIds;
      const next = tracked.includes(fixtureId)
        ? tracked.filter((id) => id !== fixtureId)
        : [...tracked, fixtureId];
      await updateSettings({ trackedFixtureIds: next });
    },
    [updateSettings],
  );

  const isRTL = settings.language === 'ar';
  const selectedScheme =
    settings.theme === 'system' ? systemScheme : settings.theme;
  const palette = selectedScheme === 'light' ? colors.light : colors.dark;
  const value = useMemo<PreferencesContextValue>(
    () => ({
      settings,
      loaded,
      isRTL,
      colors: { ...palette, radius: colors.radius },
      t: (key) => translate(key, settings.language),
      updateSettings,
      setLanguage,
      toggleTrackedFixture,
    }),
    [
      settings,
      loaded,
      isRTL,
      palette,
      updateSettings,
      setLanguage,
      toggleTrackedFixture,
    ],
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function useAppPreferences() {
  const value = useContext(PreferencesContext);
  if (!value) {
    throw new Error('useAppPreferences must be used inside AppPreferencesProvider.');
  }
  return value;
}
