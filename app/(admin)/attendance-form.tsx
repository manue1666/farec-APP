import { useFocusEffect } from '@react-navigation/native';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet } from 'react-native';

import { AppButton, Card, FormInput, FormSelect, type SelectOption } from '@/components/form';
import { ThemedView } from '@/components/themed-view';
import { api, ApiError } from '@/lib/api';
import type { User } from '@/lib/types';

function isValidDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00`).getTime());
}

function isValidTime(value: string): boolean {
  return /^\d{2}:\d{2}$/.test(value);
}

export default function AttendanceFormScreen() {
  const [users, setUsers] = useState<User[]>([]);
  const [userId, setUserId] = useState('');
  const [department, setDepartment] = useState('');
  const [date, setDate] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      api
        .listUsers()
        .then((list) => setUsers(list ?? []))
        .catch((error) =>
          Alert.alert('Error', error instanceof ApiError ? error.message : 'No se pudieron cargar los usuarios.'),
        );
    }, []),
  );

  const userOptions: SelectOption[] = users.map((user) => ({
    label: user.full_name,
    value: user.id,
  }));

  const selectUser = (value: string) => {
    setUserId(value);
    const user = users.find((candidate) => candidate.id === value);
    if (user) setDepartment(user.department);
  };

  const submit = async () => {
    if (!userId) {
      Alert.alert('Usuario requerido', 'Selecciona el usuario.');
      return;
    }
    if (!department.trim()) {
      Alert.alert('Departamento requerido', 'Completa el departamento.');
      return;
    }
    if (!isValidDate(date) || !isValidTime(checkIn)) {
      Alert.alert('Datos inválidos', 'Fecha en formato YYYY-MM-DD y hora en formato HH:MM.');
      return;
    }
    const checkInIso = `${date}T${checkIn}:00`;
    const checkOutIso = checkOut && isValidTime(checkOut) ? `${date}T${checkOut}:00` : null;
    if (checkOutIso && checkOutIso <= checkInIso) {
      Alert.alert('Datos inconsistentes', 'La salida debe ser posterior a la entrada.');
      return;
    }
    setBusy(true);
    try {
      await api.createAttendance({
        user_id: userId,
        department: department.trim(),
        check_in: checkInIso,
        check_out: checkOutIso,
        date,
      });
      Alert.alert('Listo', 'Asistencia registrada manualmente.');
      router.back();
    } catch (error) {
      Alert.alert('Error', error instanceof ApiError ? error.message : 'Ocurrió un problema inesperado.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Card>
          <FormSelect label="Usuario" value={userId} options={userOptions} onChange={selectUser} />
          <FormInput label="Departamento" value={department} onChangeText={setDepartment} />
          <FormInput label="Fecha (YYYY-MM-DD)" value={date} onChangeText={setDate} placeholder="2026-08-08" keyboardType="numbers-and-punctuation" />
          <FormInput label="Hora de entrada (HH:MM)" value={checkIn} onChangeText={setCheckIn} placeholder="08:00" keyboardType="numbers-and-punctuation" />
          <FormInput label="Hora de salida (HH:MM, opcional)" value={checkOut} onChangeText={setCheckOut} placeholder="17:00" keyboardType="numbers-and-punctuation" />
        </Card>
        <AppButton title={busy ? 'Guardando…' : 'Registrar asistencia'} onPress={submit} loading={busy} />
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 16 },
});
