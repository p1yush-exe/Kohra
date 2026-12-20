import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  CorridorCache,
  DriverProfile,
  HazardReport,
  HazardType,
  LanguageCode,
  WeatherInfo,
} from '../types';
import { Colors, Radius, Spacing } from '../theme/tokens';
import { DiamondTrim, LotusCrest } from '../components/TruckArt';
import { PrimaryHero } from '../components/PrimaryHero';
import { ReportButton } from '../components/ReportButton';
import { VoiceCopilotBar } from '../components/VoiceCopilotBar';

interface Props {
  self: DriverProfile;
  weather: WeatherInfo;
  corridorCache: CorridorCache;
  users: DriverProfile[];
  hazards: HazardReport[];
  advisory: string;
  unreadInboxCount: number;
  language: LanguageCode;
  wsConnected: boolean;
  onChangeLanguage: (lang: LanguageCode) => void;
  onOpenInbox: () => void;
  onOpenMap: () => void;
  onOpenSettings: () => void;
  onRefreshCache: () => void;
  onSubmitReport: (payload: { type: HazardType; note: string; language: LanguageCode }) => Promise<void>;
  onQuickWalkie: () => void;
}

/**
 * ZERO-SCROLL Home Screen built strictly on Aesthetic-Usability principles:
 * balanced vertical rhythm, single focal CTA, calm off-white framing, zero prose clutter.
 */
export function HomeScreen({
  self,
  weather,
  corridorCache,
  users,
  hazards,
  advisory,
  unreadInboxCount,
  language,
  wsConnected,
  onChangeLanguage,
  onOpenInbox,
  onOpenMap,
  onOpenSettings,
  onRefreshCache,
  onSubmitReport,
  onQuickWalkie,
}: Props) {
  const others = users.filter((u) => u.id !== self.id);
  const radioCount = others.filter((u) => u.inRadioRange).length;
  const latestHazard = hazards[0];

  return (
    <View style={styles.root}>
      {/* Top Bar — Brand left, Inbox top-right */}
      <View style={styles.topBar}>
        <View style={styles.brand}>
          <LotusCrest size={34} />
          <View>
            <View style={styles.titleRow}>
              <Text style={styles.brandName}>Kohra</Text>
              <View style={[styles.liveDot, { backgroundColor: wsConnected ? Colors.teal : Colors.marigold }]} />
            </View>
            <Text style={styles.userSub} numberOfLines={1}>
              {self.name} · {self.handle}
            </Text>
          </View>
        </View>

        <View style={styles.actions}>
          <Pressable onPress={onOpenSettings} style={styles.iconBtn} accessibilityLabel="Settings">
            <Ionicons name="settings-outline" size={18} color={Colors.inkSecondary} />
          </Pressable>
          <Pressable
            onPress={onOpenInbox}
            style={[styles.inboxBtn, unreadInboxCount > 0 && styles.inboxBtnActive]}
            accessibilityLabel="Inbox"
          >
            <Ionicons
              name="mail-outline"
              size={19}
              color={unreadInboxCount > 0 ? Colors.surface : Colors.tealDark}
            />
            {unreadInboxCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadInboxCount}</Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>

      {/* Main Zero-Scroll Body */}
      <View style={styles.body}>
        <PrimaryHero
          weather={weather}
          corridorCache={corridorCache}
          liveUserCount={others.length}
          radioCount={radioCount}
          onOpenMap={onOpenMap}
          onRefreshCache={onRefreshCache}
        />

        <VoiceCopilotBar advisory={advisory} language={language} />

        {/* Dominant Centered Report Action */}
        <View style={styles.centerStage}>
          <ReportButton
            language={language}
            onChangeLanguage={onChangeLanguage}
            onSubmitReport={onSubmitReport}
          />
        </View>

        {/* Bottom Dock: Walkie P2P + Latest Alert Chip */}
        <View style={styles.bottomStack}>
          {latestHazard && (
            <View style={styles.alertChip}>
              <View
                style={[
                  styles.alertDot,
                  {
                    backgroundColor:
                      latestHazard.type === 'clear'
                        ? Colors.teal
                        : latestHazard.severity === 'high'
                          ? Colors.vermilion
                          : Colors.marigold,
                  },
                ]}
              />
              <Text style={styles.alertText} numberOfLines={1}>
                {latestHazard.title} · {latestHazard.reportedBy}
              </Text>
            </View>
          )}

          <Pressable
            onPress={onQuickWalkie}
            style={({ pressed }) => [styles.walkieDock, pressed && { opacity: 0.9 }]}
          >
            <Ionicons name="radio" size={18} color={Colors.surface} />
            <Text style={styles.walkieText}>Walkie Radio</Text>
            <View style={styles.walkiePill}>
              <Text style={styles.walkieCount}>{others.length} live</Text>
            </View>
          </Pressable>
        </View>
      </View>

      <DiamondTrim height={7} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brandName: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.ink,
    letterSpacing: -0.3,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  userSub: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.inkSecondary,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inboxBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.tealSoft,
    borderWidth: 1.2,
    borderColor: Colors.tealBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inboxBtnActive: {
    backgroundColor: Colors.teal,
    borderColor: Colors.tealDark,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.vermilion,
    borderWidth: 2,
    borderColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: Colors.surface,
  },
  body: {
    flex: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    justifyContent: 'space-between',
    gap: 10,
  },
  centerStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomStack: {
    gap: 8,
  },
  alertChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  alertDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  alertText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.inkSecondary,
    flex: 1,
  },
  walkieDock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.cobalt,
    borderRadius: Radius.pill,
    paddingVertical: 13,
    paddingHorizontal: 18,
  },
  walkieText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.surface,
    letterSpacing: 0.3,
  },
  walkiePill: {
    backgroundColor: 'rgba(255,253,248,0.22)',
    borderRadius: Radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  walkieCount: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.surface,
  },
});
