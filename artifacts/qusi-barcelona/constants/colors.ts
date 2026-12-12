/**
 * Semantic design tokens for the mobile app.
 *
 * These tokens mirror the naming conventions used in web artifacts (index.css)
 * so that multi-artifact projects share a cohesive visual identity.
 *
 * Replace the placeholder values below with values that match the project's
 * brand. If a sibling web artifact exists, read its index.css and convert the
 * HSL values to hex so both artifacts use the same palette.
 *
 * To add dark mode, add a `dark` key with the same token names.
 * The useColors() hook will automatically pick it up.
 */

const colors = {
  light: {
    text: '#10203b',
    tint: '#1746a2',
    background: '#f4f6fb',
    foreground: '#10203b',
    card: '#ffffff',
    cardForeground: '#10203b',
    primary: '#1746a2',
    primaryForeground: '#ffffff',
    secondary: '#e8edf7',
    secondaryForeground: '#263a5b',
    muted: '#e8edf4',
    mutedForeground: '#66748b',
    accent: '#e7eefa',
    accentForeground: '#163d8b',
    destructive: '#c52d4a',
    destructiveForeground: '#ffffff',
    border: '#dce3ef',
    input: '#d2dbea',
    blueAccent: '#2459c8',
    redAccent: '#c52d4a',
    live: '#bc2947',
    success: '#217a59',
    warning: '#966415',
  },
  dark: {
    text: '#f3f5fb',
    tint: '#6392ff',
    background: '#08142b',
    foreground: '#f3f5fb',
    card: '#101f3b',
    cardForeground: '#f3f5fb',
    primary: '#6392ff',
    primaryForeground: '#07142a',
    secondary: '#1a2b4c',
    secondaryForeground: '#e5ebf8',
    muted: '#162542',
    mutedForeground: '#a5b1c8',
    accent: '#1c3158',
    accentForeground: '#dce7ff',
    destructive: '#ee5a70',
    destructiveForeground: '#ffffff',
    border: '#263857',
    input: '#344564',
    blueAccent: '#6691ff',
    redAccent: '#f05a73',
    live: '#ff647d',
    success: '#64c29b',
    warning: '#e8b653',
  },
  radius: 18,
};

export default colors;
