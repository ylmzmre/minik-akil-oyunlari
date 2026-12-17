import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LEVELS } from "../data/levels";

interface StickerScreenProps {
  unlockedLevelIds: number[];
  onBack: () => void;
}

export default function StickerScreen({
  unlockedLevelIds,
  onBack,
}: StickerScreenProps) {
  return (
    <View style={styles.container}>
      {/* Üst Bar - Sadece Geri Butonu ve Ödül Sayacı İkonu */}
      <View style={styles.topBar}>
        <Pressable
          onPress={onBack}
          style={styles.backButton}
          accessibilityLabel="Geri dön"
        >
          <Text style={styles.backButtonText}>◀</Text>
        </Pressable>

        <View style={styles.counterBadge}>
          <Text style={styles.counterText}>
            ⭐ {unlockedLevelIds.length}/{LEVELS.length}
          </Text>
        </View>
      </View>

      {/* Çıkartma Izgarası */}
      <ScrollView
        contentContainerStyle={styles.grid}
        showsVerticalScrollIndicator={false}
      >
        {LEVELS.map((level) => {
          const isUnlocked = unlockedLevelIds.includes(level.id);

          return (
            <View
              key={level.id}
              style={[
                styles.stickerCard,
                isUnlocked ? styles.stickerUnlocked : styles.stickerLocked,
              ]}
            >
              <Text
                style={[
                  styles.stickerEmoji,
                  !isUnlocked && styles.stickerEmojiLocked,
                ]}
              >
                {isUnlocked ? level.rewardEmoji : "🔒"}
              </Text>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFDF7",
    paddingTop: 48,
    paddingHorizontal: 20,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  backButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  backButtonText: {
    fontSize: 28,
    color: "#334155",
    marginRight: 2,
  },
  counterBadge: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 24,
    backgroundColor: "#FEF3C7",
  },
  counterText: {
    fontSize: 22,
    fontWeight: "700",
    color: "#92400E",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 18,
    paddingBottom: 40,
  },
  stickerCard: {
    width: 136,
    height: 136,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  stickerUnlocked: {
    backgroundColor: "#FFFFFF",
    borderWidth: 3,
    borderColor: "#FFB703",
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  stickerLocked: {
    backgroundColor: "#F1F5F9",
    borderWidth: 3,
    borderStyle: "dashed",
    borderColor: "#CBD5E1",
  },
  stickerEmoji: {
    fontSize: 68,
  },
  stickerEmojiLocked: {
    fontSize: 42,
    opacity: 0.45,
  },
});
