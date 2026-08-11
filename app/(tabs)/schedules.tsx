import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { AppButton, Card, EmptyState } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { api, ApiError } from '@/lib/api';
import { dayName } from '@/lib/format';
import { useSession } from '@/lib/session';
import type { Schedule, User } from '@/lib/types';

export default function SchedulesScreen() {
  const { user, isAdmin } = useSession();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const userNames = useMemo(
    () => new Map(users.map((candidate) => [candidate.id, candidate.full_name])),
    [users],
  );

  const load = useCallback(
    async (showSpinner = true) => {
      if (!user) return;
      if (showSpinner) setLoading(true);
      try {
        const list = await api.listSchedules();
        setSchedules(isAdmin ? (list ?? []) : (list ?? []).filter((schedule) => schedule.user_id === user.id));
        if (isAdmin) setUsers((await api.listUsers()) ?? []);
      } catch (error) {
        Alert.alert('Error', error instanceof ApiError ? error.message : 'No se pudieron cargar los horarios.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isAdmin, user],
  );

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const confirmDelete = (schedule: Schedule) => {
    Alert.alert('Eliminar horario', '¿Deseas eliminar este horario?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteSchedule(schedule.id);
            await load(false);
          } catch (error) {
            Alert.alert('Error', error instanceof ApiError ? error.message : 'No se pudo eliminar.');
          }
        },
      },
    ]);
  };

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={schedules}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(false); }} />}
        ListHeaderComponent={
          isAdmin ? (
            <AppButton
              title="Nuevo horario"
              icon="add"
              onPress={() => router.push('/(admin)/schedule-form')}
              style={styles.newButton}
            />
          ) : null
        }
        ListEmptyComponent={loading ? null : <EmptyState message="No hay horarios asignados." />}
        renderItem={({ item }) => (
          <Card>
            <View style={styles.cardHeader}>
              <View style={styles.cardTitle}>
                <ThemedText type="defaultSemiBold">{dayName(item.day_of_week)}</ThemedText>
                {isAdmin ? (
                  <ThemedText style={styles.meta}>
                    {userNames.get(item.user_id) ?? 'Usuario'}
                  </ThemedText>
                ) : null}
              </View>
              <ThemedText type="subtitle" style={styles.time}>
                {item.start_time.slice(0, 5)} – {item.end_time.slice(0, 5)}
              </ThemedText>
            </View>
            {isAdmin ? (
              <View style={styles.actions}>
                <AppButton
                  title="Editar"
                  variant="secondary"
                  onPress={() => router.push(`/(admin)/schedule-form?id=${item.id}`)}
                  style={styles.actionButton}
                />
                <AppButton
                  title="Eliminar"
                  variant="danger"
                  onPress={() => confirmDelete(item)}
                  style={styles.actionButton}
                />
              </View>
            ) : null}
          </Card>
        )}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { padding: 16 },
  newButton: { marginBottom: 12 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  cardTitle: { flex: 1, gap: 2 },
  meta: { opacity: 0.6, fontSize: 13 },
  time: { fontSize: 18 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  actionButton: { flex: 1, minHeight: 42 },
});
