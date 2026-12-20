import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HazardType, LanguageCode } from '../types';
import { Colors, Radius, Shadows, Spacing } from '../theme/tokens';
import { DiamondTrim } from './TruckArt';

const CATEGORIES: { type: HazardType; label: string; icon: string; color: string }[] = [
  { type: 'fog', label: 'Fog', icon: 'cloud', color: Colors.vermilion },
  { type: 'accident', label: 'Crash', icon: 'warning', color: Colors.vermilionDark },
  { type: 'slow_traffic', label: 'Traffic', icon: 'car', color: Colors.marigold },
  { type: 'road_block', label: 'Blocked', icon: 'ban', color: Colors.cobalt },
  { type: 'slippery', label: 'Slippery', icon: 'water', color: Colors.cobaltDark },
  { type: 'clear', label: 'Clear', icon: 'sunny', color: Colors.teal },
];

const LANGS: { code: LanguageCode; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'hi', label: 'हिं' },
  { code: 'pa', label: 'ਪੰ' },
  { code: 'mr', label: 'म' },
];

interface Props {
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  onSubmitReport: (payload: { type: HazardType; note: string; language: LanguageCode }) => Promise<void>;
}

export function ReportButton({ language, onChangeLanguage, onSubmitReport }: Props) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<HazardType>('fog');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async () => {
    setBusy(true);
    try {
      await onSubmitReport({
        type: selected,
        note: note.trim() || CATEGORIES.find((c) => c.type === selected)?.label || 'Alert',
        language,
      });
      setNote('');
      setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.outerRing}>
        <View style={styles.midRing}>
          <Pressable
            onPress={() => setOpen(true)}
            style={({ pressed }) => [
              styles.button,
              Shadows.reportBtn,
              pressed && styles.buttonPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Report fog or incident"
          >
            <Ionicons name="mic" size={34} color={Colors.surface} />
            <Text style={styles.btnText}>REPORT</Text>
            <Text style={styles.btnSub}>FOG · HAZARD</Text>
          </Pressable>
        </View>
      </View>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <DiamondTrim height={8} />
            <View style={styles.sheetBody}>
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>Report Hazard</Text>
                <Pressable onPress={() => setOpen(false)} style={styles.closeBtn}>
                  <Ionicons name="close" size={18} color={Colors.ink} />
                </Pressable>
              </View>

              <View style={styles.langRow}>
                {LANGS.map((l) => (
                  <Pressable
                    key={l.code}
                    onPress={() => onChangeLanguage(l.code)}
                    style={[styles.langChip, language === l.code && styles.langActive]}
                  >
                    <Text style={[styles.langText, language === l.code && { color: Colors.surface }]}>
                      {l.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.grid}>
                {CATEGORIES.map((c) => {
                  const active = selected === c.type;
                  return (
                    <Pressable
                      key={c.type}
                      onPress={() => setSelected(c.type)}
                      style={[
                        styles.cat,
                        active && { borderColor: c.color, backgroundColor: Colors.marigoldSoft },
                      ]}
                    >
                      <Ionicons name={c.icon as any} size={20} color={c.color} />
                      <Text style={styles.catLabel}>{c.label}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder="Short note (optional)"
                placeholderTextColor={Colors.inkTertiary}
                style={styles.input}
              />

              <Pressable onPress={send} disabled={busy} style={styles.submit}>
                <Text style={styles.submitText}>{busy ? 'Sending…' : 'Broadcast Alert'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerRing: {
    width: 214,
    height: 214,
    borderRadius: 107,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  midRing: {
    width: 186,
    height: 186,
    borderRadius: 93,
    borderWidth: 2,
    borderColor: Colors.marigoldBorder,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    width: 158,
    height: 158,
    borderRadius: 79,
    backgroundColor: Colors.vermilion,
    borderWidth: 4,
    borderColor: Colors.marigoldBright,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  buttonPressed: {
    transform: [{ scale: 0.95 }],
    backgroundColor: Colors.vermilionDark,
  },
  btnText: {
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: 1.8,
    color: Colors.surface,
    marginTop: 2,
  },
  btnSub: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.1,
    color: Colors.marigoldSoft,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(31,36,33,0.42)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    overflow: 'hidden',
  },
  sheetBody: {
    padding: Spacing.md,
    gap: 12,
    paddingBottom: Spacing.lg,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: Colors.ink },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langRow: { flexDirection: 'row', gap: 8 },
  langChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.canvas,
  },
  langActive: { backgroundColor: Colors.teal, borderColor: Colors.teal },
  langText: { fontSize: 12, fontWeight: '700', color: Colors.inkSecondary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cat: {
    width: '31%',
    flexGrow: 1,
    backgroundColor: Colors.canvas,
    borderWidth: 1.2,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 4,
  },
  catLabel: { fontSize: 12, fontWeight: '700', color: Colors.ink },
  input: {
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.ink,
  },
  submit: {
    backgroundColor: Colors.vermilion,
    borderRadius: Radius.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitText: { color: Colors.surface, fontSize: 15, fontWeight: '800' },
});
