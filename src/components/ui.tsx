import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextProps } from 'react-native';
import type { Priority, Status } from '../lib/types';

export const colors = {
  primary: '#FF8FA3', // pink permen
  primaryDark: '#E5677F',
  navy: '#4A2C40', // plum
  bg: '#FFF7F3',
  card: '#FFFFFF',
  success: '#43A66B',
  text: '#4A2C40',
  muted: '#86687A',
  border: '#F6DDE2',
  danger: '#C2334D',
  soft: '#FFE9EE',
};

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];
export const Icon = MaterialCommunityIcons;

export const FONTS = { regular: 'Nunito_600SemiBold', semi: 'Nunito_800ExtraBold' };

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
        variant === 'primary' ? styles.solid : styles.outline,
        variant === 'danger' && { borderColor: colors.danger },
        disabled && { opacity: 0.55 },
        pressed && { transform: [{ scale: 0.96 }] },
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
    <View style={[styles.badge, { backgroundColor: visited ? '#DDF5E6' : colors.soft }]}>
      <T semi size={11} style={{ color: visited ? '#22663F' : '#A8324C' }}>{visited ? '✨ Visited' : '💗 Want to Visit'}</T>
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

/** Maskot: pin peta kecil yang tersenyum. */
export function Mascot({ size = 72, sad }: { size?: number; sad?: boolean }) {
  const u = size / 72;
  const eye = { width: 7 * u, height: 9 * u, borderRadius: 5 * u, backgroundColor: colors.navy };
  const cheek = { width: 9 * u, height: 6 * u, borderRadius: 4 * u, backgroundColor: '#FFC2CD' };
  return (
    <View accessible={false} style={{ width: size, height: size * 1.15, alignItems: 'center' }}>
      <View style={{ position: 'absolute', top: 40 * u, width: 38 * u, height: 38 * u, borderRadius: 6 * u, backgroundColor: colors.primary, transform: [{ rotate: '45deg' }] }} />
      <View style={{ width: 68 * u, height: 68 * u, borderRadius: 34 * u, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 50 * u, height: 44 * u, borderRadius: 22 * u, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', gap: 3 * u }}>
          <View style={{ flexDirection: 'row', gap: 12 * u }}><View style={eye} /><View style={eye} /></View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 * u }}>
            <View style={cheek} />
            <View style={{ width: 12 * u, height: 7 * u, borderColor: colors.navy, borderBottomWidth: sad ? 0 : 2.5 * u, borderTopWidth: sad ? 2.5 * u : 0, borderRadius: 8 * u }} />
            <View style={cheek} />
          </View>
        </View>
      </View>
    </View>
  );
}

export function Empty({ icon, message, children }: { icon: IconName; message: string; children?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <Mascot size={84} sad={icon !== 'map-marker-plus'} />
      <T muted style={{ textAlign: 'center' }}>{message}</T>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', gap: 8, minHeight: 48, paddingHorizontal: 20, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  solid: { backgroundColor: colors.primary, borderBottomWidth: 4, borderColor: colors.primaryDark },
  outline: { borderWidth: 2, borderColor: colors.border, backgroundColor: colors.card },
  chip: { flexDirection: 'row', gap: 6, alignItems: 'center', paddingHorizontal: 14, minHeight: 38, borderRadius: 19, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.card },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.card, borderRadius: 24, borderWidth: 2, borderColor: colors.border, paddingHorizontal: 16 },
  searchInput: { flex: 1, minHeight: 48, fontSize: 15, fontFamily: FONTS.regular, color: colors.text },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  empty: { alignItems: 'center', gap: 12, padding: 32 },
});
