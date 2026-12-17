import React, { useState } from "react";
import { Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";
import GameScreen from "./src/screens/GameScreen";
import StickerScreen from "./src/screens/StickerScreen";

export default function App() {
  const [screen, setScreen] = useState<"game" | "stickers">("game");
  const [unlockedLevelIds, setUnlockedLevelIds] = useState<number[]>([]);

  const handleLevelComplete = (levelId: number) => {
    setUnlockedLevelIds((prev) =>
      prev.includes(levelId) ? prev : [...prev, levelId],
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {screen === "stickers" ? (
        <StickerScreen
          unlockedLevelIds={unlockedLevelIds}
          onBack={() => setScreen("game")}
        />
      ) : (
        <View style={styles.container}>
          <GameScreen onLevelComplete={handleLevelComplete} />

          {/* Sağ alt köşede büyük, metinsiz albüm butonu */}
          <Pressable
            onPress={() => setScreen("stickers")}
            style={styles.albumFab}
            accessibilityLabel="Çıkartma albümü"
          >
            <Text style={styles.albumFabText}>🏆</Text>
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFDF7",
  },
  albumFab: {
    position: "absolute",
    bottom: 24,
    right: 20,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#FFB703",
    alignItems: "center",
    justifyContent: "center",
    elevation: 6,
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  albumFabText: {
    fontSize: 30,
  },
});
