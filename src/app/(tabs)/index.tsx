import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Fab } from '../../components/Fab';
import { PlaceCard } from '../../components/PlaceCard';
import { Mascot } from '../../components/Cat';
import { colors, Empty, SearchBar, T } from '../../components/ui';
import { pendingInvites, queryPlaces, stats } from '../../lib/logic';
import { native, useReduceMotion } from '../../lib/motion';
import { useStore } from '../../lib/store';

// `t` membuat parameter yang sama tetap diterapkan ulang saat ditekan lagi
const openList = (params: { category?: string; status?: string; q?: string }) =>
  router.navigate({ pathname: '/places', params: { ...params, t: String(Date.now()) } });

export default function Home() {
  const { places, group, offline, nickname } = useStore();
  const invites = pendingInvites(places, nickname);
  const [text, setText] = useState('');
  const insets = useSafeAreaInsets();
  const s = stats(places);
  const searching = !!text.trim();
  const list = queryPlaces(places, { text, status: null, category: null, priority: null, sort: 'recent' }).slice(0, searching ? 20 : 5);

  return (
    <View style={{ flex: 1 }}>
      <PawPrints />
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
          <Mascot size={78} idleSleep perk={searching} />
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

        {!searching && invites.length > 0 && (
          <View style={{ backgroundColor: colors.soft, borderRadius: 26, padding: 14, gap: 8 }}>
            <T semi>💌 Ada ajakan buat kamu!</T>
            {invites.slice(0, 3).map((p) => (
              <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`Ajakan ${p.name}`} onPress={() => router.push({ pathname: '/place/[id]', params: { id: p.id } })} style={{ backgroundColor: '#fff', borderRadius: 18, padding: 12 }}>
                <T semi numberOfLines={1}>{p.name}</T>
                <T muted size={13} numberOfLines={1}>{p.invite!.from}: {p.invite!.message || 'Ke sini yuk? 🥺'}</T>
              </Pressable>
            ))}
          </View>
        )}

        <SearchBar value={text} onChangeText={setText} />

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

/** Jejak kaki samar yang muncul dan menghilang di latar. */
function PawPrints() {
  const reduce = useReduceMotion();
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduce) return;
    const run = Animated.loop(Animated.sequence([
      Animated.timing(a, { toValue: 1, duration: 2600, useNativeDriver: native }),
      Animated.timing(a, { toValue: 0, duration: 2600, useNativeDriver: native }),
    ]));
    run.start();
    return () => run.stop();
  }, [reduce, a]);
  const paw = (top: number, left: number, rot: number, delay: number) => (
    <Animated.Text style={{ position: 'absolute', top, left, fontSize: 26, transform: [{ rotate: `${rot}deg` }], opacity: a.interpolate({ inputRange: [0, 1], outputRange: delay ? [0.05, 0.22] : [0.22, 0.05] }) }}>🐾</Animated.Text>
  );
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      {paw(330, 24, -20, 0)}{paw(380, 70, 15, 1)}{paw(520, 300, 25, 0)}{paw(470, 330, -10, 1)}
    </View>
  );
}
