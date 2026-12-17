import { useState } from 'react';
import { Image, Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { confirm, notify } from '../lib/dialog';
import { MAX_MEMORIES } from '../lib/logic';
import { deletePhoto, photoUri, pickPhotos } from '../lib/photos';
import { useStore } from '../lib/store';
import type { Place } from '../lib/types';
import { Button, colors, T } from './ui';

/** Galeri foto kenangan untuk tempat yang sudah dikunjungi. */
export function Memories({ place }: { place: Place }) {
  const { addMemories, removeMemory } = useStore();
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState('');
  const insets = useSafeAreaInsets();
  const left = MAX_MEMORIES - place.memories.length;

  const add = async () => {
    let paths: string[] = [];
    try {
      paths = await pickPhotos(left);
      if (!paths.length) return;
      setSaving(true);
      await addMemories(place.id, paths);
    } catch {
      paths.forEach(deletePhoto);
      notify('Photos not saved', 'Check your connection and storage space, then try again.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!(await confirm('Delete this photo?', 'It will be permanently removed.', 'Delete', true))) return;
    const path = open;
    setOpen('');
    removeMemory(place.id, path).catch(() => notify('Could not delete', 'Please try again.'));
  };

  return (
    <View style={{ backgroundColor: colors.card, borderRadius: 26, borderWidth: 2, borderColor: colors.border, padding: 16, gap: 10 }}>
      <T semi size={17}>📸 Memories ({place.memories.length})</T>
      {!place.memories.length && <T muted size={13}>Save the photos you took here as memories.</T>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -3 }}>
        {place.memories.map((path, i) => (
          <Pressable key={path} accessibilityRole="button" accessibilityLabel={`Memory ${i + 1}`} onPress={() => setOpen(path)} style={{ width: '33.33%', aspectRatio: 1, padding: 3 }}>
            <Image source={{ uri: photoUri(path) }} style={{ flex: 1, borderRadius: 16, backgroundColor: colors.soft }} />
          </Pressable>
        ))}
      </View>
      {left > 0 ? (
        <Button title={saving ? 'Saving photos…' : 'Add memories'} icon="image-multiple-outline" disabled={saving} onPress={add} />
      ) : (
        <T muted size={12}>Maximum of {MAX_MEMORIES} photos reached.</T>
      )}

      <Modal visible={!!open} transparent animationType="fade" onRequestClose={() => setOpen('')}>
        <View style={{ flex: 1, backgroundColor: 'rgba(30,15,25,0.95)', padding: 16, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16, gap: 12 }}>
          {!!open && <Image source={{ uri: photoUri(open) }} resizeMode="contain" style={{ flex: 1, width: '100%' }} />}
          <Button title="Close" variant="secondary" onPress={() => setOpen('')} />
          <Button title="Delete photo" icon="trash-can-outline" variant="danger" onPress={remove} />
        </View>
      </Modal>
    </View>
  );
}
