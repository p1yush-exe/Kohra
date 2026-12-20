import { DriverProfile, HazardType, LanguageCode, WeatherInfo } from '../types';
import { getApiBase, getWsUrl } from './config';

type EventHandler = (event: string, payload: any) => void;

export class KohraApiClient {
  private ws: WebSocket | null = null;
  private customServerBase = '';
  private handlers = new Set<EventHandler>();
  private reconnectTimer: any = null;
  private isClosedManually = false;
  private joinPayload: any = null;

  setServerBase(base: string) {
    this.customServerBase = base;
  }

  getApiUrl(path: string) {
    return `${getApiBase(this.customServerBase)}${path}`;
  }

  subscribe(handler: EventHandler) {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }

  private emit(event: string, payload: any) {
    this.handlers.forEach((h) => h(event, payload));
  }

  setJoinPayload(payload: any) {
    this.joinPayload = payload;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.sendWs('user:join', payload);
    }
  }

  connectWs() {
    this.isClosedManually = false;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    try {
      const ws = new WebSocket(getWsUrl(this.customServerBase));
      this.ws = ws;
      ws.onopen = () => {
        this.emit('ws:status', { connected: true });
        if (this.joinPayload) {
          this.sendWs('user:join', this.joinPayload);
        }
      };
      ws.onmessage = (e) => {
        try {
          const msg = JSON.parse(String(e.data));
          this.emit(msg.event, msg.payload);
        } catch {
          // ignore
        }
      };
      ws.onclose = () => {
        this.emit('ws:status', { connected: false });
        if (!this.isClosedManually) {
          this.reconnectTimer = setTimeout(() => this.connectWs(), 2500);
        }
      };
      ws.onerror = () => this.emit('ws:status', { connected: false });
    } catch {
      this.emit('ws:status', { connected: false });
    }
  }

  disconnectWs() {
    this.isClosedManually = true;
    clearTimeout(this.reconnectTimer);
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  sendWs(event: string, payload: any) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ event, payload }));
      return true;
    }
    return false;
  }

  async registerUser(user: Partial<DriverProfile>) {
    const res = await fetch(this.getApiUrl('/api/users/register'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(user),
    });
    return res.json();
  }

  async fetchState(userId?: string) {
    const q = userId ? `?userId=${encodeURIComponent(userId)}` : '';
    const res = await fetch(this.getApiUrl(`/api/state${q}`));
    return res.json();
  }

  async fetchWeather(lat: number, lng: number): Promise<{ weather: WeatherInfo }> {
    const res = await fetch(this.getApiUrl(`/api/weather?lat=${lat}&lng=${lng}`));
    return res.json();
  }

  async reportHazard(params: {
    type?: HazardType;
    note?: string;
    lat: number;
    lng: number;
    language?: LanguageCode;
    reportedBy: string;
    reporterId: string;
  }) {
    const res = await fetch(this.getApiUrl('/api/hazards'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return res.json();
  }

  async sendTalkRequest(fromUserId: string, toUserId: string, message: string, channel: 'voice' | 'radio' = 'voice') {
    const res = await fetch(this.getApiUrl('/api/talk/request'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fromUserId, toUserId, message, channel }),
    });
    return res.json();
  }

  async respondInbox(id: string, userId: string, status: 'accepted' | 'dismissed' | 'reset') {
    const res = await fetch(this.getApiUrl(`/api/inbox/${id}/respond`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, status }),
    });
    return res.json();
  }
}

export const kohraApi = new KohraApiClient();
