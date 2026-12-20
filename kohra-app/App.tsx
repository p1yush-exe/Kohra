import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';

import {
  ActiveCall,
  AppScreen,
  CorridorCache,
  DriverProfile,
  HazardReport,
  HazardType,
  InboxRequest,
  LanguageCode,
  PermissionState,
  RadioPacket,
  WeatherInfo,
} from './src/types';
import { Colors, Radius, Spacing } from './src/theme/tokens';
import { kohraApi } from './src/services/api';
import { CACHE_INTERVAL_MINUTES } from './src/services/config';
import { buildLocalCorridorCache, saveCorridorCache } from './src/services/geoCache';
import { playRadioChirp } from './src/services/audioFeedback';
import { playIncomingRadioAudio } from './src/services/radioTransport';
import { showTalkRequestNotification } from './src/services/permissions';

import { PermissionsScreen } from './src/screens/PermissionsScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { MapScreen } from './src/screens/MapScreen';
import { InboxScreen } from './src/screens/InboxScreen';
import { CallScreen } from './src/screens/CallScreen';
import { SettingsModal } from './src/screens/SettingsModal';

const PROFILE_KEY = 'kohra:user-profile:v1';

const DEFAULT_WEATHER: WeatherInfo = {
  locationName: 'Locating…',
  district: '',
  tempC: 12,
  feelsLikeC: 12,
  humidityPct: 80,
  windKmh: 5,
  condition: 'Mist',
  visibilityMeters: 250,
  fogAlertLevel: 'medium',
  updatedAt: new Date().toISOString(),
  source: 'Live',
};

function makeUserId() {
  return `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('permissions');
  const [profileReady, setProfileReady] = useState(false);
  const [permissions, setPermissions] = useState<PermissionState>({
    location: 'undetermined',
    microphone: 'undetermined',
    notifications: 'undetermined',
  });
  const [self, setSelf] = useState<DriverProfile>({
    id: makeUserId(),
    name: '',
    handle: '',
    vehicle: '',
    lat: 28.6139,
    lng: 77.209,
    speedKmh: 0,
    headingDeg: 0,
    language: 'en',
  });
  const [weather, setWeather] = useState<WeatherInfo>(DEFAULT_WEATHER);
  const [users, setUsers] = useState<DriverProfile[]>([]);
  const [hazards, setHazards] = useState<HazardReport[]>([]);
  const [inbox, setInbox] = useState<InboxRequest[]>([]);
  const [radioLog, setRadioLog] = useState<RadioPacket[]>([]);
  const [totalSuppressed, setTotalSuppressed] = useState(0);
  const [advisory, setAdvisory] = useState('All clear');
  const [corridorCache, setCorridorCache] = useState<CorridorCache>(() =>
    buildLocalCorridorCache(28.6139, 77.209, 0, 0)
  );
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [wsConnected, setWsConnected] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [serverBase, setServerBase] = useState('');
  const [activeCall, setActiveCall] = useState<ActiveCall | null>(null);
  const [toast, setToast] = useState<{ text: string; tone: 'teal' | 'warn' | 'cobalt' } | null>(null);

  const { height: winH } = useWindowDimensions();
  const toastTimer = useRef<any>(null);

  const pushToast = useCallback((text: string, tone: 'teal' | 'warn' | 'cobalt' = 'teal') => {
    setToast({ text, tone });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2800);
  }, []);

  // Hide desktop scrollbars cleanly on web
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const styleId = 'kohra-phone-web-polish';
    if (document.getElementById(styleId)) return;
    const el = document.createElement('style');
    el.id = styleId;
    el.textContent = `
      .kohra-phone-viewport *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
      .kohra-phone-viewport * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
    `;
    document.head.appendChild(el);
  }, []);

  // Load saved real user profile on launch
  useEffect(() => {
    AsyncStorage.getItem(PROFILE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw) as DriverProfile;
          if (parsed?.id && parsed?.name) {
            setSelf(parsed);
            setScreen('home');
          }
        }
      })
      .catch(() => {})
      .finally(() => setProfileReady(true));
  }, []);

  // Acquire real GPS coordinates & live weather once inside app
  const syncLocationAndWeather = useCallback(async (userObj: DriverProfile) => {
    let lat = userObj.lat;
    let lng = userObj.lng;
    let speedKmh = userObj.speedKmh || 0;
    let headingDeg = userObj.headingDeg || 0;

    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.geolocation) {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 })
        );
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
        speedKmh = pos.coords.speed ? Math.max(0, Math.round(pos.coords.speed * 3.6)) : 0;
        headingDeg = pos.coords.heading || 0;
      } else if (Platform.OS !== 'web') {
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
        speedKmh = pos.coords.speed ? Math.max(0, Math.round(pos.coords.speed * 3.6)) : 0;
        headingDeg = pos.coords.heading || 0;
      }
    } catch {
      // Keep last known coordinates gracefully
    }

    const updated = { ...userObj, lat, lng, speedKmh, headingDeg };
    setSelf(updated);

    const cache = buildLocalCorridorCache(lat, lng, speedKmh, headingDeg, CACHE_INTERVAL_MINUTES);
    setCorridorCache(cache);
    saveCorridorCache(cache);

    kohraApi.sendWs('user:location', { id: updated.id, lat, lng, speedKmh, headingDeg });
    kohraApi
      .fetchWeather(lat, lng)
      .then((res) => {
        if (res?.weather) setWeather(res.weather);
      })
      .catch(() => {});
  }, []);

  // WebSocket live connection & real user presence
  useEffect(() => {
    if (!profileReady) return;
    kohraApi.setServerBase(serverBase);
    kohraApi.connectWs();

    const unsub = kohraApi.subscribe((event, payload) => {
      switch (event) {
        case 'ws:status':
          setWsConnected(Boolean(payload?.connected));
          break;
        case 'state:init':
          if (Array.isArray(payload?.users)) setUsers(payload.users);
          if (Array.isArray(payload?.hazards)) setHazards(payload.hazards);
          if (Array.isArray(payload?.inbox)) setInbox(payload.inbox);
          if (Array.isArray(payload?.radioLog)) setRadioLog(payload.radioLog);
          if (payload?.antiSpam) setTotalSuppressed(payload.antiSpam.totalSuppressed || 0);
          break;
        case 'users:updated':
          if (Array.isArray(payload?.users)) setUsers(payload.users);
          break;
        case 'hazard:created':
          if (payload?.hazard) {
            setHazards((prev) => [payload.hazard, ...prev.filter((h) => h.id !== payload.hazard.id)]);
          }
          if (payload?.advisory) setAdvisory(payload.advisory);
          break;
        case 'inbox:new':
          if (payload?.request) {
            setInbox((prev) => [payload.request, ...prev.filter((i) => i.id !== payload.request.id)]);
            playRadioChirp('notify');
            showTalkRequestNotification(payload.request.senderName, payload.request.message);
            pushToast(`${payload.request.senderName} wants to talk`, 'teal');
          }
          break;
        case 'inbox:suppressed':
          setTotalSuppressed((prev) => prev + 1);
          setInbox((prev) =>
            prev.map((item) =>
              item.id === payload?.existingRequestId
                ? { ...item, suppressedCount: payload.suppressedCount }
                : item
            )
          );
          break;
        case 'inbox:updated':
          if (payload?.request) {
            setInbox((prev) =>
              prev.map((item) => (item.id === payload.request.id ? payload.request : item))
            );
          }
          if (payload?.antiSpam) setTotalSuppressed(payload.antiSpam.totalSuppressed || 0);
          break;
        case 'call:start':
          if (payload?.fromUser) {
            playRadioChirp('notify');
            setActiveCall({
              peer: payload.fromUser,
              mode: payload.mode === 'walkie' ? 'walkie' : 'voice',
              direction: 'incoming',
              status: 'connected',
              startedAt: Date.now(),
              muted: false,
              speaker: true,
              offlineRadioSim: false,
            });
            setScreen('call');
          }
          break;
        case 'call:mode':
          if (payload?.mode) {
            setActiveCall((c) => (c ? { ...c, mode: payload.mode } : null));
          }
          break;
        case 'call:end':
          setActiveCall(null);
          setScreen('home');
          break;
        case 'radio:ptt_audio':
        case 'radio:ptt_end':
          if (payload) {
            setRadioLog((prev) => [...prev.slice(-19), payload]);
            playRadioChirp('ptt_end');
            playIncomingRadioAudio(payload.audioBase64, payload.mimeType);
            pushToast(`${payload.fromName} on radio`, 'cobalt');
          }
          break;
        default:
          break;
      }
    });

    return () => {
      unsub();
      kohraApi.disconnectWs();
    };
  }, [profileReady, serverBase, pushToast]);

  // Register real user once profile exists
  useEffect(() => {
    if (!profileReady || !self.name || screen === 'permissions') return;
    kohraApi.setJoinPayload(self);
    kohraApi.registerUser(self).catch(() => {});
    syncLocationAndWeather(self);

    const timer = setInterval(() => {
      syncLocationAndWeather(self);
    }, CACHE_INTERVAL_MINUTES * 60 * 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileReady, self.id, self.name, screen === 'permissions']);

  const unreadInboxCount = useMemo(
    () => inbox.filter((i) => i.status === 'pending').length,
    [inbox]
  );

  const handleCompleteOnboarding = async ({
    name,
    vehicle,
    perms,
  }: {
    name: string;
    vehicle: string;
    perms: PermissionState;
  }) => {
    const nextUser: DriverProfile = {
      ...self,
      id: self.id || makeUserId(),
      name,
      handle: vehicle,
      vehicle,
      language,
    };
    setPermissions(perms);
    setSelf(nextUser);
    await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(nextUser)).catch(() => {});
    setScreen('home');
  };

  const handleSubmitReport = async (payload: {
    type: HazardType;
    note: string;
    language: LanguageCode;
  }) => {
    try {
      await kohraApi.reportHazard({
        ...payload,
        lat: self.lat,
        lng: self.lng,
        reportedBy: self.name,
        reporterId: self.id,
      });
      pushToast('Alert sent', 'teal');
    } catch {
      pushToast('Offline — retry later', 'warn');
    }
  };

  const handleStartCall = (peer: DriverProfile, mode: 'voice' | 'walkie') => {
    setActiveCall({
      peer,
      mode,
      direction: 'outgoing',
      status: 'connected',
      startedAt: Date.now(),
      muted: false,
      speaker: true,
      offlineRadioSim: mode === 'walkie',
    });
    kohraApi.sendWs('call:start', { toId: peer.id, fromId: self.id, mode });
    setScreen('call');
  };

  const handleAcceptInboxCall = async (req: InboxRequest, mode: 'voice' | 'walkie') => {
    await kohraApi.respondInbox(req.id, self.id, 'accepted').catch(() => {});
    setInbox((prev) => prev.map((i) => (i.id === req.id ? { ...i, status: 'accepted' } : i)));
    const peer = users.find((u) => u.id === req.senderId) || {
      id: req.senderId,
      name: req.senderName,
      handle: req.senderHandle,
      vehicle: req.vehicle,
      lat: self.lat,
      lng: self.lng,
      speedKmh: 0,
      headingDeg: 0,
      language: 'en' as LanguageCode,
      distanceMeters: req.distanceMeters,
    };
    handleStartCall(peer, mode);
  };

  const handleDismissInbox = async (id: string) => {
    await kohraApi.respondInbox(id, self.id, 'dismissed').catch(() => {});
    setInbox((prev) => prev.map((i) => (i.id === id ? { ...i, status: 'dismissed' } : i)));
  };

  const renderScreen = () => {
    if (screen === 'permissions') {
      return (
        <PermissionsScreen
          initialName={self.name}
          initialVehicle={self.handle}
          permissions={permissions}
          onComplete={handleCompleteOnboarding}
        />
      );
    }

    if (screen === 'map') {
      return (
        <MapScreen
          self={self}
          users={users}
          hazards={hazards}
          corridorCache={corridorCache}
          onBack={() => setScreen('home')}
          onStartCall={handleStartCall}
          onRequestChat={async (peer) => {
            try {
              const res = await kohraApi.sendTalkRequest(self.id, peer.id, 'Want to talk?');
              return res.deduplicated ? 'Already sent (muted)' : `Sent to ${peer.name}`;
            } catch {
              return 'Could not reach server';
            }
          }}
        />
      );
    }

    if (screen === 'inbox') {
      return (
        <InboxScreen
          requests={inbox}
          totalSuppressed={totalSuppressed}
          onBack={() => setScreen('home')}
          onAcceptCall={handleAcceptInboxCall}
          onDismiss={handleDismissInbox}
        />
      );
    }

    if (screen === 'call' && activeCall) {
      return (
        <CallScreen
          call={activeCall}
          selfId={self.id}
          selfName={self.name}
          radioLog={radioLog}
          onToggleMode={(mode) => {
            setActiveCall((c) => (c ? { ...c, mode } : null));
            kohraApi.sendWs('call:mode', { toId: activeCall.peer.id, mode });
          }}
          onToggleMute={() => setActiveCall((c) => (c ? { ...c, muted: !c.muted } : null))}
          onToggleSpeaker={() => setActiveCall((c) => (c ? { ...c, speaker: !c.speaker } : null))}
          onLocalRadioSent={(pkt) => setRadioLog((prev) => [...prev.slice(-19), pkt])}
          onEnd={() => {
            kohraApi.sendWs('call:end', { toId: activeCall.peer.id });
            setActiveCall(null);
            setScreen('home');
          }}
        />
      );
    }

    return (
      <HomeScreen
        self={self}
        weather={weather}
        corridorCache={corridorCache}
        users={users}
        hazards={hazards}
        advisory={advisory}
        unreadInboxCount={unreadInboxCount}
        language={language}
        wsConnected={wsConnected}
        onChangeLanguage={setLanguage}
        onOpenInbox={() => setScreen('inbox')}
        onOpenMap={() => setScreen('map')}
        onOpenSettings={() => setSettingsOpen(true)}
        onRefreshCache={() => {
          syncLocationAndWeather(self);
          pushToast('Cache updated', 'teal');
        }}
        onSubmitReport={handleSubmitReport}
        onQuickWalkie={() => {
          const peer = users.find((u) => u.id !== self.id);
          if (peer) {
            handleStartCall(peer, 'walkie');
          } else {
            pushToast('Waiting for another user', 'warn');
            setScreen('map');
          }
        }}
      />
    );
  };

  const phoneBody = (
    <SafeAreaView style={styles.phoneScreen}>
      <StatusBar style="dark" />
      {renderScreen()}
      {toast && (
        <View
          style={[
            styles.toast,
            {
              backgroundColor:
                toast.tone === 'warn'
                  ? Colors.marigoldDark
                  : toast.tone === 'cobalt'
                    ? Colors.cobaltDark
                    : Colors.tealDark,
            },
          ]}
        >
          <Text style={styles.toastText}>{toast.text}</Text>
        </View>
      )}
      <SettingsModal
        visible={settingsOpen}
        serverBase={serverBase}
        onChangeServerBase={setServerBase}
        onEditProfile={() => setScreen('permissions')}
        onClose={() => setSettingsOpen(false)}
      />
    </SafeAreaView>
  );

  // Clean 9:19.5 smartphone frame on desktop web
  if (Platform.OS === 'web') {
    const availableH = Math.max(600, Math.min(winH - 28, 844));
    const phoneW = Math.round(availableH * (390 / 844));
    const nowLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    return (
      <View style={styles.webBackdrop}>
        <View style={[styles.phoneBezel, { width: phoneW + 14, height: availableH + 14 }]}>
          <View
            nativeID="kohra-phone-viewport"
            // @ts-ignore web className for scrollbar hiding
            className="kohra-phone-viewport"
            style={styles.phoneViewport}
          >
            <View style={styles.statusBar}>
              <Text style={styles.statusTime}>{nowLabel}</Text>
              <View style={styles.island} />
              <View style={styles.statusIcons}>
                <Ionicons name="cellular" size={11} color={Colors.ink} />
                <Ionicons name="wifi" size={11} color={Colors.ink} />
                <Ionicons name="battery-full" size={13} color={Colors.ink} />
              </View>
            </View>
            <View style={{ flex: 1 }}>{phoneBody}</View>
            <View style={styles.homeBarWrap}>
              <View style={styles.homeBar} />
            </View>
          </View>
        </View>
      </View>
    );
  }

  return phoneBody;
}

const styles = StyleSheet.create({
  phoneScreen: { flex: 1, backgroundColor: Colors.canvas, position: 'relative' },
  toast: {
    position: 'absolute',
    bottom: 22,
    alignSelf: 'center',
    borderRadius: Radius.pill,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  toastText: { color: Colors.surface, fontSize: 12, fontWeight: '700' },
  webBackdrop: {
    flex: 1,
    backgroundColor: '#E8E1D3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneBezel: {
    backgroundColor: '#191D1B',
    borderRadius: 44,
    padding: 7,
    borderWidth: 1.5,
    borderColor: '#3A413D',
    shadowColor: '#191D1B',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.25,
    shadowRadius: 36,
    elevation: 16,
  },
  phoneViewport: {
    flex: 1,
    borderRadius: 37,
    overflow: 'hidden',
    backgroundColor: Colors.canvas,
  },
  statusBar: {
    height: 28,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.canvas,
  },
  statusTime: { fontSize: 11, fontWeight: '700', color: Colors.ink, width: 42 },
  island: { width: 76, height: 18, borderRadius: 9, backgroundColor: '#191D1B' },
  statusIcons: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4, width: 42 },
  homeBarWrap: { height: 12, backgroundColor: Colors.canvas, alignItems: 'center', justifyContent: 'center' },
  homeBar: { width: 104, height: 4, borderRadius: 2, backgroundColor: 'rgba(31,36,33,0.2)' },
});
