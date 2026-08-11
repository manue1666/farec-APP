import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppButton, Card } from '@/components/form';
import { FaceCamera } from '@/components/face-camera';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { api, ApiError, type ImageSource } from '@/lib/api';
import type { User } from '@/lib/types';

export default function UserDatasetScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [user, setUser] = useState<User | null>(null);
  const [images, setImages] = useState<ImageSource[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .listUsers()
      .then((users) => setUser((users ?? []).find((candidate) => candidate.id === id) ?? null))
      .catch((error) => {
        Alert.alert('Error', error instanceof ApiError ? error.message : 'No se pudo cargar el usuario.');
      });
  }, [id]);

  const pickFromGallery = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permiso requerido', 'Necesitamos acceso a tu galería para seleccionar fotos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      quality: 0.8,
    });
    if (result.canceled) return;
    setImages((current) => [
      ...current,
      ...result.assets.map((asset) => ({
        uri: asset.uri,
        name: asset.fileName ?? 'photo.jpg',
        type: asset.mimeType ?? 'image/jpeg',
      })),
    ]);
  };

  const submit = async () => {
    if (images.length === 0) {
      Alert.alert('Fotos insuficientes', 'Se necesita al menos una foto.');
      return;
    }
    setBusy(true);
    try {
      const result = await api.addFaceDataset(id, images);
      Alert.alert('Listo', `Se guardaron ${result.stored_samples} muestras faciales.`);
      router.back();
    } catch (error) {
      Alert.alert('Error', error instanceof ApiError ? error.message : 'Ocurrió un problema inesperado.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Card>
          <ThemedText type="subtitle">{user?.full_name ?? 'Cargando…'}</ThemedText>
          <ThemedText style={{ opacity: 0.7 }}>{user?.department}</ThemedText>
          <ThemedText style={styles.hint}>
            Agrega nuevas fotos del rostro para mejorar el reconocimiento. Captúralas o elige de la galería.
          </ThemedText>
        </Card>
        <Card>
          <FaceCamera
            onCapture={(uri) => setImages((current) => [...current, { uri }])}
            busy={busy}
            height={260}
            hint="Toma varias fotos desde distintos ángulos"
          />
          <AppButton
            title="Elegir de la galería"
            icon="images"
            variant="secondary"
            onPress={pickFromGallery}
            style={styles.galleryButton}
          />
          <ThemedText type="defaultSemiBold" style={styles.counter}>
            {images.length} fotos seleccionadas
          </ThemedText>
          <View style={styles.grid}>
            {images.map((image) => (
              <View key={image.uri} style={styles.thumbWrap}>
                <Image source={{ uri: image.uri }} style={styles.thumb} />
                <Pressable
                  style={styles.removeButton}
                  onPress={() => setImages((current) => current.filter((item) => item.uri !== image.uri))}>
                  <Text style={styles.removeText}>×</Text>
                </Pressable>
              </View>
            ))}
          </View>
        </Card>
        <AppButton title={busy ? 'Guardando…' : 'Guardar fotos'} onPress={submit} loading={busy} />
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 16 },
  hint: { opacity: 0.7, marginTop: 6 },
  galleryButton: { marginTop: 12 },
  counter: { marginTop: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  thumbWrap: { position: 'relative' },
  thumb: { width: 72, height: 72, borderRadius: 10 },
  removeButton: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#e11d48',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: { color: '#fff', fontSize: 14, lineHeight: 18, fontWeight: '700' },
});
