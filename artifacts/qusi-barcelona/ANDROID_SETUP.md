# قصي برشلونة (QUSI BARCELONA)

## Connect live football data

1. Create an API-Football account and copy an API key from its dashboard.
2. Open **Settings → Football data** in the app, paste the key, and save it.
3. Allow Android notifications in Settings if you want match-start and goal alerts. Use **Send test notification** to check the device sound and permission.

The app calls API-Football directly from the phone using its `x-apisports-key` request header. It stores the key, preferences, tracked match IDs, notification history, and recent API responses in local device storage only. There is no account or server-side persistence. A key embedded in or entered into a mobile app can be extracted from the installed app; use a key you are comfortable exposing.

Barcelona fixtures are requested for the current season across all competitions. The app checks every three minutes during a tracked live match, every 10 minutes in the two hours before a tracked kickoff, and at most every two hours otherwise. Match events are checked about every three minutes, statistics every six minutes, and lineups less often. API-Football plan quotas still apply; the app pauses polling when it is not in the foreground. Recent responses are cached locally for up to 24 hours, with older cached live details shown only as a temporary fallback.

## Android APK

This is an Expo native app with Android package, icon, and local notification configuration in place. Replit's mobile preview can be used to test it on Android with Expo Go. Replit's documented Expo publishing flow covers iOS; its documentation does not describe a built-in Android APK export. To create an installable APK, use an Android-capable Expo build provider and select the APK output format. No APK has been compiled in this project.

## Notifications and background limits

The app requests notification permission and uses the Android default notification sound. Polling and event checks run while the app is open. Android can pause background work, and force-stopping the app or battery restrictions can prevent or delay alerts. Start and goal notifications are best-effort and cannot be guaranteed instantly.
