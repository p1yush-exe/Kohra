const http = require('http');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { WebSocketServer } = require('ws');

const { encodeGeohash, haversineMeters, computeProjectedCacheCenter } = require('./geo');
const { AntiSpamGuard } = require('./antiSpam');
const { classifyVoiceReport, buildProactiveWarning, HAZARD_LABELS } = require('./voiceAgent');
const { loadHazards, saveHazards } = require('./store');

const PORT = Number(process.env.PORT || 4000);
const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/dashboard', express.static(path.join(__dirname, '..', 'public')));

// Live state — NO fake users, only real users who join via the app!
/** @type {Map<string, any>} */
const users = new Map();
/** @type {Map<string, any>} ws -> userId */
const socketUserMap = new Map();
/** @type {Map<string, Set<any>>} userId -> Set<ws> */
const userSockets = new Map();
/** @type {Array<any>} */
const hazards = loadHazards();
/** @type {Map<string, Array<any>>} recipientId -> InboxRequest[] */
const inboxByUser = new Map();
/** @type {Array<any>} */
const radioLog = [];
/** @type {Map<string, AntiSpamGuard>} recipientId -> AntiSpamGuard */
const guards = new Map();

function getGuard(recipientId) {
  if (!guards.has(recipientId)) {
    guards.set(recipientId, new AntiSpamGuard(10 * 60 * 1000));
  }
  return guards.get(recipientId);
}

function getInboxFor(userId) {
  if (!inboxByUser.has(userId)) inboxByUser.set(userId, []);
  return inboxByUser.get(userId);
}

function broadcast(event, payload, excludeWs = null) {
  const frame = JSON.stringify({ event, payload, ts: Date.now() });
  for (const ws of socketUserMap.keys()) {
    if (ws !== excludeWs && ws.readyState === 1) {
      ws.send(frame);
    }
  }
}

function sendToUser(userId, event, payload) {
  const set = userSockets.get(userId);
  if (!set) return false;
  const frame = JSON.stringify({ event, payload, ts: Date.now() });
  let sent = false;
  for (const ws of set) {
    if (ws.readyState === 1) {
      ws.send(frame);
      sent = true;
    }
  }
  return sent;
}

function getLiveUsersList(viewerId = null) {
  const viewer = viewerId ? users.get(viewerId) : null;
  const list = [];
  for (const u of users.values()) {
    if (!u.online) continue;
    const distanceMeters =
      viewer && viewer.id !== u.id && typeof viewer.lat === 'number' && typeof u.lat === 'number'
        ? Math.round(haversineMeters(viewer.lat, viewer.lng, u.lat, u.lng))
        : null;
    list.push({
      id: u.id,
      name: u.name,
      handle: u.handle,
      vehicle: u.vehicle,
      lat: u.lat,
      lng: u.lng,
      speedKmh: u.speedKmh || 0,
      headingDeg: u.headingDeg || 0,
      language: u.language || 'en',
      geohash: typeof u.lat === 'number' ? encodeGeohash(u.lat, u.lng, 5) : '',
      online: true,
      distanceMeters,
      inRadioRange: distanceMeters !== null ? distanceMeters <= 500 : true,
      lastSeenAt: u.lastSeenAt,
    });
  }
  return list;
}

function getEnrichedHazards(lat = null, lng = null) {
  return hazards
    .map((h) => ({
      ...h,
      distanceMeters:
        lat !== null && lng !== null
          ? Math.round(haversineMeters(lat, lng, h.lat, h.lng))
          : null,
    }))
    .sort((a, b) => b.createdAt - a.createdAt);
}

// Live weather via Open-Meteo (free, no API key needed)
async function fetchLiveWeather(lat, lng) {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,visibility`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error('weather fetch failed');
    const data = await res.json();
    const c = data.current || {};
    const vis = typeof c.visibility === 'number' ? Math.round(c.visibility) : 1000;
    const code = c.weather_code ?? 0;
    const isFog = code === 45 || code === 48 || vis < 400;
    const condition =
      code === 45 || code === 48
        ? 'Fog'
        : vis < 200
          ? 'Dense Fog'
          : code >= 61 && code <= 67
            ? 'Rain'
            : code >= 51 && code <= 57
              ? 'Drizzle'
              : code >= 1 && code <= 3
                ? 'Cloudy'
                : 'Clear';
    return {
      locationName: `${Number(lat).toFixed(3)}, ${Number(lng).toFixed(3)}`,
      district: `Live GPS`,
      tempC: Math.round(c.temperature_2m ?? 12),
      feelsLikeC: Math.round(c.temperature_2m ?? 12),
      humidityPct: Math.round(c.relative_humidity_2m ?? 70),
      windKmh: Math.round(c.wind_speed_10m ?? 6),
      condition,
      visibilityMeters: vis,
      fogAlertLevel: vis < 150 ? 'high' : vis < 500 || isFog ? 'medium' : 'low',
      updatedAt: new Date().toISOString(),
      source: 'Open-Meteo Live',
    };
  } catch {
    return {
      locationName: `${Number(lat).toFixed(3)}, ${Number(lng).toFixed(3)}`,
      district: 'Offline fallback',
      tempC: 10,
      feelsLikeC: 9,
      humidityPct: 88,
      windKmh: 5,
      condition: 'Mist',
      visibilityMeters: 250,
      fogAlertLevel: 'medium',
      updatedAt: new Date().toISOString(),
      source: 'Offline estimate',
    };
  }
}

// ---------- REST API ----------

app.get('/', (_req, res) => res.redirect('/dashboard'));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'kohra-server',
    version: '0.1.0-alpha',
    liveUsers: getLiveUsersList().length,
    hazards: hazards.length,
    time: new Date().toISOString(),
  });
});

app.get('/api/state', async (req, res) => {
  const userId = req.query.userId ? String(req.query.userId) : null;
  const self = userId ? users.get(userId) || null : null;
  const lat = self?.lat ?? 28.6139;
  const lng = self?.lng ?? 77.2090;
  const myInbox = userId ? getInboxFor(userId) : [];
  const guard = userId ? getGuard(userId) : null;
  const enrichedHazards = getEnrichedHazards(self?.lat ?? null, self?.lng ?? null);
  const closest = enrichedHazards.find((h) => h.distanceMeters !== null);

  res.json({
    self,
    users: getLiveUsersList(userId),
    hazards: enrichedHazards,
    inbox: [...myInbox].sort((a, b) => b.createdAt - a.createdAt),
    antiSpam: guard ? guard.getStats() : { totalSuppressed: 0, cooldownMs: 600000 },
    radioLog: radioLog.slice(-20),
    copilotAdvisory: closest
      ? buildProactiveWarning(closest, closest.distanceMeters, self?.language || 'en')
      : 'Corridor clear. Tap Report to alert nearby drivers.',
    serverInfo: {
      mode: 'multi-user-live',
      connectedUsers: getLiveUsersList().length,
      radioRangeMeters: 500,
    },
  });
});

app.post('/api/users/register', (req, res) => {
  const {
    id,
    name,
    handle,
    vehicle = 'Car / Truck',
    lat = 28.6139,
    lng = 77.209,
    speedKmh = 0,
    headingDeg = 0,
    language = 'en',
  } = req.body || {};

  if (!id || !name || !String(name).trim()) {
    return res.status(400).json({ ok: false, error: 'id and name are required' });
  }

  const user = {
    id: String(id),
    name: String(name).trim().slice(0, 40),
    handle: String(handle || '').trim().slice(0, 24) || String(name).trim().toUpperCase().slice(0, 10),
    vehicle: String(vehicle).trim().slice(0, 32),
    lat: Number(lat),
    lng: Number(lng),
    speedKmh: Math.max(0, Number(speedKmh) || 0),
    headingDeg: Number(headingDeg) || 0,
    language,
    online: true,
    lastSeenAt: Date.now(),
  };

  users.set(user.id, user);
  const cache = computeProjectedCacheCenter(user.lat, user.lng, user.speedKmh, user.headingDeg, 30);
  broadcast('users:updated', { users: getLiveUsersList() });
  res.json({ ok: true, user, corridorCache: cache });
});

app.post('/api/users/location', (req, res) => {
  const { id, lat, lng, speedKmh = 0, headingDeg = 0 } = req.body || {};
  const u = users.get(String(id));
  if (!u) return res.status(404).json({ ok: false, error: 'User not found' });

  u.lat = Number(lat);
  u.lng = Number(lng);
  u.speedKmh = Math.max(0, Number(speedKmh) || 0);
  u.headingDeg = Number(headingDeg) || 0;
  u.lastSeenAt = Date.now();
  u.online = true;

  const corridorCache = computeProjectedCacheCenter(u.lat, u.lng, u.speedKmh, u.headingDeg, 30);
  broadcast('users:updated', { users: getLiveUsersList() });
  res.json({ ok: true, user: u, corridorCache });
});

app.get('/api/weather', async (req, res) => {
  const lat = Number(req.query.lat ?? 28.6139);
  const lng = Number(req.query.lng ?? 77.209);
  const weather = await fetchLiveWeather(lat, lng);
  res.json({ ok: true, weather });
});

app.get('/api/hazards', (req, res) => {
  const lat = req.query.lat !== undefined ? Number(req.query.lat) : null;
  const lng = req.query.lng !== undefined ? Number(req.query.lng) : null;
  res.json({ hazards: getEnrichedHazards(lat, lng), labels: HAZARD_LABELS });
});

app.post('/api/hazards', (req, res) => {
  const {
    type,
    transcript = '',
    note = '',
    lat,
    lng,
    language = 'en',
    reportedBy = 'Driver',
    reporterId = 'anon',
  } = req.body || {};

  if (typeof lat !== 'number' || typeof lng !== 'number') {
    return res.status(400).json({ ok: false, error: 'lat and lng required' });
  }

  const resolvedType = type && HAZARD_LABELS[type] ? type : classifyVoiceReport(transcript, 'fog');
  const hazard = {
    id: `hz-${Date.now()}`,
    type: resolvedType,
    severity:
      resolvedType === 'accident' || resolvedType === 'fog'
        ? 'high'
        : resolvedType === 'clear'
          ? 'low'
          : 'medium',
    title: HAZARD_LABELS[resolvedType]?.en || 'Hazard',
    note: note || transcript || HAZARD_LABELS[resolvedType]?.en || 'Road alert',
    transcript,
    lat: Number(lat),
    lng: Number(lng),
    geohash: encodeGeohash(Number(lat), Number(lng), 5),
    reportedBy,
    reporterId,
    language,
    confirmations: 1,
    visibilityMeters: resolvedType === 'fog' ? 50 : resolvedType === 'clear' ? 500 : 120,
    createdAt: Date.now(),
  };

  hazards.unshift(hazard);
  if (hazards.length > 100) hazards.pop();
  saveHazards(hazards);

  const advisory = buildProactiveWarning(hazard, 200, language);
  broadcast('hazard:created', { hazard, advisory });
  res.status(201).json({ ok: true, hazard, advisory });
});

// Per-recipient talk request with strict anti-spam guard
app.post('/api/talk/request', (req, res) => {
  const {
    fromUserId,
    toUserId,
    message = 'Wants to talk',
    channel = 'voice',
  } = req.body || {};

  if (!fromUserId || !toUserId) {
    return res.status(400).json({ ok: false, error: 'fromUserId and toUserId required' });
  }

  const sender = users.get(fromUserId);
  const recipient = users.get(toUserId);
  if (!sender || !recipient) {
    return res.status(404).json({ ok: false, error: 'User not online' });
  }

  const guard = getGuard(toUserId);
  const newReqId = `req-${Date.now()}`;
  const decision = guard.evaluate(fromUserId, newReqId);
  const recipientInbox = getInboxFor(toUserId);

  if (!decision.shouldNotify) {
    const existing = recipientInbox.find((i) => i.id === decision.existingRequestId);
    if (existing) {
      existing.suppressedCount = decision.suppressedCount;
      existing.lastAttemptAt = Date.now();
    }
    sendToUser(toUserId, 'inbox:suppressed', {
      senderId: fromUserId,
      senderName: sender.name,
      suppressedCount: decision.suppressedCount,
      existingRequestId: decision.existingRequestId,
    });
    return res.status(200).json({
      ok: true,
      notified: false,
      deduplicated: true,
      reason: decision.reason,
      suppressedCount: decision.suppressedCount,
    });
  }

  const dist = Math.round(haversineMeters(recipient.lat, recipient.lng, sender.lat, sender.lng));
  const entry = {
    id: newReqId,
    senderId: sender.id,
    senderName: sender.name,
    senderHandle: sender.handle,
    vehicle: sender.vehicle,
    recipientId: recipient.id,
    message: String(message).slice(0, 160),
    channel,
    distanceMeters: dist,
    status: 'pending',
    suppressedCount: 0,
    createdAt: Date.now(),
    notifiedAt: Date.now(),
  };

  recipientInbox.unshift(entry);
  sendToUser(toUserId, 'inbox:new', { request: entry });
  res.status(201).json({ ok: true, notified: true, deduplicated: false, request: entry });
});

app.post('/api/inbox/:id/respond', (req, res) => {
  const { id } = req.params;
  const { userId, status = 'accepted' } = req.body || {};
  const list = userId ? getInboxFor(userId) : [];
  const entry = list.find((i) => i.id === id);
  if (!entry) return res.status(404).json({ ok: false, error: 'Not found' });

  entry.status = status;
  entry.handledAt = Date.now();
  const guard = getGuard(userId);
  if (status === 'reset') guard.resetSender(entry.senderId);
  else guard.markHandled(entry.senderId, status);

  sendToUser(userId, 'inbox:updated', { request: entry, antiSpam: guard.getStats() });
  res.json({ ok: true, request: entry });
});

app.post('/api/antispam/reset', (req, res) => {
  const { userId } = req.body || {};
  if (userId) {
    getGuard(userId).bySender.clear();
    sendToUser(userId, 'inbox:updated', { antiSpam: getGuard(userId).getStats() });
  }
  res.json({ ok: true });
});

// ---------- WebSocket: real-time multi-user presence, calls & walkie-talkie audio ----------

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  socketUserMap.set(ws, null);

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }
    const { event, payload = {} } = msg;

    switch (event) {
      case 'user:join': {
        const userId = String(payload.id || '');
        if (!userId) return;
        const prevUser = users.get(userId);
        const user = {
          ...(prevUser || {}),
          id: userId,
          name: String(payload.name || prevUser?.name || 'Driver').slice(0, 40),
          handle: String(payload.handle || prevUser?.handle || '').slice(0, 24),
          vehicle: String(payload.vehicle || prevUser?.vehicle || 'Vehicle').slice(0, 32),
          lat: typeof payload.lat === 'number' ? payload.lat : prevUser?.lat ?? 28.6139,
          lng: typeof payload.lng === 'number' ? payload.lng : prevUser?.lng ?? 77.209,
          speedKmh: typeof payload.speedKmh === 'number' ? payload.speedKmh : prevUser?.speedKmh ?? 0,
          headingDeg: typeof payload.headingDeg === 'number' ? payload.headingDeg : prevUser?.headingDeg ?? 0,
          language: payload.language || prevUser?.language || 'en',
          online: true,
          lastSeenAt: Date.now(),
        };
        users.set(userId, user);
        socketUserMap.set(ws, userId);
        if (!userSockets.has(userId)) userSockets.set(userId, new Set());
        userSockets.get(userId).add(ws);

        ws.send(
          JSON.stringify({
            event: 'state:init',
            payload: {
              users: getLiveUsersList(userId),
              hazards: getEnrichedHazards(user.lat, user.lng),
              inbox: getInboxFor(userId),
              antiSpam: getGuard(userId).getStats(),
              radioLog: radioLog.slice(-15),
            },
            ts: Date.now(),
          })
        );
        broadcast('users:updated', { users: getLiveUsersList() });
        break;
      }

      case 'user:location': {
        const uid = socketUserMap.get(ws) || payload.id;
        const u = uid ? users.get(uid) : null;
        if (!u) return;
        if (typeof payload.lat === 'number') u.lat = payload.lat;
        if (typeof payload.lng === 'number') u.lng = payload.lng;
        if (typeof payload.speedKmh === 'number') u.speedKmh = payload.speedKmh;
        if (typeof payload.headingDeg === 'number') u.headingDeg = payload.headingDeg;
        u.lastSeenAt = Date.now();
        broadcast('users:updated', { users: getLiveUsersList() });
        break;
      }

      case 'radio:ptt_start':
      case 'radio:ptt_audio':
      case 'radio:ptt_end': {
        const fromId = socketUserMap.get(ws) || payload.fromId;
        const sender = users.get(fromId);
        const packet = {
          id: `rad-${Date.now()}`,
          fromId,
          fromName: sender?.name || payload.fromName || 'Driver',
          toId: payload.toId || null,
          text: payload.text || null,
          audioBase64: payload.audioBase64 || null,
          mimeType: payload.mimeType || 'audio/webm',
          channel: '446.06MHz',
          ts: Date.now(),
        };
        if (event === 'radio:ptt_audio' || (event === 'radio:ptt_end' && packet.text)) {
          radioLog.push({ ...packet, audioBase64: null });
          if (radioLog.length > 30) radioLog.shift();
        }
        if (packet.toId && packet.toId !== 'broadcast') {
          sendToUser(packet.toId, event, packet);
        } else {
          broadcast(event, packet, ws);
        }
        break;
      }

      case 'call:start':
      case 'call:accept':
      case 'call:reject':
      case 'call:mode':
      case 'call:end': {
        const fromId = socketUserMap.get(ws) || payload.fromId;
        const sender = users.get(fromId);
        const targetId = payload.toId || payload.peerId;
        if (targetId) {
          sendToUser(targetId, event, {
            ...payload,
            fromId,
            fromUser: sender || null,
            ts: Date.now(),
          });
        }
        break;
      }

      default:
        break;
    }
  });

  ws.on('close', () => {
    const uid = socketUserMap.get(ws);
    socketUserMap.delete(ws);
    if (uid && userSockets.has(uid)) {
      const set = userSockets.get(uid);
      set.delete(ws);
      if (set.size === 0) {
        userSockets.delete(uid);
        const u = users.get(uid);
        if (u) {
          u.online = false;
          u.lastSeenAt = Date.now();
        }
        broadcast('users:updated', { users: getLiveUsersList() });
      }
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\nKohra Server v0.1.0-alpha running on http://localhost:${PORT}`);
  console.log(`Live Dashboard: http://localhost:${PORT}/dashboard\n`);
});
