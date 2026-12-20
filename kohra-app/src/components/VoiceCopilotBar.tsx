import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius } from '../theme/tokens';
import { LanguageCode } from '../types';
import { speakAdvisory } from '../services/audioFeedback';

interface Props {
  advisory: string;
  language: LanguageCode;
}

export function VoiceCopilotBar({ advisory, language }: Props) {
  return (
    <Pressable
      onPress={() => speakAdvisory(advisory, language)}
      style={({ pressed }) => [styles.bar, pressed && { opacity: 0.85 }]}
    >
      <View style={styles.icon}>
        <Ionicons name="volume-medium" size={16} color={Colors.marigoldDark} />
      </View>
      <Text style={styles.text} numberOfLines={1}>
        {advisory}
      </Text>
      <Ionicons name="play-circle" size={22} color={Colors.marigold} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.marigoldSoft,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.marigoldBorder,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  icon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.ink,
  },
});
