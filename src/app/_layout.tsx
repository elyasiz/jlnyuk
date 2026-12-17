import { Nunito_600SemiBold } from '@expo-google-fonts/nunito/600SemiBold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Button, colors, Empty } from '../components/ui';
import { StoreProvider, useStore } from '../lib/store';

export default function Root() {
  const [loaded, fontError] = useFonts({ Nunito_600SemiBold, Nunito_800ExtraBold });
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="dark" />
        {loaded || fontError ? <Screens /> : <Loading />}
      </StoreProvider>
    </SafeAreaProvider>
  );
}

const Loading = () => (
  <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.bg }}>
    <ActivityIndicator color={colors.primary} size="large" />
  </View>
);

function Screens() {
  const { loading, error, reload } = useStore();
  if (loading) return <Loading />;
  if (error) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.bg }}>
        <Empty icon="alert-circle-outline" message={error}>
          <Button title="Retry" onPress={reload} />
        </Empty>
      </View>
    );
  }
  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.navy,
        headerStyle: { backgroundColor: colors.bg },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="place/add" options={{ title: 'Add Place' }} />
      <Stack.Screen name="place/[id]" options={{ title: 'Place Detail' }} />
      <Stack.Screen name="place/edit/[id]" options={{ title: 'Edit Place' }} />
    </Stack>
  );
}
