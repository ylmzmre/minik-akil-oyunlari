import { Audio } from "expo-av";
import * as Haptics from "expo-haptics";

export type FeedbackEvent = "match" | "mismatch" | "reward";

interface SoundEntry {
  sound: Audio.Sound | null;
  loaded: boolean;
}

class KidFeedbackManager {
  private soundEnabled = true;
  private hapticsEnabled = true;
  private isInitializing = false;
  private sounds: Record<FeedbackEvent, SoundEntry> = {
    match: { sound: null, loaded: false },
    mismatch: { sound: null, loaded: false },
    reward: { sound: null, loaded: false },
  };

  async init(): Promise<void> {
    if (this.isInitializing) return;
    this.isInitializing = true;

    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
      });

      // Ses dosyalarınızı src/assets/sounds/ içine eklediğinizde aktif olur
      await Promise.all([
        this.loadSound("match", () => require("../assets/sounds/pop.mp3")),
        this.loadSound("mismatch", () => require("../assets/sounds/boing.mp3")),
        this.loadSound("reward", () => require("../assets/sounds/cheer.mp3")),
      ]);
    } catch {
      // Ses dosyaları henüz eklenmemişse güvenli şekilde devam et
    } finally {
      this.isInitializing = false;
    }
  }

  private async loadSound(
    event: FeedbackEvent,
    requireFn: () => number,
  ): Promise<void> {
    try {
      const moduleAsset = requireFn();
      const { sound } = await Audio.Sound.createAsync(moduleAsset, {
        shouldPlay: false,
        volume: event === "mismatch" ? 0.45 : 0.85,
      });
      this.sounds[event] = { sound, loaded: true };
    } catch {
      this.sounds[event] = { sound: null, loaded: false };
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
      // 3-5 yaş için sert hata titreşimi yerine hafif uyarı darbesi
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
    const entry = this.sounds[event];
    if (!entry.loaded || !entry.sound) return;

    try {
      await entry.sound.replayAsync();
    } catch {
      // Oynatma hatası oyun akışını bozmasın
    }
  }

  async cleanup(): Promise<void> {
    const entries = Object.values(this.sounds);
    await Promise.all(
      entries.map(async (entry) => {
        if (entry.sound) {
          try {
            await entry.sound.unloadAsync();
          } catch {
            // Temizleme sırasında hata olursa yok say
          }
        }
      }),
    );
    this.sounds = {
      match: { sound: null, loaded: false },
      mismatch: { sound: null, loaded: false },
      reward: { sound: null, loaded: false },
    };
  }
}

export const kidFeedback = new KidFeedbackManager();
