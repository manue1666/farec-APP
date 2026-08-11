import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { AppButton, Card, EmptyState, StatusBadge } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { api, ApiError } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { useSession } from '@/lib/session';
import type { Permission, User } from '@/lib/types';

export default function PermissionsScreen() {
  const { user, isAdmin } = useSession();
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const userNames = useMemo(
    () => new Map(users.map((candidate) => [candidate.id, candidate.full_name])),
    [users],
  );

  const load = useCallback(
    async (showSpinner = true) => {
      if (!user) return;
      if (showSpinner) setLoading(true);
      try {
        if (isAdmin) {
          const [list, userList] = await Promise.all([api.listPermissions(), api.listUsers()]);
          setPermissions(list ?? []);
          setUsers(userList ?? []);
        } else {
          setPermissions((await api.permissionHistory(user.id)) ?? []);
        }
      } catch (error) {
        Alert.alert('Error', error instanceof ApiError ? error.message : 'No se pudieron cargar los permisos.');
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

  const updateStatus = async (permission: Permission, status: string) => {
    setBusyId(permission.id);
    try {
      await api.updatePermission(permission.id, { status });
      await load(false);
    } catch (error) {
      Alert.alert('Error', error instanceof ApiError ? error.message : 'No se pudo actualizar.');
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = (permission: Permission) => {
    Alert.alert('Eliminar permiso', '¿Deseas eliminar este permiso? Esta acción no se puede deshacer.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deletePermission(permission.id);
            await load(false);
          } catch (error) {
            Alert.alert('Error', error instanceof ApiError ? error.message : 'No se pudo eliminar.');
          }
        },
      },
    ]);
  };

  const statusButtons: { label: string; status: string; variant?: 'primary' | 'secondary' | 'danger' }[] = [
    { label: 'Pendiente', status: 'pending', variant: 'secondary' },
    { label: 'Aprobar', status: 'approved' },
    { label: 'Rechazar', status: 'rejected', variant: 'danger' },
  ];

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={permissions}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(false); }} />}
        ListHeaderComponent={
          <AppButton
            title={isAdmin ? 'Nuevo permiso' : 'Solicitar permiso'}
            icon="add"
            onPress={() => router.push('/(admin)/permission-form')}
            style={styles.newButton}
          />
        }
        ListEmptyComponent={loading ? null : <EmptyState message="No hay permisos registrados." />}
        renderItem={({ item }) => (
          <Card>
            <View style={styles.cardHeader}>
              <View style={styles.cardTitle}>
                <ThemedText type="defaultSemiBold">
                  {isAdmin ? userNames.get(item.user_id) ?? 'Usuario' : user?.full_name}
                </ThemedText>
                <ThemedText style={styles.meta}>
                  {item.type} · {formatDate(item.start_date)} → {formatDate(item.end_date)}
                </ThemedText>
              </View>
              <StatusBadge status={item.status} />
            </View>
            {isAdmin ? (
              <View style={styles.actions}>
                {statusButtons.map((button) => (
                  <AppButton
                    key={button.status}
                    title={button.label}
                    variant={button.variant}
                    loading={busyId === item.id}
                    onPress={() => updateStatus(item, button.status)}
                    style={styles.actionButton}
                  />
                ))}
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
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  cardTitle: { flex: 1, gap: 2 },
  meta: { opacity: 0.6, fontSize: 13 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' },
  actionButton: { flex: 1, minHeight: 42 },
});
