import { router, useLocalSearchParams } from 'expo-router';
import { PlaceForm } from '../../../components/PlaceForm';
import { Empty } from '../../../components/ui';
import { toInput } from '../../../lib/logic';
import { useStore } from '../../../lib/store';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

export default function EditPlace() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { places, update } = useStore();
  const place = places.find((p) => p.id === id);
  if (!place) return <Empty icon="map-marker-question" message="Place not found." />;
  return (
    <PlaceForm
      initial={toInput(place)}
      onCancel={back}
      onSubmit={async (input) => {
        await update(place.id, input);
        back();
      }}
    />
  );
}
