export type HazardType =
  | 'fog'
  | 'accident'
  | 'slow_traffic'
  | 'road_block'
  | 'slippery'
  | 'clear';

export type LanguageCode = 'en' | 'hi' | 'pa' | 'mr';

export type AppScreen = 'permissions' | 'home' | 'map' | 'inbox' | 'call';

export interface DriverProfile {
  id: string;
  name: string;
  handle: string;
  vehicle: string;
  route?: string;
  lat: number;
  lng: number;
  speedKmh: number;
  headingDeg: number;
  language: LanguageCode;
  radioReady?: boolean;
  inRadioRange?: boolean;
  distanceMeters?: number;
  lastMessage?: string;
  geohash?: string;
}

export interface HazardReport {
  id: string;
  type: HazardType;
  severity: 'low' | 'medium' | 'high';
  title: string;
  note: string;
  transcript?: string;
  lat: number;
  lng: number;
  geohash: string;
  reportedBy: string;
  reporterId: string;
  language: LanguageCode;
  confirmations: number;
  visibilityMeters: number;
  distanceMeters?: number;
  createdAt: number;
}

export interface CorridorCache {
  origin: { lat: number; lng: number };
  center: { lat: number; lng: number };
  speedKmh: number;
  headingDeg: number;
  horizonMinutes: number;
  projectedDistanceKm: number;
  radiusKm: number;
  geohash: string;
  cachedAt: string;
  nextRefreshAt: string;
  estimatedTileCount: number;
  estimatedSizeMb: number;
}

export interface WeatherInfo {
  locationName: string;
  district: string;
  tempC: number;
  feelsLikeC: number;
  humidityPct: number;
  windKmh: number;
  condition: string;
  visibilityMeters: number;
  fogAlertLevel: 'low' | 'medium' | 'high';
  updatedAt: string;
  source: string;
}

export interface InboxRequest {
  id: string;
  senderId: string;
  senderName: string;
  senderHandle: string;
  vehicle: string;
  message: string;
  channel: 'voice' | 'radio';
  distanceMeters: number;
  status: 'pending' | 'accepted' | 'dismissed' | 'reset';
  suppressedCount: number;
  lastBlockedMessage?: string;
  createdAt: number;
  notifiedAt: number;
}

export interface RadioPacket {
  id: string;
  fromId: string;
  fromName: string;
  toId?: string;
  distanceMeters?: number;
  text: string | null;
  channel: string;
  offlineMode?: boolean;
  ts: number;
}

export interface PermissionState {
  location: 'granted' | 'denied' | 'undetermined';
  microphone: 'granted' | 'denied' | 'undetermined';
  notifications: 'granted' | 'denied' | 'undetermined';
}

export interface ActiveCall {
  peer: DriverProfile;
  mode: 'voice' | 'walkie';
  direction: 'outgoing' | 'incoming';
  status: 'connecting' | 'connected' | 'ended';
  startedAt: number;
  muted: boolean;
  speaker: boolean;
  offlineRadioSim: boolean;
}

export interface ServerStatePayload {
  self: DriverProfile;
  weather: WeatherInfo;
  drivers: DriverProfile[];
  hazards: HazardReport[];
  inbox: InboxRequest[];
  corridorCache: CorridorCache;
  copilotAdvisory: string;
  antiSpam: {
    totalSuppressed: number;
    cooldownMs: number;
  };
  radioLog: RadioPacket[];
  serverInfo: {
    mode: string;
    awsTarget: string;
    connectedClients: number;
    radioRangeMeters: number;
  };
}
