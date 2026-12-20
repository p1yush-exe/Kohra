import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PermissionState } from '../types';
import { Colors, Radius, Shadows, Spacing } from '../theme/tokens';
import { DiamondTrim, LotusCrest } from '../components/TruckArt';
import { requestAllPermissionsUpfront } from '../services/permissions';

interface Props {
  initialName: string;
  initialVehicle: string;
  permissions: PermissionState;
  onComplete: (profile: { name: string; vehicle: string; perms: PermissionState }) => void;
}

export function PermissionsScreen({ initialName, initialVehicle, permissions, onComplete }: Props) {
  const [name, setName] = useState(initialName);
  const [vehicle, setVehicle] = useState(initialVehicle);
  const [busy, setBusy] = useState(false);

  const canEnter = name.trim().length >= 2;

  const handleStart = async () => {
    if (!canEnter) return;
    setBusy(true);
    try {
      const perms = await requestAllPermissionsUpfront();
      onComplete({
        name: name.trim(),
        vehicle: vehicle.trim() || 'DL-01',
        perms,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <DiamondTrim height={9} />

      <View style={styles.inner}>
        {/* Brand Block */}
        <View style={styles.brand}>
          <LotusCrest size={76} />
          <Text style={styles.title}>Kohra</Text>
          <Text style={styles.deva}>कोहरा</Text>
        </View>

        {/* Real User Profile Card */}
        <View style={[styles.card, Shadows.card]}>
          <View style={styles.field}>
            <Text style={styles.label}>NAME</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Piyush"
              placeholderTextColor={Colors.inkTertiary}
              style={styles.input}
              maxLength={32}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>VEHICLE / PLATE</Text>
            <TextInput
              value={vehicle}
              onChangeText={setVehicle}
              placeholder="e.g. DL-01-AB-2026"
              placeholderTextColor={Colors.inkTertiary}
              style={styles.input}
              autoCapitalize="characters"
              maxLength={24}
            />
          </View>
        </View>

        {/* Compact Permission Status Row (Zero Tutorial Prose) */}
        <View style={styles.permStrip}>
          {[
            { k: 'location' as const, icon: 'location-outline', label: 'GPS' },
            { k: 'microphone' as const, icon: 'mic-outline', label: 'Mic' },
            { k: 'notifications' as const, icon: 'notifications-outline', label: 'Alerts' },
          ].map((p) => {
            const ok = permissions[p.k] === 'granted';
            return (
              <View key={p.k} style={[styles.permChip, ok && styles.permChipOk]}>
                <Ionicons
                  name={p.icon as any}
                  size={15}
                  color={ok ? Colors.tealDark : Colors.inkSecondary}
                />
                <Text style={[styles.permText, ok && { color: Colors.tealDark }]}>
                  {p.label}
                </Text>
              </View>
            );
          })}
        </View>

        <Pressable
          onPress={handleStart}
          disabled={!canEnter || busy}
          style={({ pressed }) => [
            styles.cta,
            Shadows.reportBtn,
            (!canEnter || busy) && styles.ctaDisabled,
            pressed && { transform: [{ scale: 0.98 }] },
          ]}
        >
          <Text style={styles.ctaText}>
            {busy ? 'Joining…' : 'Allow & Join Road'}
          </Text>
          <Ionicons name="arrow-forward" size={18} color={Colors.surface} />
        </Pressable>
      </View>

      <DiamondTrim height={7} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.canvas,
    justifyContent: 'space-between',
  },
  inner: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    justifyContent: 'center',
    gap: 20,
  },
  brand: {
    alignItems: 'center',
    gap: 2,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.8,
    color: Colors.ink,
    marginTop: 6,
  },
  deva: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.teal,
    letterSpacing: 1,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: 14,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.1,
    color: Colors.tealDark,
  },
  input: {
    backgroundColor: Colors.canvas,
    borderWidth: 1.2,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontWeight: '600',
    color: Colors.ink,
  },
  permStrip: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
  },
  permChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.pill,
    paddingVertical: 9,
  },
  permChipOk: {
    backgroundColor: Colors.tealSoft,
    borderColor: Colors.tealBorder,
  },
  permText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.inkSecondary,
  },
  cta: {
    backgroundColor: Colors.vermilion,
    borderRadius: Radius.pill,
    borderWidth: 2,
    borderColor: Colors.marigoldBright,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaDisabled: {
    opacity: 0.45,
  },
  ctaText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.surface,
    letterSpacing: 0.2,
  },
});
