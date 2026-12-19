import { Tabs } from 'expo-router/js-tabs';
import { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { native, useReduceMotion } from '../../lib/motion';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, FONTS, Icon, type IconName } from '../../components/ui';

function BounceIcon({ name, color, size, focused }: { name: IconName; color: string; size: number; focused: boolean }) {
  const reduce = useReduceMotion();
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!focused || reduce) return;
    pop.setValue(0);
    Animated.timing(pop, { toValue: 1, duration: 520, easing: Easing.out(Easing.quad), useNativeDriver: native }).start();
  }, [focused, reduce, pop]);
  // membal naik lalu goyang seperti ekor kucing
  const scale = pop.interpolate({ inputRange: [0, 0.3, 1], outputRange: [1, 1.35, 1] });
  const rotate = pop.interpolate({ inputRange: [0, 0.3, 0.5, 0.7, 1], outputRange: ['0deg', '0deg', '-14deg', '14deg', '0deg'] });
  return (
    <Animated.View style={{ transform: [{ scale }, { rotate }] }}>
      <Icon name={name} color={color} size={size} />
    </Animated.View>
  );
}

const tab = (title: string, icon: IconName) => ({
  title,
  tabBarIcon: ({ color, size, focused }: { color: unknown; size: number; focused: boolean }) => (
    <BounceIcon name={icon} color={color as string} size={size} focused={focused} />
  ),
});

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#17719F',
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.card, borderTopWidth: 2, borderTopColor: colors.border, height: 66 + bottom, paddingTop: 4 },
        tabBarLabelStyle: { fontFamily: FONTS.semi, fontSize: 11, lineHeight: 16 },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={tab('Home', 'home-variant')} />
      <Tabs.Screen name="places" options={tab('My Places', 'map-marker-multiple')} />
      <Tabs.Screen name="profile" options={tab('Profile', 'account')} />
    </Tabs>
  );
}
