import { useFocusEffect } from '@react-navigation/native';
import { useLocalSearchParams, router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet } from 'react-native';

import { AppButton, Card, FormInput, FormSelect, type SelectOption } from '@/components/form';
import { ThemedView } from '@/components/themed-view';
import { api, ApiError } from '@/lib/api';
import { dayName } from '@/lib/format';
import type { User } from '@/lib/types';

const DAY_OPTIONS: SelectOption[] = Array.from({ length: 7 }, (_, index) => ({
  label: dayName(index),
  value: String(index),
}));

function normalizeTime(value: string): string | null {
  if (!/^\d{2}:\d{2}$/.test(value)) return null;
  const [hours, minutes] = value.split(':').map(Number);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return `${value}:00`;
}

export default function ScheduleFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);
  const [users, setUsers] = useState<User[]>([]);
  const [userId, setUserId] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState('0');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      Promise.all([api.listUsers(), api.listSchedules()])
        .then(([userList, scheduleList]) => {
          setUsers(userList ?? []);
          if (id) {
            const schedule = (scheduleList ?? []).find((candidate) => candidate.id === id);
            if (schedule) {
              setUserId(schedule.user_id);
              setDayOfWeek(String(schedule.day_of_week));
              setStartTime(schedule.start_time.slice(0, 5));
              setEndTime(schedule.end_time.slice(0, 5));
            } else {
              Alert.alert('Error', 'Horario no encontrado.');
              router.back();
            }
          }
        })
        .catch((error) =>
          Alert.alert('Error', error instanceof ApiError ? error.message : 'No se pudieron cargar los datos.'),
        );
    }, [id]),
  );

  const userOptions: SelectOption[] = users.map((user) => ({
    label: user.full_name,
    value: user.id,
  }));

  const submit = async () => {
    if (!userId) {
      Alert.alert('Usuario requerido', 'Selecciona el usuario del horario.');
      return;
    }
    const start = normalizeTime(startTime);
    const end = normalizeTime(endTime);
    if (!start || !end) {
      Alert.alert('Hora inválida', 'Usa el formato HH:MM (ej. 09:00).');
      return;
    }
    if (end <= start) {
      Alert.alert('Horario inválido', 'La hora de fin debe ser posterior a la de inicio.');
      return;
    }
    setBusy(true);
    try {
      if (isEdit && id) {
        await api.updateSchedule(id, {
          day_of_week: Number(dayOfWeek),
          start_time: start,
          end_time: end,
        });
      } else {
        await api.createSchedule({
          user_id: userId,
          day_of_week: Number(dayOfWeek),
          start_time: start,
          end_time: end,
        });
      }
      Alert.alert('Listo', isEdit ? 'Horario actualizado.' : 'Horario creado.');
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
          <FormSelect label="Usuario" value={userId} options={userOptions} onChange={setUserId} />
          <FormSelect label="Día de la semana" value={dayOfWeek} options={DAY_OPTIONS} onChange={setDayOfWeek} />
          <FormInput label="Hora de inicio (HH:MM)" value={startTime} onChangeText={setStartTime} placeholder="09:00" keyboardType="numbers-and-punctuation" />
          <FormInput label="Hora de fin (HH:MM)" value={endTime} onChangeText={setEndTime} placeholder="18:00" keyboardType="numbers-and-punctuation" />
        </Card>
        <AppButton
          title={busy ? 'Guardando…' : isEdit ? 'Guardar cambios' : 'Crear horario'}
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
});
