import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { AppButton, Card, FormInput } from '@/components/form';
import { FaceCamera } from '@/components/face-camera';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MIN_FACE_IMAGES } from '@/constants/config';
import { api, ApiError, type ImageSource } from '@/lib/api';

const ACCENT = '#0a7ea4';

export default function UserFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [images, setImages] = useState<ImageSource[]>([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(isEdit);

  useEffect(() => {
    if (!id) return;
    api
      .listUsers()
      .then((users) => {
        const user = (users ?? []).find((candidate) => candidate.id === id);
        if (user) {
          setEmail(user.email);
          setFullName(user.full_name);
          setDepartment(user.department);
          setIsAdmin(user.is_admin);
        } else {
          Alert.alert('Error', 'Usuario no encontrado.');
          router.back();
        }
      })
      .catch((error) => {
        Alert.alert('Error', error instanceof ApiError ? error.message : 'No se pudo cargar el usuario.');
      })
      .finally(() => setLoading(false));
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
    const picked: ImageSource[] = result.assets.map((asset) => ({
      uri: asset.uri,
      name: asset.fileName ?? 'photo.jpg',
      type: asset.mimeType ?? 'image/jpeg',
    }));
    setImages((current) => [...current, ...picked]);
  };

  const removeImage = (uri: string) => {
    setImages((current) => current.filter((image) => image.uri !== uri));
  };

  const submit = async () => {
    if (!isEdit && images.length < MIN_FACE_IMAGES) {
      Alert.alert('Fotos insuficientes', `Se necesitan al menos ${MIN_FACE_IMAGES} fotos para entrenar el rostro.`);
      return;
    }
    if (!email.trim() || !fullName.trim() || !department.trim()) {
      Alert.alert('Campos incompletos', 'Completa email, nombre completo y departamento.');
      return;
    }
    setBusy(true);
    try {
      if (isEdit && id) {
        await api.updateUser(id, { email: email.trim(), full_name: fullName.trim(), department: department.trim(), is_admin: isAdmin });
        Alert.alert('Listo', 'Usuario actualizado correctamente.');
      } else {
        await api.createUser(
          { email: email.trim(), full_name: fullName.trim(), department: department.trim(), is_admin: isAdmin },
          images,
        );
        Alert.alert('Listo', 'Usuario creado. Ya puede iniciar sesión con su rostro.');
      }
      router.back();
    } catch (error) {
      Alert.alert('Error', error instanceof ApiError ? error.message : 'Ocurrió un problema inesperado.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <ThemedView style={styles.loading} />;
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Card>
          <FormInput label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="juan@example.com" />
          <FormInput label="Nombre completo" value={fullName} onChangeText={setFullName} placeholder="Juan Pérez" />
          <FormInput label="Departamento" value={department} onChangeText={setDepartment} placeholder="RRHH" />
          <Pressable style={styles.switchRow} onPress={() => setIsAdmin((value) => !value)}>
            <View style={{ flex: 1 }}>
              <ThemedText type="defaultSemiBold">Administrador</ThemedText>
              <ThemedText style={{ opacity: 0.6, fontSize: 13 }}>
                Podrá gestionar usuarios, permisos y horarios.
              </ThemedText>
            </View>
            <Switch value={isAdmin} onValueChange={setIsAdmin} trackColor={{ true: ACCENT }} />
          </Pressable>
        </Card>

        {!isEdit ? (
          <Card>
            <ThemedText type="subtitle" style={{ marginBottom: 8 }}>
              Fotos del rostro
            </ThemedText>
            <ThemedText style={styles.photoHint}>
              Se necesitan al menos {MIN_FACE_IMAGES} fotos para registrar el rostro.
            </ThemedText>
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
              {images.length} / {MIN_FACE_IMAGES} fotos
            </ThemedText>
            <View style={styles.grid}>
              {images.map((image) => (
                <View key={image.uri} style={styles.thumbWrap}>
                  <Image source={{ uri: image.uri }} style={styles.thumb} />
                  <Pressable style={styles.removeButton} onPress={() => removeImage(image.uri)}>
                    <Text style={styles.removeText}>×</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          </Card>
        ) : null}

        <AppButton
          title={busy ? 'Guardando…' : isEdit ? 'Guardar cambios' : 'Crear usuario'}
          onPress={submit}
          loading={busy}
        />
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loading: { flex: 1 },
  content: { padding: 16, gap: 16 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  photoHint: { opacity: 0.7, marginBottom: 12 },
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
