import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/form';import { FaceCamera } from '@/components/face-camera';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { api, ApiError } from '@/lib/api';
import { formatTime } from '@/lib/format';
import { useSession } from '@/lib/session';
import type { CheckResult } from '@/lib/types';

const ACCENT = '#0a7ea4';

export default function CheckInScreen() {
  const { user } = useSession();
  const [mode, setMode] = useState<'check_in' | 'check_out'>('check_in');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CheckResult | null>(null);

  const handleCapture = async (uri: string) => {
    setBusy(true);
    setResult(null);
    try {
      const response =
        mode === 'check_in' ? await api.checkIn({ uri }) : await api.checkOut({ uri });
      setResult(response);
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Ocurrió un problema inesperado.';
      const suggestion =
        error instanceof ApiError && error.status === 409
          ? ' Ya existe un registro de entrada para hoy; intenta registrar tu salida.'
          : error instanceof ApiError && error.status === 404
            ? ' No hay una entrada abierta; registra tu entrada primero.'
            : '';
      Alert.alert('No se pudo registrar', `${message}${suggestion}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {user ? (
          <Card>
            <ThemedText type="subtitle">{user.full_name}</ThemedText>
            <ThemedText style={{ opacity: 0.7 }}>
              {user.department} · {user.email}
            </ThemedText>
          </Card>
        ) : null}

        <View style={styles.segment}>
          {(
            [
              { key: 'check_in', label: 'Entrada' },
              { key: 'check_out', label: 'Salida' },
            ] as const
          ).map((option) => {
            const active = mode === option.key;
            return (
              <Pressable
                key={option.key}
                onPress={() => setMode(option.key)}
                style={[styles.segmentButton, active && { backgroundColor: ACCENT }]}>
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <FaceCamera
          onCapture={handleCapture}
          busy={busy}
          height={400}
          hint={mode === 'check_in' ? 'Registra tu entrada' : 'Registra tu salida'}
        />

        {result ? (
          <Card style={styles.resultCard}>
            <ThemedText type="subtitle" style={{ color: result.action === 'check_in' ? '#15803d' : '#1d4ed8' }}>
              {result.message}
            </ThemedText>
            {result.authentication.distance !== undefined ? (
              <ThemedText style={{ opacity: 0.7 }}>
                Rostro verificado · coincidencia {Math.round((1 - result.authentication.distance) * 100)}%
              </ThemedText>
            ) : null}
            <ThemedText style={{ opacity: 0.7 }}>
              {result.action === 'check_in'
                ? `Entrada: ${formatTime(result.attendance.check_in)}`
                : `Salida: ${formatTime(result.attendance.check_out ?? '')}`}
            </ThemedText>
          </Card>
        ) : null}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 16 },
  segment: {
    flexDirection: 'row',
    backgroundColor: 'rgba(120,120,128,0.2)',
    borderRadius: 12,
    padding: 4,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  segmentText: { fontWeight: '600', fontSize: 15 },
  segmentTextActive: { color: '#fff' },
  resultCard: { borderLeftWidth: 4, borderLeftColor: '#15803d' },
});
