import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { AppButton, Card, EmptyState } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { api, ApiError } from '@/lib/api';
import type { User } from '@/lib/types';

export default function UsersScreen() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      setUsers((await api.listUsers()) ?? []);
    } catch (error) {
      Alert.alert('Error', error instanceof ApiError ? error.message : 'No se pudieron cargar los usuarios.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const confirmDelete = (user: User) => {
    Alert.alert(
      'Eliminar usuario',
      `¿Deseas eliminar a ${user.full_name}? Se eliminarán también sus datos faciales.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.deleteUser(user.id);
              await load(false);
            } catch (error) {
              Alert.alert('Error', error instanceof ApiError ? error.message : 'No se pudo eliminar.');
            }
          },
        },
      ],
    );
  };

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={users}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(false); }} />}
        ListHeaderComponent={
          <AppButton
            title="Nuevo usuario"
            icon="person-add"
            onPress={() => router.push('/(admin)/user-form')}
            style={styles.newButton}
          />
        }
        ListEmptyComponent={loading ? null : <EmptyState message="No hay usuarios registrados." />}
        renderItem={({ item }) => (
          <Card>
            <View style={styles.cardHeader}>
              <View style={styles.cardTitle}>
                <ThemedText type="defaultSemiBold">{item.full_name}</ThemedText>
                <ThemedText style={styles.meta}>
                  {item.department}
                  {item.is_admin ? ' · Administrador' : ''}
                </ThemedText>
                <ThemedText style={styles.meta}>{item.email}</ThemedText>
              </View>
            </View>
            <View style={styles.actions}>
              <AppButton
                title="Editar"
                variant="secondary"
                onPress={() => router.push(`/(admin)/user-form?id=${item.id}`)}
                style={styles.actionButton}
              />
              <AppButton
                title="Fotos"
                variant="secondary"
                onPress={() => router.push(`/(admin)/user-dataset?id=${item.id}`)}
                style={styles.actionButton}
              />
              <AppButton
                title="Eliminar"
                variant="danger"
                onPress={() => confirmDelete(item)}
                style={styles.actionButton}
              />
            </View>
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
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardTitle: { flex: 1, gap: 2 },
  meta: { opacity: 0.6, fontSize: 13 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' },
  actionButton: { flex: 1, minHeight: 42 },
});
