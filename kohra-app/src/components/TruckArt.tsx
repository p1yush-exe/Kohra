import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Polygon, Rect } from 'react-native-svg';
import { Colors } from '../theme/tokens';

const LOTUS_SOURCE = require('../../assets/truck-lotus.jpg');

/**
 * Refined painted lotus emblem (inspired by Indian truck-art lotus panels).
 */
export function LotusCrest({ size = 44 }: { size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: Colors.surface }}>
      <Image
        source={LOTUS_SOURCE}
        style={{ width: size * 1.48, height: size * 1.48, marginLeft: -size * 0.24, marginTop: -size * 0.24 }}
        resizeMode="cover"
      />
    </View>
  );
}

/**
 * Minimal geometric diamond ribbon ("Delhi–Mumbai" truck cab top border motif).
 * Crisp, symmetrical, calm — replaces cluttered cartoon patterns.
 */
export function DiamondTrim({ height = 8 }: { height?: number }) {
  const palette = [Colors.teal, Colors.marigoldBright, Colors.vermilion, Colors.cobalt];
  const count = 24;
  const cell = 360 / count;
  return (
    <View style={[styles.trim, { height }]} pointerEvents="none">
      <Svg width="100%" height={height} viewBox="0 0 360 12" preserveAspectRatio="none">
        <Rect x="0" y="0" width="360" height="12" fill={Colors.surfaceMuted} />
        {Array.from({ length: count }).map((_, i) => {
          const cx = i * cell + cell / 2;
          return (
            <Polygon
              key={i}
              points={`${cx},1 ${cx + cell * 0.42},6 ${cx},11 ${cx - cell * 0.42},6`}
              fill={palette[i % palette.length]}
            />
          );
        })}
      </Svg>
    </View>
  );
}

/**
 * Thin calm hairline rule in marigold & teal (replaces heavy bumper stripes).
 */
export function FolkRule() {
  return (
    <View style={styles.folkRule} pointerEvents="none">
      <View style={[styles.ruleSeg, { backgroundColor: Colors.teal, flex: 2 }]} />
      <View style={[styles.ruleSeg, { backgroundColor: Colors.marigoldBright, flex: 1 }]} />
      <View style={[styles.ruleSeg, { backgroundColor: Colors.vermilion, flex: 1 }]} />
      <View style={[styles.ruleSeg, { backgroundColor: Colors.cobalt, flex: 1 }]} />
      <View style={[styles.ruleSeg, { backgroundColor: Colors.teal, flex: 2 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  trim: {
    width: '100%',
    overflow: 'hidden',
  },
  folkRule: {
    flexDirection: 'row',
    height: 3,
    width: '100%',
    overflow: 'hidden',
  },
  ruleSeg: {
    height: 3,
  },
});
