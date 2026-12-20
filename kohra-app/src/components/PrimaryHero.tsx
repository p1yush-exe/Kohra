import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CorridorCache, WeatherInfo } from '../types';
import { Colors, Radius, Shadows, Spacing } from '../theme/tokens';
import { FolkRule } from './TruckArt';
import { formatMinutesUntil } from '../services/geoCache';

interface Props {
  weather: WeatherInfo;
  corridorCache: CorridorCache;
  liveUserCount: number;
  radioCount: number;
  onOpenMap: () => void;
  onRefreshCache: () => void;
}

export function PrimaryHero({
  weather,
  corridorCache,
  liveUserCount,
  radioCount,
  onOpenMap,
  onRefreshCache,
}: Props) {
  const tone =
    weather.fogAlertLevel === 'high'
      ? { bg: Colors.vermilionSoft, text: Colors.vermilionDark, label: 'DENSE FOG' }
      : weather.fogAlertLevel === 'medium'
        ? { bg: Colors.marigoldSoft, text: Colors.marigoldDark, label: 'MIST' }
        : { bg: Colors.tealSoft, text: Colors.tealDark, label: 'CLEAR' };

  return (
    <View style={[styles.card, Shadows.card]}>
      <FolkRule />
      <View style={styles.body}>
        {/* Left: Location + Visibility + Weather */}
        <View style={styles.info}>
          <View style={styles.locRow}>
            <Ionicons name="location-sharp" size={13} color={Colors.teal} />
            <Text style={styles.locText} numberOfLines={1}>
              {weather.locationName}
            </Text>
          </View>

          <View style={styles.metricRow}>
            <Text style={styles.visMetric}>{weather.visibilityMeters}m</Text>
            <View style={[styles.tag, { backgroundColor: tone.bg }]}>
              <Text style={[styles.tagText, { color: tone.text }]}>{tone.label}</Text>
            </View>
          </View>

          <Text style={styles.metaLine}>
            {weather.tempC}°C · {weather.condition} · {weather.humidityPct}% RH
          </Text>

          {/* Compact 30-min cache pill */}
          <Pressable onPress={onRefreshCache} style={styles.cachePill}>
            <Ionicons name="download-outline" size={12} color={Colors.tealDark} />
            <Text style={styles.cacheText} numberOfLines={1}>
              30m cache · +{corridorCache.projectedDistanceKm}km · {formatMinutesUntil(corridorCache.nextRefreshAt)}
            </Text>
            <Ionicons name="refresh" size={11} color={Colors.inkTertiary} />
          </Pressable>
        </View>

        {/* Right: Clean Map Button beside weather */}
        <Pressable
          onPress={onOpenMap}
          style={({ pressed }) => [styles.mapBtn, pressed && styles.mapBtnPressed]}
          accessibilityLabel="Open nearby users map"
        >
          <Ionicons name="map-outline" size={24} color={Colors.surface} />
          <Text style={styles.mapLabel}>MAP</Text>
          <Text style={styles.mapCount}>
            {liveUserCount} live{radioCount > 0 ? ` · ${radioCount} P2P` : ''}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  body: {
    flexDirection: 'row',
    alignItems: 'stretch',
    padding: Spacing.md - 2,
    gap: 12,
  },
  info: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 4,
  },
  locRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  locText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.tealDark,
    flex: 1,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  visMetric: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -1,
    lineHeight: 36,
    color: Colors.ink,
    fontVariant: ['tabular-nums'],
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  tagText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  metaLine: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.inkSecondary,
  },
  cachePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginTop: 2,
    maxWidth: '100%',
  },
  cacheText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: Colors.inkSecondary,
    flexShrink: 1,
  },
  mapBtn: {
    width: 92,
    borderRadius: Radius.lg,
    backgroundColor: Colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 10,
  },
  mapBtnPressed: {
    backgroundColor: Colors.tealDark,
    transform: [{ scale: 0.97 }],
  },
  mapLabel: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: Colors.surface,
  },
  mapCount: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.tealSoft,
    textAlign: 'center',
  },
});
