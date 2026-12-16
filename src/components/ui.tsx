import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextProps } from 'react-native';
import type { Priority, Status } from '../lib/types';

export const colors = {
  primary: '#F47B45',
  navy: '#263238',
  bg: '#F8F8F6',
  card: '#FFFFFF',
  success: '#43A66B',
  text: '#252525',
  muted: '#6F6F6F',
  border: '#E8E8E4',
  danger: '#C0392B',
};

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];
export const Icon = MaterialCommunityIcons;

const FONTS = { regular: 'Inter_400Regular', semi: 'Inter_600SemiBold' };

export function T({ semi, muted, size = 15, style, ...rest }: TextProps & { semi?: boolean; muted?: boolean; size?: number }) {
  return (
    <Text
      {...rest}
      style={[{ fontFamily: semi ? FONTS.semi : FONTS.regular, fontSize: size, color: muted ? colors.muted : colors.text }, style]}
    />
  );
}

export function Button({ title, onPress, variant = 'primary', icon, disabled }: {
  title: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'danger'; icon?: IconName; disabled?: boolean;
}) {
  const fg = variant === 'primary' ? colors.navy : variant === 'danger' ? colors.danger : colors.navy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' ? { backgroundColor: colors.primary } : styles.outline,
        variant === 'danger' && { borderColor: colors.danger },
        (pressed || disabled) && { opacity: 0.6 },
      ]}
    >
      {icon && <Icon name={icon} size={18} color={fg} />}
      <T semi style={{ color: fg }}>{title}</T>
    </Pressable>
  );
}

export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress: () => void; icon?: IconName }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      style={[styles.chip, active && { backgroundColor: colors.navy, borderColor: colors.navy }]}
    >
      {icon && <Icon name={icon} size={16} color={active ? '#fff' : colors.navy} />}
      <T size={13} style={active ? { color: '#fff' } : undefined}>{label}</T>
    </Pressable>
  );
}

export function SearchBar({ value, onChangeText, onSubmit }: { value: string; onChangeText: (v: string) => void; onSubmit?: () => void }) {
  return (
    <View style={styles.search}>
      <Icon name="magnify" size={20} color={colors.muted} />
      <TextInput
        accessibilityLabel="Search places"
        placeholder="Search by name or location"
        placeholderTextColor={colors.muted}
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        returnKeyType="search"
        style={styles.searchInput}
      />
      {!!value && (
        <Pressable accessibilityLabel="Clear search" hitSlop={12} onPress={() => onChangeText('')}>
          <Icon name="close-circle" size={18} color={colors.muted} />
        </Pressable>
      )}
    </View>
  );
}

export function StatusBadge({ status }: { status: Status }) {
  const visited = status === 'visited';
  return (
    <View style={[styles.badge, { backgroundColor: visited ? '#E3F3EA' : '#FDEBE2' }]}>
      <T semi size={11} style={{ color: visited ? '#22663F' : '#9C4319' }}>{visited ? 'Visited' : 'Want to Visit'}</T>
    </View>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const color = { High: colors.danger, Medium: '#B7791F', Low: colors.muted }[priority];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
      <Icon name="flag" size={13} color={color} />
      <T size={12} style={{ color }}>{priority}</T>
    </View>
  );
}

export function Empty({ icon, message, children }: { icon: IconName; message: string; children?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <Icon name={icon} size={48} color={colors.primary} />
      <T muted style={{ textAlign: 'center' }}>{message}</T>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', gap: 8, minHeight: 48, paddingHorizontal: 20, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  outline: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  chip: { flexDirection: 'row', gap: 6, alignItems: 'center', paddingHorizontal: 14, minHeight: 38, borderRadius: 19, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14 },
  searchInput: { flex: 1, minHeight: 48, fontSize: 15, fontFamily: FONTS.regular, color: colors.text },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  empty: { alignItems: 'center', gap: 12, padding: 32 },
});
