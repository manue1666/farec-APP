import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { AppButton, Card, EmptyState, FormSelect, type SelectOption } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { api, ApiError } from '@/lib/api';
import { formatTime } from '@/lib/format';
import { useSession } from '@/lib/session';
import type { Attendance, User } from '@/lib/types';
import { router } from 'expo-router';

export default function AttendanceScreen() {
  const { user, isAdmin } = useSession();
  const [records, setRecords] = useState<Attendance[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [area, setArea] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const departments = useMemo<SelectOption[]>(() => {
    const unique = Array.from(new Set(users.map((candidate) => candidate.department))).sort();
    return [{ label: 'Todas las áreas', value: '' }, ...unique.map((d) => ({ label: d, value: d }))];
  }, [users]);

  const userNames = useMemo(
    () => new Map(users.map((candidate) => [candidate.id, candidate.full_name])),
    [users],
  );

  const load = useCallback(
    async (showSpinner = true, areaOverride?: string) => {
      if (!user) return;
      if (showSpinner) setLoading(true);
      const selectedArea = areaOverride ?? area;
      try {
        const userList = isAdmin ? await api.listUsers() : [];
        const attendance = isAdmin && selectedArea
          ? await api.areaHistory(selectedArea)
          : isAdmin
            ? await api.listAttendance()
            : await api.attendanceHistory(user.id);
        setRecords(attendance ?? []);
        setUsers(userList ?? []);
      } catch (error) {
        Alert.alert(
          'Error',
          error instanceof ApiError ? error.message : 'No se pudo cargar la asistencia.',
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isAdmin, area, user],
  );

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    load(false);
  };

  return (
    <ThemedView style={styles.container}>
      {isAdmin ? (
        <View style={styles.filters}>
          <FormSelect
            label="Área"
            value={area}
            options={departments}
            onChange={(value) => {
              setArea(value);
              load(true, value || undefined);
            }}
          />
        </View>
      ) : null}
      <FlatList
        data={records}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          isAdmin ? (
            <AppButton
              title="Registrar manualmente"
              icon="add"
              onPress={() => router.push('/(admin)/attendance-form')}
              style={styles.newButton}
            />
          ) : null
        }
        ListEmptyComponent={
          loading ? null : (
            <EmptyState message="No hay registros de asistencia para mostrar." />
          )
        }
        renderItem={({ item }) => (
          <Card>
            <View style={styles.row}>
              <View style={styles.rowMain}>
                <ThemedText type="defaultSemiBold">
                  {isAdmin ? userNames.get(item.user_id) ?? 'Usuario' : user?.full_name}
                </ThemedText>
                <ThemedText style={styles.meta}>{item.department}</ThemedText>
                <ThemedText style={styles.meta}>{item.date}</ThemedText>
              </View>
              <View style={styles.times}>
                <ThemedText style={styles.time}>
                  Entrada · {formatTime(item.check_in)}
                </ThemedText>
                <ThemedText style={item.check_out ? styles.time : styles.pending}>
                  {item.check_out ? `Salida · ${formatTime(item.check_out)}` : 'Sin salida'}
                </ThemedText>
              </View>
            </View>
          </Card>
        )}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  filters: { paddingHorizontal: 16, paddingTop: 12 },
  list: { padding: 16 },
  newButton: { marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  rowMain: { flex: 1, gap: 2 },
  meta: { opacity: 0.6, fontSize: 13 },
  times: { alignItems: 'flex-end', gap: 2 },
  time: { fontSize: 14, fontWeight: '600' },
  pending: { fontSize: 14, color: '#b45309', fontWeight: '600' },
});
