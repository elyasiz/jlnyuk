import { Nunito_600SemiBold } from '@expo-google-fonts/nunito/600SemiBold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { CelebrationHost } from '../components/Celebration';
import { native, useReduceMotion } from '../lib/motion';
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
        <CelebrationHost />
      </StoreProvider>
    </SafeAreaProvider>
  );
}

/** Bola benang berguling bolak-balik. */
function Loading() {
  const reduce = useReduceMotion();
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduce) return;
    const run = Animated.loop(Animated.sequence([
      Animated.timing(t, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: native }),
      Animated.timing(t, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: native }),
    ]));
    run.start();
    return () => run.stop();
  }, [reduce, t]);
  return (
    <View accessibilityLabel="Memuat" style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg }}>
      <Animated.Text style={{ fontSize: 44, transform: [{ translateX: t.interpolate({ inputRange: [0, 1], outputRange: [-50, 50] }) }, { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['-360deg', '360deg'] }) }] }}>🧶</Animated.Text>
    </View>
  );
}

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
