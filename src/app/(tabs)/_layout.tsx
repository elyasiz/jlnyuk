import { Tabs } from 'expo-router/js-tabs';
import { colors, Icon, type IconName } from '../../components/ui';

const tab = (title: string, icon: IconName) => ({
  title,
  tabBarIcon: ({ color, size }: { color: unknown; size: number }) => <Icon name={icon} color={color as string} size={size} />,
});

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#C2531F',
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.card },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={tab('Home', 'home-variant')} />
      <Tabs.Screen name="places" options={tab('My Places', 'map-marker-multiple')} />
      <Tabs.Screen name="profile" options={tab('Profile', 'account')} />
    </Tabs>
  );
}
