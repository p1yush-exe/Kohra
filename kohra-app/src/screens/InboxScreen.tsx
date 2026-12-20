import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { InboxRequest } from '../types';
import { Colors, Radius, Shadows, Spacing } from '../theme/tokens';
import { DiamondTrim } from '../components/TruckArt';

interface Props {
  requests: InboxRequest[];
  totalSuppressed: number;
  onBack: () => void;
  onAcceptCall: (req: InboxRequest, mode: 'voice' | 'walkie') => void;
  onDismiss: (id: string) => void;
}

export function InboxScreen({
  requests,
  totalSuppressed,
  onBack,
  onAcceptCall,
  onDismiss,
}: Props) {
  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={20} color={Colors.ink} />
        </Pressable>
        <Text style={styles.title}>Inbox</Text>
        <View style={styles.guardPill}>
          <Ionicons name="shield-checkmark" size={12} color={Colors.tealDark} />
          <Text style={styles.guardText}>{totalSuppressed} muted</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {requests.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="mail-open-outline" size={34} color={Colors.inkTertiary} />
            <Text style={styles.emptyTitle}>All quiet</Text>
          </View>
        ) : (
          requests.map((req) => (
            <View key={req.id} style={[styles.card, Shadows.card]}>
              <View style={styles.top}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{req.senderName}</Text>
                  <Text style={styles.meta}>
                    {req.senderHandle} · {req.distanceMeters}m
                  </Text>
                </View>
                {req.suppressedCount > 0 && (
                  <View style={styles.mutedChip}>
                    <Text style={styles.mutedText}>×{req.suppressedCount} muted</Text>
                  </View>
                )}
              </View>

              <Text style={styles.msg}>{req.message}</Text>

              {req.status === 'pending' && (
                <View style={styles.actions}>
                  <Pressable
                    onPress={() => onAcceptCall(req, 'voice')}
                    style={[styles.btn, { backgroundColor: Colors.teal }]}
                  >
                    <Ionicons name="call" size={14} color={Colors.surface} />
                    <Text style={styles.btnLight}>Call</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => onAcceptCall(req, 'walkie')}
                    style={[styles.btn, { backgroundColor: Colors.cobalt }]}
                  >
                    <Ionicons name="radio" size={14} color={Colors.surface} />
                    <Text style={styles.btnLight}>Walkie</Text>
                  </Pressable>
                  <Pressable onPress={() => onDismiss(req.id)} style={[styles.btn, styles.btnMuted]}>
                    <Text style={styles.btnDark}>Ignore</Text>
                  </Pressable>
                </View>
              )}
            </View>
          ))
        )}
      </ScrollView>

      <DiamondTrim height={7} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.canvas },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 16, fontWeight: '800', color: Colors.ink },
  guardPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.tealSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  guardText: { fontSize: 11, fontWeight: '700', color: Colors.tealDark },
  content: { padding: Spacing.md, gap: 10, flexGrow: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  emptyTitle: { fontSize: 14, fontWeight: '700', color: Colors.inkSecondary },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 8,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontSize: 15, fontWeight: '800', color: Colors.ink },
  meta: { fontSize: 11.5, color: Colors.inkSecondary },
  mutedChip: {
    backgroundColor: Colors.vermilionSoft,
    borderRadius: Radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  mutedText: { fontSize: 10, fontWeight: '800', color: Colors.vermilionDark },
  msg: { fontSize: 13.5, color: Colors.ink },
  actions: { flexDirection: 'row', gap: 8, marginTop: 2 },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: Radius.pill,
  },
  btnMuted: {
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  btnLight: { color: Colors.surface, fontSize: 12.5, fontWeight: '700' },
  btnDark: { color: Colors.ink, fontSize: 12.5, fontWeight: '700' },
});
