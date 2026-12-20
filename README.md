# Kohra · कोहरा

Voice-first fog & highway hazard co-pilot for night and early-morning drivers. Built with **React Native (Expo)**, a **calm off-white × Indian truck art** interface, and an AWS-ready **Node.js + WebSocket** backend.

## Features
- **Live Multi-User Presence:** Real users join with name + vehicle plate (no mock users).
- **Calm Hero Card:** Real GPS location, live weather & visibility (`Open-Meteo`), 30-minute predictive local map cache (`speed × 0.5h` ahead), and a Map button beside it.
- **One-Tap Fog & Hazard Report:** Centered vermilion report button with EN / हिं / पं / म language chips and real-time corridor broadcast.
- **Anti-Spam Talk Inbox:** Only notifies on unique incoming talk requests (`1` alert per sender while pending + 10-min cooldown).
- **Call & Walkie-Talkie Radio:** Toggle between normal calls and push-to-talk Walkie-Talkie radio (real microphone audio clip relay over WebSocket; native builds plug in Wi-Fi Aware / MultipeerConnectivity for zero-connectivity P2P range).

## Quick Start (Test with Friends)

### 1. Start the Server
```bash
cd kohra-server
npm install
npm start
```
Runs at `http://localhost:4000` (`http://<YOUR-LAN-IP>:4000` for friends on the same Wi-Fi).  
Live corridor view: `http://localhost:4000/dashboard`

### 2. Start the App
```bash
cd kohra-app
npm install
npx expo start --web
```
Or scan the QR code in **Expo Go** on Android/iOS. In the app's **Settings** gear, set the **Server URL** to `http://<HOST-LAN-IP>:4000` so friends connect to the same live corridor.

## AWS Deployment (`v0.1`)
See [`aws/template.yaml`](./aws/template.yaml) and [`aws/ARCHITECTURE.md`](./aws/ARCHITECTURE.md) for the serverless mapping (API Gateway + Lambda + DynamoDB geohashed state + Amazon Bedrock / Transcribe / Polly + Amplify).
