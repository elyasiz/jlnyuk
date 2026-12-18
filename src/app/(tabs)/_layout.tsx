import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, FONTS, Icon, type IconName } from '../../components/ui';

const tab = (title: string, icon: IconName) => ({
  title,
  tabBarIcon: ({ color, size }: { color: unknown; size: number }) => <Icon name={icon} color={color as string} size={size} />,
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
