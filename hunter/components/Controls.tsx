import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, ui } from '@/constants/hunterTheme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 20, color = colors.text }: { name: IconName; size?: number; color?: string }) {
  return <Ionicons name={name} size={size} color={color} />;
}

export function Button({ label, onPress, icon, disabled, style }: {
  label: string; onPress: () => void; icon?: IconName; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [ui.button, style, disabled && ui.disabled, pressed && ui.pressed]}>
      {icon && <Icon name={icon} size={17} />}
      <Text style={ui.label}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({ label, icon, onPress, disabled, raised = false }: {
  label: string; icon: IconName; onPress: () => void; disabled?: boolean; raised?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }}
      onPress={onPress} disabled={disabled}
      style={({ pressed }) => [styles.iconButton, raised && styles.raised, disabled && ui.disabled, pressed && ui.pressed]}>
      <Icon name={icon} />
    </Pressable>
  );
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return <View style={styles.section}>
    <View style={ui.between}><Text accessibilityRole="header" style={ui.section}>{title}</Text>{action}</View>
    {children}
  </View>;
}

export function Notice({ icon = 'information-circle-outline', children }: { icon?: IconName; children: string }) {
  return <View style={[ui.card, ui.row]}>
    <Icon name={icon} color={colors.textMuted} />
    <Text accessibilityLiveRegion="polite" style={[ui.muted, ui.grow]}>{children}</Text>
  </View>;
}

const styles = StyleSheet.create({
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  raised: { backgroundColor: colors.surfaceHigh, borderWidth: 1, borderColor: colors.border },
  section: { gap: 10 },
});
