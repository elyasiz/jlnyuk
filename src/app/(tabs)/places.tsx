import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Fab } from '../../components/Fab';
import { PlaceCard } from '../../components/PlaceCard';
import { Chip, Empty, SearchBar, T } from '../../components/ui';
import { queryPlaces, type Query } from '../../lib/logic';
import { useStore } from '../../lib/store';
import type { Status } from '../../lib/types';

const START: Query = { text: '', status: null, category: null, priority: null, sort: 'recent' };

export default function Places() {
  const { places } = useStore();
  const params = useLocalSearchParams<{ category?: string; status?: string; t?: string }>();
  const [query, setQuery] = useState(START);
  const insets = useSafeAreaInsets();
  const set = (patch: Partial<Query>) => setQuery((q) => ({ ...q, ...patch }));

  // datang dari shortcut di Home
  useEffect(() => {
    if (!params.t) return;
    setQuery({ ...START, category: params.category ?? null, status: (params.status as Status) ?? null });
  }, [params.t]);

  const list = queryPlaces(places, query);

  return (
    <View style={{ flex: 1 }}>
      <View style={{ padding: 16, paddingTop: insets.top + 16, paddingBottom: 8, gap: 10 }}>
        <T semi size={26}>My Places 🧭</T>
        <SearchBar value={query.text} onChangeText={(text) => set({ text })} />
        <Row>
          {([[null, 'All Places'], ['want', 'Want to Visit'], ['visited', 'Visited']] as const).map(([status, label]) => (
            <Chip key={label} label={label} active={query.status === status} onPress={() => set({ status })} />
          ))}
        </Row>
      </View>
      <FlatList
        data={list}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PlaceCard place={item} />}
        contentContainerStyle={{ padding: 16, paddingTop: 8, paddingBottom: 100, gap: 12 }}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <Empty
            icon={places.length ? 'magnify-close' : 'map-marker-plus'}
            message={places.length ? 'No places found.' : 'Your journey starts here. Add your first place!'}
          />
        }
      />
      <Fab />
    </View>
  );
}

const Row = ({ children }: { children: ReactNode }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8 }}>
    {children}
  </ScrollView>
);
