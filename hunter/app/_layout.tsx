import { Stack } from 'expo-router';
import { DarkTheme, ThemeProvider } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { colors, ui } from '@/constants/hunterTheme';
import { AuthProvider, useAuth } from '@/hooks/useAuth';

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: colors.bg, card: colors.surface,
  primary: colors.red, text: colors.text, border: colors.border } };

function RootStack() {
  const { session, ready } = useAuth();
  if (!ready) return <View style={[ui.screen, { justifyContent: 'center' }]}><ActivityIndicator color={colors.text} /></View>;

  return <Stack screenOptions={{ headerShown: false }}>
    <Stack.Protected guard={!!session}>
      <Stack.Screen name="(tabs)" />
    </Stack.Protected>
    <Stack.Protected guard={!session}>
      <Stack.Screen name="login" />
    </Stack.Protected>
  </Stack>;
}

export default function RootLayout() {
  return <SafeAreaProvider>
    <ThemeProvider value={theme}>
      <StatusBar style="light" />
      <AuthProvider><RootStack /></AuthProvider>
    </ThemeProvider>
  </SafeAreaProvider>;
}
