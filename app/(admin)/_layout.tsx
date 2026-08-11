import { Stack } from 'expo-router';

import { useThemeColor } from '@/hooks/use-theme-color';

export default function AdminLayout() {
  const background = useThemeColor({}, 'background');
  const text = useThemeColor({}, 'text');
  const tint = useThemeColor({}, 'tint');

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: background },
        headerTintColor: tint,
        headerTitleStyle: { color: text },
        headerShadowVisible: false,
      }}>
      <Stack.Screen name="user-form" options={{ title: 'Nuevo usuario' }} />
      <Stack.Screen name="user-dataset" options={{ title: 'Fotos del usuario' }} />
      <Stack.Screen name="permission-form" options={{ title: 'Nuevo permiso' }} />
      <Stack.Screen name="schedule-form" options={{ title: 'Nuevo horario' }} />
      <Stack.Screen name="attendance-form" options={{ title: 'Nueva asistencia' }} />
    </Stack>
  );
}
