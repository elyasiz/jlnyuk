import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Fab } from '../../components/Fab';
import { PlaceCard } from '../../components/PlaceCard';
import { Chip, colors, Empty, SearchBar, T } from '../../components/ui';
import { CATEGORIES } from '../../lib/categories';
import { queryPlaces, stats } from '../../lib/logic';
import { useStore } from '../../lib/store';

// `t` membuat parameter yang sama tetap diterapkan ulang saat ditekan lagi
const openList = (params: { category?: string; status?: string; q?: string }) =>
  router.navigate({ pathname: '/places', params: { ...params, t: String(Date.now()) } });

export default function Home() {
  const { places, group, offline } = useStore();
  const [text, setText] = useState('');
  const insets = useSafeAreaInsets();
  const s = stats(places);
  const searching = !!text.trim();
  const list = queryPlaces(places, { text, status: null, category: null, priority: null, sort: 'recent' }).slice(0, searching ? 20 : 5);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: insets.top + 16, paddingBottom: 100, gap: 16 }} keyboardShouldPersistTaps="handled">
        <View>
          <T muted size={14}>listmain!</T>
          <T semi size={24}>Ready for your next adventure?</T>
          {!!group && (
            <T muted size={13}>{offline ? 'Offline · showing the last saved shared list' : `Shared list · ${group}`}</T>
          )}
        </View>

        <View style={{ flexDirection: 'row', backgroundColor: colors.navy, borderRadius: 18, paddingVertical: 16 }}>
          {([['Total Places', s.total, undefined], ['Want to Visit', s.want, 'want'], ['Visited', s.visited, 'visited']] as const).map(([label, n, status]) => (
            <Pressable key={label} accessibilityRole="button" accessibilityLabel={`${label}: ${n}`} onPress={() => openList({ status })} style={{ flex: 1, alignItems: 'center' }}>
              <T semi size={28} style={{ color: '#fff' }}>{n}</T>
              <T size={12} style={{ color: '#CFD8DC' }}>{label}</T>
            </Pressable>
          ))}
        </View>

        <SearchBar value={text} onChangeText={setText} />

        {!searching && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {CATEGORIES.map((c) => (
              <Chip key={c.id} label={c.name} icon={c.icon} onPress={() => openList({ category: c.id })} />
            ))}
          </View>
        )}

        <T semi size={18}>{searching ? 'Search Results' : 'Recent Places'}</T>
        {list.map((p) => <PlaceCard key={p.id} place={p} />)}
        {!list.length && (
          <Empty icon={searching ? 'magnify-close' : 'map-marker-plus'} message={searching ? 'No places found.' : 'Your journey starts here. Add your first place!'} />
        )}
      </ScrollView>
      <Fab />
    </View>
  );
}
