import { StyleSheet } from 'react-native';

export const colors = {
  bg: '#0B0B0C', surface: '#151517', surfaceHigh: '#1E1E21', border: '#2A2A2E',
  text: '#F2F2F3', textMuted: '#9A9AA0', red: '#E0312B', redDim: '#7A1D1A',
  success: '#3DDC84', white: '#FFFFFF',
};

export const radius = { card: 16, pill: 999 };
export const spacing = { xs: 4, sm: 8, md: 16, lg: 24 };

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  page: { padding: spacing.lg, paddingTop: 18, gap: 22, flexGrow: 1 },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1,
    borderRadius: radius.card, padding: 16, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  grow: { flex: 1, minWidth: 0 },
  display: { color: colors.text, fontSize: 36, fontWeight: '800', letterSpacing: -1.7 },
  section: { color: colors.text, fontSize: 19, fontWeight: '700', letterSpacing: -0.3 },
  label: { color: colors.text, fontSize: 15, fontWeight: '600' },
  body: { color: colors.text, fontSize: 15, lineHeight: 22 },
  muted: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  caption: { color: colors.textMuted, fontSize: 11, fontWeight: '700', letterSpacing: 1.25 },
  button: { minHeight: 46, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 8,
    paddingHorizontal: 15, backgroundColor: colors.surfaceHigh, borderRadius: 12,
    borderColor: colors.border, borderWidth: 1 },
  input: { minHeight: 46, paddingHorizontal: 13, borderWidth: 1, borderColor: colors.border,
    borderRadius: 12, backgroundColor: colors.bg, color: colors.text, fontSize: 15 },
  pressed: { opacity: 0.65 },
  disabled: { opacity: 0.4 },
});
