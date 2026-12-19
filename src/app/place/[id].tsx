import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { InviteCard } from '../../components/InviteCard';
import { Memories } from '../../components/Memories';
import { Photo } from '../../components/Photo';
import { Button, colors, Empty, PriorityBadge, StatusBadge, T } from '../../components/ui';
import { categoryOf } from '../../lib/categories';
import { confirm, notify } from '../../lib/dialog';
import { formatDate, formatRupiah } from '../../lib/logic';
import { deletePhoto, pickPhoto } from '../../lib/photos';
import { celebrate } from '../../lib/motion';
import { useStore } from '../../lib/store';

export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { places, mark, remove, setPhoto } = useStore();
  const [saving, setSaving] = useState(false);
  const insets = useSafeAreaInsets();
  const place = places.find((p) => p.id === id);
  if (!place) return <Empty icon="map-marker-question" message="Place not found." />;
  const category = categoryOf(place.category_id);
  const visited = place.status === 'visited';

  const openMaps = () =>
    // tautan https dibuka aplikasi Maps bila ada, kalau tidak oleh browser
    Linking.openURL(place.maps_url).catch(() => notify('Could not open the link', place.maps_url));

  const changePhoto = async () => {
    let path: string | null = null;
    try {
      path = await pickPhoto();
      if (!path) return;
      setSaving(true);
      await setPhoto(place.id, path);
    } catch {
      if (path) deletePhoto(path);
      notify('Photo not saved', 'Check your connection and storage space, then try again.');
    } finally {
      setSaving(false);
    }
  };

  const toggle = async () => {
    const ok = await confirm(
      visited ? 'Move back to Want to Visit?' : 'Mark as visited?',
      visited ? 'The visit date will be cleared.' : "Today will be saved as the visit date.",
      'Yes',
    );
    if (ok) {
      mark(place.id, !visited)
        .then(() => !visited && celebrate('visited'))
        .catch(() => notify('Could not save', 'Please try again.'));
    }
  };

  const onDelete = async () => {
    if (!(await confirm('Delete place?', `"${place.name}" will be permanently removed.`, 'Delete', true))) return;
    try {
      await remove(place.id);
      router.dismissTo('/places');
    } catch {
      notify('Could not delete', 'Please try again.');
    }
  };

  const rows: [string, string][] = [
    ['Address', [place.address, place.city].filter(Boolean).join(', ')],
    ['Google Maps Link', place.maps_url],
    ['Notes', place.notes],
    ['Planned Date', formatDate(place.planned_date)],
    ['Estimated Budget', place.estimated_budget === null ? '' : formatRupiah(place.estimated_budget)],
    ['Visited Date', formatDate(place.visited_date)],
    ['Created Date', formatDate(place.created_at)],
  ];

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24, gap: 14 }}>
      <Photo path={place.photo_path} category={place.category_id} width="100%" height={240} radius={28} />
      <Button
        title={saving ? 'Saving photo…' : place.photo_path ? 'Change photo' : 'Add photo'}
        icon="camera-plus-outline"
        variant="secondary"
        disabled={saving}
        onPress={changePhoto}
      />
      <View style={{ gap: 6 }}>
        <T semi size={24}>{place.name}</T>
        <T muted>{category.emoji} {category.name}</T>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <StatusBadge status={place.status} />
          <PriorityBadge priority={place.priority} />
        </View>
      </View>

      {place.invite && <InviteCard place={place} />}

      {place.maps_url ? (
        <Button title="Open in Google Maps" icon="google-maps" onPress={openMaps} />
      ) : (
        <T muted size={13}>No map location added yet.</T>
      )}
      <Button title={visited ? 'Back to Want to Visit' : 'Mark as Visited'} icon={visited ? 'undo' : 'check-circle-outline'} variant="secondary" onPress={toggle} />

      {(visited || place.memories.length > 0) && <Memories place={place} />}

      <View style={{ backgroundColor: colors.card, borderRadius: 26, borderWidth: 2, borderColor: colors.border, padding: 16, gap: 14 }}>
        {rows.filter(([, v]) => v).map(([label, v]) => (
          <View key={label} style={{ gap: 2 }}>
            <T muted size={12}>{label}</T>
            <T selectable>{v}</T>
          </View>
        ))}
      </View>

      <Button title="Edit Place" icon="pencil-outline" variant="secondary" onPress={() => router.push({ pathname: '/place/edit/[id]', params: { id: place.id } })} />
      <Button title="Delete Place" icon="trash-can-outline" variant="danger" onPress={onDelete} />
    </ScrollView>
  );
}
