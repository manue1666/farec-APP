import { CameraView, useCameraPermissions, type CameraCapturedPicture } from 'expo-camera';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { useThemeColor } from '@/hooks/use-theme-color';

interface Props {
  onCapture: (uri: string) => void;
  busy?: boolean;
  height?: number;
  hint?: string;
}

export function FaceCamera({ onCapture, busy, height = 320, hint }: Props) {
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const border = useThemeColor({ light: '#e2e8f0', dark: '#2a2f36' }, 'background');

  if (!permission) {
    return <View style={[styles.container, { height }]} />;
  }

  if (!permission.granted) {
    return (
      <View style={[styles.container, styles.permission, { height }]}>
        <Text style={styles.permissionText}>
          Necesitamos acceso a la cámara para reconocer tu rostro.
        </Text>
        <Pressable onPress={requestPermission} style={styles.permissionButton}>
          <Text style={styles.permissionButtonText}>Conceder permiso</Text>
        </Pressable>
      </View>
    );
  }

  const capture = async () => {
    if (!cameraRef.current || busy || !ready) return;
    try {
      const photo: CameraCapturedPicture | null = await cameraRef.current.takePictureAsync({
        quality: 0.8,
      });
      if (photo) onCapture(photo.uri);
    } catch {
      setError('No se pudo capturar la foto. Intenta de nuevo.');
    }
  };

  return (
    <View style={[styles.container, { height, borderColor: border }]}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing="front"
        mirror={false}
        animateShutter={false}
        onCameraReady={() => {
          setReady(true);
          setError(null);
        }}
        onMountError={() => setError('No se pudo iniciar la cámara. Intenta de nuevo.')}
      />
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable
        onPress={capture}
        disabled={busy || !ready}
        style={({ pressed }) => [
          styles.captureButton,
          (pressed || busy || !ready) && styles.captureDim,
        ]}>
        {busy ? <ActivityIndicator color="#fff" /> : <View style={styles.captureInner} />}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
  },
  permission: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 12,
  },
  permissionText: { textAlign: 'center', opacity: 0.8 },
  permissionButton: {
    backgroundColor: '#0a7ea4',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  permissionButtonText: { color: '#fff', fontWeight: '700' },
  hint: {
    position: 'absolute',
    top: 12,
    left: 0,
    right: 0,
    textAlign: 'center',
    color: '#fff',
    fontWeight: '600',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 4,
  },
  error: {
    position: 'absolute',
    bottom: 72,
    left: 0,
    right: 0,
    textAlign: 'center',
    color: '#fecaca',
    fontWeight: '600',
  },
  captureButton: {
    position: 'absolute',
    bottom: 16,
    alignSelf: 'center',
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureDim: { opacity: 0.6 },
  captureInner: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 4,
    borderColor: '#0a7ea4',
  },
});
