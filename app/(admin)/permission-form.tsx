import { useFocusEffect } from '@react-navigation/native';
import { router, Stack } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { AppButton, Card, FormInput, FormSelect, type SelectOption } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { api, ApiError } from '@/lib/api';
import { useSession } from '@/lib/session';
import type { User } from '@/lib/types';

const PERMISSION_TYPES: SelectOption[] = [
  { label: 'Vacaciones', value: 'vacation' },
  { label: 'Médico', value: 'medical' },
  { label: 'Personal', value: 'personal' },
  { label: 'Otro', value: 'other' },
];

const STATUS_OPTIONS: SelectOption[] = [
  { label: 'Pendiente', value: 'pending' },
  { label: 'Aprobado', value: 'approved' },
  { label: 'Rechazado', value: 'rejected' },
];

function isValidDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00`).getTime());
}

export default function PermissionFormScreen() {
  const { user, isAdmin } = useSession();
  const [users, setUsers] = useState<User[]>([]);
  const [userId, setUserId] = useState(user?.id ?? '');
  const [type, setType] = useState(PERMISSION_TYPES[0].value);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState('pending');
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!isAdmin) return;
      api
        .listUsers()
        .then((list) => setUsers(list ?? []))
        .catch((error) =>
          Alert.alert('Error', error instanceof ApiError ? error.message : 'No se pudieron cargar los usuarios.'),
        );
    }, [isAdmin]),
  );

  const userOptions: SelectOption[] = users.map((user) => ({
    label: user.full_name,
    value: user.id,
  }));

  const submit = async () => {
    const targetUserId = isAdmin ? userId : user?.id;
    if (!targetUserId) {
      Alert.alert('Usuario requerido', 'Selecciona el usuario del permiso.');
      return;
    }
    if (!isValidDate(startDate) || !isValidDate(endDate)) {
      Alert.alert('Fechas inválidas', 'Usa el formato YYYY-MM-DD (ej. 2026-08-10).');
      return;
    }
    if (new Date(`${endDate}T00:00:00`) < new Date(`${startDate}T00:00:00`)) {
      Alert.alert('Fechas inconsistentes', 'La fecha final no puede ser anterior a la inicial.');
      return;
    }
    setBusy(true);
    try {
      await api.createPermission({
        user_id: targetUserId,
        type,
        start_date: startDate,
        end_date: endDate,
        status: isAdmin ? status : 'pending',
      });
      Alert.alert('Listo', isAdmin ? 'Permiso creado correctamente.' : 'Permiso solicitado correctamente.');
      router.back();
    } catch (error) {
      Alert.alert('Error', error instanceof ApiError ? error.message : 'Ocurrió un problema inesperado.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen options={{ title: isAdmin ? 'Nuevo permiso' : 'Solicitar permiso' }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Card>
          {isAdmin ? (
            <FormSelect label="Usuario" value={userId} options={userOptions} onChange={setUserId} />
          ) : (
            <View>
              <ThemedText type="defaultSemiBold" style={styles.label}>
                Usuario
              </ThemedText>
              <ThemedText style={styles.fixedUser}>{user?.full_name}</ThemedText>
            </View>
          )}
          <FormSelect label="Tipo" value={type} options={PERMISSION_TYPES} onChange={setType} />
          <FormInput label="Fecha de inicio (YYYY-MM-DD)" value={startDate} onChangeText={setStartDate} placeholder="2026-08-10" keyboardType="numbers-and-punctuation" />
          <FormInput label="Fecha de fin (YYYY-MM-DD)" value={endDate} onChangeText={setEndDate} placeholder="2026-08-12" keyboardType="numbers-and-punctuation" />
          {isAdmin ? (
            <FormSelect label="Estado" value={status} options={STATUS_OPTIONS} onChange={setStatus} />
          ) : (
            <View>
              <ThemedText type="defaultSemiBold" style={styles.label}>
                Estado
              </ThemedText>
              <ThemedText style={styles.fixedUser}>Pendiente</ThemedText>
            </View>
          )}
        </Card>
        <AppButton
          title={busy ? 'Guardando…' : isAdmin ? 'Crear permiso' : 'Solicitar permiso'}
          onPress={submit}
          loading={busy}
        />
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 16 },
  label: { marginBottom: 6 },
  fixedUser: { opacity: 0.7, marginBottom: 16 },
});
