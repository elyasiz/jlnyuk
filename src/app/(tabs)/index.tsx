import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Fab } from '../../components/Fab';
import { PlaceCard } from '../../components/PlaceCard';
import { colors, Empty, Mascot, SearchBar, T } from '../../components/ui';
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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Cloud top={-6} right={58} size={56} />
          <Cloud top={62} right={-4} size={40} />
          <View style={{ flex: 1 }}>
            <T semi size={14} style={{ color: '#17719F' }}>☁️ listmain! 🎈</T>
            <T semi size={24}>Ready for your next adventure?</T>
            {!!group && (
              <T muted size={12}>{offline ? 'Offline · showing the last saved shared list' : `Shared list · ${group}`}</T>
            )}
          </View>
          <Mascot size={72} />
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          {([['Total Places', s.total, undefined, '🗺️', '#CDEBFF'], ['Want to Visit', s.want, 'want', '🎈', '#E4E8FF'], ['Visited', s.visited, 'visited', '🌈', '#D9F4EE']] as const).map(([label, n, status, emoji, tint]) => (
            <Pressable key={label} accessibilityRole="button" accessibilityLabel={`${label}: ${n}`} onPress={() => openList({ status })} style={({ pressed }) => [{ flex: 1, alignItems: 'center', backgroundColor: tint, borderRadius: 24, paddingVertical: 12 }, pressed && { transform: [{ scale: 0.95 }] }]}>
              <T size={20}>{emoji}</T>
              <T semi size={26}>{n}</T>
              <T size={11}>{label}</T>
            </Pressable>
          ))}
        </View>

        <SearchBar value={text} onChangeText={setText} />

        {!searching && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 }}>
            {CATEGORIES.map((c) => (
              <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={c.name} onPress={() => openList({ category: c.id })} style={({ pressed }) => [{ width: '25%', alignItems: 'center', gap: 4 }, pressed && { transform: [{ scale: 0.92 }] }]}>
                <View style={{ width: 60, height: 60, borderRadius: 24, backgroundColor: c.tint, alignItems: 'center', justifyContent: 'center' }}>
                  <T size={28}>{c.emoji}</T>
                </View>
                <T size={11} style={{ textAlign: 'center' }}>{c.name}</T>
              </Pressable>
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

/** Awan dekoratif; tidak menghalangi sentuhan. */
function Cloud({ top, right, size }: { top: number; right: number; size: number }) {
  const puff = (w: number, left: number, bottom: number) => (
    <View style={{ position: 'absolute', left, bottom, width: w, height: w, borderRadius: w / 2, backgroundColor: '#FFFFFF' }} />
  );
  return (
    <View accessible={false} style={{ position: 'absolute', top, right, width: size, height: size * 0.6, pointerEvents: 'none' }}>
      <View style={{ position: 'absolute', bottom: 0, width: size, height: size * 0.3, borderRadius: size * 0.15, backgroundColor: '#FFFFFF' }} />
      {puff(size * 0.42, size * 0.12, size * 0.08)}
      {puff(size * 0.52, size * 0.38, size * 0.08)}
    </View>
  );
}
