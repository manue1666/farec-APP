import { Ionicons } from '@expo/vector-icons';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardTypeOptions,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';

const ACCENT = '#0a7ea4';
const DANGER = '#e11d48';

export function AppButton({
  title,
  onPress,
  loading,
  disabled,
  variant = 'primary',
  icon,
  style,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
  icon?: keyof typeof Ionicons.glyphMap;
  style?: StyleProp<ViewStyle>;
}) {
  const isDisabled = disabled || loading;
  const textColor = useThemeColor({}, 'text');
  const secondaryBg = useThemeColor({ light: '#e2e8f0', dark: '#334155' }, 'background');
  const backgroundColor =
    variant === 'primary' ? ACCENT : variant === 'danger' ? DANGER : secondaryBg;
  const color = variant === 'secondary' ? textColor : '#fff';

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor },
        (pressed || isDisabled) && styles.buttonDim,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <View style={styles.buttonContent}>
          {icon ? <Ionicons name={icon} size={20} color={color} /> : null}
          <Text style={[styles.buttonText, { color }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function FormInput({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  autoCapitalize,
  editable = true,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  editable?: boolean;
}) {
  const bg = useThemeColor({ light: '#f1f5f9', dark: '#1e293b' }, 'background');
  const textColor = useThemeColor({}, 'text');
  const placeholderColor = useThemeColor({ light: '#94a3b8', dark: '#64748b' }, 'icon');

  return (
    <View style={styles.field}>
      <ThemedText type="defaultSemiBold" style={styles.label}>
        {label}
      </ThemedText>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={placeholderColor}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        editable={editable}
        style={[styles.input, { backgroundColor: bg, color: textColor }]}
      />
    </View>
  );
}

export interface SelectOption {
  label: string;
  value: string;
}

export function FormSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const bg = useThemeColor({ light: '#f1f5f9', dark: '#1e293b' }, 'background');
  const textColor = useThemeColor({}, 'text');
  const tint = useThemeColor({}, 'tint');
  const selected = options.find((option) => option.value === value);
  const overlay = useThemeColor({ light: 'rgba(0,0,0,0.4)', dark: 'rgba(0,0,0,0.6)' }, 'background');

  const renderItem = useCallback(
    ({ item }: { item: SelectOption }) => (
      <Pressable
        style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
        onPress={() => {
          onChange(item.value);
          setOpen(false);
        }}>
        <ThemedText style={item.value === value ? { fontWeight: '700', color: tint } : undefined}>
          {item.label}
        </ThemedText>
      </Pressable>
    ),
    [value, onChange, tint],
  );

  return (
    <View style={styles.field}>
      <ThemedText type="defaultSemiBold" style={styles.label}>
        {label}
      </ThemedText>
      <Pressable
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.input, { backgroundColor: bg }, pressed && styles.buttonDim]}>
        <View style={styles.selectRow}>
          <Text style={{ color: textColor }}>{selected?.label ?? 'Seleccionar…'}</Text>
          <Ionicons name="chevron-down" size={18} color={textColor} />
        </View>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={[styles.overlay, { backgroundColor: overlay }]} onPress={() => setOpen(false)}>
          <ThemedView style={styles.sheet}>
            <ThemedText type="subtitle" style={styles.sheetTitle}>
              {label}
            </ThemedText>
            <FlatList data={options} keyExtractor={(item) => item.value} renderItem={renderItem} />
          </ThemedView>
        </Pressable>
      </Modal>
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const bg = useThemeColor({ light: '#ffffff', dark: '#1c2126' }, 'background');
  const border = useThemeColor({ light: '#e2e8f0', dark: '#2a2f36' }, 'background');
  return <View style={[styles.card, { backgroundColor: bg, borderColor: border }, style]}>{children}</View>;
}

export function EmptyState({ message }: { message: string }) {
  return (
    <View style={styles.empty}>
      <ThemedText style={{ textAlign: 'center', opacity: 0.6 }}>{message}</ThemedText>
    </View>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const bg =
    normalized === 'approved' || normalized === 'completed'
      ? '#dcfce7'
      : normalized === 'pending'
        ? '#fef9c3'
        : '#fee2e2';
  const color =
    normalized === 'approved' || normalized === 'completed'
      ? '#15803d'
      : normalized === 'pending'
        ? '#a16207'
        : '#b91c1c';
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color }]}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  buttonDim: { opacity: 0.6 },
  buttonContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  buttonText: { fontSize: 16, fontWeight: '700' },
  field: { marginBottom: 16 },
  label: { marginBottom: 6 },
  input: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#cbd5e1',
    paddingHorizontal: 14,
    fontSize: 16,
  },
  selectRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flex: 1 },
  overlay: { flex: 1, justifyContent: 'center', padding: 24 },
  sheet: {
    borderRadius: 16,
    padding: 16,
    maxHeight: 420,
  },
  sheetTitle: { marginBottom: 12 },
  option: { paddingVertical: 14, paddingHorizontal: 8, borderRadius: 10 },
  optionPressed: { opacity: 0.6 },
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    marginBottom: 12,
  },
  empty: { alignItems: 'center', paddingVertical: 48 },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 12, fontWeight: '700', textTransform: 'capitalize' },
});
