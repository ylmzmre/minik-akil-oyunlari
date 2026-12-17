import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
} from "expo-audio";
import * as Haptics from "expo-haptics";

export type FeedbackEvent = "match" | "mismatch" | "reward";

class KidFeedbackManager {
  private soundEnabled = true;
  private hapticsEnabled = true;
  private isInitializing = false;
  private players: Partial<Record<FeedbackEvent, AudioPlayer>> = {};

  async init(): Promise<void> {
    if (this.isInitializing) return;
    this.isInitializing = true;

    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: false,
      });

      this.loadPlayer("match", () => require("../assets/sounds/pop.mp3"), 0.85);
      this.loadPlayer(
        "mismatch",
        () => require("../assets/sounds/boing.mp3"),
        0.45,
      );
      this.loadPlayer(
        "reward",
        () => require("../assets/sounds/cheer.mp3"),
        0.85,
      );
    } catch {
      // Ses modülü veya dosyalar henüz hazır değilse güvenli devam et
    } finally {
      this.isInitializing = false;
    }
  }

  private loadPlayer(
    event: FeedbackEvent,
    requireFn: () => number,
    volume: number,
  ): void {
    try {
      const source = requireFn();
      const player = createAudioPlayer(source);
      player.volume = volume;
      this.players[event] = player;
    } catch {
      // Ses dosyası yoksa hata vermeden geç
    }
  }

  setSoundEnabled(enabled: boolean): void {
    this.soundEnabled = enabled;
  }

  getSoundEnabled(): boolean {
    return this.soundEnabled;
  }

  setHapticsEnabled(enabled: boolean): void {
    this.hapticsEnabled = enabled;
  }

  getHapticsEnabled(): boolean {
    return this.hapticsEnabled;
  }

  async triggerMatch(): Promise<void> {
    await Promise.all([this.triggerMatchHaptics(), this.playSound("match")]);
  }

  async triggerMismatch(): Promise<void> {
    await Promise.all([
      this.triggerMismatchHaptics(),
      this.playSound("mismatch"),
    ]);
  }

  async triggerReward(): Promise<void> {
    await Promise.all([this.triggerRewardHaptics(), this.playSound("reward")]);
  }

  private async triggerMatchHaptics(): Promise<void> {
    if (!this.hapticsEnabled) return;
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      // Cihaz desteklemiyorsa sessiz geç
    }
  }

  private async triggerMismatchHaptics(): Promise<void> {
    if (!this.hapticsEnabled) return;
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {
      // Cihaz desteklemiyorsa sessiz geç
    }
  }

  private async triggerRewardHaptics(): Promise<void> {
    if (!this.hapticsEnabled) return;
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTimeout(() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      }, 180);
    } catch {
      // Cihaz desteklemiyorsa sessiz geç
    }
  }

  private async playSound(event: FeedbackEvent): Promise<void> {
    if (!this.soundEnabled) return;
    const player = this.players[event];
    if (!player) return;

    try {
      player.seekTo(0);
      player.play();
    } catch {
      // Oynatma hatası oyun akışını bozmasın
    }
  }

  async cleanup(): Promise<void> {
    const entries = Object.values(this.players);
    entries.forEach((player) => {
      try {
        player?.remove();
      } catch {
        // Temizleme sırasında hata olursa yok say
      }
    });
    this.players = {};
  }
}

export const kidFeedback = new KidFeedbackManager();
