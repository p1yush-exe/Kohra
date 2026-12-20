import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Rect, Text as SvgText } from 'react-native-svg';
import { CorridorCache, DriverProfile, HazardReport } from '../types';
import { Colors, Radius } from '../theme/tokens';

interface Props {
  self: DriverProfile;
  users: DriverProfile[];
  hazards: HazardReport[];
  corridorCache: CorridorCache;
  selectedUserId: string | null;
  onSelectUser: (user: DriverProfile) => void;
}

export function MapCanvas({
  self,
  users,
  hazards,
  corridorCache,
  selectedUserId,
  onSelectUser,
}: Props) {
  const width = 360;
  const height = 360;

  const others = users.filter((u) => u.id !== self.id);

  // Dynamically fit self + nearby users + hazards inside calm radar view
  const allLats = [self.lat, ...others.map((u) => u.lat), ...hazards.slice(0, 6).map((h) => h.lat)];
  const allLngs = [self.lng, ...others.map((u) => u.lng), ...hazards.slice(0, 6).map((h) => h.lng)];
  const latMin = Math.min(...allLats);
  const latMax = Math.max(...allLats);
  const lngMin = Math.min(...allLngs);
  const lngMax = Math.max(...allLngs);

  const latSpan = Math.max(0.02, (latMax - latMin) * 1.6);
  const lngSpan = Math.max(0.02, (lngMax - lngMin) * 1.6);
  const cLat = (latMin + latMax) / 2;
  const cLng = (lngMin + lngMax) / 2;

  const project = (lat: number, lng: number) => ({
    x: Math.max(28, Math.min(width - 28, ((lng - (cLng - lngSpan / 2)) / lngSpan) * width)),
    y: Math.max(28, Math.min(height - 32, (1 - (lat - (cLat - latSpan / 2)) / latSpan) * height)),
  });

  const selfPt = project(self.lat, self.lng);

  return (
    <View style={styles.wrap}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Rect x="0" y="0" width={width} height={height} fill="#F2EDE1" />

        {[60, 120, 180, 240, 300].map((v) => (
          <React.Fragment key={v}>
            <Line x1={v} y1={0} x2={v} y2={height} stroke="#E5DCC8" strokeWidth="1" />
            <Line x1={0} y1={v} x2={width} y2={v} stroke="#E5DCC8" strokeWidth="1" />
          </React.Fragment>
        ))}

        {/* 30m cache ring */}
        <Circle
          cx={selfPt.x}
          cy={selfPt.y}
          r={126}
          fill={Colors.tealSoft}
          fillOpacity={0.48}
          stroke={Colors.teal}
          strokeWidth={1.2}
          strokeDasharray="6 5"
        />

        {/* 500m P2P radio ring */}
        <Circle
          cx={selfPt.x}
          cy={selfPt.y}
          r={64}
          fill={Colors.cobaltSoft}
          fillOpacity={0.42}
          stroke={Colors.cobalt}
          strokeWidth={1.2}
          strokeDasharray="3 3"
        />

        {/* Hazards */}
        {hazards.slice(0, 8).map((h) => {
          const pt = project(h.lat, h.lng);
          const col = h.type === 'clear' ? Colors.teal : h.severity === 'high' ? Colors.vermilion : Colors.marigold;
          return (
            <React.Fragment key={h.id}>
              <Circle cx={pt.x} cy={pt.y} r={10} fill={col} opacity={0.18} />
              <Circle cx={pt.x} cy={pt.y} r={5.5} fill={col} stroke={Colors.surface} strokeWidth={1.6} />
            </React.Fragment>
          );
        })}

        {/* Self */}
        <Circle cx={selfPt.x} cy={selfPt.y} r={12} fill={Colors.teal} opacity={0.2} />
        <Circle cx={selfPt.x} cy={selfPt.y} r={7} fill={Colors.teal} stroke={Colors.surface} strokeWidth={2.5} />
        <SvgText x={selfPt.x} y={selfPt.y + 21} textAnchor="middle" fontSize="9.5" fontWeight="800" fill={Colors.tealDark}>
          YOU
        </SvgText>
      </Svg>

      {/* Real Connected Users Overlaid */}
      {others.map((u, idx) => {
        const pt = project(u.lat, u.lng);
        // Gentle spread if two friends sit at the exact same laptop GPS
        const offsetX = others.length > 1 && Math.abs(pt.x - selfPt.x) < 18 && Math.abs(pt.y - selfPt.y) < 18
          ? (idx % 2 === 0 ? -42 : 42)
          : 0;
        const offsetY = others.length > 1 && Math.abs(pt.x - selfPt.x) < 18 && Math.abs(pt.y - selfPt.y) < 18
          ? -38
          : 0;
        const selected = selectedUserId === u.id;
        return (
          <Pressable
            key={u.id}
            onPress={() => onSelectUser(u)}
            style={[
              styles.pin,
              {
                left: `${((pt.x + offsetX) / width) * 100}%` as any,
                top: `${((pt.y + offsetY) / height) * 100}%` as any,
              },
              selected && styles.pinSelected,
            ]}
          >
            <View style={[styles.liveDot, u.inRadioRange && { backgroundColor: Colors.cobalt }]} />
            <Text style={[styles.pinText, selected && { color: Colors.surface }]}>
              {u.name.split(' ')[0]}
            </Text>
          </Pressable>
        );
      })}

      {/* Minimal Legend */}
      <View style={styles.legend}>
        <Text style={styles.legendText}>30m cache · {corridorCache.radiusKm}km</Text>
        <Text style={styles.legendDot}>·</Text>
        <Text style={styles.legendText}>500m P2P</Text>
        <Text style={styles.legendDot}>·</Text>
        <Text style={styles.legendText}>{others.length} online</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: Radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: '#F2EDE1',
    position: 'relative',
  },
  pin: {
    position: 'absolute',
    transform: [{ translateX: -30 }, { translateY: -14 }],
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.cobalt,
    borderRadius: Radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  pinSelected: {
    backgroundColor: Colors.teal,
    borderColor: Colors.marigoldBright,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.teal,
  },
  pinText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.ink,
  },
  legend: {
    position: 'absolute',
    bottom: 8,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,253,248,0.92)',
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  legendText: { fontSize: 10.5, fontWeight: '600', color: Colors.inkSecondary },
  legendDot: { color: Colors.inkTertiary, fontSize: 11 },
});
