import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { categoryOf } from '../lib/categories';
import { confirm, notify } from '../lib/dialog';
import { useStore } from '../lib/store';
import type { Place } from '../lib/types';
import { Photo } from './Photo';
import { colors, Icon, PriorityBadge, StatusBadge, T, type IconName } from './ui';

export function PlaceCard({ place, actions }: { place: Place; actions?: boolean }) {
  const { mark, remove } = useStore();
  const category = categoryOf(place.category_id);

  const onVisit = async () => {
    if (!(await confirm('Mark as visited?', place.name, 'Mark Visited'))) return;
    mark(place.id, true).catch(() => notify('Could not save', 'Please try again.'));
  };
  const onDelete = async () => {
    if (!(await confirm('Delete place?', `"${place.name}" will be permanently removed.`, 'Delete', true))) return;
    remove(place.id).catch(() => notify('Could not delete', 'Please try again.'));
  };

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${place.name}`}
        onPress={() => router.push({ pathname: '/place/[id]', params: { id: place.id } })}
        style={styles.row}
      >
        <Photo path={place.photo_path} icon={category.icon} width={72} height={72} />
        <View style={{ flex: 1, gap: 3 }}>
          <T semi size={16} numberOfLines={1}>{place.name}</T>
          <T muted size={13} numberOfLines={1}>
            {[category.name, place.city || place.address].filter(Boolean).join(' · ')}
          </T>
          <View style={styles.badges}>
            <StatusBadge status={place.status} />
            <PriorityBadge priority={place.priority} />
          </View>
        </View>
      </Pressable>
      {actions && (
        <View style={styles.actions}>
          {place.status === 'want' && <Action icon="check-circle-outline" label="Visited" onPress={onVisit} />}
          <Action icon="pencil-outline" label="Edit" onPress={() => router.push({ pathname: '/place/edit/[id]', params: { id: place.id } })} />
          <Action icon="trash-can-outline" label="Delete" color={colors.danger} onPress={onDelete} />
        </View>
      )}
    </View>
  );
}

function Action({ icon, label, onPress, color = colors.navy }: { icon: IconName; label: string; onPress: () => void; color?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.action}>
      <Icon name={icon} size={17} color={color} />
      <T size={13} style={{ color }}>{label}</T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 8 },
  row: { flexDirection: 'row', gap: 12 },
  badges: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 2 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 4, borderTopWidth: 1, borderColor: colors.border, paddingTop: 4 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, minHeight: 36 },
});
