import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ActiveCall, RadioPacket } from '../types';
import { Colors, Radius, Shadows, Spacing } from '../theme/tokens';
import { DiamondTrim, LotusCrest } from '../components/TruckArt';
import {
  getRadioStatusForPeer,
  startPttRecording,
  stopPttRecordingAndSend,
} from '../services/radioTransport';

interface Props {
  call: ActiveCall;
  selfId: string;
  selfName: string;
  radioLog: RadioPacket[];
  onToggleMode: (mode: 'voice' | 'walkie') => void;
  onToggleMute: () => void;
  onToggleSpeaker: () => void;
  onLocalRadioSent: (pkt: RadioPacket) => void;
  onEnd: () => void;
}

export function CallScreen({
  call,
  selfId,
  selfName,
  radioLog,
  onToggleMode,
  onToggleMute,
  onToggleSpeaker,
  onLocalRadioSent,
  onEnd,
}: Props) {
  const [sec, setSec] = useState(0);
  const [talking, setTalking] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setSec(Math.floor((Date.now() - call.startedAt) / 1000)), 1000);
    return () => clearInterval(id);
  }, [call.startedAt]);

  const mm = String(Math.floor(sec / 60)).padStart(2, '0');
  const ss = String(sec % 60).padStart(2, '0');
  const isWalkie = call.mode === 'walkie';
  const radio = getRadioStatusForPeer(call.peer, call.offlineRadioSim);
  const lastPacket = radioLog[radioLog.length - 1];

  const onPressIn = () => {
    setTalking(true);
    startPttRecording(call.peer, selfId, selfName);
  };

  const onPressOut = async () => {
    if (!talking) return;
    setTalking(false);
    const pkt = await stopPttRecordingAndSend(call.peer, selfId, selfName);
    onLocalRadioSent(pkt);
  };

  return (
    <View style={styles.root}>
      <DiamondTrim height={8} />

      {/* Segmented Switch */}
      <View style={styles.modeBar}>
        <Pressable
          onPress={() => onToggleMode('voice')}
          style={[styles.tab, !isWalkie && { backgroundColor: Colors.teal }]}
        >
          <Ionicons name="call" size={14} color={!isWalkie ? Colors.surface : Colors.inkSecondary} />
          <Text style={[styles.tabText, !isWalkie && { color: Colors.surface }]}>Call</Text>
        </Pressable>
        <Pressable
          onPress={() => onToggleMode('walkie')}
          style={[styles.tab, isWalkie && { backgroundColor: Colors.cobalt }]}
        >
          <Ionicons name="radio" size={14} color={isWalkie ? Colors.surface : Colors.inkSecondary} />
          <Text style={[styles.tabText, isWalkie && { color: Colors.surface }]}>Walkie Radio</Text>
        </Pressable>
      </View>

      {/* Center Stage (Zero Scroll) */}
      <View style={styles.stage}>
        <View style={styles.identity}>
          <LotusCrest size={78} />
          <Text style={styles.name}>{call.peer.name}</Text>
          <Text style={styles.meta}>
            {call.peer.handle} · {isWalkie ? radio.signalStrength : `${mm}:${ss}`}
          </Text>
        </View>

        {isWalkie ? (
          <View style={styles.walkieBox}>
            <Pressable
              onPressIn={onPressIn}
              onPressOut={onPressOut}
              style={[
                styles.ptt,
                Shadows.reportBtn,
                talking && { backgroundColor: Colors.vermilion, transform: [{ scale: 0.96 }] },
              ]}
            >
              <Ionicons name="mic" size={38} color={Colors.surface} />
              <Text style={styles.pttText}>{talking ? 'LIVE' : 'HOLD TO TALK'}</Text>
              <Text style={styles.pttSub}>{radio.frequencyLabel}</Text>
            </Pressable>

            {lastPacket && (
              <View style={styles.lastPill}>
                <Text style={styles.lastText} numberOfLines={1}>
                  {lastPacket.fromName}: {lastPacket.text || 'Audio'}
                </Text>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.ctrlRow}>
            <Pressable
              onPress={onToggleMute}
              style={[styles.ctrl, call.muted && { backgroundColor: Colors.teal }]}
            >
              <Ionicons
                name={call.muted ? 'mic-off' : 'mic'}
                size={24}
                color={call.muted ? Colors.surface : Colors.ink}
              />
              <Text style={[styles.ctrlText, call.muted && { color: Colors.surface }]}>Mute</Text>
            </Pressable>
            <Pressable
              onPress={onToggleSpeaker}
              style={[styles.ctrl, call.speaker && { backgroundColor: Colors.teal }]}
            >
              <Ionicons
                name="volume-high"
                size={24}
                color={call.speaker ? Colors.surface : Colors.ink}
              />
              <Text style={[styles.ctrlText, call.speaker && { color: Colors.surface }]}>Speaker</Text>
            </Pressable>
          </View>
        )}
      </View>

      <View style={styles.footer}>
        <Pressable onPress={onEnd} style={styles.endBtn}>
          <Ionicons name="call" size={22} color={Colors.surface} style={{ transform: [{ rotate: '135deg' }] }} />
          <Text style={styles.endText}>End</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.canvas },
  modeBar: {
    flexDirection: 'row',
    marginHorizontal: Spacing.md,
    marginTop: 14,
    padding: 4,
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: Radius.pill,
  },
  tabText: { fontSize: 13, fontWeight: '700', color: Colors.inkSecondary },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: Spacing.lg,
  },
  identity: { alignItems: 'center', gap: 6 },
  name: { fontSize: 24, fontWeight: '800', color: Colors.ink },
  meta: { fontSize: 13, fontWeight: '600', color: Colors.tealDark },
  walkieBox: { alignItems: 'center', gap: 14 },
  ptt: {
    width: 184,
    height: 184,
    borderRadius: 92,
    backgroundColor: Colors.cobalt,
    borderWidth: 5,
    borderColor: Colors.marigoldBright,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  pttText: { fontSize: 14, fontWeight: '900', letterSpacing: 1.2, color: Colors.surface },
  pttSub: { fontSize: 10, color: Colors.cobaltSoft },
  lastPill: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  lastText: { fontSize: 12, fontWeight: '600', color: Colors.inkSecondary },
  ctrlRow: { flexDirection: 'row', gap: 18 },
  ctrl: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  ctrlText: { fontSize: 11.5, fontWeight: '700', color: Colors.ink },
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: 20,
  },
  endBtn: {
    backgroundColor: Colors.vermilion,
    borderRadius: Radius.pill,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  endText: { color: Colors.surface, fontSize: 15, fontWeight: '800' },
});
