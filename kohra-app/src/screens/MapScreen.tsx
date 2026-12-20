import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CorridorCache, DriverProfile, HazardReport } from '../types';
import { Colors, Radius, Shadows, Spacing } from '../theme/tokens';
import { DiamondTrim } from '../components/TruckArt';
import { MapCanvas } from '../components/MapCanvas';

interface Props {
  self: DriverProfile;
  users: DriverProfile[];
  hazards: HazardReport[];
  corridorCache: CorridorCache;
  onBack: () => void;
  onStartCall: (peer: DriverProfile, mode: 'voice' | 'walkie') => void;
  onRequestChat: (peer: DriverProfile) => Promise<string>;
}

export function MapScreen({
  self,
  users,
  hazards,
  corridorCache,
  onBack,
  onStartCall,
  onRequestChat,
}: Props) {
  const others = users.filter((u) => u.id !== self.id);
  const [selectedId, setSelectedId] = useState<string | null>(others[0]?.id || null);
  const [notice, setNotice] = useState<string | null>(null);

  const selected = others.find((u) => u.id === selectedId) || others[0] || null;

  const handleChat = async (peer: DriverProfile) => {
    const res = await onRequestChat(peer);
    setNotice(res);
    setTimeout(() => setNotice(null), 2600);
  };

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={20} color={Colors.ink} />
        </Pressable>
        <Text style={styles.title}>Nearby Map</Text>
        <View style={styles.countPill}>
          <Text style={styles.countText}>{others.length} live</Text>
        </View>
      </View>

      <View style={styles.body}>
        <MapCanvas
          self={self}
          users={users}
          hazards={hazards}
          corridorCache={corridorCache}
          selectedUserId={selected?.id || null}
          onSelectUser={(u) => setSelectedId(u.id)}
        />

        {notice && (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        )}

        {/* Compact Peer Card (Zero Scroll) */}
        {selected ? (
          <View style={[styles.sheet, Shadows.card]}>
            <View style={styles.peerTop}>
              <View style={styles.avatar}>
                <Ionicons name="person" size={18} color={Colors.tealDark} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.peerName}>{selected.name}</Text>
                <Text style={styles.peerMeta}>
                  {selected.handle} · {selected.vehicle}
                </Text>
              </View>
              <View style={styles.distBadge}>
                <Text style={styles.distText}>
                  {selected.distanceMeters !== null && selected.distanceMeters !== undefined
                    ? selected.distanceMeters < 1000
                      ? `${selected.distanceMeters}m`
                      : `${(selected.distanceMeters / 1000).toFixed(1)}km`
                    : 'Nearby'}
                </Text>
              </View>
            </View>

            <View style={styles.btnRow}>
              <Pressable
                onPress={() => onStartCall(selected, 'voice')}
                style={[styles.btn, { backgroundColor: Colors.teal }]}
              >
                <Ionicons name="call" size={15} color={Colors.surface} />
                <Text style={styles.btnLight}>Call</Text>
              </Pressable>
              <Pressable
                onPress={() => onStartCall(selected, 'walkie')}
                style={[styles.btn, { backgroundColor: Colors.cobalt }]}
              >
                <Ionicons name="radio" size={15} color={Colors.surface} />
                <Text style={styles.btnLight}>Walkie</Text>
              </Pressable>
              <Pressable onPress={() => handleChat(selected)} style={[styles.btn, styles.btnMuted]}>
                <Ionicons name="chatbubble-outline" size={15} color={Colors.ink} />
                <Text style={styles.btnDark}>Chat</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Ionicons name="people-outline" size={26} color={Colors.inkTertiary} />
            <Text style={styles.emptyTitle}>No other users online yet</Text>
            <Text style={styles.emptySub}>Open Kohra on another device to connect</Text>
          </View>
        )}
      </View>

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
  countPill: {
    backgroundColor: Colors.tealSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  countText: { fontSize: 11, fontWeight: '700', color: Colors.tealDark },
  body: {
    flex: 1,
    padding: Spacing.md,
    justifyContent: 'space-between',
    gap: 12,
  },
  notice: {
    backgroundColor: Colors.tealSoft,
    borderRadius: Radius.pill,
    paddingVertical: 7,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  noticeText: { fontSize: 12, fontWeight: '700', color: Colors.tealDark },
  sheet: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 12,
  },
  peerTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  peerName: { fontSize: 15, fontWeight: '800', color: Colors.ink },
  peerMeta: { fontSize: 12, color: Colors.inkSecondary },
  distBadge: {
    backgroundColor: Colors.cobaltSoft,
    borderRadius: Radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  distText: { fontSize: 11, fontWeight: '800', color: Colors.cobaltDark },
  btnRow: { flexDirection: 'row', gap: 8 },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 11,
    borderRadius: Radius.pill,
  },
  btnMuted: {
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  btnLight: { color: Colors.surface, fontSize: 13, fontWeight: '700' },
  btnDark: { color: Colors.ink, fontSize: 13, fontWeight: '700' },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 20,
    alignItems: 'center',
    gap: 4,
  },
  emptyTitle: { fontSize: 14, fontWeight: '700', color: Colors.ink },
  emptySub: { fontSize: 12, color: Colors.inkSecondary },
});
