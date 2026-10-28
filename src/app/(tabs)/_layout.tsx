import { Redirect, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, ICONS } from '../../components/Icon';
import { Loading } from '../../components/ui';
import { useSession } from '../../lib/session';
import { colors, fonts } from '../../lib/theme';

export default function TabsLayout() {
  const { ready, signedIn, profile } = useSession();
  const insets = useSafeAreaInsets();
  if (!ready) return <Loading />;
  if (!signedIn || !profile) return <Redirect href="/" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.sunrise,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 12 },
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line, height: 64 + insets.bottom, paddingTop: 6, paddingBottom: insets.bottom + 8 },
        sceneStyle: { backgroundColor: colors.mist },
      }}
    >
      <Tabs.Screen name="feed" options={{ title: 'Feed', tabBarIcon: ({ color }) => <Icon d={ICONS.home} color={color as string} /> }} />
      <Tabs.Screen name="groups" options={{ title: 'Groups', tabBarIcon: ({ color }) => <Icon d={ICONS.groups} color={color as string} /> }} />
      <Tabs.Screen name="me" options={{ title: 'Me', tabBarIcon: ({ color }) => <Icon d={ICONS.me} color={color as string} /> }} />
    </Tabs>
  );
}
