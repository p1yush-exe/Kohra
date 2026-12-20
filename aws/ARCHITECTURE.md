# Kohra Prototype → AWS v0.1 Architecture

This repository ships a working **local laptop prototype** (`kohra-server` + `kohra-app`) designed to map 1:1 to your planned AWS deployment.

## Component Mapping

| Feature | Local Prototype (this laptop) | AWS v0.1 Target |
| --- | --- | --- |
| REST API | Express (`kohra-server/src/index.js` :4000) | API Gateway + Lambda (`aws/template.yaml`) |
| Real-time Calls, Hazards & Radio Relay | WebSocket (`ws://localhost:4000/ws`) | API Gateway WebSocket API + Lambda + WebRTC/Chime SDK |
| Geohashed Hazard State | In-memory geohashed store (`src/store.js`) | DynamoDB (`kohra-hazards`, PK=`geohash`, SK=`hazardKey`, TTL) |
| Anti-Spam Talk Inbox | `AntiSpamGuard` (10 min cooldown / 1 pending per sender) | DynamoDB (`kohra-talk-inbox`, PK=`recipientId`, SK=`senderId`) + SNS/Pinpoint |
| Multilingual Voice Co-pilot | `src/voiceAgent.js` + `expo-speech` | Amazon Transcribe → Bedrock → Amazon Polly |
| Live Corridor Dashboard | `http://localhost:4000/dashboard` | AWS Amplify Hosting |
| Offline Walkie-Talkie (few hundred meters) | `src/services/radioTransport.ts` (relay + offline sim) | Native Android Wi-Fi Aware / Nearby Connections & iOS MultipeerConnectivity |

## Flipping to AWS
1. Deploy `aws/template.yaml` with `sam build && sam deploy --guided`.
2. In `kohra-app/src/services/config.ts`, set `USE_AWS = true` and paste `AWS_API_GATEWAY_URL` + `AWS_WS_URL`.
3. Add a native dev build (`npx expo prebuild`) to swap the walkie-talkie transport stub in `radioTransport.ts` with `react-native-nearby-connections` / MultipeerConnectivity for real zero-connectivity peer-to-peer phone radio over ~200–500 m.
