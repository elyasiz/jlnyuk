import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Fab } from '../../components/Fab';
import { PlaceCard } from '../../components/PlaceCard';
import { Chip, Empty, SearchBar, T } from '../../components/ui';
import { CATEGORIES } from '../../lib/categories';
import { queryPlaces, type Query, type Sort } from '../../lib/logic';
import { useStore } from '../../lib/store';
import type { Priority, Status } from '../../lib/types';

const SORTS: [Sort, string][] = [['recent', 'Recently Added'], ['az', 'A–Z'], ['priority', 'Highest Priority'], ['planned', 'Planned Date']];
const START: Query = { text: '', status: null, category: null, priority: null, sort: 'recent' };

export default function Places() {
  const { places } = useStore();
  const params = useLocalSearchParams<{ category?: string; status?: string; t?: string }>();
  const [query, setQuery] = useState(START);
  const [more, setMore] = useState(false);
  const insets = useSafeAreaInsets();
  const set = (patch: Partial<Query>) => setQuery((q) => ({ ...q, ...patch }));

  // datang dari shortcut di Home
  useEffect(() => {
    if (!params.t) return;
    setQuery({ ...START, category: params.category ?? null, status: (params.status as Status) ?? null });
    setMore(!!params.category);
  }, [params.t]);

  const list = queryPlaces(places, query);
  const extra = [query.category, query.priority, query.sort !== 'recent' || null].filter(Boolean).length;

  return (
    <View style={{ flex: 1 }}>
      <View style={{ padding: 16, paddingTop: insets.top + 16, paddingBottom: 8, gap: 10 }}>
        <T semi size={26}>My Places 🧭</T>
        <SearchBar value={query.text} onChangeText={(text) => set({ text })} />
        <Row>
          {([[null, 'All Places'], ['want', 'Want to Visit'], ['visited', 'Visited']] as const).map(([status, label]) => (
            <Chip key={label} label={label} active={query.status === status} onPress={() => set({ status })} />
          ))}
          <Chip label={extra ? `Filters (${extra})` : 'Filters & Sort'} icon="tune" active={more} onPress={() => setMore(!more)} />
        </Row>
        {more && (
          <View style={{ gap: 8 }}>
            <T muted size={12}>Category</T>
            <Row>
              {CATEGORIES.map((c) => (
                <Chip key={c.id} label={c.name} icon={c.icon} active={query.category === c.id} onPress={() => set({ category: query.category === c.id ? null : c.id })} />
              ))}
            </Row>
            <T muted size={12}>Priority</T>
            <Row>
              {(['High', 'Medium', 'Low'] as Priority[]).map((p) => (
                <Chip key={p} label={p} active={query.priority === p} onPress={() => set({ priority: query.priority === p ? null : p })} />
              ))}
            </Row>
            <T muted size={12}>Sort by</T>
            <Row>
              {SORTS.map(([sort, label]) => (
                <Chip key={sort} label={label} active={query.sort === sort} onPress={() => set({ sort })} />
              ))}
            </Row>
          </View>
        )}
      </View>
      <FlatList
        data={list}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PlaceCard place={item} actions />}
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
