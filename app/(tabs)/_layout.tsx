import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router, Tabs } from 'expo-router';
import { Alert } from 'react-native';

import { HapticTab } from '@/components/haptic-tab';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useSession } from '@/lib/session';

function handleLogout(logout: () => void) {
  Alert.alert('Cerrar sesión', '¿Deseas salir de la sesión actual?', [
    { text: 'Cancelar', style: 'cancel' },
    {
      text: 'Salir',
      style: 'destructive',
      onPress: () => {
        logout();
        router.replace('/login');
      },
    },
  ]);
}

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { isAdmin, logout } = useSession();
  const colors = Colors[colorScheme ?? 'light'];

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.tint,
        tabBarButton: HapticTab,
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: { color: colors.text },
        headerShadowVisible: false,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Marcar',
          headerRight: () => (
            <HapticTab onPress={() => handleLogout(logout)}>
              <MaterialIcons
                name="logout"
                size={22}
                color={colors.tint}
                style={{ marginRight: 18 }}
              />
            </HapticTab>
          ),
          tabBarIcon: ({ color }) => <MaterialIcons name="face" size={26} color={color} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'Asistencia',
          tabBarIcon: ({ color }) => <MaterialIcons name="history" size={26} color={color} />,
        }}
      />
      <Tabs.Screen
        name="permissions"
        options={{
          title: 'Permisos',
          tabBarIcon: ({ color }) => <MaterialIcons name="task-alt" size={26} color={color} />,
        }}
      />
      <Tabs.Screen
        name="schedules"
        options={{
          title: 'Horarios',
          tabBarIcon: ({ color }) => <MaterialIcons name="schedule" size={26} color={color} />,
        }}
      />
      {isAdmin ? (
        <Tabs.Screen
          name="users"
          options={{
            title: 'Usuarios',
            tabBarIcon: ({ color }) => <MaterialIcons name="group" size={26} color={color} />,
          }}
        />
      ) : null}
    </Tabs>
  );
}
