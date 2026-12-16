import { router } from 'expo-router';
import { Pressable } from 'react-native';
import { colors, Icon } from './ui';

export const Fab = () => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel="Add place"
    onPress={() => router.push('/place/add')}
    style={{ position: 'absolute', right: 20, bottom: 20, width: 60, height: 60, borderRadius: 30, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 6, shadowOffset: { width: 0, height: 3 } }}
  >
    <Icon name="plus" size={30} color={colors.navy} />
  </Pressable>
);
