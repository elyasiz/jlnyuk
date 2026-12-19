import { router } from 'expo-router';
import { PlaceForm } from '../../components/PlaceForm';
import { celebrate } from '../../lib/motion';
import { emptyInput } from '../../lib/logic';
import { useStore } from '../../lib/store';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

export default function AddPlace() {
  const { create } = useStore();
  return (
    <PlaceForm
      initial={emptyInput()}
      onCancel={back}
      onSubmit={async (input) => {
        await create(input);
        back();
        celebrate('saved');
      }}
    />
  );
}
