import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AppButton, Card } from '@/components/form';
import { FaceCamera } from '@/components/face-camera';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { DEBUG_LOGIN_ENABLED } from '@/constants/config';
import { api, ApiError } from '@/lib/api';
import { useSession } from '@/lib/session';
import type { User } from '@/lib/types';

function fallbackUser(admin: boolean): User {
  return {
    id: admin ? '00000000-0000-0000-0000-000000000001' : '00000000-0000-0000-0000-000000000002',
    email: admin ? 'admin@debug.local' : 'user@debug.local',
    full_name: admin ? 'Admin de prueba' : 'Usuario de prueba',
    department: 'Debug',
    is_admin: admin,
    created_at: new Date().toISOString(),
  };
}

export default function LoginScreen() {
  const { login } = useSession();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const enter = (user: User) => {
    login(user);
    setMessage(null);
    router.replace('/(tabs)');
  };

  const handleCapture = async (uri: string) => {
    setBusy(true);
    setMessage('Verificando tu rostro…');
    try {
      const result = await api.verifyFace({ uri });
      if (!result.matched || !result.user_id) {
        setMessage(null);
        Alert.alert('Acceso denegado', 'No coincide con ningún usuario registrado.');
        return;
      }
      const users = await api.listUsers();
      const user = (users ?? []).find((candidate) => candidate.id === result.user_id);
      if (!user) {
        setMessage(null);
        Alert.alert('Acceso denegado', 'Usuario no encontrado.');
        return;
      }
      enter(user);
    } catch (error) {
      setMessage(null);
      if (error instanceof ApiError) {
        Alert.alert('Acceso denegado', error.message);
      } else {
        Alert.alert('Error', 'Ocurrió un problema inesperado.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDebugLogin = async (admin: boolean) => {
    setBusy(true);
    setMessage('Cargando usuario de prueba…');
    try {
      const users = await api.listUsers();
      const candidate = admin
        ? (users ?? []).find((user) => user.is_admin) ?? fallbackUser(true)
        : (users ?? []).find((user) => !user.is_admin) ?? fallbackUser(false);
      enter(candidate);
    } catch {
      enter(fallbackUser(admin));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <View style={styles.header}>
        <ThemedText type="title">Farec</ThemedText>
        <ThemedText style={styles.subtitle}>
          Inicia sesión colocando tu rostro frente a la cámara
        </ThemedText>
      </View>
      <FaceCamera onCapture={handleCapture} busy={busy} height={340} />
      {message ? (
        <ThemedText style={styles.message} type="defaultSemiBold">
          {message}
        </ThemedText>
      ) : null}
      {DEBUG_LOGIN_ENABLED ? (
        <Card style={styles.debugCard}>
          <ThemedText type="subtitle">Acceso rápido (debug)</ThemedText>
          <View style={styles.debugButtons}>
            <AppButton
              title="Entrar como Admin"
              loading={busy}
              onPress={() => handleDebugLogin(true)}
              style={styles.debugButton}
            />
            <AppButton
              title="Entrar como Usuario"
              variant="secondary"
              loading={busy}
              onPress={() => handleDebugLogin(false)}
              style={styles.debugButton}
            />
          </View>
        </Card>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    gap: 16,
  },
  header: { alignItems: 'center', gap: 6 },
  subtitle: { textAlign: 'center', opacity: 0.7 },
  message: { textAlign: 'center' },
  debugCard: { gap: 8 },
  debugButtons: { flexDirection: 'row', gap: 8 },
  debugButton: { flex: 1, minHeight: 44 },
});
