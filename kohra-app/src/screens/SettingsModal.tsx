import React from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing } from '../theme/tokens';
import { DiamondTrim } from '../components/TruckArt';
import { getApiBase } from '../services/config';

interface Props {
  visible: boolean;
  serverBase: string;
  onChangeServerBase: (val: string) => void;
  onEditProfile: () => void;
  onClose: () => void;
}

export function SettingsModal({
  visible,
  serverBase,
  onChangeServerBase,
  onEditProfile,
  onClose,
}: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <DiamondTrim height={7} />
          <View style={styles.inner}>
            <View style={styles.header}>
              <Text style={styles.title}>Settings</Text>
              <Pressable onPress={onClose} style={styles.closeBtn}>
                <Ionicons name="close" size={18} color={Colors.ink} />
              </Pressable>
            </View>

            <View style={{ gap: 6 }}>
              <Text style={styles.label}>SERVER URL</Text>
              <TextInput
                value={serverBase || getApiBase()}
                onChangeText={onChangeServerBase}
                autoCapitalize="none"
                style={styles.input}
              />
            </View>

            <Pressable
              onPress={() => {
                onEditProfile();
                onClose();
              }}
              style={styles.btn}
            >
              <Ionicons name="person-outline" size={16} color={Colors.ink} />
              <Text style={styles.btnText}>Edit Profile / Permissions</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(31,36,33,0.42)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.md,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  inner: { padding: Spacing.md, gap: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 17, fontWeight: '800', color: Colors.ink },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 10.5, fontWeight: '800', letterSpacing: 1, color: Colors.tealDark },
  input: {
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: Colors.ink,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.pill,
    paddingVertical: 11,
  },
  btnText: { fontSize: 13, fontWeight: '700', color: Colors.ink },
});
