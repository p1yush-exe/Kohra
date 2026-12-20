import { Platform } from 'react-native';
import { DriverProfile, RadioPacket } from '../types';
import { kohraApi } from './api';
import { RADIO_MAX_RANGE_METERS } from './config';
import { playRadioChirp } from './audioFeedback';

export interface RadioSessionStatus {
  mode: 'live-relay' | 'p2p-radio';
  frequencyLabel: string;
  rangeMeters: number;
  signalStrength: 'Strong' | 'Fair' | 'Weak' | 'Out of range';
}

export function getRadioStatusForPeer(peer: DriverProfile, offlineMode: boolean): RadioSessionStatus {
  const dist = peer.distanceMeters ?? 120;
  let signalStrength: RadioSessionStatus['signalStrength'] = 'Strong';
  if (dist > RADIO_MAX_RANGE_METERS) signalStrength = 'Out of range';
  else if (dist > 380) signalStrength = 'Weak';
  else if (dist > 250) signalStrength = 'Fair';

  return {
    mode: offlineMode ? 'p2p-radio' : 'live-relay',
    frequencyLabel: offlineMode ? 'P2P Radio · 446.06 MHz' : 'Live Radio · 446.06 MHz',
    rangeMeters: RADIO_MAX_RANGE_METERS,
    signalStrength,
  };
}

let activeRecorder: MediaRecorder | null = null;
let recordedChunks: Blob[] = [];

export async function startPttRecording(peer: DriverProfile, selfId: string, selfName: string) {
  playRadioChirp('ptt_start');
  kohraApi.sendWs('radio:ptt_start', { fromId: selfId, fromName: selfName, toId: peer.id });

  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordedChunks = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) recordedChunks.push(e.data);
      };
      rec.start();
      activeRecorder = rec;
    } catch {
      activeRecorder = null;
    }
  }
}

export async function stopPttRecordingAndSend(
  peer: DriverProfile,
  selfId: string,
  selfName: string
): Promise<RadioPacket> {
  playRadioChirp('ptt_end');

  let audioBase64: string | null = null;
  let mimeType = 'audio/webm';

  if (activeRecorder && activeRecorder.state !== 'inactive') {
    const rec = activeRecorder;
    activeRecorder = null;
    audioBase64 = await new Promise<string | null>((resolve) => {
      rec.onstop = () => {
        try {
          mimeType = rec.mimeType || 'audio/webm';
          const blob = new Blob(recordedChunks, { type: mimeType });
          rec.stream.getTracks().forEach((t) => t.stop());
          const reader = new FileReader();
          reader.onloadend = () => {
            const res = String(reader.result || '');
            resolve(res.includes(',') ? res.split(',')[1] : null);
          };
          reader.readAsDataURL(blob);
        } catch {
          resolve(null);
        }
      };
      rec.stop();
    });
  }

  const pkt: RadioPacket = {
    id: `rad-${Date.now()}`,
    fromId: selfId,
    fromName: selfName,
    toId: peer.id,
    distanceMeters: peer.distanceMeters ?? 120,
    text: audioBase64 ? 'Voice clip' : 'PTT ping',
    channel: '446.06MHz',
    ts: Date.now(),
  };

  kohraApi.sendWs('radio:ptt_audio', {
    ...pkt,
    audioBase64,
    mimeType,
  });

  return pkt;
}

export function playIncomingRadioAudio(base64: string | null | undefined, mimeType = 'audio/webm') {
  if (Platform.OS !== 'web' || !base64 || typeof Audio === 'undefined') return;
  try {
    const audio = new Audio(`data:${mimeType};base64,${base64}`);
    audio.play().catch(() => {});
  } catch {
    // ignore autoplay restriction
  }
}
