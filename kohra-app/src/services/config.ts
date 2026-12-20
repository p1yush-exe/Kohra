import { Platform } from 'react-native';

/**
 * Backend environment switch.
 * Prototype v0.1 uses this laptop as the local server for calls, walkie-talkie PTT,
 * hazards, weather, and anti-spam inbox. When deploying to AWS, flip USE_AWS to true
 * and set AWS_API_GATEWAY_URL / AWS_WS_URL (see /aws/template.yaml).
 */
export const USE_AWS = false;

function resolveLocalHost(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return window.location.hostname || 'localhost';
  }
  // Android emulator maps host localhost to 10.0.2.2
  if (Platform.OS === 'android') {
    return '10.0.2.2';
  }
  return 'localhost';
}

export const DEFAULT_SERVER_HOST = resolveLocalHost();
export const LOCAL_API_URL = `http://${DEFAULT_SERVER_HOST}:4000`;
export const LOCAL_WS_URL = `ws://${DEFAULT_SERVER_HOST}:4000/ws`;

export const AWS_API_GATEWAY_URL = 'https://YOUR-API-ID.execute-api.ap-south-1.amazonaws.com/prod';
export const AWS_WS_URL = 'wss://YOUR-WS-ID.execute-api.ap-south-1.amazonaws.com/prod';

export function getApiBase(customBase?: string): string {
  if (customBase && customBase.trim()) return customBase.trim().replace(/\/$/, '');
  return USE_AWS ? AWS_API_GATEWAY_URL : LOCAL_API_URL;
}

export function getWsUrl(customBase?: string): string {
  if (customBase && customBase.trim()) {
    const clean = customBase.trim().replace(/\/$/, '');
    return clean.replace(/^http/, 'ws') + '/ws';
  }
  return USE_AWS ? AWS_WS_URL : LOCAL_WS_URL;
}

export const RADIO_MAX_RANGE_METERS = 500;
export const CACHE_INTERVAL_MINUTES = 30;
